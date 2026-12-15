import type { Request, Response } from "express";
import * as authService from "../services/authService";
import * as usersService from "../services/usersService";
import * as techniciansService from "../services/techniciansService";
import * as servicesService from "../services/servicesService";
import * as ticketsService from "../services/ticketsService";

export async function createUser(req: Request, res: Response) {
  const result = await authService.createCustomer(req.body);
  return res.status(201).json(result);
}

export async function createSession(req: Request, res: Response) {
  const result = await authService.authenticate(req.body);
  return res.json(result);
}

export async function getMe(req: Request, res: Response) {
  const result = await usersService.getMe(req.user.id);
  return res.json(result);
}

export async function updateAvatar(req: Request, res: Response) {
  const result = await usersService.updateAvatar(req.user.id, req.file);
  return res.json(result);
}

export async function listTechnicians(_req: Request, res: Response) {
  const result = await techniciansService.listTechnicians();
  return res.json(result);
}

export async function createTechnician(req: Request, res: Response) {
  const result = await techniciansService.createTechnician(req.body);
  return res.status(201).json(result);
}

export async function updateTechnician(req: Request, res: Response) {
  const result = await techniciansService.updateTechnician(req.params.id, req.body);
  return res.json(result);
}

export async function listServices(_req: Request, res: Response) {
  const result = await servicesService.listServices();
  return res.json(result);
}

export async function createService(req: Request, res: Response) {
  const result = await servicesService.createService(req.body);
  return res.status(201).json(result);
}

export async function updateService(req: Request, res: Response) {
  const result = await servicesService.updateService(req.params.id, req.body);
  return res.json(result);
}

export async function deleteService(req: Request, res: Response) {
  await servicesService.deleteService(req.params.id);
  return res.status(204).send();
}

export async function createTicket(req: Request, res: Response) {
  const result = await ticketsService.createTicket(req.body, req.user);
  return res.status(201).json(result);
}

export async function listTickets(req: Request, res: Response) {
  const result = await ticketsService.listTickets(req.query as { status?: never }, req.user);
  return res.json(result);
}

export async function getTicket(req: Request, res: Response) {
  const result = await ticketsService.getTicket(req.params.id, req.user);
  return res.json(result);
}

export async function updateTicketStatus(req: Request, res: Response) {
  const result = await ticketsService.updateTicketStatus(req.params.id, req.body.status, req.user);
  return res.json(result);
}

export async function assignTicket(req: Request, res: Response) {
  const result = await ticketsService.assignTicket(req.params.id, req.body.technicianId, req.user);
  return res.json(result);
}

export async function addTicketService(req: Request, res: Response) {
  const result = await ticketsService.addTicketService(req.params.id, req.body.serviceId, req.user);
  return res.json(result);
}
