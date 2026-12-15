import request from "supertest";
import { app } from "../src/app";
import { prisma } from "../src/lib/prisma";
import { resetDatabase, seedFixtures } from "./helpers";

describe("autenticação", () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("GET /health responde ok", async () => {
    const response = await request(app).get("/health");
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: "ok", service: "helpdesk-api" });
  });

  it("cadastra cliente e já devolve token", async () => {
    const response = await request(app)
      .post("/users")
      .send({ name: "Nova Cliente", email: "nova@test.dev", password: "123456" });

    expect(response.status).toBe(201);
    expect(response.body.user).toMatchObject({
      name: "Nova Cliente",
      email: "nova@test.dev",
      role: "customer",
      avatarUrl: null,
      availability: null,
    });
    expect(response.body.user.passwordHash).toBeUndefined();
    expect(typeof response.body.token).toBe("string");
  });

  it("cadastro público ignora role enviada e força customer", async () => {
    const response = await request(app)
      .post("/users")
      .send({ name: "Esperto", email: "esperto@test.dev", password: "123456", role: "admin" });

    expect(response.status).toBe(201);
    expect(response.body.user.role).toBe("customer");
  });

  it("rejeita cadastro com e-mail duplicado (409)", async () => {
    await request(app).post("/users").send({ name: "Um", email: "dup@test.dev", password: "123456" });
    const response = await request(app)
      .post("/users")
      .send({ name: "Dois", email: "dup@test.dev", password: "123456" });

    expect(response.status).toBe(409);
    expect(response.body).toMatchObject({ status: 409 });
  });

  it("rejeita cadastro inválido com issues do Zod (400)", async () => {
    const response = await request(app)
      .post("/users")
      .send({ name: "X", email: "nao-e-email", password: "123" });

    expect(response.status).toBe(400);
    expect(response.body.status).toBe(400);
    expect(Array.isArray(response.body.issues)).toBe(true);
  });

  it("faz login com credenciais corretas", async () => {
    await request(app).post("/users").send({ name: "Login", email: "login@test.dev", password: "123456" });
    const response = await request(app).post("/sessions").send({ email: "login@test.dev", password: "123456" });

    expect(response.status).toBe(200);
    expect(response.body.user.email).toBe("login@test.dev");
    expect(typeof response.body.token).toBe("string");
  });

  it("rejeita login com senha errada (401)", async () => {
    await request(app).post("/users").send({ name: "Login", email: "login2@test.dev", password: "123456" });
    const response = await request(app).post("/sessions").send({ email: "login2@test.dev", password: "errada" });

    expect(response.status).toBe(401);
    expect(response.body).toMatchObject({ status: 401 });
  });

  it("GET /users/me devolve o usuário logado", async () => {
    const { customer1 } = await seedFixtures();
    const response = await request(app).get("/users/me").set("Authorization", `Bearer ${customer1.token}`);

    expect(response.status).toBe(200);
    expect(response.body.user).toMatchObject({ id: customer1.id, email: "cliente1@test.dev", role: "customer" });
  });

  it("rota autenticada sem token retorna 401", async () => {
    const response = await request(app).get("/users/me");
    expect(response.status).toBe(401);
  });

  it("admin cria técnico com availability (201) e ele aparece em GET /technicians", async () => {
    const { admin, customer1 } = await seedFixtures();

    const created = await request(app)
      .post("/technicians")
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ name: "Técnica Três", email: "tech3@test.dev", password: "tecnico123", availability: "Seg–Sáb 09h–17h" });

    expect(created.status).toBe(201);
    expect(created.body.technician).toMatchObject({
      name: "Técnica Três",
      role: "technician",
      availability: "Seg–Sáb 09h–17h",
    });

    // Qualquer perfil autenticado pode listar técnicos.
    const list = await request(app).get("/technicians").set("Authorization", `Bearer ${customer1.token}`);
    expect(list.status).toBe(200);
    expect(list.body.technicians).toHaveLength(3);
  });

  it("admin edita técnico (PUT /technicians/:id)", async () => {
    const { admin, tech1 } = await seedFixtures();

    const response = await request(app)
      .put(`/technicians/${tech1.id}`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ availability: "Seg–Sex 08h–17h" });

    expect(response.status).toBe(200);
    expect(response.body.technician.availability).toBe("Seg–Sex 08h–17h");
  });
});
