export type Role = 'admin' | 'technician' | 'customer';

export type TicketStatus = 'open' | 'in_progress' | 'closed';

/** IDs podem vir como string (uuid) ou número, dependendo do backend. */
export type Id = string | number;

export interface User {
  id: Id;
  name: string;
  email: string;
  role: Role;
  avatarUrl: string | null;
  availability: string | null;
  createdAt: string;
}

export interface Service {
  id: Id;
  name: string;
  /** Preço como string decimal, ex.: "150.00" */
  price: string;
  createdAt: string;
}

export interface TicketPerson {
  id: Id;
  name: string;
  avatarUrl: string | null;
}

export interface TicketService {
  id: Id;
  name: string;
  price: string;
}

export interface Ticket {
  id: Id;
  title: string;
  description: string;
  status: TicketStatus;
  /** Total como string decimal, ex.: "350.00" */
  total: string;
  customer: TicketPerson;
  technician: TicketPerson | null;
  services: TicketService[];
  createdAt: string;
  updatedAt: string;
}

export const ROLE_LABELS: Record<Role, string> = {
  admin: 'Administrador',
  technician: 'Técnico',
  customer: 'Cliente',
};

export const STATUS_LABELS: Record<TicketStatus, string> = {
  open: 'Aberto',
  in_progress: 'Em atendimento',
  closed: 'Encerrado',
};
