import { Prisma } from "@prisma/client";

// Serializadores: garantem o formato exato do contrato (CONTRATO-API.md).
// Preços e totais saem sempre como string decimal com 2 casas ("150.00").

export function money(value: Prisma.Decimal | string | number): string {
  return new Prisma.Decimal(value.toString()).toFixed(2);
}

interface UserRecord {
  id: string;
  name: string;
  email: string;
  role: string;
  avatarUrl: string | null;
  availability: string | null;
  createdAt: Date;
}

export function toPublicUser(user: UserRecord) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    avatarUrl: user.avatarUrl,
    availability: user.availability,
    createdAt: user.createdAt,
  };
}

interface ServiceRecord {
  id: string;
  name: string;
  price: Prisma.Decimal;
  createdAt: Date;
}

export function toService(service: ServiceRecord) {
  return {
    id: service.id,
    name: service.name,
    price: money(service.price),
    createdAt: service.createdAt,
  };
}

interface TicketRecord {
  id: string;
  title: string;
  description: string;
  status: string;
  total: Prisma.Decimal;
  createdAt: Date;
  updatedAt: Date;
  customer: { id: string; name: string; avatarUrl: string | null };
  technician: { id: string; name: string; avatarUrl: string | null } | null;
  services: { service: { id: string; name: string; price: Prisma.Decimal } }[];
}

export function toTicket(ticket: TicketRecord) {
  return {
    id: ticket.id,
    title: ticket.title,
    description: ticket.description,
    status: ticket.status,
    total: money(ticket.total),
    customer: ticket.customer,
    technician: ticket.technician,
    services: ticket.services.map(({ service }) => ({
      id: service.id,
      name: service.name,
      price: money(service.price),
    })),
    createdAt: ticket.createdAt,
    updatedAt: ticket.updatedAt,
  };
}

// Include padrão para carregar um chamado já no formato do serializer.
export const ticketInclude = {
  customer: { select: { id: true, name: true, avatarUrl: true } },
  technician: { select: { id: true, name: true, avatarUrl: true } },
  services: {
    include: { service: { select: { id: true, name: true, price: true } } },
    orderBy: { createdAt: "asc" as const },
  },
};
