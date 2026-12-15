import bcrypt from "bcryptjs";
import { prisma } from "../lib/prisma";
import { AppError } from "../lib/errors";
import { toPublicUser } from "../lib/serializers";

export async function listTechnicians() {
  const technicians = await prisma.user.findMany({
    where: { role: "technician" },
    orderBy: { name: "asc" },
  });
  return { technicians: technicians.map(toPublicUser) };
}

interface CreateTechnicianInput {
  name: string;
  email: string;
  password: string;
  availability: string;
}

export async function createTechnician({ name, email, password, availability }: CreateTechnicianInput) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new AppError("E-mail já cadastrado", 409);
  }

  const passwordHash = await bcrypt.hash(password, 8);

  const technician = await prisma.user.create({
    data: { name, email, passwordHash, role: "technician", availability },
  });

  return { technician: toPublicUser(technician) };
}

interface UpdateTechnicianInput {
  name?: string;
  availability?: string;
}

export async function updateTechnician(id: string, data: UpdateTechnicianInput) {
  const technician = await prisma.user.findUnique({ where: { id } });
  if (!technician || technician.role !== "technician") {
    throw new AppError("Técnico não encontrado", 404);
  }

  const updated = await prisma.user.update({ where: { id }, data });
  return { technician: toPublicUser(updated) };
}
