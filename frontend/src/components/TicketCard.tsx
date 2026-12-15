import { Link } from 'react-router-dom';
import { formatCurrency, formatDate } from '../lib/format';
import type { Ticket } from '../lib/types';
import { Avatar } from './Avatar';
import { StatusBadge } from './StatusBadge';

export function TicketCard({ ticket }: { ticket: Ticket }) {
  return (
    <Link
      to={`/chamados/${ticket.id}`}
      className="block rounded-2xl border border-borda bg-superficie p-4 shadow-suave transition motion-safe:hover:-translate-y-0.5 hover:border-verde-suave/60 sm:p-5"
      aria-label={`Chamado ${ticket.title}, status ${ticket.status === 'open' ? 'aberto' : ticket.status === 'in_progress' ? 'em atendimento' : 'encerrado'}, total ${formatCurrency(ticket.total)}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="min-w-0 flex-1 text-lg font-extrabold text-creme">{ticket.title}</h3>
        <StatusBadge status={ticket.status} />
      </div>

      <p className="mt-1 line-clamp-2 text-creme/75">{ticket.description}</p>

      <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
        <div>
          <dt className="font-bold uppercase tracking-wide text-creme/60">Cliente</dt>
          <dd className="mt-1 flex items-center gap-2 text-creme">
            <Avatar name={ticket.customer.name} avatarUrl={ticket.customer.avatarUrl} size="sm" />
            <span className="min-w-0 truncate">{ticket.customer.name}</span>
          </dd>
        </div>
        <div>
          <dt className="font-bold uppercase tracking-wide text-creme/60">Técnico</dt>
          <dd className="mt-1 flex items-center gap-2 text-creme">
            {ticket.technician ? (
              <>
                <Avatar name={ticket.technician.name} avatarUrl={ticket.technician.avatarUrl} size="sm" />
                <span className="min-w-0 truncate">{ticket.technician.name}</span>
              </>
            ) : (
              <span className="text-creme/70">Sem técnico</span>
            )}
          </dd>
        </div>
        <div>
          <dt className="font-bold uppercase tracking-wide text-creme/60">Total · {formatDate(ticket.createdAt)}</dt>
          <dd className="mt-1 text-lg font-extrabold text-amarelo">{formatCurrency(ticket.total)}</dd>
        </div>
      </dl>
    </Link>
  );
}
