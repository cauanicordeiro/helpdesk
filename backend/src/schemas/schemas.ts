import { z } from "zod";
import { Prisma } from "@prisma/client";
import { TICKET_STATUSES } from "../lib/constants";

const nameField = z.string().trim().min(2, "Nome deve ter ao menos 2 caracteres");
const emailField = z.string().trim().toLowerCase().email("E-mail inválido");
const passwordField = z.string().min(6, "Senha deve ter ao menos 6 caracteres");

// Preço: aceita número ou string ("150", "150.5", "150.50"), sempre > 0,
// com no máximo 2 casas decimais. Vira Decimal no service.
const priceField = z
  .union([z.number(), z.string().trim()])
  .transform((value, ctx) => {
    try {
      const decimal = new Prisma.Decimal(value);
      if (!decimal.isFinite() || decimal.lte(0)) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Preço deve ser maior que zero" });
        return z.NEVER;
      }
      if (decimal.decimalPlaces() > 2) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Preço deve ter no máximo 2 casas decimais" });
        return z.NEVER;
      }
      return decimal;
    } catch {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Preço inválido" });
      return z.NEVER;
    }
  });

const idParams = z.object({ id: z.string().uuid("ID inválido") });

// Cadastro público: cria sempre um cliente (role forçada no service).
export const createUserSchema = z.object({
  body: z.object({
    name: nameField,
    email: emailField,
    password: passwordField,
  }),
});

export const createSessionSchema = z.object({
  body: z.object({
    email: emailField,
    password: z.string().min(1, "Senha é obrigatória"),
  }),
});

export const createTechnicianSchema = z.object({
  body: z.object({
    name: nameField,
    email: emailField,
    password: passwordField,
    availability: z.string().trim().min(1, "Informe os horários de atendimento"),
  }),
});

export const updateTechnicianSchema = z.object({
  params: idParams,
  body: z
    .object({
      name: nameField.optional(),
      availability: z.string().trim().min(1).optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: "Informe ao menos um campo para atualizar",
    }),
});

export const createServiceSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2, "Nome do serviço deve ter ao menos 2 caracteres"),
    price: priceField,
  }),
});

export const updateServiceSchema = z.object({
  params: idParams,
  body: z
    .object({
      name: z.string().trim().min(2).optional(),
      price: priceField.optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: "Informe ao menos um campo para atualizar",
    }),
});

export const serviceIdParamsSchema = z.object({ params: idParams });

export const createTicketSchema = z.object({
  body: z.object({
    title: z.string().trim().min(2, "Título deve ter ao menos 2 caracteres"),
    description: z.string().trim().min(1, "Descrição é obrigatória"),
    serviceIds: z
      .array(z.string().uuid("ID de serviço inválido"))
      .min(1, "Selecione ao menos um serviço"),
  }),
});

export const listTicketsSchema = z.object({
  query: z.object({
    status: z.enum(TICKET_STATUSES).optional(),
  }),
});

export const ticketIdParamsSchema = z.object({ params: idParams });

export const updateTicketStatusSchema = z.object({
  params: idParams,
  body: z.object({
    status: z.enum(TICKET_STATUSES),
  }),
});

export const assignTicketSchema = z.object({
  params: idParams,
  body: z.object({
    technicianId: z.string().uuid("ID de técnico inválido"),
  }),
});

export const addTicketServiceSchema = z.object({
  params: idParams,
  body: z.object({
    serviceId: z.string().uuid("ID de serviço inválido"),
  }),
});
