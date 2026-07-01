export type TicketStatus = "TODO" | "IN_PROGRESS" | "DONE";

export interface AuthUser {
  id: string;
  email: string;
}

export interface Team {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  epicCount: number;
  ticketCount: number;
}

export interface Epic {
  id: string;
  teamId: string;
  teamName: string;
  title: string;
  description: string | null;
  ticketCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Ticket {
  id: string;
  teamId: string;
  teamName: string | null;
  epicId: string | null;
  epicTitle: string | null;
  title: string;
  description: string | null;
  status: TicketStatus;
  createdByUserId: string;
  createdAt: string;
  updatedAt: string;
}

export interface Comment {
  id: string;
  ticketId: string;
  authorUserId: string;
  authorEmail: string;
  body: string;
  createdAt: string;
  updatedAt: string;
}

export const STATUS_COLUMNS: { key: TicketStatus; label: string }[] = [
  { key: "TODO", label: "Todo" },
  { key: "IN_PROGRESS", label: "In Progress" },
  { key: "DONE", label: "Done" },
];

export const STATUS_LABEL: Record<TicketStatus, string> = {
  TODO: "Todo",
  IN_PROGRESS: "In Progress",
  DONE: "Done",
};
