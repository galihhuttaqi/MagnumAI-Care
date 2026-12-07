"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Download,
  FileBarChart2,
  LayoutGrid,
  LogOut,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Ticket as TicketIcon,
  Zap,
} from "lucide-react";
import {
  CareRole,
  CareTab,
  CareUser,
  KbArticle,
  KbPayload,
  Ticket,
  TicketPayload,
} from "@/types/care";
import { isSupabaseConfigured } from "@/lib/supabase";
import {
  createKbRecord,
  createTicketRecord,
  deleteKbRecord,
  deleteTicketRecord,
  fetchCareData,
  getCurrentCareUser,
  resetLocalDemo,
  signOutCare,
  updateKbRecord,
  updateTicketRecord,
} from "@/lib/careService";
import { downloadCSV, formatDateTime } from "@/lib/seedData";
import LoginView from "@/components/LoginView";
import TicketModal from "@/components/TicketModal";
import KbModal from "@/components/KbModal";
import ChatDrawer from "@/components/ChatDrawer";

const DEMO_USERS: Record<CareRole, CareUser> = {
  manager: {
    id: "demo-manager",
    fullName: "Muhammad Galih Huttaqi",
    email: "galih@magnumsentosa.co.id",
    role: "manager",
  },
  agent: {
    id: "demo-agent",
    fullName: "Dimas Pratama",
    email: "dimas@magnumsentosa.co.id",
    role: "agent",
  },
};

const TAB_INFO: Record<CareTab, { title: string; sub: string }> = {
  dashboard: {
    title: "MagnumAI Care",
    sub: "Ringkasan performa otomatisasi AI & layanan pelanggan PT Magnum Sentosa",
  },
  tickets: {
    title: "Tiket Pelanggan (CRUD)",
    sub: "Kelola keluhan pelanggan, deteksi sentimen AI, prioritas & tindak lanjut agen",
  },
  kb: {
    title: "Knowledge Base AI (RAG)",
    sub: "Kelola artikel SOP & FAQ resmi yang langsung dibaca oleh Simulator AI",
  },
  reports: {
    title: "Laporan SLA & Export",
    sub: "Matriks otomatisasi AI per kategori serta unduh laporan CSV / PDF",
  },
};

const INTENT_COLORS = [
  "bg-teal-400",
  "bg-amber-400",
  "bg-emerald-500",
  "bg-sky-400",
  "bg-rose-400",
];

export default function MagnumAICareApp() {
  const [booting, setBooting] = useState(true);
  const [user, setUser] = useState<CareUser | null>(null);
  const [tab, setTab] = useState<CareTab>("dashboard");
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [kb, setKb] = useState<KbArticle[]>([]);
  const [syncing, setSyncing] = useState(false);

  // Filters & view state
  const [ticketSearch, setTicketSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [priorityFilter, setPriorityFilter] = useState("ALL");
  const [ticketView, setTicketView] = useState<"cards" | "table">("cards");
  const [kbCatFilter, setKbCatFilter] = useState("ALL");

  // Modals / Drawers
  const [ticketModalOpen, setTicketModalOpen] = useState(false);
  const [editingTicket, setEditingTicket] = useState<Ticket | null>(null);
  const [kbModalOpen, setKbModalOpen] = useState(false);
  const [editingKb, setEditingKb] = useState<KbArticle | null>(null);
  const [chatOpen, setChatOpen] = useState(false);

  // Toast
  const [toast, setToast] = useState<{
    id: number;
    text: string;
    tone: "success" | "warning" | "error";
  } | null>(null);

  const showToast = useCallback(
    (text: string, tone: "success" | "warning" | "error" = "success") => {
      const id = Date.now();
      setToast({ id, text, tone });
      setTimeout(() => {
        setToast((cur) => (cur?.id === id ? null : cur));
      }, 2900);
    },
    []
  );

  const manualRefresh = useCallback(async () => {
    setSyncing(true);
    try {
      const res = await fetchCareData();
      setTickets(res.tickets);
      setKb(res.kb);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal sinkronisasi data.",
        "error"
      );
    } finally {
      setSyncing(false);
    }
  }, [showToast]);

  useEffect(() => {
    let active = true;
    async function init() {
      if (isSupabaseConfigured) {
        const profile = await getCurrentCareUser();
        if (active) {
          setUser(profile);
          setBooting(false);
        }
      } else if (active) {
        setUser(DEMO_USERS.manager);
        setBooting(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!user) return;
    let active = true;
    fetchCareData()
      .then((res) => {
        if (!active) return;
        setTickets(res.tickets);
        setKb(res.kb);
      })
      .catch((err) => {
        if (!active) return;
        showToast(
          err instanceof Error ? err.message : "Gagal memuat data.",
          "error"
        );
      });
    return () => {
      active = false;
    };
  }, [user, showToast]);

  const metrics = useMemo(() => {
    const total = tickets.length;
    const aiDone = tickets.filter((t) => t.status === "Selesai AI").length;
    const escList = tickets.filter((t) => t.status === "Eskalasi");
    const aiPct = total > 0 ? Math.round((aiDone / total) * 100) : 0;
    const pos = tickets.filter((t) => t.sentiment === "Positif").length;
    const net = tickets.filter((t) => t.sentiment === "Netral").length;
    const neg = tickets.filter((t) => t.sentiment === "Negatif").length;

    const byIntent: Record<
      string,
      { intent: string; total: number; ai: number; agent: number }
    > = {};
    for (const t of tickets) {
      if (!byIntent[t.intent]) {
        byIntent[t.intent] = { intent: t.intent, total: 0, ai: 0, agent: 0 };
      }
      byIntent[t.intent].total += 1;
      if (t.status === "Selesai AI") byIntent[t.intent].ai += 1;
      else byIntent[t.intent].agent += 1;
    }
    const intentRows = Object.values(byIntent).sort(
      (a, b) => b.total - a.total
    );
    const maxIntent = Math.max(...intentRows.map((r) => r.total), 1);

    return {
      total,
      aiDone,
      escList,
      aiPct,
      pos,
      net,
      neg,
      intentRows,
      maxIntent,
    };
  }, [tickets]);

  const filteredTickets = useMemo(() => {
    const q = ticketSearch.trim().toLowerCase();
    return tickets.filter((t) => {
      const mq =
        !q ||
        t.ticketCode.toLowerCase().includes(q) ||
        t.customerName.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        t.intent.toLowerCase().includes(q);
      return (
        mq &&
        (statusFilter === "ALL" || t.status === statusFilter) &&
        (priorityFilter === "ALL" || t.priority === priorityFilter)
      );
    });
  }, [tickets, ticketSearch, statusFilter, priorityFilter]);

  const kbCategories = useMemo(
    () => ["ALL", ...new Set(kb.map((k) => k.category))],
    [kb]
  );

  const filteredKb = useMemo(
    () =>
      kb.filter(
        (k) => kbCatFilter === "ALL" || k.category === kbCatFilter
      ),
    [kb, kbCatFilter]
  );

  // Handlers
  async function handleSaveTicket(
    payload: TicketPayload,
    editing: Ticket | null
  ) {
    if (editing) {
      const updated = await updateTicketRecord(editing.id, payload);
      setTickets((prev) =>
        prev.map((t) => (t.id === updated.id ? updated : t))
      );
      showToast(`Tiket ${updated.ticketCode} diperbarui`);
    } else {
      const created = await createTicketRecord(payload);
      setTickets((prev) => [created, ...prev]);
      showToast(`Tiket baru ${created.ticketCode} berhasil dibuat`);
    }
  }

  async function handleAutoTicketFromChat(
    payload: TicketPayload
  ): Promise<string> {
    const created = await createTicketRecord(payload);
    setTickets((prev) => [created, ...prev]);
    showToast(
      payload.status === "Eskalasi"
        ? `Tiket eskalasi ${created.ticketCode} otomatis dibuat`
        : `Pertanyaan selesai dijawab AI (${created.ticketCode})`,
      payload.status === "Eskalasi" ? "warning" : "success"
    );
    return created.ticketCode;
  }

  async function handleDeleteTicket(t: Ticket) {
    if (!user || user.role !== "manager") {
      showToast("Akses ditolak: Hanya CS Manager yang dapat menghapus", "error");
      return;
    }
    try {
      await deleteTicketRecord(t.id);
      setTickets((prev) => prev.filter((x) => x.id !== t.id));
      showToast(`Tiket ${t.ticketCode} dihapus`, "warning");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal menghapus tiket.",
        "error"
      );
    }
  }

  async function handleSaveKb(
    payload: KbPayload,
    editing: KbArticle | null
  ) {
    if (editing) {
      const updated = await updateKbRecord(editing.id, payload);
      setKb((prev) => prev.map((k) => (k.id === updated.id ? updated : k)));
      showToast("Artikel Knowledge Base diperbarui");
    } else {
      const created = await createKbRecord(payload);
      setKb((prev) => [created, ...prev]);
      showToast("Artikel baru ditambahkan ke Knowledge Base AI");
    }
  }

  async function handleDeleteKb(k: KbArticle) {
    if (!user || user.role !== "manager") {
      showToast("Akses ditolak: Hanya CS Manager yang dapat menghapus", "error");
      return;
    }
    try {
      await deleteKbRecord(k.id);
      setKb((prev) => prev.filter((x) => x.id !== k.id));
      showToast("Artikel Knowledge Base dihapus", "warning");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal menghapus artikel.",
        "error"
      );
    }
  }

  async function handleLogout() {
    if (isSupabaseConfigured) await signOutCare();
    setUser(null);
  }

  function handleExportTickets() {
    downloadCSV(
      "magnumai-tiket-pelanggan.csv",
      [
        "ID Tiket",
        "Pelanggan",
        "Channel",
        "Keluhan",
        "Intent",
        "Sentimen",
        "Prioritas",
        "Status",
        "Penangan",
        "Waktu",
      ],
      tickets.map((t) => [
        t.ticketCode,
        t.customerName,
        t.channel,
        t.subject,
        t.intent,
        t.sentiment,
        t.priority,
        t.status,
        t.handler,
        formatDateTime(t.createdAt),
      ])
    );
    showToast("Laporan Tiket Pelanggan (.csv) diunduh");
  }

  function handleExportKb() {
    downloadCSV(
      "magnumai-knowledge-base.csv",
      ["Judul SOP/FAQ", "Kategori", "Kata Kunci", "Jawaban Standar AI"],
      kb.map((k) => [k.title, k.category, k.keywords, k.answer])
    );
    showToast("Knowledge Base AI (.csv) diunduh");
  }

  function handlePrintPDF() {
    setTab("reports");
    setTimeout(() => window.print(), 180);
  }

  function handleResetDemo() {
    const fresh = resetLocalDemo();
    setTickets(fresh.tickets);
    setKb(fresh.kb);
    showToast("Data demo PT Magnum Sentosa dikembalikan ke awal");
  }

  if (booting) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0a0f0f] text-zinc-400 text-sm">
        Memuat MagnumAI Care...
      </div>
    );
  }

  if (!user) {
    return (
      <LoginView
        onSuccess={(u) => {
          setUser(u);
          showToast(`Selamat datang, ${u.fullName}`);
        }}
        onDemoLogin={(role) => {
          setUser(DEMO_USERS[role]);
          showToast(
            `Masuk sebagai ${DEMO_USERS[role].fullName} (${
              role === "manager" ? "CS Manager" : "CS Agent"
            })`
          );
        }}
      />
    );
  }

  const isManager = user.role === "manager";
  const initials = user.fullName
    .split(" ")
    .slice(0, 2)
    .map((s) => s[0])
    .join("")
    .toUpperCase();

  const donutCirc = 301.59;
  const donutOffset = donutCirc - (donutCirc * metrics.aiPct) / 100;

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#0a0f0f] text-zinc-100">
      {/* Toast */}
      {toast && (
        <div className="no-print fixed bottom-4 left-4 z-50 bg-[#111919] border border-[#1f2e2d] rounded-xl px-4 py-2.5 shadow-2xl flex items-center gap-2.5 text-xs">
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              toast.tone === "error"
                ? "bg-red-400"
                : toast.tone === "warning"
                ? "bg-amber-400"
                : "bg-teal-400"
            }`}
          />
          <span className="font-medium text-zinc-100">{toast.text}</span>
        </div>
      )}

      {/* COMPACT EMERALD ICON RAIL (Desktop) */}
      <aside className="no-print hidden md:flex flex-col items-center justify-between w-20 shrink-0 bg-[#111919] border-r border-[#1f2e2d] py-4 sticky top-0 h-screen">
        <div className="flex flex-col items-center gap-6">
          <div
            className="w-11 h-11 rounded-2xl bg-[#0f766e] text-white flex items-center justify-center font-bold text-sm shadow-md shadow-teal-900/40"
            title="MagnumAI Care — PT Magnum Sentosa"
          >
            MA
          </div>

          <nav className="flex flex-col items-center gap-2.5">
            <button
              type="button"
              onClick={() => setTab("dashboard")}
              title="Dashboard AI"
              className={`w-12 h-12 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                tab === "dashboard"
                  ? "bg-[#0f766e] text-white"
                  : "text-zinc-400 hover:text-zinc-100 hover:bg-[#182424]"
              }`}
            >
              <LayoutGrid className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => setTab("tickets")}
              title="Tiket Pelanggan (CRUD)"
              className={`relative w-12 h-12 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                tab === "tickets"
                  ? "bg-[#0f766e] text-white"
                  : "text-zinc-400 hover:text-zinc-100 hover:bg-[#182424]"
              }`}
            >
              <TicketIcon className="w-5 h-5" />
              <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-red-500 text-white text-xs font-mono font-bold flex items-center justify-center">
                {metrics.escList.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setTab("kb")}
              title="Knowledge Base AI (RAG)"
              className={`w-12 h-12 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                tab === "kb"
                  ? "bg-[#0f766e] text-white"
                  : "text-zinc-400 hover:text-zinc-100 hover:bg-[#182424]"
              }`}
            >
              <BookOpen className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => setTab("reports")}
              title="Laporan SLA & Export"
              className={`w-12 h-12 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                tab === "reports"
                  ? "bg-[#0f766e] text-white"
                  : "text-zinc-400 hover:text-zinc-100 hover:bg-[#182424]"
              }`}
            >
              <FileBarChart2 className="w-5 h-5" />
            </button>
          </nav>
        </div>

        <div className="flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={() => setChatOpen(true)}
            title="Simulator Chat AI"
            className="w-11 h-11 rounded-xl bg-amber-500/15 text-amber-400 border border-amber-500/30 flex items-center justify-center hover:bg-amber-500/25 cursor-pointer"
          >
            <Zap className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={handleLogout}
            title={`Keluar (${user.fullName})`}
            className="w-10 h-10 rounded-full border border-[#1f2e2d] bg-[#182424] text-xs font-bold text-zinc-100 flex items-center justify-center hover:border-teal-500 cursor-pointer"
          >
            {initials}
          </button>
        </div>
      </aside>

      {/* MAIN COLUMN */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* TOP UTILITY BAR */}
        <header className="no-print sticky top-0 z-20 bg-[#0a0f0f]/95 backdrop-blur border-b border-[#1f2e2d] px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="md:hidden w-8 h-8 rounded-lg bg-[#0f766e] text-white flex items-center justify-center font-bold text-xs shrink-0">
              MA
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-bold tracking-tight truncate text-zinc-50">
                  {TAB_INFO[tab].title}
                </h1>
                <span className="hidden sm:inline text-xs px-2.5 py-0.5 rounded-full font-medium bg-teal-500/15 text-teal-400 border border-teal-500/30">
                  PT Magnum Sentosa
                </span>
              </div>
              <p className="text-xs text-zinc-400 truncate">
                {TAB_INFO[tab].sub}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {!isSupabaseConfigured ? (
              <div className="flex items-center bg-[#111919] border border-[#1f2e2d] rounded-full p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setUser(DEMO_USERS.manager)}
                  className={`px-3 py-1 rounded-full transition-colors cursor-pointer ${
                    isManager
                      ? "bg-[#0f766e] text-white font-semibold"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  CS Manager
                </button>
                <button
                  type="button"
                  onClick={() => setUser(DEMO_USERS.agent)}
                  className={`px-3 py-1 rounded-full transition-colors cursor-pointer ${
                    !isManager
                      ? "bg-[#0f766e] text-white font-semibold"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  CS Agent
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={manualRefresh}
                disabled={syncing}
                title="Refresh data dari Supabase"
                className="p-2 rounded-full bg-[#111919] border border-[#1f2e2d] text-zinc-300 hover:text-white cursor-pointer"
              >
                <RefreshCw
                  className={`w-4 h-4 ${syncing ? "animate-spin" : ""}`}
                />
              </button>
            )}

            <button
              type="button"
              onClick={() => setChatOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30 hover:bg-amber-500/25 cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Simulator AI</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingTicket(null);
                setTicketModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#0f766e] hover:bg-[#0d9488] text-white cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tiket Baru</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              title="Keluar"
              className="md:hidden p-2 rounded-full border border-[#1f2e2d] text-zinc-400"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* MOBILE NAV STRIP */}
        <div className="no-print md:hidden border-b border-[#1f2e2d] bg-[#111919] px-4 py-2 overflow-x-auto">
          <div className="flex gap-2 whitespace-nowrap text-xs">
            {(
              [
                ["dashboard", "Dashboard"],
                ["tickets", "Tiket"],
                ["kb", "Knowledge Base"],
                ["reports", "Laporan"],
              ] as [CareTab, string][]
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setTab(k)}
                className={`px-3 py-1.5 rounded-full cursor-pointer ${
                  tab === k
                    ? "bg-[#0f766e] text-white font-semibold"
                    : "bg-[#182424] text-zinc-400"
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        {/* CONTENT BODY */}
        <main className="print-full flex-1 p-4 sm:p-6 space-y-6 max-w-7xl w-full mx-auto">
          {!isSupabaseConfigured && (
            <div className="no-print rounded-2xl px-4 py-2.5 bg-teal-500/10 border border-teal-500/25 flex flex-wrap items-center justify-between gap-2 text-xs text-teal-300">
              <span>
                <strong>Mode Demo Lokal:</strong> Tambahkan{" "}
                <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> &amp;{" "}
                <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>{" "}
                untuk mengaktifkan Supabase Cloud DB &amp; Auth RBAC.
              </span>
              <button
                type="button"
                onClick={handleResetDemo}
                className="underline font-semibold hover:text-white cursor-pointer"
              >
                Reset Data Demo
              </button>
            </div>
          )}

          {/* Print Header */}
          <div className="hidden print:block pb-4 border-b border-gray-300">
            <h2 className="text-xl font-bold">
              Laporan Layanan Pelanggan AI &mdash; PT Magnum Sentosa (MagnumAI
              Care)
            </h2>
            <p className="text-xs">
              Muhammad Galih Huttaqi (241011701029) | Dicetak:{" "}
              {formatDateTime(new Date().toISOString())}
            </p>
          </div>

          {/* ==================== TAB 1: DASHBOARD ==================== */}
          {tab === "dashboard" && (
            <section className="space-y-6">
              {/* Emerald Greeting Strip */}
              <div className="rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 border border-[#1f2e2d] bg-gradient-to-r from-[#0f766e]/20 to-[#111919]">
                <div className="space-y-1.5">
                  <div className="text-xs font-semibold uppercase tracking-wider text-teal-400">
                    Helpdesk Otomatisasi AI &bull; Aktif 24/7
                  </div>
                  <h2 className="text-lg sm:text-xl font-bold text-zinc-50">
                    Halo, {user.fullName} (
                    {isManager ? "CS Manager" : "CS Agent"})
                  </h2>
                  <p className="text-xs sm:text-sm text-zinc-400 max-w-2xl">
                    Pantau rasio penyelesaian otomatis AI, tangani antrean
                    eskalasi prioritas, dan kelola Knowledge Base resmi PT
                    Magnum Sentosa dari satu layar.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <div className="bg-[#111919] border border-[#1f2e2d] rounded-xl px-4 py-2.5 text-center min-w-[96px]">
                    <div className="text-lg font-bold tabular-nums text-zinc-50">
                      {metrics.total}
                    </div>
                    <div className="text-xs text-zinc-400">Total Tiket</div>
                  </div>
                  <div className="bg-[#111919] border border-[#1f2e2d] rounded-xl px-4 py-2.5 text-center min-w-[96px]">
                    <div className="text-lg font-bold tabular-nums text-red-400">
                      {metrics.escList.length}
                    </div>
                    <div className="text-xs text-zinc-400">Eskalasi</div>
                  </div>
                  <div className="bg-[#111919] border border-[#1f2e2d] rounded-xl px-4 py-2.5 text-center min-w-[96px]">
                    <div className="text-lg font-bold tabular-nums text-teal-400">
                      {kb.length}
                    </div>
                    <div className="text-xs text-zinc-400">Artikel KB</div>
                  </div>
                </div>
              </div>

              {/* Asymmetric Bento: SVG Donut Ring + Escalations & Intent Bars */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-5 bg-[#111919] border border-[#1f2e2d] rounded-2xl p-5 flex flex-col justify-between space-y-5">
                  <div>
                    <h3 className="text-sm font-bold text-zinc-50">
                      Efektivitas Resolusi AI
                    </h3>
                    <p className="text-xs text-zinc-400">
                      Perbandingan tiket selesai otomatis AI vs agen manusia
                    </p>
                  </div>

                  <div className="flex items-center justify-center py-2">
                    <div className="relative w-44 h-44 flex items-center justify-center">
                      <svg className="w-44 h-44 -rotate-90" viewBox="0 0 120 120">
                        <circle
                          cx="60"
                          cy="60"
                          r="48"
                          fill="none"
                          stroke="#182424"
                          strokeWidth="12"
                        />
                        <circle
                          cx="60"
                          cy="60"
                          r="48"
                          fill="none"
                          stroke="#14b8a6"
                          strokeWidth="12"
                          strokeLinecap="round"
                          strokeDasharray={donutCirc}
                          strokeDashoffset={donutOffset}
                          className="transition-all duration-500"
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                        <span className="text-3xl font-bold tabular-nums text-zinc-50">
                          {metrics.aiPct}%
                        </span>
                        <span className="text-xs text-zinc-400">
                          Selesai AI
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[#1f2e2d] text-center">
                    <div className="p-2 rounded-xl bg-[#0a0f0f]">
                      <div className="text-sm font-bold tabular-nums text-emerald-400">
                        {metrics.pos}
                      </div>
                      <div className="text-xs text-zinc-400">Positif</div>
                    </div>
                    <div className="p-2 rounded-xl bg-[#0a0f0f]">
                      <div className="text-sm font-bold tabular-nums text-zinc-100">
                        {metrics.net}
                      </div>
                      <div className="text-xs text-zinc-400">Netral</div>
                    </div>
                    <div className="p-2 rounded-xl bg-[#0a0f0f]">
                      <div className="text-sm font-bold tabular-nums text-red-400">
                        {metrics.neg}
                      </div>
                      <div className="text-xs text-zinc-400">Negatif</div>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-7 flex flex-col gap-5">
                  <div className="bg-[#111919] border border-[#1f2e2d] rounded-2xl p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-sm font-bold text-zinc-50">
                          Antrean Eskalasi Prioritas Tinggi
                        </h3>
                        <p className="text-xs text-zinc-400">
                          Keluhan bernada negatif atau klaim mendesak yang
                          dialihkan AI
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setStatusFilter("Eskalasi");
                          setTab("tickets");
                        }}
                        className="text-xs font-semibold text-teal-400 hover:underline cursor-pointer"
                      >
                        Semua Tiket &rarr;
                      </button>
                    </div>

                    <div className="space-y-2.5">
                      {metrics.escList.length === 0 ? (
                        <div className="p-4 rounded-xl bg-[#0a0f0f] text-xs text-center text-zinc-400">
                          Semua eskalasi telah tertangani.
                        </div>
                      ) : (
                        metrics.escList.slice(0, 3).map((t) => (
                          <div
                            key={t.id}
                            className="p-3 rounded-xl bg-[#0a0f0f] border border-[#1f2e2d] border-l-4 border-l-red-500 flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 text-xs">
                                <span className="font-mono font-bold text-teal-400">
                                  {t.ticketCode}
                                </span>
                                <span className="font-semibold text-zinc-100 truncate">
                                  {t.customerName}
                                </span>
                                <span className="px-1.5 py-0.5 rounded-full text-xs bg-red-500/15 text-red-400 border border-red-500/30">
                                  {t.sentiment}
                                </span>
                              </div>
                              <div className="text-xs text-zinc-400 truncate mt-0.5">
                                {t.subject}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingTicket(t);
                                setTicketModalOpen(true);
                              }}
                              className="px-3 py-1.5 rounded-full text-xs font-semibold bg-[#0f766e] hover:bg-[#0d9488] text-white shrink-0 cursor-pointer"
                            >
                              Tangani
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="bg-[#111919] border border-[#1f2e2d] rounded-2xl p-5 space-y-3.5">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-zinc-50">
                        Topik Pertanyaan Terbanyak (Intent NLP)
                      </h3>
                      <span className="text-xs text-zinc-400">
                        Respon AI &lt; 5 dtk
                      </span>
                    </div>
                    <div className="space-y-2.5">
                      {metrics.intentRows.map((row, idx) => (
                        <div key={row.intent} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="font-medium text-zinc-200">
                              {row.intent}
                            </span>
                            <span className="font-mono tabular-nums text-zinc-400">
                              {row.total} tiket
                            </span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-[#0a0f0f] overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${
                                INTENT_COLORS[idx % INTENT_COLORS.length]
                              }`}
                              style={{
                                width: `${Math.round(
                                  (row.total / metrics.maxIntent) * 100
                                )}%`,
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* ==================== TAB 2: TIKET PELANGGAN (CRUD) ==================== */}
          {tab === "tickets" && (
            <section className="space-y-4">
              <div className="bg-[#111919] border border-[#1f2e2d] rounded-2xl p-4 space-y-3">
                <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center">
                  <div className="relative flex-1 min-w-0">
                    <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
                    <input
                      type="text"
                      value={ticketSearch}
                      onChange={(e) => setTicketSearch(e.target.value)}
                      placeholder="Cari ID tiket, nama pelanggan, atau topik keluhan..."
                      className="w-full rounded-xl bg-[#0a0f0f] border border-[#1f2e2d] pl-9 pr-3 py-2 text-xs sm:text-sm text-zinc-100 focus:outline-none focus:border-teal-500"
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className="rounded-xl bg-[#0a0f0f] border border-[#1f2e2d] px-3 py-2 text-xs sm:text-sm text-zinc-100 focus:outline-none focus:border-teal-500"
                    >
                      <option value="ALL">Semua Status</option>
                      <option value="Eskalasi">Eskalasi</option>
                      <option value="Diproses">Diproses Agen</option>
                      <option value="Selesai AI">Selesai AI</option>
                      <option value="Selesai Agen">Selesai Agen</option>
                    </select>
                    <select
                      value={priorityFilter}
                      onChange={(e) => setPriorityFilter(e.target.value)}
                      className="rounded-xl bg-[#0a0f0f] border border-[#1f2e2d] px-3 py-2 text-xs sm:text-sm text-zinc-100 focus:outline-none focus:border-teal-500"
                    >
                      <option value="ALL">Semua Prioritas</option>
                      <option value="Tinggi">Tinggi</option>
                      <option value="Sedang">Sedang</option>
                      <option value="Rendah">Rendah</option>
                    </select>
                    <div className="flex bg-[#0a0f0f] border border-[#1f2e2d] rounded-xl p-0.5 text-xs">
                      <button
                        type="button"
                        onClick={() => setTicketView("cards")}
                        className={`px-2.5 py-1.5 rounded-lg font-medium cursor-pointer ${
                          ticketView === "cards"
                            ? "bg-[#0f766e] text-white font-semibold"
                            : "text-zinc-400"
                        }`}
                      >
                        Kartu
                      </button>
                      <button
                        type="button"
                        onClick={() => setTicketView("table")}
                        className={`px-2.5 py-1.5 rounded-lg font-medium cursor-pointer ${
                          ticketView === "table"
                            ? "bg-[#0f766e] text-white font-semibold"
                            : "text-zinc-400"
                        }`}
                      >
                        Tabel
                      </button>
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
                  <span>
                    Menampilkan {filteredTickets.length} dari {tickets.length}{" "}
                    tiket
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full font-medium border ${
                      isManager
                        ? "bg-teal-500/15 text-teal-400 border-teal-500/30"
                        : "bg-amber-500/15 text-amber-400 border-amber-500/30"
                    }`}
                  >
                    {isManager
                      ? "CS Manager: Akses Penuh (CRUD + Hapus)"
                      : "CS Agent: Hapus Permanen Dikunci (RBAC)"}
                  </span>
                </div>
              </div>

              {ticketView === "cards" ? (
                <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
                  {filteredTickets.length === 0 ? (
                    <div className="lg:col-span-2 xl:col-span-3 bg-[#111919] border border-[#1f2e2d] rounded-2xl p-8 text-center text-xs text-zinc-400">
                      Tidak ada tiket yang cocok dengan filter.
                    </div>
                  ) : (
                    filteredTickets.map((t) => {
                      const stripe =
                        t.priority === "Tinggi"
                          ? "border-t-red-500"
                          : t.priority === "Sedang"
                          ? "border-t-amber-500"
                          : "border-t-teal-500";
                      const stCls =
                        t.status === "Eskalasi"
                          ? "bg-red-500/15 text-red-400 border-red-500/30"
                          : t.status === "Diproses"
                          ? "bg-amber-500/15 text-amber-400 border-amber-500/30"
                          : "bg-emerald-500/15 text-emerald-400 border-emerald-500/30";
                      const sentCls =
                        t.sentiment === "Negatif"
                          ? "bg-red-500/15 text-red-400 border-red-500/30"
                          : t.sentiment === "Positif"
                          ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                          : "bg-[#0a0f0f] text-zinc-400 border-[#1f2e2d]";

                      return (
                        <div
                          key={t.id}
                          className={`bg-[#111919] border border-[#1f2e2d] border-t-4 ${stripe} rounded-2xl p-4 flex flex-col justify-between space-y-3`}
                        >
                          <div className="space-y-2">
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0 flex-1">
                                <span className="font-mono text-xs font-bold text-teal-400">
                                  {t.ticketCode}
                                </span>
                                <span className="font-bold text-sm text-zinc-100 truncate">
                                  {t.customerName}
                                </span>
                              </div>
                              <span
                                className={`text-xs px-2 py-0.5 rounded-full font-medium border shrink-0 ${stCls}`}
                              >
                                {t.status}
                              </span>
                            </div>
                            <p className="text-xs sm:text-sm text-zinc-200 break-words">
                              {t.subject}
                            </p>
                            <div className="flex flex-wrap gap-1.5 text-xs">
                              <span className="px-2 py-0.5 rounded-full bg-teal-500/15 text-teal-400 border border-teal-500/30">
                                {t.intent}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-full border ${sentCls}`}
                              >
                                {t.sentiment}
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-[#0a0f0f] text-zinc-400 border border-[#1f2e2d]">
                                {t.channel}
                              </span>
                            </div>
                            <div className="text-xs text-zinc-400 pt-1">
                              Penangan:{" "}
                              <strong className="text-zinc-200">
                                {t.handler}
                              </strong>{" "}
                              &bull; {formatDateTime(t.createdAt)}
                            </div>
                          </div>
                          <div className="pt-3 border-t border-[#1f2e2d] flex flex-wrap justify-end gap-2 no-print">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingTicket(t);
                                setTicketModalOpen(true);
                              }}
                              className="px-3 py-1.5 rounded-full text-xs font-medium bg-[#182424] border border-[#1f2e2d] text-zinc-200 hover:bg-[#1f3030] cursor-pointer"
                            >
                              Edit / Balas
                            </button>
                            <button
                              type="button"
                              disabled={!isManager}
                              onClick={() => handleDeleteTicket(t)}
                              className={`px-3 py-1.5 rounded-full text-xs font-medium border ${
                                isManager
                                  ? "bg-red-500/15 text-red-400 border-red-500/30 hover:bg-red-500/25 cursor-pointer"
                                  : "border-[#1f2e2d] text-zinc-500 opacity-45 cursor-not-allowed"
                              }`}
                            >
                              Hapus
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              ) : (
                <div className="bg-[#111919] border border-[#1f2e2d] rounded-2xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse table-fixed min-w-[820px]">
                      <thead>
                        <tr className="border-b border-[#1f2e2d] bg-[#0e1515] text-xs text-zinc-400">
                          <th className="py-3 px-4 font-medium">
                            Tiket &amp; Pelanggan
                          </th>
                          <th className="py-3 px-3 font-medium">
                            Keluhan &amp; Intent
                          </th>
                          <th className="py-3 px-3 font-medium text-center">
                            Sentimen
                          </th>
                          <th className="py-3 px-3 font-medium text-center">
                            Prioritas
                          </th>
                          <th className="py-3 px-3 font-medium text-center">
                            Status
                          </th>
                          <th className="py-3 px-4 font-medium text-right no-print">
                            Aksi
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#182424] text-sm">
                        {filteredTickets.length === 0 && (
                          <tr>
                            <td
                              colSpan={6}
                              className="py-10 px-4 text-center text-xs text-zinc-400"
                            >
                              Tidak ada tiket yang cocok dengan filter.
                            </td>
                          </tr>
                        )}
                        {filteredTickets.map((t) => (
                          <tr
                            key={t.id}
                            className="hover:bg-[#182424]/60 transition-colors"
                          >
                            <td className="py-3 px-4">
                              <div className="font-mono text-xs font-bold text-teal-400">
                                {t.ticketCode}
                              </div>
                              <div className="font-semibold text-sm text-zinc-100">
                                {t.customerName}
                              </div>
                              <div className="text-xs text-zinc-400">
                                {t.channel} &bull; {formatDateTime(t.createdAt)}
                              </div>
                            </td>
                            <td className="py-3 px-3 max-w-xs align-top">
                              <div className="text-xs sm:text-sm font-medium text-zinc-100 break-words">
                                {t.subject}
                              </div>
                              <div className="text-xs text-zinc-400">
                                {t.intent}
                              </div>
                            </td>
                            <td className="py-3 px-3 text-center text-xs">
                              {t.sentiment}
                            </td>
                            <td className="py-3 px-3 text-center text-xs">
                              {t.priority}
                            </td>
                            <td className="py-3 px-3 text-center text-xs font-medium text-teal-300">
                              {t.status}
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap no-print align-top">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingTicket(t);
                                  setTicketModalOpen(true);
                                }}
                                className="px-2.5 py-1 rounded-full text-xs bg-[#182424] border border-[#1f2e2d] text-zinc-200 mr-1.5 cursor-pointer"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                disabled={!isManager}
                                onClick={() => handleDeleteTicket(t)}
                                className={`px-2.5 py-1 rounded-full text-xs border ${
                                  isManager
                                    ? "bg-red-500/15 text-red-400 border-red-500/30 cursor-pointer"
                                    : "border-[#1f2e2d] text-zinc-500 opacity-45 cursor-not-allowed"
                                }`}
                              >
                                Hapus
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* ==================== TAB 3: KNOWLEDGE BASE AI (CRUD) ==================== */}
          {tab === "kb" && (
            <section className="space-y-4">
              <div className="bg-[#111919] border border-[#1f2e2d] rounded-2xl p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-zinc-50">
                    Knowledge Base Resmi AI (RAG Grounding)
                  </h2>
                  <p className="text-xs text-zinc-400">
                    Artikel SOP &amp; FAQ yang langsung dipakai oleh Simulator
                    AI untuk menjawab pelanggan.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingKb(null);
                    setKbModalOpen(true);
                  }}
                  className="px-4 py-2 rounded-full text-xs font-semibold bg-[#0f766e] hover:bg-[#0d9488] text-white whitespace-nowrap shrink-0 cursor-pointer"
                >
                  + Tambah Artikel KB
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                {kbCategories.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setKbCatFilter(c)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer ${
                      kbCatFilter === c
                        ? "bg-[#0f766e] text-white font-semibold"
                        : "bg-[#111919] border border-[#1f2e2d] text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    {c === "ALL" ? "Semua Kategori" : c}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredKb.map((k) => (
                  <div
                    key={k.id}
                    className="bg-[#111919] border border-[#1f2e2d] rounded-2xl p-5 flex flex-col justify-between space-y-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-bold text-zinc-100">
                          {k.title}
                        </h3>
                        <span className="text-xs px-2.5 py-0.5 rounded-full font-medium bg-teal-500/15 text-teal-400 border border-teal-500/30 shrink-0">
                          {k.category}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-400 leading-relaxed">
                        {k.answer}
                      </p>
                      <div className="flex flex-wrap gap-1 pt-1">
                        {k.keywords
                          .split(",")
                          .map((w) => w.trim())
                          .filter(Boolean)
                          .map((w) => (
                            <span
                              key={w}
                              className="text-xs px-2 py-0.5 rounded-md font-mono bg-[#0a0f0f] text-zinc-400 border border-[#1f2e2d]"
                            >
                              {w}
                            </span>
                          ))}
                      </div>
                    </div>
                    <div className="pt-3 border-t border-[#1f2e2d] flex justify-end gap-2 no-print">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingKb(k);
                          setKbModalOpen(true);
                        }}
                        className="px-3 py-1.5 rounded-full text-xs font-medium bg-[#182424] border border-[#1f2e2d] text-zinc-200 hover:bg-[#1f3030] cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={!isManager}
                        onClick={() => handleDeleteKb(k)}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium border ${
                          isManager
                            ? "bg-red-500/15 text-red-400 border-red-500/30 hover:bg-red-500/25 cursor-pointer"
                            : "border-[#1f2e2d] text-zinc-500 opacity-45 cursor-not-allowed"
                        }`}
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* ==================== TAB 4: LAPORAN SLA & EXPORT ==================== */}
          {tab === "reports" && (
            <section className="space-y-5">
              <div className="no-print bg-[#111919] border border-[#1f2e2d] rounded-2xl p-5 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h2 className="text-sm font-bold text-zinc-50">
                    Laporan Performa Layanan &amp; Efisiensi AI
                  </h2>
                  <p className="text-xs text-zinc-400">
                    Unduh laporan resmi PT Magnum Sentosa dalam format CSV atau
                    cetak langsung ke PDF.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleExportTickets}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#0f766e] hover:bg-[#0d9488] text-white cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export Tiket (CSV)</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportKb}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium bg-[#182424] border border-[#1f2e2d] text-zinc-200 hover:bg-[#1f3030] cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export KB (CSV)</span>
                  </button>
                  <button
                    type="button"
                    onClick={handlePrintPDF}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium bg-[#182424] border border-[#1f2e2d] text-zinc-200 hover:bg-[#1f3030] cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Cetak / PDF</span>
                  </button>
                </div>
              </div>

              <div className="bg-[#111919] border border-[#1f2e2d] rounded-2xl overflow-hidden">
                <div className="px-5 py-4 border-b border-[#1f2e2d] flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-zinc-50">
                      Matriks Penyelesaian AI vs Agen per Kategori
                    </h3>
                    <p className="text-xs text-zinc-400">
                      Evaluasi beban layanan pelanggan PT Magnum Sentosa
                    </p>
                  </div>
                  <span className="text-xs px-2.5 py-1 rounded-full font-semibold bg-teal-500/15 text-teal-400 border border-teal-500/30">
                    {metrics.aiPct}% Auto-AI
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[680px]">
                    <thead>
                      <tr className="border-b border-[#1f2e2d] bg-[#0e1515] text-xs text-zinc-400">
                        <th className="py-3 px-4 font-medium">
                          Kategori Intent
                        </th>
                        <th className="py-3 px-3 font-medium text-center">
                          Total
                        </th>
                        <th className="py-3 px-3 font-medium text-center">
                          Selesai AI
                        </th>
                        <th className="py-3 px-3 font-medium text-center">
                          Agen / Eskalasi
                        </th>
                        <th className="py-3 px-4 font-medium">
                          Tingkat Otomatisasi AI
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#182424] text-xs sm:text-sm">
                      {metrics.intentRows.map((r) => {
                        const pct =
                          r.total > 0 ? Math.round((r.ai / r.total) * 100) : 0;
                        return (
                          <tr key={r.intent}>
                            <td className="py-3 px-4 font-semibold text-zinc-100">
                              {r.intent}
                            </td>
                            <td className="py-3 px-3 text-center tabular-nums">
                              {r.total}
                            </td>
                            <td className="py-3 px-3 text-center tabular-nums font-bold text-teal-400">
                              {r.ai}
                            </td>
                            <td className="py-3 px-3 text-center tabular-nums text-zinc-400">
                              {r.agent}
                            </td>
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-2.5">
                                <div className="flex-1 h-2 rounded-full bg-[#0a0f0f] overflow-hidden">
                                  <div
                                    className="h-full rounded-full bg-teal-400 transition-all duration-300"
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                                <span className="font-mono text-xs tabular-nums w-10 text-right">
                                  {pct}%
                                </span>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}
        </main>
      </div>

      {/* MODALS & DRAWERS */}
      {chatOpen && (
        <ChatDrawer
          kbList={kb}
          onClose={() => setChatOpen(false)}
          onCreateAutoTicket={handleAutoTicketFromChat}
        />
      )}

      {ticketModalOpen && (
        <TicketModal
          key={editingTicket?.id ?? "new-ticket"}
          editing={editingTicket}
          defaultHandler={
            isManager ? `CS Manager - ${user.fullName}` : `CS Agent - ${user.fullName}`
          }
          onClose={() => setTicketModalOpen(false)}
          onSave={handleSaveTicket}
        />
      )}

      {kbModalOpen && (
        <KbModal
          key={editingKb?.id ?? "new-kb"}
          editing={editingKb}
          onClose={() => setKbModalOpen(false)}
          onSave={handleSaveKb}
        />
      )}
    </div>
  );
}
