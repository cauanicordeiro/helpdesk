import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { AppError } from "../lib/errors";
import { toService } from "../lib/serializers";

export async function listServices() {
  const services = await prisma.service.findMany({ orderBy: { name: "asc" } });
  return { services: services.map(toService) };
}

interface CreateServiceInput {
  name: string;
  price: Prisma.Decimal;
}

export async function createService(data: CreateServiceInput) {
  const service = await prisma.service.create({ data });
  return { service: toService(service) };
}

interface UpdateServiceInput {
  name?: string;
  price?: Prisma.Decimal;
}

export async function updateService(id: string, data: UpdateServiceInput) {
  const existing = await prisma.service.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError("Serviço não encontrado", 404);
  }

  const service = await prisma.service.update({ where: { id }, data });
  return { service: toService(service) };
}

export async function deleteService(id: string) {
  const existing = await prisma.service.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError("Serviço não encontrado", 404);
  }

  // Não apaga serviço que já está em chamado: quebraria o histórico e o total.
  const inUse = await prisma.ticketService.count({ where: { serviceId: id } });
  if (inUse > 0) {
    throw new AppError("Serviço em uso em chamados não pode ser excluído", 409);
  }

  await prisma.service.delete({ where: { id } });
}
