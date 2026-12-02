"use client";

import React, { useState } from "react";
import { Send, X } from "lucide-react";
import { ChatMessage, KbArticle, TicketPayload } from "@/types/care";
import { analyzeCustomerMessage } from "@/lib/seedData";

interface ChatDrawerProps {
  kbList: KbArticle[];
  onClose: () => void;
  onCreateAutoTicket: (payload: TicketPayload) => Promise<string>;
}

const QUICK_PROMPTS = [
  {
    label: "Cek Pengiriman",
    text: "Cara cek status pengiriman pesanan #MG-8821?",
    danger: false,
  },
  {
    label: "Error AC E4",
    text: "Smart AC Magnum muncul error E4, gimana cara resetnya?",
    danger: false,
  },
  {
    label: "Klaim Garansi",
    text: "Syarat klaim garansi resmi produk PT Magnum Sentosa?",
    danger: false,
  },
  {
    label: "Komplain Marah",
    text: "Saya sangat kecewa! Barang datang penyok dan rusak, minta refund sekarang!",
    danger: true,
  },
];

export default function ChatDrawer({
  kbList,
  onClose,
  onCreateAutoTicket,
}: ChatDrawerProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "m0",
      sender: "ai",
      text: "Halo! Saya MagnumAI Care, asisten AI resmi PT Magnum Sentosa. Ada yang bisa saya bantu terkait pengiriman, garansi, atau panduan produk?",
      meta: "Online 24/7 • RAG Knowledge Base Active",
    },
  ]);
  const [input, setInput] = useState("");
  const [inspector, setInspector] = useState(
    "Kirim pesan untuk melihat deteksi Intent, Sentimen & RAG Confidence..."
  );
  const [busy, setBusy] = useState(false);

  async function processMessage(text: string) {
    if (!text.trim() || busy) return;
    setBusy(true);
    const clean = text.trim();
    setMessages((prev) => [
      ...prev,
      {
        id: `u-${Date.now()}`,
        sender: "user",
        text: clean,
        meta: "Pelanggan • Baru saja",
      },
    ]);

    try {
      const res = analyzeCustomerMessage(clean, kbList);
      if (res.shouldEscalate) {
        const code = await onCreateAutoTicket({
          customerName: "Pelanggan Web Chat",
          channel: "Web Chat",
          subject: clean,
          intent: res.intent,
          sentiment: res.sentiment,
          priority: "Tinggi",
          status: "Eskalasi",
          handler: "Antrean Agen Prioritas",
          reply: `Eskalasi otomatis AI (Confidence ${res.confidence}%, Sentimen ${res.sentiment}).`,
        });

        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            sender: "ai",
            text: `Mohon maaf atas kendala Anda. Tiket eskalasi (${code}) telah dibuat otomatis dan diteruskan ke Agen CS Prioritas PT Magnum Sentosa.`,
            meta: `Eskalasi Otomatis • ${code}`,
          },
        ]);
        setInspector(
          `AI Triage: ${res.intent} • Sentimen ${res.sentiment} • Confidence ${res.confidence}% → Tiket Eskalasi ${code}`
        );
      } else {
        const kbTitle = res.bestKb?.title || "SOP Umum";
        const answer = res.bestKb?.answer || "Terima kasih telah menghubungi kami.";
        const code = await onCreateAutoTicket({
          customerName: "Pelanggan Web Chat",
          channel: "Web Chat",
          subject: clean,
          intent: res.intent,
          sentiment: res.sentiment,
          priority: "Rendah",
          status: "Selesai AI",
          handler: "MagnumAI Bot",
          reply: `Dijawab otomatis dari KB: ${kbTitle} (Confidence ${res.confidence}%).`,
        });

        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            sender: "ai",
            text: answer,
            meta: `Auto-Reply AI • Confidence ${res.confidence}% • KB: ${kbTitle}`,
          },
        ]);
        setInspector(
          `AI Triage: ${res.intent} • Confidence ${res.confidence}% • Selesai Otomatis (${code})`
        );
      }
    } finally {
      setBusy(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const v = input;
    setInput("");
    processMessage(v);
  }

  return (
    <div className="no-print fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex justify-end">
      <div className="bg-[#111919] border-l border-[#1f2e2d] w-full max-w-md h-full flex flex-col shadow-2xl">
        <div className="px-5 py-4 border-b border-[#1f2e2d] bg-[#0f766e]/15 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-zinc-50">
              Simulator Live Chat AI
            </h3>
            <p className="text-xs text-zinc-400">
              Terhubung real-time ke Knowledge Base &amp; Tiket
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 cursor-pointer"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-4 py-2.5 border-b border-[#1f2e2d] flex flex-wrap gap-1.5">
          {QUICK_PROMPTS.map((q) => (
            <button
              key={q.label}
              type="button"
              disabled={busy}
              onClick={() => processMessage(q.text)}
              className={`text-xs px-2.5 py-1 rounded-full border cursor-pointer ${
                q.danger
                  ? "bg-red-500/15 text-red-400 border-red-500/30 hover:bg-red-500/25"
                  : "bg-[#0a0f0f] text-zinc-300 border-[#1f2e2d] hover:border-teal-500"
              }`}
            >
              {q.label}
            </button>
          ))}
        </div>

        <div className="flex-1 p-4 space-y-3 overflow-y-auto bg-[#0a0f0f]">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex ${
                m.sender === "user" ? "justify-end" : "justify-start"
              }`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm space-y-1 ${
                  m.sender === "user"
                    ? "bg-[#0f766e] text-white"
                    : "bg-[#111919] border border-[#1f2e2d] text-zinc-100"
                }`}
              >
                <div>{m.text}</div>
                <div className="text-xs opacity-70">{m.meta}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="px-4 py-2.5 border-t border-[#1f2e2d] bg-[#0e1515] text-xs text-teal-300">
          {inspector}
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-3 border-t border-[#1f2e2d] flex gap-2"
        >
          <input
            type="text"
            required
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ketik pesan sebagai pelanggan..."
            className="flex-1 rounded-xl bg-[#0a0f0f] border border-[#1f2e2d] px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-teal-500 min-w-0"
          />
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#0f766e] hover:bg-[#0d9488] text-white disabled:opacity-50 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Kirim</span>
          </button>
        </form>
      </div>
    </div>
  );
}
