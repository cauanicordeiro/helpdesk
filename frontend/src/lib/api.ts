import axios, { AxiosError } from 'axios';
import type { Service, Ticket, TicketStatus, User } from './types';

export const API_URL = (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:3333';

export const TOKEN_KEY = 'helpdesk.token';
export const USER_KEY = 'helpdesk.user';

export const api = axios.create({
  baseURL: API_URL,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      const path = window.location.pathname;
      if (path !== '/login' && path !== '/cadastro') {
        window.location.assign('/login');
      }
    }
    return Promise.reject(error);
  },
);

/** Extrai uma mensagem legível do formato de erro da API: { status, message, issues? } */
export function getErrorMessage(error: unknown, fallback = 'Algo deu errado. Tente novamente.'): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: string; issues?: unknown } | undefined;
    if (data?.message) return data.message;
    if (!error.response) return 'Não foi possível conectar ao servidor. Verifique se a API está no ar.';
  }
  return fallback;
}

/** Resolve URLs relativas de avatar (ex.: /uploads/foto.jpg) contra a base da API. */
export function resolveAvatarUrl(avatarUrl: string | null | undefined): string | null {
  if (!avatarUrl) return null;
  if (/^https?:\/\//i.test(avatarUrl) || avatarUrl.startsWith('data:') || avatarUrl.startsWith('blob:')) {
    return avatarUrl;
  }
  return `${API_URL.replace(/\/$/, '')}${avatarUrl.startsWith('/') ? '' : '/'}${avatarUrl}`;
}

// ---------------------------------------------------------------------------
// Endpoints (contrato em CONTRATO-API.md)
// ---------------------------------------------------------------------------

export interface AuthResponse {
  user: User;
  token: string;
}

export async function login(email: string, password: string): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>('/sessions', { email, password });
  return data;
}

export async function register(name: string, email: string, password: string): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>('/users', { name, email, password });
  return data;
}

export async function fetchMe(): Promise<User> {
  const { data } = await api.get<{ user: User }>('/users/me');
  return data.user;
}

export async function uploadAvatar(file: File): Promise<User> {
  const form = new FormData();
  form.append('avatar', file);
  const { data } = await api.patch<{ user: User }>('/users/avatar', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data.user;
}

export async function fetchTechnicians(): Promise<User[]> {
  const { data } = await api.get<{ technicians: User[] }>('/technicians');
  return data.technicians;
}

export async function createTechnician(payload: {
  name: string;
  email: string;
  password: string;
  availability: string;
}): Promise<User> {
  const { data } = await api.post<{ technician: User }>('/technicians', payload);
  return data.technician;
}

export async function updateTechnician(
  id: string | number,
  payload: { name?: string; availability?: string },
): Promise<User> {
  const { data } = await api.put<{ technician: User }>(`/technicians/${id}`, payload);
  return data.technician;
}

export async function fetchServices(): Promise<Service[]> {
  const { data } = await api.get<{ services: Service[] }>('/services');
  return data.services;
}

export async function createService(name: string, price: number): Promise<Service> {
  const { data } = await api.post<{ service: Service }>('/services', { name, price });
  return data.service;
}

export async function updateService(id: string | number, name: string, price: number): Promise<Service> {
  const { data } = await api.put<{ service: Service }>(`/services/${id}`, { name, price });
  return data.service;
}

export async function deleteService(id: string | number): Promise<void> {
  await api.delete(`/services/${id}`);
}

export async function fetchTickets(status?: TicketStatus): Promise<Ticket[]> {
  const { data } = await api.get<{ tickets: Ticket[] }>('/tickets', {
    params: status ? { status } : undefined,
  });
  return data.tickets;
}

export async function fetchTicket(id: string): Promise<Ticket> {
  const { data } = await api.get<{ ticket: Ticket }>(`/tickets/${id}`);
  return data.ticket;
}

export async function createTicket(payload: {
  title: string;
  description: string;
  serviceIds: Array<string | number>;
}): Promise<Ticket> {
  const { data } = await api.post<{ ticket: Ticket }>('/tickets', payload);
  return data.ticket;
}

/** Algumas respostas trazem { ticket }; se não trouxerem, recarrega o chamado. */
async function ticketFromResponse(id: string, data: { ticket?: Ticket }): Promise<Ticket> {
  if (data?.ticket) return data.ticket;
  return fetchTicket(id);
}

export async function updateTicketStatus(id: string, status: TicketStatus): Promise<Ticket> {
  const { data } = await api.patch<{ ticket?: Ticket }>(`/tickets/${id}/status`, { status });
  return ticketFromResponse(id, data);
}

export async function assignTicket(id: string, technicianId: string | number): Promise<Ticket> {
  const { data } = await api.patch<{ ticket?: Ticket }>(`/tickets/${id}/assign`, { technicianId });
  return ticketFromResponse(id, data);
}

export async function addServiceToTicket(id: string, serviceId: string | number): Promise<Ticket> {
  const { data } = await api.post<{ ticket?: Ticket }>(`/tickets/${id}/services`, { serviceId });
  return ticketFromResponse(id, data);
}
