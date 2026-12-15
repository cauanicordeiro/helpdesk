import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { AppError } from "../lib/errors";
import { toTicket, ticketInclude } from "../lib/serializers";
import { ALLOWED_TRANSITIONS, type Role, type TicketStatus } from "../lib/constants";

interface AuthUser {
  id: string;
  role: Role;
}

function sumPrices(services: { price: Prisma.Decimal }[]): Prisma.Decimal {
  return services.reduce(
    (acc, s) => acc.plus(new Prisma.Decimal(s.price.toString())),
    new Prisma.Decimal(0),
  );
}

// Quem pode ver o chamado:
// - admin: todos
// - customer: só os dele
// - technician: os atribuídos a ele + os abertos sem técnico (fila)
function canViewTicket(
  ticket: { customerId: string; technicianId: string | null; status: string },
  user: AuthUser,
): boolean {
  if (user.role === "admin") return true;
  if (user.role === "customer") return ticket.customerId === user.id;
  return ticket.technicianId === user.id || (ticket.status === "open" && ticket.technicianId === null);
}

async function findTicketOr404(id: string) {
  const ticket = await prisma.ticket.findUnique({ where: { id } });
  if (!ticket) {
    throw new AppError("Chamado não encontrado", 404);
  }
  return ticket;
}

async function getTicketFormatted(id: string) {
  const ticket = await prisma.ticket.findUniqueOrThrow({
    where: { id },
    include: ticketInclude,
  });
  return { ticket: toTicket(ticket) };
}

interface CreateTicketInput {
  title: string;
  description: string;
  serviceIds: string[];
}

export async function createTicket(data: CreateTicketInput, user: AuthUser) {
  if (user.role !== "customer") {
    throw new AppError("Apenas clientes podem abrir chamados", 403);
  }

  const uniqueIds = [...new Set(data.serviceIds)];
  if (uniqueIds.length !== data.serviceIds.length) {
    throw new AppError("Serviços duplicados no chamado", 400);
  }

  const services = await prisma.service.findMany({ where: { id: { in: uniqueIds } } });
  if (services.length !== uniqueIds.length) {
    throw new AppError("Serviço não encontrado", 400);
  }

  const ticket = await prisma.ticket.create({
    data: {
      title: data.title,
      description: data.description,
      status: "open",
      total: sumPrices(services),
      customerId: user.id,
      services: { create: uniqueIds.map((serviceId) => ({ serviceId })) },
    },
    include: ticketInclude,
  });

  return { ticket: toTicket(ticket) };
}

export async function listTickets(query: { status?: TicketStatus }, user: AuthUser) {
  const where: Prisma.TicketWhereInput = {};

  if (user.role === "customer") {
    where.customerId = user.id;
  } else if (user.role === "technician") {
    where.OR = [
      { technicianId: user.id },
      { status: "open", technicianId: null },
    ];
  }

  if (query.status) {
    where.status = query.status;
  }

  const tickets = await prisma.ticket.findMany({
    where,
    include: ticketInclude,
    orderBy: { createdAt: "desc" },
  });

  return { tickets: tickets.map(toTicket) };
}

export async function getTicket(id: string, user: AuthUser) {
  const ticket = await findTicketOr404(id);
  if (!canViewTicket(ticket, user)) {
    throw new AppError("Você não tem acesso a este chamado", 403);
  }
  return getTicketFormatted(id);
}

export async function updateTicketStatus(id: string, newStatus: TicketStatus, user: AuthUser) {
  const ticket = await findTicketOr404(id);

  // Só o admin ou o técnico atribuído mudam o status.
  const isAssignedTechnician = user.role === "technician" && ticket.technicianId === user.id;
  if (user.role !== "admin" && !isAssignedTechnician) {
    throw new AppError("Apenas o técnico responsável ou o admin podem mudar o status", 403);
  }

  const allowed = ALLOWED_TRANSITIONS[ticket.status as TicketStatus] ?? [];
  if (!allowed.includes(newStatus)) {
    throw new AppError(
      `Transição de status inválida: ${ticket.status} → ${newStatus}`,
      400,
    );
  }

  await prisma.ticket.update({ where: { id }, data: { status: newStatus } });
  return getTicketFormatted(id);
}

export async function assignTicket(id: string, technicianId: string, user: AuthUser) {
  const ticket = await findTicketOr404(id);

  if (user.role === "customer") {
    throw new AppError("Clientes não podem atribuir técnicos", 403);
  }

  // Técnico só assume para si; admin atribui qualquer técnico.
  if (user.role === "technician" && technicianId !== user.id) {
    throw new AppError("Técnicos só podem assumir chamados para si", 403);
  }

  // Técnico não toma chamado já atribuído a outro técnico (admin pode reatribuir).
  if (
    user.role === "technician" &&
    ticket.technicianId !== null &&
    ticket.technicianId !== user.id
  ) {
    throw new AppError("Chamado já atribuído a outro técnico", 403);
  }

  if (ticket.status === "closed") {
    throw new AppError("Chamado encerrado não pode ser atribuído", 400);
  }

  const technician = await prisma.user.findUnique({ where: { id: technicianId } });
  if (!technician || technician.role !== "technician") {
    throw new AppError("Técnico não encontrado", 400);
  }

  await prisma.ticket.update({ where: { id }, data: { technicianId } });
  return getTicketFormatted(id);
}

export async function addTicketService(id: string, serviceId: string, user: AuthUser) {
  const ticket = await findTicketOr404(id);

  const isOwner = user.role === "customer" && ticket.customerId === user.id;
  if (user.role !== "admin" && !isOwner) {
    throw new AppError("Apenas o cliente dono do chamado ou o admin podem adicionar serviços", 403);
  }

  if (ticket.status === "closed") {
    throw new AppError("Chamado encerrado não aceita novos serviços", 400);
  }

  const service = await prisma.service.findUnique({ where: { id: serviceId } });
  if (!service) {
    throw new AppError("Serviço não encontrado", 404);
  }

  const alreadyAdded = await prisma.ticketService.findUnique({
    where: { ticketId_serviceId: { ticketId: id, serviceId } },
  });
  if (alreadyAdded) {
    throw new AppError("Serviço já adicionado a este chamado", 400);
  }

  // Adiciona o serviço e recalcula o total na mesma transação.
  await prisma.$transaction(async (tx) => {
    await tx.ticketService.create({ data: { ticketId: id, serviceId } });
    const items = await tx.ticketService.findMany({
      where: { ticketId: id },
      include: { service: { select: { price: true } } },
    });
    const total = sumPrices(items.map((item) => item.service));
    await tx.ticket.update({ where: { id }, data: { total } });
  });

  return getTicketFormatted(id);
}
