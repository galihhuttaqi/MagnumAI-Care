"use client";

import React, { useState } from "react";
import { X } from "lucide-react";
import { Ticket, TicketPayload } from "@/types/care";
import { INTENT_OPTIONS } from "@/lib/seedData";

function getSaveErrorMessage(error: unknown): string {
  if (typeof error === "object" && error !== null && "message" in error) {
    const message =
      typeof error.message === "string" ? error.message : "Gagal menyimpan tiket.";
    const code =
      "code" in error && typeof error.code === "string"
        ? ` (${error.code})`
        : "";
    const details =
      "details" in error && typeof error.details === "string"
        ? ` ${error.details}`
        : "";
    const hint =
      "hint" in error && typeof error.hint === "string" && error.hint
        ? ` Hint: ${error.hint}`
        : "";

    return `${message}${code}${details}${hint}`;
  }

  if (error instanceof Error) return error.message;

  return "Gagal menyimpan tiket.";
}

interface TicketModalProps {
  editing: Ticket | null;
  defaultHandler: string;
  onClose: () => void;
  onSave: (payload: TicketPayload, editing: Ticket | null) => Promise<void>;
}

export default function TicketModal({
  editing,
  defaultHandler,
  onClose,
  onSave,
}: TicketModalProps) {
  const [customerName, setCustomerName] = useState(editing?.customerName ?? "");
  const [channel, setChannel] = useState<Ticket["channel"]>(
    editing?.channel ?? "Web Chat"
  );
  const [subject, setSubject] = useState(editing?.subject ?? "");
  const [intent, setIntent] = useState(editing?.intent ?? INTENT_OPTIONS[0]);
  const [sentiment, setSentiment] = useState<Ticket["sentiment"]>(
    editing?.sentiment ?? "Netral"
  );
  const [priority, setPriority] = useState<Ticket["priority"]>(
    editing?.priority ?? "Sedang"
  );
  const [status, setStatus] = useState<Ticket["status"]>(
    editing?.status ?? "Eskalasi"
  );
  const [handler, setHandler] = useState(editing?.handler ?? defaultHandler);
  const [reply, setReply] = useState(editing?.reply ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await onSave(
        {
          customerName: customerName.trim(),
          channel,
          subject: subject.trim(),
          intent,
          sentiment,
          priority,
          status,
          handler: handler.trim(),
          reply: reply.trim(),
        },
        editing
      );
      onClose();
    } catch (err) {
      setError(getSaveErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-[#111919] border border-[#1f2e2d] rounded-2xl w-full max-w-2xl max-h-[calc(100vh-2rem)] shadow-2xl overflow-hidden my-auto flex flex-col">
        <div className="shrink-0 px-5 py-4 border-b border-[#1f2e2d] flex items-center justify-between gap-3">
          <h3 className="text-base font-bold text-zinc-50 min-w-0 truncate">
            {editing
              ? `Edit / Balas Tiket ${editing.ticketCode}`
              : "Buat Tiket Pelanggan Baru"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 cursor-pointer"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5 overflow-y-auto">
          {error && (
            <div className="rounded-xl px-3 py-2 text-xs bg-red-500/10 border border-red-500/30 text-red-300">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-400">
                Nama Pelanggan
              </label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Budi Santoso"
                className="w-full rounded-xl bg-[#0a0f0f] border border-[#1f2e2d] px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-teal-500"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-400">
                Saluran
              </label>
              <select
                value={channel}
                onChange={(e) =>
                  setChannel(e.target.value as Ticket["channel"])
                }
                className="w-full rounded-xl bg-[#0a0f0f] border border-[#1f2e2d] px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-teal-500"
              >
                <option value="Web Chat">Web Chat</option>
                <option value="WhatsApp">WhatsApp</option>
                <option value="Email">Email</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-medium text-zinc-400">
              Pesan / Keluhan Pelanggan
            </label>
            <textarea
              rows={2}
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full rounded-xl bg-[#0a0f0f] border border-[#1f2e2d] px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-teal-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-400">
                Intent
              </label>
              <select
                value={intent}
                onChange={(e) => setIntent(e.target.value)}
                className="w-full rounded-xl bg-[#0a0f0f] border border-[#1f2e2d] px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-teal-500"
              >
                {INTENT_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-400">
                Sentimen
              </label>
              <select
                value={sentiment}
                onChange={(e) =>
                  setSentiment(e.target.value as Ticket["sentiment"])
                }
                className="w-full rounded-xl bg-[#0a0f0f] border border-[#1f2e2d] px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-teal-500"
              >
                <option value="Positif">Positif</option>
                <option value="Netral">Netral</option>
                <option value="Negatif">Negatif</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-400">
                Prioritas
              </label>
              <select
                value={priority}
                onChange={(e) =>
                  setPriority(e.target.value as Ticket["priority"])
                }
                className="w-full rounded-xl bg-[#0a0f0f] border border-[#1f2e2d] px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-teal-500"
              >
                <option value="Tinggi">Tinggi</option>
                <option value="Sedang">Sedang</option>
                <option value="Rendah">Rendah</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-400">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as Ticket["status"])}
                className="w-full rounded-xl bg-[#0a0f0f] border border-[#1f2e2d] px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-teal-500"
              >
                <option value="Eskalasi">Eskalasi</option>
                <option value="Diproses">Diproses</option>
                <option value="Selesai AI">Selesai AI</option>
                <option value="Selesai Agen">Selesai Agen</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-400">
                Penangan
              </label>
              <input
                type="text"
                value={handler}
                onChange={(e) => setHandler(e.target.value)}
                className="w-full rounded-xl bg-[#0a0f0f] border border-[#1f2e2d] px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-teal-500"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-medium text-zinc-400">
              Balasan / Solusi
            </label>
            <textarea
              rows={2}
              value={reply}
              onChange={(e) => setReply(e.target.value)}
              placeholder="Tulis balasan agen atau ringkasan penyelesaian..."
              className="w-full rounded-xl bg-[#0a0f0f] border border-[#1f2e2d] px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-teal-500"
            />
          </div>

          <div className="sticky bottom-[-1.25rem] z-10 -mx-5 -mb-5 mt-1 px-5 py-3 border-t border-[#1f2e2d] bg-[#111919] flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto px-4 py-2 rounded-full text-xs font-medium bg-[#182424] border border-[#1f2e2d] text-zinc-200 hover:bg-[#1f3030] cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="w-full sm:w-auto px-4 py-2 rounded-full text-xs font-semibold bg-[#0f766e] hover:bg-[#0d9488] text-white disabled:opacity-50 cursor-pointer"
            >
              {saving ? "Menyimpan..." : "Simpan Tiket"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
