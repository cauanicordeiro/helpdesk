import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert } from '../components/Alert';
import { Button, ButtonLink } from '../components/Button';
import { EmptyState } from '../components/EmptyState';
import { PageSpinner } from '../components/Spinner';
import { TicketCard } from '../components/TicketCard';
import { useAuth } from '../contexts/AuthContext';
import { fetchTickets, getErrorMessage } from '../lib/api';
import { getFirstName } from '../lib/format';
import { STATUS_LABELS, type Ticket, type TicketStatus } from '../lib/types';

const STATUS_ORDER: TicketStatus[] = ['open', 'in_progress', 'closed'];

const STATUS_CARD_STYLES: Record<TicketStatus, string> = {
  open: 'border-amarelo/60 hover:border-amarelo',
  in_progress: 'border-verde-suave/60 hover:border-verde-suave',
  closed: 'border-borda hover:border-creme/40',
};

const STATUS_SYMBOLS: Record<TicketStatus, string> = {
  open: '●',
  in_progress: '◐',
  closed: '✓',
};

export function Dashboard() {
  const { user } = useAuth();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchTickets();
      setTickets([...data].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
    } catch (err) {
      setError(getErrorMessage(err, 'Não foi possível carregar os chamados.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (!user) return null;

  const counts: Record<TicketStatus, number> = {
    open: tickets.filter((t) => t.status === 'open').length,
    in_progress: tickets.filter((t) => t.status === 'in_progress').length,
    closed: tickets.filter((t) => t.status === 'closed').length,
  };
  const recent = tickets.slice(0, 5);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-black text-creme">Olá, {getFirstName(user.name)} ✦</h1>
          <p className="mt-1 text-creme/75">
            {user.role === 'customer' && 'Acompanhe seus chamados ou abra um novo pedido de suporte.'}
            {user.role === 'technician' && 'Veja os chamados aguardando atendimento e os que estão com você.'}
            {user.role === 'admin' && 'Visão geral de todos os chamados da operação.'}
          </p>
        </div>
        {user.role === 'customer' && <ButtonLink to="/chamados/novo">Novo chamado</ButtonLink>}
      </div>

      {loading ? (
        <PageSpinner label="Carregando chamados…" />
      ) : error ? (
        <div className="flex flex-col gap-3">
          <Alert type="error" message={error} />
          <div>
            <Button variant="secondary" onClick={() => void load()}>
              Tentar novamente
            </Button>
          </div>
        </div>
      ) : (
        <>
          <section aria-label="Contagem de chamados por status">
            <div className="grid gap-3 sm:grid-cols-3">
              {STATUS_ORDER.map((status) => (
                <Link
                  key={status}
                  to={`/chamados?status=${status}`}
                  className={`rounded-2xl border-2 bg-superficie p-5 shadow-suave transition motion-safe:hover:-translate-y-0.5 ${STATUS_CARD_STYLES[status]}`}
                  aria-label={`${counts[status]} chamados com status ${STATUS_LABELS[status]}. Ver lista filtrada.`}
                >
                  <p className="flex items-center gap-2 font-bold text-creme/80">
                    <span aria-hidden="true">{STATUS_SYMBOLS[status]}</span>
                    {STATUS_LABELS[status]}
                  </p>
                  <p className="mt-2 text-4xl font-black text-creme">{counts[status]}</p>
                  <p className="mt-1 text-sm font-bold text-verde-suave">Ver chamados →</p>
                </Link>
              ))}
            </div>
          </section>

          <section aria-label="Chamados recentes" className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-2xl font-extrabold text-creme">Chamados recentes</h2>
              <Link to="/chamados" className="inline-flex min-h-[44px] items-center font-bold text-verde-suave underline underline-offset-2 hover:text-amarelo">
                Ver todos
              </Link>
            </div>
            {recent.length === 0 ? (
              <EmptyState
                title="Nenhum chamado por aqui"
                description={
                  user.role === 'customer'
                    ? 'Você ainda não abriu nenhum chamado. Que tal abrir o primeiro?'
                    : 'Ainda não há chamados para mostrar.'
                }
                action={user.role === 'customer' ? <ButtonLink to="/chamados/novo">Abrir chamado</ButtonLink> : undefined}
              />
            ) : (
              <ul className="flex flex-col gap-3">
                {recent.map((ticket) => (
                  <li key={String(ticket.id)}>
                    <TicketCard ticket={ticket} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
