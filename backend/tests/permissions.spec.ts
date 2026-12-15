import request from "supertest";
import { app } from "../src/app";
import { prisma } from "../src/lib/prisma";
import { createTicketAs, resetDatabase, seedFixtures } from "./helpers";

describe("permissões por perfil", () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("cliente não cria serviço (403)", async () => {
    const { customer1 } = await seedFixtures();
    const response = await request(app)
      .post("/services")
      .set("Authorization", `Bearer ${customer1.token}`)
      .send({ name: "Serviço pirata", price: 10 });

    expect(response.status).toBe(403);
  });

  it("técnico não cria serviço nem técnico (403)", async () => {
    const { tech1 } = await seedFixtures();

    const service = await request(app)
      .post("/services")
      .set("Authorization", `Bearer ${tech1.token}`)
      .send({ name: "Serviço pirata", price: 10 });
    expect(service.status).toBe(403);

    const technician = await request(app)
      .post("/technicians")
      .set("Authorization", `Bearer ${tech1.token}`)
      .send({ name: "Clone", email: "clone@test.dev", password: "123456", availability: "sempre" });
    expect(technician.status).toBe(403);
  });

  it("admin cria, edita e exclui serviço livre", async () => {
    const { admin } = await seedFixtures();

    const created = await request(app)
      .post("/services")
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ name: "Limpeza interna", price: "99.9" });
    expect(created.status).toBe(201);
    expect(created.body.service.price).toBe("99.90");

    const updated = await request(app)
      .put(`/services/${created.body.service.id}`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ price: 110 });
    expect(updated.status).toBe(200);
    expect(updated.body.service.price).toBe("110.00");

    const deleted = await request(app)
      .delete(`/services/${created.body.service.id}`)
      .set("Authorization", `Bearer ${admin.token}`);
    expect(deleted.status).toBe(204);
  });

  it("excluir serviço em uso em chamado retorna 409", async () => {
    const { admin, customer1, services } = await seedFixtures();
    await createTicketAs(customer1, [services.formatacao.id]);

    const response = await request(app)
      .delete(`/services/${services.formatacao.id}`)
      .set("Authorization", `Bearer ${admin.token}`);

    expect(response.status).toBe(409);
  });

  it("cliente vê só os próprios chamados; admin vê todos", async () => {
    const { admin, customer1, customer2, services } = await seedFixtures();
    await createTicketAs(customer1, [services.virus.id]);
    await createTicketAs(customer2, [services.ssd.id], { title: "Quero SSD novo" });

    const mine = await request(app).get("/tickets").set("Authorization", `Bearer ${customer1.token}`);
    expect(mine.status).toBe(200);
    expect(mine.body.tickets).toHaveLength(1);
    expect(mine.body.tickets[0].customer.id).toBe(customer1.id);

    const all = await request(app).get("/tickets").set("Authorization", `Bearer ${admin.token}`);
    expect(all.body.tickets).toHaveLength(2);
  });

  it("técnico vê a fila (open sem técnico) e os dele, mas não o chamado em atendimento de outro técnico", async () => {
    const { tech1, tech2, customer1, customer2, services } = await seedFixtures();

    const naFila = await createTicketAs(customer1, [services.virus.id]);
    const doTech1 = await createTicketAs(customer2, [services.ssd.id], { title: "SSD lento" });

    // tech1 assume o segundo chamado e começa o atendimento.
    await request(app)
      .patch(`/tickets/${doTech1.body.ticket.id}/assign`)
      .set("Authorization", `Bearer ${tech1.token}`)
      .send({ technicianId: tech1.id });
    await request(app)
      .patch(`/tickets/${doTech1.body.ticket.id}/status`)
      .set("Authorization", `Bearer ${tech1.token}`)
      .send({ status: "in_progress" });

    const listTech2 = await request(app).get("/tickets").set("Authorization", `Bearer ${tech2.token}`);
    const idsTech2 = listTech2.body.tickets.map((t: { id: string }) => t.id);
    expect(idsTech2).toContain(naFila.body.ticket.id);
    expect(idsTech2).not.toContain(doTech1.body.ticket.id);

    const listTech1 = await request(app).get("/tickets").set("Authorization", `Bearer ${tech1.token}`);
    const idsTech1 = listTech1.body.tickets.map((t: { id: string }) => t.id);
    expect(idsTech1).toContain(naFila.body.ticket.id);
    expect(idsTech1).toContain(doTech1.body.ticket.id);
  });

  it("técnico não acessa chamado fora da fila nem de outro técnico (403)", async () => {
    const { tech1, tech2, customer1, services } = await seedFixtures();
    const ticket = await createTicketAs(customer1, [services.virus.id]);

    await request(app)
      .patch(`/tickets/${ticket.body.ticket.id}/assign`)
      .set("Authorization", `Bearer ${tech1.token}`)
      .send({ technicianId: tech1.id });
    await request(app)
      .patch(`/tickets/${ticket.body.ticket.id}/status`)
      .set("Authorization", `Bearer ${tech1.token}`)
      .send({ status: "in_progress" });

    const response = await request(app)
      .get(`/tickets/${ticket.body.ticket.id}`)
      .set("Authorization", `Bearer ${tech2.token}`);
    expect(response.status).toBe(403);
  });

  it("cliente não acessa chamado de outro cliente (403)", async () => {
    const { customer1, customer2, services } = await seedFixtures();
    const ticket = await createTicketAs(customer1, [services.virus.id]);

    const response = await request(app)
      .get(`/tickets/${ticket.body.ticket.id}`)
      .set("Authorization", `Bearer ${customer2.token}`);
    expect(response.status).toBe(403);
  });

  it("filtro ?status= funciona junto com o recorte por perfil", async () => {
    const { customer1, services } = await seedFixtures();
    await createTicketAs(customer1, [services.virus.id]);
    await createTicketAs(customer1, [services.ssd.id], { title: "Outro chamado" });

    const open = await request(app)
      .get("/tickets?status=open")
      .set("Authorization", `Bearer ${customer1.token}`);
    expect(open.body.tickets).toHaveLength(2);

    const closed = await request(app)
      .get("/tickets?status=closed")
      .set("Authorization", `Bearer ${customer1.token}`);
    expect(closed.body.tickets).toHaveLength(0);
  });

  it("técnico e admin não abrem chamados (403)", async () => {
    const { admin, tech1, services } = await seedFixtures();

    for (const user of [admin, tech1]) {
      const response = await request(app)
        .post("/tickets")
        .set("Authorization", `Bearer ${user.token}`)
        .send({ title: "Chamado indevido", description: "x", serviceIds: [services.virus.id] });
      expect(response.status).toBe(403);
    }
  });
});
