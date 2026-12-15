import { STATUS_LABELS, type TicketStatus } from '../lib/types';

const statusStyles: Record<TicketStatus, string> = {
  open: 'bg-amarelo text-fundo',
  in_progress: 'bg-verde-suave text-fundo',
  closed: 'bg-borda text-creme',
};

const statusSymbols: Record<TicketStatus, string> = {
  open: '●',
  in_progress: '◐',
  closed: '✓',
};

/** Cor nunca é o único sinal: símbolo + rótulo em PT-BR sempre acompanham. */
export function StatusBadge({ status }: { status: TicketStatus }) {
  return (
    <span
      className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-full px-3 py-1 text-sm font-extrabold ${statusStyles[status]}`}
    >
      <span aria-hidden="true">{statusSymbols[status]}</span>
      {STATUS_LABELS[status]}
    </span>
  );
}
