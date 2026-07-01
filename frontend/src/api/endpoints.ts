import { api } from "./client";
import type {
  AuthUser,
  Comment,
  Epic,
  Team,
  Ticket,
  TicketStatus,
} from "../types";

// --- Auth ---
export const authApi = {
  signup: (email: string, password: string) =>
    api.post<{ user: AuthUser; message: string }>("/auth/signup", { email, password }),
  login: (email: string, password: string) =>
    api.post<{ user: AuthUser }>("/auth/login", { email, password }),
  logout: () => api.post<{ message: string }>("/auth/logout"),
  me: () => api.get<{ user: AuthUser }>("/auth/me"),
  verify: (token: string) =>
    api.get<{ message: string }>(`/auth/verify?token=${encodeURIComponent(token)}`),
  resend: (email: string) => api.post<{ message: string }>("/auth/resend", { email }),
};

// --- Teams ---
export const teamsApi = {
  list: () => api.get<{ teams: Team[] }>("/teams"),
  create: (name: string) => api.post<{ team: Team }>("/teams", { name }),
  rename: (id: string, name: string) => api.patch<{ team: Team }>(`/teams/${id}`, { name }),
  remove: (id: string) => api.delete<void>(`/teams/${id}`),
};

// --- Epics ---
export const epicsApi = {
  list: (teamId?: string) =>
    api.get<{ epics: Epic[] }>(`/epics${teamId ? `?teamId=${teamId}` : ""}`),
  create: (data: { teamId: string; title: string; description?: string | null }) =>
    api.post<{ epic: Epic }>("/epics", data),
  update: (id: string, data: { title: string; description?: string | null }) =>
    api.patch<{ epic: Epic }>(`/epics/${id}`, data),
  remove: (id: string) => api.delete<void>(`/epics/${id}`),
};

// --- Tickets ---
export interface TicketWriteInput {
  teamId?: string;
  title?: string;
  description?: string | null;
  status?: TicketStatus;
  epicId?: string | null;
}

export const ticketsApi = {
  list: (teamId?: string) =>
    api.get<{ tickets: Ticket[] }>(`/tickets${teamId ? `?teamId=${teamId}` : ""}`),
  get: (id: string) => api.get<{ ticket: Ticket }>(`/tickets/${id}`),
  create: (data: TicketWriteInput) => api.post<{ ticket: Ticket }>("/tickets", data),
  update: (id: string, data: TicketWriteInput) =>
    api.patch<{ ticket: Ticket }>(`/tickets/${id}`, data),
  remove: (id: string) => api.delete<void>(`/tickets/${id}`),
};

// --- Comments ---
export const commentsApi = {
  list: (ticketId: string) =>
    api.get<{ comments: Comment[] }>(`/tickets/${ticketId}/comments`),
  create: (ticketId: string, body: string) =>
    api.post<{ comment: Comment }>(`/tickets/${ticketId}/comments`, { body }),
};
