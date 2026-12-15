export const ROLES = ["admin", "technician", "customer"] as const;
export type Role = (typeof ROLES)[number];

export const TICKET_STATUSES = ["open", "in_progress", "closed"] as const;
export type TicketStatus = (typeof TICKET_STATUSES)[number];

// Transições de status permitidas. Qualquer outra combinação → 400.
export const ALLOWED_TRANSITIONS: Record<TicketStatus, TicketStatus[]> = {
  open: ["in_progress"],
  in_progress: ["closed"],
  closed: [],
};
