export type CareRole = "manager" | "agent";

export type CareTab = "dashboard" | "tickets" | "kb" | "reports";

export interface CareUser {
  id: string;
  fullName: string;
  email: string;
  role: CareRole;
}

export interface Ticket {
  id: string;
  ticketCode: string;
  customerName: string;
  channel: "Web Chat" | "WhatsApp" | "Email";
  subject: string;
  intent: string;
  sentiment: "Positif" | "Netral" | "Negatif";
  priority: "Tinggi" | "Sedang" | "Rendah";
  status: "Eskalasi" | "Diproses" | "Selesai AI" | "Selesai Agen";
  handler: string;
  reply: string;
  createdAt: string;
}

export interface TicketPayload {
  customerName: string;
  channel: "Web Chat" | "WhatsApp" | "Email";
  subject: string;
  intent: string;
  sentiment: "Positif" | "Netral" | "Negatif";
  priority: "Tinggi" | "Sedang" | "Rendah";
  status: "Eskalasi" | "Diproses" | "Selesai AI" | "Selesai Agen";
  handler: string;
  reply: string;
}

export interface KbArticle {
  id: string;
  title: string;
  category: string;
  keywords: string;
  answer: string;
  updatedAt?: string;
}

export interface KbPayload {
  title: string;
  category: string;
  keywords: string;
  answer: string;
}

export interface ChatMessage {
  id: string;
  sender: "user" | "ai";
  text: string;
  meta: string;
}
