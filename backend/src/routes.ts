import { Router } from "express";
import * as c from "./controllers/controllers";
import { ensureAdmin, ensureAuthenticated } from "./middlewares/auth";
import { validate } from "./middlewares/errorHandler";
import { uploadAvatar } from "./middlewares/upload";
import {
  addTicketServiceSchema,
  assignTicketSchema,
  createServiceSchema,
  createSessionSchema,
  createTechnicianSchema,
  createTicketSchema,
  createUserSchema,
  listTicketsSchema,
  serviceIdParamsSchema,
  ticketIdParamsSchema,
  updateServiceSchema,
  updateTechnicianSchema,
  updateTicketStatusSchema,
} from "./schemas/schemas";

export const routes = Router();

routes.get("/health", (_req, res) => {
  return res.json({ status: "ok", service: "helpdesk-api" });
});

// Públicos
routes.post("/users", validate(createUserSchema), c.createUser);
routes.post("/sessions", validate(createSessionSchema), c.createSession);

routes.use(ensureAuthenticated);

// Usuário logado
routes.get("/users/me", c.getMe);
routes.patch("/users/avatar", uploadAvatar, c.updateAvatar);

// Técnicos — leitura para qualquer perfil, escrita só admin
routes.get("/technicians", c.listTechnicians);
routes.post("/technicians", ensureAdmin, validate(createTechnicianSchema), c.createTechnician);
routes.put("/technicians/:id", ensureAdmin, validate(updateTechnicianSchema), c.updateTechnician);

// Serviços — leitura para qualquer perfil, escrita só admin
routes.get("/services", c.listServices);
routes.post("/services", ensureAdmin, validate(createServiceSchema), c.createService);
routes.put("/services/:id", ensureAdmin, validate(updateServiceSchema), c.updateService);
routes.delete("/services/:id", ensureAdmin, validate(serviceIdParamsSchema), c.deleteService);

// Chamados — permissões finas (dono, fila, transições) ficam no service
routes.post("/tickets", validate(createTicketSchema), c.createTicket);
routes.get("/tickets", validate(listTicketsSchema), c.listTickets);
routes.get("/tickets/:id", validate(ticketIdParamsSchema), c.getTicket);
routes.patch("/tickets/:id/status", validate(updateTicketStatusSchema), c.updateTicketStatus);
routes.patch("/tickets/:id/assign", validate(assignTicketSchema), c.assignTicket);
routes.post("/tickets/:id/services", validate(addTicketServiceSchema), c.addTicketService);
