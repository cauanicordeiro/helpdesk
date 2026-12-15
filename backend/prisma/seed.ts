import bcrypt from "bcryptjs";
import { Prisma } from "@prisma/client";
import { prisma } from "../src/lib/prisma";

// Seed de demonstração (credenciais documentadas no README).
// Idempotente: rodar de novo não duplica usuários, serviços nem chamados.

const SERVICES = [
  { name: "Formatação e instalação", price: "150.00" },
  { name: "Remoção de vírus", price: "120.00" },
  { name: "Upgrade de SSD", price: "250.00" },
  { name: "Configuração de rede Wi-Fi", price: "180.00" },
  { name: "Backup e recuperação de dados", price: "200.00" },
];

async function main() {
  const [adminHash, tecnicoHash, clienteHash] = await Promise.all([
    bcrypt.hash("admin123", 8),
    bcrypt.hash("tecnico123", 8),
    bcrypt.hash("cliente123", 8),
  ]);

  const admin = await prisma.user.upsert({
    where: { email: "admin@helpdesk.dev" },
    update: {},
    create: { name: "Admin HelpDesk", email: "admin@helpdesk.dev", passwordHash: adminHash, role: "admin" },
  });

  const tecnicos = [
    { name: "Carlos Silva", email: "tecnico1@helpdesk.dev", availability: "Seg–Sex 08h–12h" },
    { name: "Maria Santos", email: "tecnico2@helpdesk.dev", availability: "Seg–Sex 13h–18h" },
    { name: "João Oliveira", email: "tecnico3@helpdesk.dev", availability: "Seg–Sáb 09h–17h" },
  ];

  const [tecnico1] = await Promise.all(
    tecnicos.map((t) =>
      prisma.user.upsert({
        where: { email: t.email },
        update: {},
        create: { ...t, passwordHash: tecnicoHash, role: "technician" },
      }),
    ),
  );

  const cliente = await prisma.user.upsert({
    where: { email: "cliente@helpdesk.dev" },
    update: {},
    create: { name: "Cliente Demo", email: "cliente@helpdesk.dev", passwordHash: clienteHash, role: "customer" },
  });

  const servicesByName = new Map<string, { id: string; price: Prisma.Decimal }>();
  for (const data of SERVICES) {
    const existing = await prisma.service.findFirst({ where: { name: data.name } });
    const service =
      existing ??
      (await prisma.service.create({
        data: { name: data.name, price: new Prisma.Decimal(data.price) },
      }));
    servicesByName.set(data.name, service);
  }

  const ticketCount = await prisma.ticket.count({ where: { customerId: cliente.id } });
  if (ticketCount === 0) {
    const exemplos = [
      {
        title: "Notebook não liga",
        description: "O notebook parou de ligar depois de uma atualização. Preciso dele para trabalhar.",
        status: "open",
        technicianId: null,
        serviceNames: ["Formatação e instalação", "Remoção de vírus"],
      },
      {
        title: "Wi-Fi caindo toda hora",
        description: "A rede Wi-Fi de casa cai várias vezes ao dia, principalmente à noite.",
        status: "in_progress",
        technicianId: tecnico1.id,
        serviceNames: ["Configuração de rede Wi-Fi", "Backup e recuperação de dados"],
      },
    ];

    for (const exemplo of exemplos) {
      const services = exemplo.serviceNames.map((name) => servicesByName.get(name)!);
      const total = services.reduce(
        (acc, s) => acc.plus(new Prisma.Decimal(s.price.toString())),
        new Prisma.Decimal(0),
      );
      await prisma.ticket.create({
        data: {
          title: exemplo.title,
          description: exemplo.description,
          status: exemplo.status,
          total,
          customerId: cliente.id,
          technicianId: exemplo.technicianId,
          services: { create: services.map((s) => ({ serviceId: s.id })) },
        },
      });
    }
  }

  console.log("Seed concluído:");
  console.log(`  admin@helpdesk.dev / admin123 (admin — ${admin.name})`);
  console.log("  tecnico1@helpdesk.dev / tecnico123 (Seg–Sex 08h–12h)");
  console.log("  tecnico2@helpdesk.dev / tecnico123 (Seg–Sex 13h–18h)");
  console.log("  tecnico3@helpdesk.dev / tecnico123 (Seg–Sáb 09h–17h)");
  console.log("  cliente@helpdesk.dev / cliente123 (cliente demo, 2 chamados)");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
