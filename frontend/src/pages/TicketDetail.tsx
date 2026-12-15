import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Alert } from '../components/Alert';
import { Avatar } from '../components/Avatar';
import { Button, ButtonLink } from '../components/Button';
import { Card } from '../components/Card';
import { Select } from '../components/Input';
import { PageSpinner } from '../components/Spinner';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../contexts/AuthContext';
import {
  addServiceToTicket,
  assignTicket,
  fetchServices,
  fetchTechnicians,
  fetchTicket,
  getErrorMessage,
  updateTicketStatus,
} from '../lib/api';
import { formatCurrency, formatDateTime } from '../lib/format';
import type { Service, Ticket, User } from '../lib/types';

type PendingAction = 'assume' | 'start' | 'close' | 'assign' | null;

const CONFIRM_TEXTS: Record<Exclude<PendingAction, null>, { title: string; description: string; confirmLabel: string }> = {
  assume: {
    title: 'Assumir este chamado?',
    description: 'Você passa a ser o técnico responsável por este atendimento.',
    confirmLabel: 'Sim, assumir',
  },
  start: {
    title: 'Iniciar o atendimento?',
    description: 'O status do chamado muda para "Em atendimento".',
    confirmLabel: 'Sim, iniciar',
  },
  close: {
    title: 'Encerrar este chamado?',
    description: 'O chamado será marcado como encerrado e não poderá receber novos serviços.',
    confirmLabel: 'Sim, encerrar',
  },
  assign: {
    title: 'Atribuir o técnico selecionado?',
    description: 'O técnico escolhido passa a ser o responsável por este chamado.',
    confirmLabel: 'Sim, atribuir',
  },
};

export function TicketDetail() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();

  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [technicians, setTechnicians] = useState<User[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [selectedTechnicianId, setSelectedTechnicianId] = useState('');
  const [selectedServiceId, setSelectedServiceId] = useState('');

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [ticketData, techniciansData, servicesData] = await Promise.all([
        fetchTicket(id),
        fetchTechnicians().catch(() => [] as User[]),
        fetchServices().catch(() => [] as Service[]),
      ]);
      setTicket(ticketData);
      setTechnicians(techniciansData);
      setServices(servicesData);
    } catch (err) {
      setError(getErrorMessage(err, 'Não foi possível carregar este chamado.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  const availableServices = useMemo(() => {
    if (!ticket) return [];
    const included = new Set(ticket.services.map((s) => String(s.id)));
    return services.filter((service) => !included.has(String(service.id)));
  }, [services, ticket]);

  if (loading) return <PageSpinner label="Carregando chamado…" />;

  if (error || !ticket || !user || !id) {
    return (
      <div className="flex flex-col gap-4">
        <Alert type="error" message={error ?? 'Chamado não encontrado.'} />
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => void load()}>
            Tentar novamente
          </Button>
          <ButtonLink to="/chamados" variant="ghost">
            Voltar para chamados
          </ButtonLink>
        </div>
      </div>
    );
  }

  const isClosed = ticket.status === 'closed';
  const isAdmin = user.role === 'admin';
  const isOwnerTechnician = user.role === 'technician' && ticket.technician !== null && String(ticket.technician.id) === String(user.id);
  const canManageStatus = isAdmin || isOwnerTechnician;
  const canAssume = user.role === 'technician' && !isClosed && !isOwnerTechnician;
  const canAddService = !isClosed && (isAdmin || (user.role === 'customer' && String(ticket.customer.id) === String(user.id)));

  async function runAction(action: Exclude<PendingAction, null>) {
    if (!ticket || !user || !id) return;
    setActionLoading(true);
    setFeedback(null);
    try {
      let updated: Ticket;
      if (action === 'assume') {
        updated = await assignTicket(id, user.id);
        setFeedback({ type: 'success', message: 'Você assumiu este chamado.' });
      } else if (action === 'assign') {
        const technician = technicians.find((t) => String(t.id) === selectedTechnicianId);
        if (!technician) throw new Error('Selecione um técnico para atribuir.');
        updated = await assignTicket(id, technician.id);
        setFeedback({ type: 'success', message: `Chamado atribuído a ${technician.name}.` });
      } else if (action === 'start') {
        updated = await updateTicketStatus(id, 'in_progress');
        setFeedback({ type: 'success', message: 'Atendimento iniciado.' });
      } else {
        updated = await updateTicketStatus(id, 'closed');
        setFeedback({ type: 'success', message: 'Chamado encerrado.' });
      }
      setTicket(updated);
      setPendingAction(null);
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err, 'Não foi possível concluir a ação.') });
      setPendingAction(null);
    } finally {
      setActionLoading(false);
    }
  }

  async function handleAddService() {
    if (!id) return;
    const service = services.find((s) => String(s.id) === selectedServiceId);
    if (!service) {
      setFeedback({ type: 'error', message: 'Selecione um serviço para adicionar.' });
      return;
    }
    setActionLoading(true);
    setFeedback(null);
    try {
      const updated = await addServiceToTicket(id, service.id);
      setTicket(updated);
      setSelectedServiceId('');
      setFeedback({ type: 'success', message: `Serviço "${service.name}" adicionado ao chamado.` });
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err, 'Não foi possível adicionar o serviço.') });
    } finally {
      setActionLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <Link to="/chamados" className="inline-flex min-h-[44px] items-center font-bold text-verde-suave underline underline-offset-2 hover:text-amarelo">
          ← Voltar para chamados
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h1 className="min-w-0 flex-1 text-3xl font-black text-creme">{ticket.title}</h1>
          <StatusBadge status={ticket.status} />
        </div>
        <p className="mt-1 text-creme/70">
          Aberto em {formatDateTime(ticket.createdAt)} · Atualizado em {formatDateTime(ticket.updatedAt)}
        </p>
      </div>

      {feedback && <Alert type={feedback.type} message={feedback.message} />}
      {isClosed && <Alert type="info" message="Este chamado está encerrado. Nenhuma alteração pode ser feita." />}

      <div className="grid items-start gap-5 lg:grid-cols-[1fr_340px]">
        <div className="flex flex-col gap-5">
          <Card>
            <h2 className="text-xl font-extrabold text-creme">Descrição</h2>
            <p className="mt-2 whitespace-pre-wrap text-creme/85">{ticket.description}</p>
          </Card>

          <Card>
            <h2 className="text-xl font-extrabold text-creme">Serviços do chamado</h2>
            {ticket.services.length === 0 ? (
              <p className="mt-2 text-creme/70">Nenhum serviço neste chamado.</p>
            ) : (
              <ul className="mt-3 flex flex-col divide-y divide-borda">
                {ticket.services.map((service) => (
                  <li key={String(service.id)} className="flex items-center justify-between gap-3 py-3">
                    <span className="text-creme/90">{service.name}</span>
                    <span className="font-bold text-creme">{formatCurrency(service.price)}</span>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-2 flex items-center justify-between border-t border-borda pt-4">
              <span className="font-bold text-creme">Total</span>
              <span className="text-2xl font-black text-amarelo">{formatCurrency(ticket.total)}</span>
            </div>
          </Card>

          {canAddService && (
            <Card>
              <h2 className="text-xl font-extrabold text-creme">Adicionar serviço</h2>
              {availableServices.length === 0 ? (
                <p className="mt-2 text-creme/70">Todos os serviços disponíveis já estão neste chamado.</p>
              ) : (
                <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end">
                  <div className="flex-1">
                    <Select
                      id="add-service"
                      label="Serviço"
                      value={selectedServiceId}
                      onChange={(e) => setSelectedServiceId(e.target.value)}
                    >
                      <option value="">Selecione um serviço…</option>
                      {availableServices.map((service) => (
                        <option key={String(service.id)} value={String(service.id)}>
                          {service.name} — {formatCurrency(service.price)}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <Button onClick={() => void handleAddService()} loading={actionLoading} disabled={!selectedServiceId}>
                    Adicionar serviço
                  </Button>
                </div>
              )}
            </Card>
          )}
        </div>

        <div className="flex flex-col gap-5">
          <Card aria-label="Pessoas envolvidas">
            <h2 className="text-xl font-extrabold text-creme">Pessoas envolvidas</h2>
            <div className="mt-4 flex flex-col gap-4">
              <div>
                <p className="text-sm font-bold uppercase tracking-wide text-creme/60">Cliente</p>
                <div className="mt-1.5 flex items-center gap-2">
                  <Avatar name={ticket.customer.name} avatarUrl={ticket.customer.avatarUrl} />
                  <span className="font-bold text-creme">{ticket.customer.name}</span>
                </div>
              </div>
              <div>
                <p className="text-sm font-bold uppercase tracking-wide text-creme/60">Técnico responsável</p>
                {ticket.technician ? (
                  <div className="mt-1.5 flex items-center gap-2">
                    <Avatar name={ticket.technician.name} avatarUrl={ticket.technician.avatarUrl} />
                    <span className="font-bold text-creme">{ticket.technician.name}</span>
                  </div>
                ) : (
                  <p className="mt-1.5 text-creme/70">Aguardando atribuição</p>
                )}
              </div>
            </div>
          </Card>

          {!isClosed && (canAssume || canManageStatus || isAdmin) && (
            <Card aria-label="Ações do chamado">
              <h2 className="text-xl font-extrabold text-creme">Ações</h2>

              {pendingAction ? (
                <div className="mt-3 rounded-xl border border-amarelo/60 bg-amarelo/10 p-4" role="group" aria-label="Confirmar ação">
                  <h3 className="font-extrabold text-creme">{CONFIRM_TEXTS[pendingAction].title}</h3>
                  <p className="mt-1 text-creme/80">{CONFIRM_TEXTS[pendingAction].description}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button
                      variant={pendingAction === 'close' ? 'danger' : 'primary'}
                      loading={actionLoading}
                      onClick={() => void runAction(pendingAction)}
                    >
                      {CONFIRM_TEXTS[pendingAction].confirmLabel}
                    </Button>
                    <Button variant="secondary" disabled={actionLoading} onClick={() => setPendingAction(null)}>
                      Cancelar
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="mt-3 flex flex-col gap-3">
                  {canAssume && (
                    <Button onClick={() => setPendingAction('assume')}>Assumir chamado</Button>
                  )}

                  {isAdmin && (
                    <div className="flex flex-col gap-2">
                      <Select
                        id="assign-technician"
                        label="Atribuir técnico"
                        value={selectedTechnicianId}
                        onChange={(e) => setSelectedTechnicianId(e.target.value)}
                      >
                        <option value="">Selecione um técnico…</option>
                        {technicians.map((technician) => (
                          <option key={String(technician.id)} value={String(technician.id)}>
                            {technician.name}
                            {technician.availability ? ` · ${technician.availability}` : ''}
                          </option>
                        ))}
                      </Select>
                      <Button variant="secondary" disabled={!selectedTechnicianId} onClick={() => setPendingAction('assign')}>
                        Atribuir técnico
                      </Button>
                    </div>
                  )}

                  {canManageStatus && ticket.status === 'open' && (
                    <Button onClick={() => setPendingAction('start')}>Iniciar atendimento</Button>
                  )}
                  {canManageStatus && ticket.status === 'in_progress' && (
                    <Button variant="danger" onClick={() => setPendingAction('close')}>
                      Encerrar chamado
                    </Button>
                  )}
                  {user.role === 'technician' && !isOwnerTechnician && ticket.status === 'open' && (
                    <p className="text-sm text-creme/70">Assuma o chamado para poder iniciar o atendimento.</p>
                  )}
                </div>
              )}
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
