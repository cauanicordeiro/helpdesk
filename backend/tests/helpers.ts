import bcrypt from "bcryptjs";
import request from "supertest";
import { Prisma } from "@prisma/client";
import { app } from "../src/app";
import { prisma } from "../src/lib/prisma";

export async function resetDatabase() {
  await prisma.ticketService.deleteMany();
  await prisma.ticket.deleteMany();
  await prisma.service.deleteMany();
  await prisma.user.deleteMany();
}

export interface TestUser {
  id: string;
  email: string;
  token: string;
}

// Cria o usuário direto no banco (admin/técnico não nascem pela rota pública)
// e faz login pela API para obter um token de verdade.
export async function createUserAndLogin(
  overrides: { name?: string; email?: string; password?: string; role?: string; availability?: string } = {},
): Promise<TestUser> {
  const email = overrides.email ?? `user-${Math.random().toString(36).slice(2, 8)}@helpdesk.dev`;
  const password = overrides.password ?? "123456";
  const passwordHash = await bcrypt.hash(password, 8);

  const user = await prisma.user.create({
    data: {
      name: overrides.name ?? "Usuário Teste",
      email,
      passwordHash,
      role: overrides.role ?? "customer",
      availability: overrides.availability ?? null,
    },
  });

  const session = await request(app).post("/sessions").send({ email, password });

  return { id: user.id, email, token: session.body.token };
}

export async function createService(name: string, price: string) {
  return prisma.service.create({ data: { name, price: new Prisma.Decimal(price) } });
}

// Fixtures base: 1 admin, 2 técnicos, 2 clientes e 3 serviços.
export async function seedFixtures() {
  const admin = await createUserAndLogin({ name: "Admin", email: "admin@test.dev", role: "admin" });
  const tech1 = await createUserAndLogin({
    name: "Técnico Um",
    email: "tech1@test.dev",
    role: "technician",
    availability: "Seg–Sex 08h–12h",
  });
  const tech2 = await createUserAndLogin({
    name: "Técnico Dois",
    email: "tech2@test.dev",
    role: "technician",
    availability: "Seg–Sex 13h–18h",
  });
  const customer1 = await createUserAndLogin({ name: "Cliente Um", email: "cliente1@test.dev" });
  const customer2 = await createUserAndLogin({ name: "Cliente Dois", email: "cliente2@test.dev" });

  const formatacao = await createService("Formatação e instalação", "150.00");
  const virus = await createService("Remoção de vírus", "120.00");
  const ssd = await createService("Upgrade de SSD", "250.00");

  return { admin, tech1, tech2, customer1, customer2, services: { formatacao, virus, ssd } };
}

// Abre um chamado pela API como o cliente informado.
export async function createTicketAs(
  customer: TestUser,
  serviceIds: string[],
  overrides: { title?: string; description?: string } = {},
) {
  const response = await request(app)
    .post("/tickets")
    .set("Authorization", `Bearer ${customer.token}`)
    .send({
      title: overrides.title ?? "Notebook não liga",
      description: overrides.description ?? "Parou de ligar do nada.",
      serviceIds,
    });
  return response;
}
