import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Alert } from '../components/Alert';
import { Button, ButtonLink } from '../components/Button';
import { EmptyState } from '../components/EmptyState';
import { PageSpinner } from '../components/Spinner';
import { TicketCard } from '../components/TicketCard';
import { useAuth } from '../contexts/AuthContext';
import { fetchTickets, getErrorMessage } from '../lib/api';
import { STATUS_LABELS, type Ticket, type TicketStatus } from '../lib/types';

type StatusFilter = TicketStatus | 'all';

const FILTERS: Array<{ value: StatusFilter; label: string }> = [
  { value: 'all', label: 'Todos' },
  { value: 'open', label: STATUS_LABELS.open },
  { value: 'in_progress', label: STATUS_LABELS.in_progress },
  { value: 'closed', label: STATUS_LABELS.closed },
];

function isTicketStatus(value: string | null): value is TicketStatus {
  return value === 'open' || value === 'in_progress' || value === 'closed';
}

export function Tickets() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const statusParam = searchParams.get('status');
  const filter: StatusFilter = isTicketStatus(statusParam) ? statusParam : 'all';

  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchTickets(filter === 'all' ? undefined : filter);
      setTickets([...data].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
    } catch (err) {
      setError(getErrorMessage(err, 'Não foi possível carregar os chamados.'));
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    void load();
  }, [load]);

  function handleFilterChange(next: StatusFilter) {
    if (next === 'all') setSearchParams({});
    else setSearchParams({ status: next });
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-black text-creme">Chamados</h1>
          <p className="mt-1 text-creme/75">
            {user?.role === 'customer' && 'Seus pedidos de suporte.'}
            {user?.role === 'technician' && 'Chamados atribuídos a você e abertos aguardando técnico.'}
            {user?.role === 'admin' && 'Todos os chamados da operação.'}
          </p>
        </div>
        {user?.role === 'customer' && <ButtonLink to="/chamados/novo">Novo chamado</ButtonLink>}
      </div>

      <div role="group" aria-label="Filtrar chamados por status" className="flex flex-wrap gap-2">
        {FILTERS.map((item) => {
          const active = filter === item.value;
          return (
            <button
              key={item.value}
              type="button"
              aria-pressed={active}
              onClick={() => handleFilterChange(item.value)}
              className={`min-h-[44px] rounded-full px-4 py-2 font-bold transition ${
                active
                  ? 'bg-amarelo text-fundo'
                  : 'border border-borda bg-superficie text-creme/85 hover:border-verde-suave hover:text-verde-suave'
              }`}
            >
              {item.label}
            </button>
          );
        })}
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
      ) : tickets.length === 0 ? (
        <EmptyState
          title={filter === 'all' ? 'Nenhum chamado encontrado' : `Nenhum chamado ${STATUS_LABELS[filter].toLowerCase()}`}
          description={
            filter === 'all'
              ? user?.role === 'customer'
                ? 'Você ainda não abriu chamados. Abra o primeiro quando precisar de ajuda.'
                : 'Quando novos chamados chegarem, eles aparecem aqui.'
              : 'Nenhum chamado com esse status no momento. Tente outro filtro.'
          }
          action={
            user?.role === 'customer' && filter === 'all' ? (
              <ButtonLink to="/chamados/novo">Abrir chamado</ButtonLink>
            ) : filter !== 'all' ? (
              <Button variant="secondary" onClick={() => handleFilterChange('all')}>
                Ver todos
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <p className="text-creme/70" role="status">
            {tickets.length} {tickets.length === 1 ? 'chamado encontrado' : 'chamados encontrados'}
            {filter !== 'all' ? ` com status ${STATUS_LABELS[filter]}` : ''}.
          </p>
          <ul className="flex flex-col gap-3">
            {tickets.map((ticket) => (
              <li key={String(ticket.id)}>
                <TicketCard ticket={ticket} />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
