import request from "supertest";
import { app } from "../src/app";
import { prisma } from "../src/lib/prisma";
import { createTicketAs, resetDatabase, seedFixtures } from "./helpers";

describe("chamados: criação, total, transições e atribuição", () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("cliente abre chamado com 2 serviços e o total é calculado no servidor", async () => {
    const { customer1, services } = await seedFixtures();

    const response = await createTicketAs(customer1, [services.formatacao.id, services.virus.id]);

    expect(response.status).toBe(201);
    expect(response.body.ticket).toMatchObject({
      title: "Notebook não liga",
      status: "open",
      total: "270.00",
      technician: null,
    });
    expect(response.body.ticket.customer).toMatchObject({ id: customer1.id, name: "Cliente Um" });
    expect(response.body.ticket.services).toHaveLength(2);
    expect(response.body.ticket.services[0].price).toMatch(/^\d+\.\d{2}$/);
  });

  it("rejeita chamado sem serviços (400) e com serviço inexistente (400)", async () => {
    const { customer1, services } = await seedFixtures();

    const empty = await createTicketAs(customer1, []);
    expect(empty.status).toBe(400);

    const ghost = await createTicketAs(customer1, ["00000000-0000-4000-8000-000000000000"]);
    expect(ghost.status).toBe(400);

    const duplicated = await createTicketAs(customer1, [services.virus.id, services.virus.id]);
    expect(duplicated.status).toBe(400);
  });

  it("fluxo feliz: técnico assume, inicia, cliente adiciona serviço e técnico encerra", async () => {
    const { tech1, customer1, services } = await seedFixtures();
    const created = await createTicketAs(customer1, [services.formatacao.id, services.virus.id]);
    const ticketId = created.body.ticket.id;

    const assigned = await request(app)
      .patch(`/tickets/${ticketId}/assign`)
      .set("Authorization", `Bearer ${tech1.token}`)
      .send({ technicianId: tech1.id });
    expect(assigned.status).toBe(200);
    expect(assigned.body.ticket.technician.id).toBe(tech1.id);
    expect(assigned.body.ticket.status).toBe("open"); // assign não muda status

    const started = await request(app)
      .patch(`/tickets/${ticketId}/status`)
      .set("Authorization", `Bearer ${tech1.token}`)
      .send({ status: "in_progress" });
    expect(started.status).toBe(200);
    expect(started.body.ticket.status).toBe("in_progress");

    const withService = await request(app)
      .post(`/tickets/${ticketId}/services`)
      .set("Authorization", `Bearer ${customer1.token}`)
      .send({ serviceId: services.ssd.id });
    expect(withService.status).toBe(200);
    expect(withService.body.ticket.total).toBe("520.00"); // 150 + 120 + 250
    expect(withService.body.ticket.services).toHaveLength(3);

    const closed = await request(app)
      .patch(`/tickets/${ticketId}/status`)
      .set("Authorization", `Bearer ${tech1.token}`)
      .send({ status: "closed" });
    expect(closed.status).toBe(200);
    expect(closed.body.ticket.status).toBe("closed");
    expect(closed.body.ticket.total).toBe("520.00");
  });

  it("barra transições inválidas: open→closed direto e closed→open (400)", async () => {
    const { admin, tech1, customer1, services } = await seedFixtures();
    const created = await createTicketAs(customer1, [services.virus.id]);
    const ticketId = created.body.ticket.id;

    const directClose = await request(app)
      .patch(`/tickets/${ticketId}/status`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ status: "closed" });
    expect(directClose.status).toBe(400);

    // Leva até closed pelo caminho válido…
    await request(app)
      .patch(`/tickets/${ticketId}/assign`)
      .set("Authorization", `Bearer ${tech1.token}`)
      .send({ technicianId: tech1.id });
    await request(app)
      .patch(`/tickets/${ticketId}/status`)
      .set("Authorization", `Bearer ${tech1.token}`)
      .send({ status: "in_progress" });
    await request(app)
      .patch(`/tickets/${ticketId}/status`)
      .set("Authorization", `Bearer ${tech1.token}`)
      .send({ status: "closed" });

    // …e tenta reabrir.
    const reopen = await request(app)
      .patch(`/tickets/${ticketId}/status`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ status: "open" });
    expect(reopen.status).toBe(400);
  });

  it("cliente não muda status e técnico não atribuído também não (403)", async () => {
    const { tech1, customer1, services } = await seedFixtures();
    const created = await createTicketAs(customer1, [services.virus.id]);
    const ticketId = created.body.ticket.id;

    const byCustomer = await request(app)
      .patch(`/tickets/${ticketId}/status`)
      .set("Authorization", `Bearer ${customer1.token}`)
      .send({ status: "in_progress" });
    expect(byCustomer.status).toBe(403);

    const byUnassignedTech = await request(app)
      .patch(`/tickets/${ticketId}/status`)
      .set("Authorization", `Bearer ${tech1.token}`)
      .send({ status: "in_progress" });
    expect(byUnassignedTech.status).toBe(403);
  });

  it("técnico assume para si (ok), mas não atribui para outro técnico (403)", async () => {
    const { tech1, tech2, customer1, services } = await seedFixtures();
    const created = await createTicketAs(customer1, [services.virus.id]);
    const ticketId = created.body.ticket.id;

    const forOther = await request(app)
      .patch(`/tickets/${ticketId}/assign`)
      .set("Authorization", `Bearer ${tech1.token}`)
      .send({ technicianId: tech2.id });
    expect(forOther.status).toBe(403);

    const forSelf = await request(app)
      .patch(`/tickets/${ticketId}/assign`)
      .set("Authorization", `Bearer ${tech1.token}`)
      .send({ technicianId: tech1.id });
    expect(forSelf.status).toBe(200);
    expect(forSelf.body.ticket.technician.id).toBe(tech1.id);

    // Outro técnico não rouba o chamado já atribuído.
    const steal = await request(app)
      .patch(`/tickets/${ticketId}/assign`)
      .set("Authorization", `Bearer ${tech2.token}`)
      .send({ technicianId: tech2.id });
    expect(steal.status).toBe(403);
  });

  it("admin atribui qualquer técnico e pode reatribuir", async () => {
    const { admin, tech1, tech2, customer1, services } = await seedFixtures();
    const created = await createTicketAs(customer1, [services.virus.id]);
    const ticketId = created.body.ticket.id;

    const first = await request(app)
      .patch(`/tickets/${ticketId}/assign`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ technicianId: tech1.id });
    expect(first.status).toBe(200);

    const reassigned = await request(app)
      .patch(`/tickets/${ticketId}/assign`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ technicianId: tech2.id });
    expect(reassigned.status).toBe(200);
    expect(reassigned.body.ticket.technician.id).toBe(tech2.id);
  });

  it("assign em chamado encerrado retorna 400", async () => {
    const { admin, tech1, customer1, services } = await seedFixtures();
    const created = await createTicketAs(customer1, [services.virus.id]);
    const ticketId = created.body.ticket.id;

    await request(app)
      .patch(`/tickets/${ticketId}/assign`)
      .set("Authorization", `Bearer ${tech1.token}`)
      .send({ technicianId: tech1.id });
    await request(app)
      .patch(`/tickets/${ticketId}/status`)
      .set("Authorization", `Bearer ${tech1.token}`)
      .send({ status: "in_progress" });
    await request(app)
      .patch(`/tickets/${ticketId}/status`)
      .set("Authorization", `Bearer ${tech1.token}`)
      .send({ status: "closed" });

    const response = await request(app)
      .patch(`/tickets/${ticketId}/assign`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ technicianId: tech1.id });
    expect(response.status).toBe(400);
  });

  it("adicionar serviço: duplicado 400, chamado encerrado 400, outro cliente 403, técnico 403", async () => {
    const { tech1, customer1, customer2, services } = await seedFixtures();
    const created = await createTicketAs(customer1, [services.virus.id]);
    const ticketId = created.body.ticket.id;

    const duplicated = await request(app)
      .post(`/tickets/${ticketId}/services`)
      .set("Authorization", `Bearer ${customer1.token}`)
      .send({ serviceId: services.virus.id });
    expect(duplicated.status).toBe(400);

    const byOtherCustomer = await request(app)
      .post(`/tickets/${ticketId}/services`)
      .set("Authorization", `Bearer ${customer2.token}`)
      .send({ serviceId: services.ssd.id });
    expect(byOtherCustomer.status).toBe(403);

    const byTech = await request(app)
      .post(`/tickets/${ticketId}/services`)
      .set("Authorization", `Bearer ${tech1.token}`)
      .send({ serviceId: services.ssd.id });
    expect(byTech.status).toBe(403);

    // Encerra e tenta adicionar de novo.
    await request(app)
      .patch(`/tickets/${ticketId}/assign`)
      .set("Authorization", `Bearer ${tech1.token}`)
      .send({ technicianId: tech1.id });
    await request(app)
      .patch(`/tickets/${ticketId}/status`)
      .set("Authorization", `Bearer ${tech1.token}`)
      .send({ status: "in_progress" });
    await request(app)
      .patch(`/tickets/${ticketId}/status`)
      .set("Authorization", `Bearer ${tech1.token}`)
      .send({ status: "closed" });

    const onClosed = await request(app)
      .post(`/tickets/${ticketId}/services`)
      .set("Authorization", `Bearer ${customer1.token}`)
      .send({ serviceId: services.ssd.id });
    expect(onClosed.status).toBe(400);
  });

  it("admin também adiciona serviço e o total recalcula", async () => {
    const { admin, customer1, services } = await seedFixtures();
    const created = await createTicketAs(customer1, [services.virus.id]);
    expect(created.body.ticket.total).toBe("120.00");

    const response = await request(app)
      .post(`/tickets/${created.body.ticket.id}/services`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ serviceId: services.formatacao.id });
    expect(response.status).toBe(200);
    expect(response.body.ticket.total).toBe("270.00");
  });

  it("chamado inexistente retorna 404", async () => {
    const { admin } = await seedFixtures();
    const response = await request(app)
      .get("/tickets/00000000-0000-4000-8000-000000000000")
      .set("Authorization", `Bearer ${admin.token}`);
    expect(response.status).toBe(404);
  });
});
