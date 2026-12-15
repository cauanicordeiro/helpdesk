import fs from "fs";
import path from "path";
import request from "supertest";
import { app } from "../src/app";
import { prisma } from "../src/lib/prisma";
import { resetDatabase, seedFixtures } from "./helpers";

// PNG 1x1 válido (68 bytes).
const PNG_1X1 = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

describe("upload de avatar", () => {
  const uploadedFiles: string[] = [];

  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    for (const file of uploadedFiles) {
      fs.promises.unlink(path.join(process.cwd(), "uploads", file)).catch(() => undefined);
    }
    await prisma.$disconnect();
  });

  it("aceita PNG válido e devolve avatarUrl em /uploads", async () => {
    const { customer1 } = await seedFixtures();

    const response = await request(app)
      .patch("/users/avatar")
      .set("Authorization", `Bearer ${customer1.token}`)
      .attach("avatar", PNG_1X1, { filename: "foto.png", contentType: "image/png" });

    expect(response.status).toBe(200);
    expect(response.body.user.avatarUrl).toMatch(/^\/uploads\/.+\.png$/);
    uploadedFiles.push(path.basename(response.body.user.avatarUrl));

    // O arquivo fica acessível pela rota estática.
    const served = await request(app).get(response.body.user.avatarUrl);
    expect(served.status).toBe(200);
  });

  it("rejeita tipo inválido (400)", async () => {
    const { customer1 } = await seedFixtures();

    const response = await request(app)
      .patch("/users/avatar")
      .set("Authorization", `Bearer ${customer1.token}`)
      .attach("avatar", Buffer.from("isto não é uma imagem"), {
        filename: "arquivo.txt",
        contentType: "text/plain",
      });

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ status: 400 });
  });

  it("rejeita arquivo maior que 2MB (400)", async () => {
    const { customer1 } = await seedFixtures();
    const bigFile = Buffer.alloc(2 * 1024 * 1024 + 1, 0x89);

    const response = await request(app)
      .patch("/users/avatar")
      .set("Authorization", `Bearer ${customer1.token}`)
      .attach("avatar", bigFile, { filename: "grande.png", contentType: "image/png" });

    expect(response.status).toBe(400);
  });

  it("sem arquivo retorna 400", async () => {
    const { customer1 } = await seedFixtures();

    const response = await request(app)
      .patch("/users/avatar")
      .set("Authorization", `Bearer ${customer1.token}`);

    expect(response.status).toBe(400);
  });
});
