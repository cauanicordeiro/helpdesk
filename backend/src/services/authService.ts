import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { env } from "../env";
import { prisma } from "../lib/prisma";
import { AppError } from "../lib/errors";
import { toPublicUser } from "../lib/serializers";
import type { Role } from "../lib/constants";

function signToken(userId: string, role: Role) {
  return jwt.sign({ role }, env.JWT_SECRET, { subject: userId, expiresIn: "7d" });
}

interface CreateCustomerInput {
  name: string;
  email: string;
  password: string;
}

// Cadastro público: sempre cria um cliente. Técnicos são criados pelo
// admin (POST /technicians) e o admin nasce no seed.
export async function createCustomer({ name, email, password }: CreateCustomerInput) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new AppError("E-mail já cadastrado", 409);
  }

  const passwordHash = await bcrypt.hash(password, 8);

  const user = await prisma.user.create({
    data: { name, email, passwordHash, role: "customer" },
  });

  return { user: toPublicUser(user), token: signToken(user.id, "customer") };
}

interface AuthenticateInput {
  email: string;
  password: string;
}

export async function authenticate({ email, password }: AuthenticateInput) {
  const user = await prisma.user.findUnique({ where: { email } });

  // Mensagem genérica de propósito: não revela se o e-mail existe.
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new AppError("E-mail ou senha inválidos", 401);
  }

  return { user: toPublicUser(user), token: signToken(user.id, user.role as Role) };
}
