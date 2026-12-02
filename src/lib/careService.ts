import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { SEED_KB, SEED_TICKETS } from "@/lib/seedData";
import {
  CareRole,
  CareUser,
  KbArticle,
  KbPayload,
  Ticket,
  TicketPayload,
} from "@/types/care";

const LOCAL_KEY = "magnumai_care_app_v1";

interface LocalStore {
  tickets: Ticket[];
  kb: KbArticle[];
}

function readLocal(): LocalStore {
  if (typeof window === "undefined") {
    return { tickets: SEED_TICKETS, kb: SEED_KB };
  }
  try {
    const raw = window.localStorage.getItem(LOCAL_KEY);
    if (raw) return JSON.parse(raw) as LocalStore;
  } catch {
    // ignore storage errors
  }
  return {
    tickets: JSON.parse(JSON.stringify(SEED_TICKETS)),
    kb: JSON.parse(JSON.stringify(SEED_KB)),
  };
}

function writeLocal(store: LocalStore) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_KEY, JSON.stringify(store));
  } catch {
    // ignore storage errors
  }
}

export function resetLocalDemo(): LocalStore {
  const fresh: LocalStore = {
    tickets: JSON.parse(JSON.stringify(SEED_TICKETS)),
    kb: JSON.parse(JSON.stringify(SEED_KB)),
  };
  writeLocal(fresh);
  return fresh;
}

function mapTicket(row: Record<string, unknown>): Ticket {
  const ch = String(row.channel);
  const sent = String(row.sentiment);
  const prio = String(row.priority);
  const stat = String(row.status);
  return {
    id: String(row.id),
    ticketCode: String(row.ticket_code),
    customerName: String(row.customer_name),
    channel: ch === "WhatsApp" || ch === "Email" ? ch : "Web Chat",
    subject: String(row.subject),
    intent: String(row.intent),
    sentiment: sent === "Positif" || sent === "Negatif" ? sent : "Netral",
    priority: prio === "Tinggi" || prio === "Rendah" ? prio : "Sedang",
    status:
      stat === "Diproses" || stat === "Selesai AI" || stat === "Selesai Agen"
        ? stat
        : "Eskalasi",
    handler: String(row.handler ?? "MagnumAI Bot"),
    reply: String(row.reply ?? ""),
    createdAt: String(row.created_at ?? new Date().toISOString()),
  };
}

function mapKb(row: Record<string, unknown>): KbArticle {
  return {
    id: String(row.id),
    title: String(row.title),
    category: String(row.category),
    keywords: String(row.keywords),
    answer: String(row.answer),
    updatedAt: row.updated_at ? String(row.updated_at) : undefined,
  };
}

export async function getCurrentCareUser(): Promise<CareUser | null> {
  if (!isSupabaseConfigured || !supabase) return null;
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session?.user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", session.user.id)
    .maybeSingle();

  const metaRole = session.user.user_metadata?.role;
  const role: CareRole =
    profile?.role === "manager" || metaRole === "manager" ? "manager" : "agent";
  const fullName =
    profile?.full_name ||
    session.user.user_metadata?.full_name ||
    session.user.email?.split("@")[0] ||
    "Admin";

  return {
    id: session.user.id,
    fullName,
    email: session.user.email || "",
    role,
  };
}

export async function signInCare(email: string, password: string) {
  if (!supabase) throw new Error("Supabase belum dikonfigurasi.");
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return getCurrentCareUser();
}

export async function signUpCare(
  fullName: string,
  email: string,
  password: string,
  role: CareRole
) {
  if (!supabase) throw new Error("Supabase belum dikonfigurasi.");
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName, role } },
  });
  if (error) throw error;
  if (!data.session) return { needsConfirmation: true, user: null };
  const user = await getCurrentCareUser();
  return { needsConfirmation: false, user };
}

export async function signOutCare() {
  if (!supabase) return;
  await supabase.auth.signOut();
}

export async function fetchCareData(): Promise<{
  tickets: Ticket[];
  kb: KbArticle[];
}> {
  if (!isSupabaseConfigured || !supabase) return readLocal();

  const [tRes, kRes] = await Promise.all([
    supabase
      .from("tickets")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase
      .from("knowledge_base")
      .select("*")
      .order("created_at", { ascending: false }),
  ]);

  if (tRes.error) throw tRes.error;
  if (kRes.error) throw kRes.error;

  return {
    tickets: (tRes.data || []).map((r) =>
      mapTicket(r as Record<string, unknown>)
    ),
    kb: (kRes.data || []).map((r) => mapKb(r as Record<string, unknown>)),
  };
}

export async function createTicketRecord(
  payload: TicketPayload
): Promise<Ticket> {
  const code = `TKT-${Math.floor(2100 + Math.random() * 880)}`;

  if (!isSupabaseConfigured || !supabase) {
    const store = readLocal();
    const created: Ticket = {
      id: `t-${Date.now()}`,
      ticketCode: code,
      ...payload,
      createdAt: new Date().toISOString(),
    };
    store.tickets.unshift(created);
    writeLocal(store);
    return created;
  }

  const { data, error } = await supabase
    .from("tickets")
    .insert({
      ticket_code: code,
      customer_name: payload.customerName,
      channel: payload.channel,
      subject: payload.subject,
      intent: payload.intent,
      sentiment: payload.sentiment,
      priority: payload.priority,
      status: payload.status,
      handler: payload.handler,
      reply: payload.reply,
    })
    .select()
    .single();
  if (error) throw error;
  return mapTicket(data as Record<string, unknown>);
}

export async function updateTicketRecord(
  id: string,
  payload: TicketPayload
): Promise<Ticket> {
  if (!isSupabaseConfigured || !supabase) {
    const store = readLocal();
    let updated: Ticket | null = null;
    store.tickets = store.tickets.map((t) => {
      if (t.id === id) {
        updated = { ...t, ...payload };
        return updated;
      }
      return t;
    });
    writeLocal(store);
    if (!updated) throw new Error("Tiket tidak ditemukan.");
    return updated;
  }

  const { data, error } = await supabase
    .from("tickets")
    .update({
      customer_name: payload.customerName,
      channel: payload.channel,
      subject: payload.subject,
      intent: payload.intent,
      sentiment: payload.sentiment,
      priority: payload.priority,
      status: payload.status,
      handler: payload.handler,
      reply: payload.reply,
    })
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  return mapTicket(data as Record<string, unknown>);
}

export async function deleteTicketRecord(id: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    const store = readLocal();
    store.tickets = store.tickets.filter((t) => t.id !== id);
    writeLocal(store);
    return;
  }
  const { error } = await supabase.from("tickets").delete().eq("id", id);
  if (error) throw error;
}

export async function createKbRecord(payload: KbPayload): Promise<KbArticle> {
  if (!isSupabaseConfigured || !supabase) {
    const store = readLocal();
    const created: KbArticle = {
      id: `kb-${Date.now()}`,
      ...payload,
      updatedAt: new Date().toISOString(),
    };
    store.kb.unshift(created);
    writeLocal(store);
    return created;
  }

  const { data, error } = await supabase
    .from("knowledge_base")
    .insert({
      title: payload.title,
      category: payload.category,
      keywords: payload.keywords,
      answer: payload.answer,
    })
    .select()
    .single();
  if (error) throw error;
  return mapKb(data as Record<string, unknown>);
}

export async function updateKbRecord(
  id: string,
  payload: KbPayload
): Promise<KbArticle> {
  if (!isSupabaseConfigured || !supabase) {
    const store = readLocal();
    let updated: KbArticle | null = null;
    store.kb = store.kb.map((k) => {
      if (k.id === id) {
        updated = { ...k, ...payload, updatedAt: new Date().toISOString() };
        return updated;
      }
      return k;
    });
    writeLocal(store);
    if (!updated) throw new Error("Artikel KB tidak ditemukan.");
    return updated;
  }

  const { data, error } = await supabase
    .from("knowledge_base")
    .update({
      title: payload.title,
      category: payload.category,
      keywords: payload.keywords,
      answer: payload.answer,
    })
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  return mapKb(data as Record<string, unknown>);
}

export async function deleteKbRecord(id: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    const store = readLocal();
    store.kb = store.kb.filter((k) => k.id !== id);
    writeLocal(store);
    return;
  }
  const { error } = await supabase.from("knowledge_base").delete().eq("id", id);
  if (error) throw error;
}
