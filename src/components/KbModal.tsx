"use client";

import React, { useState } from "react";
import { X } from "lucide-react";
import { KbArticle, KbPayload } from "@/types/care";
import { INTENT_OPTIONS } from "@/lib/seedData";

interface KbModalProps {
  editing: KbArticle | null;
  onClose: () => void;
  onSave: (payload: KbPayload, editing: KbArticle | null) => Promise<void>;
}

export default function KbModal({ editing, onClose, onSave }: KbModalProps) {
  const [title, setTitle] = useState(editing?.title ?? "");
  const [category, setCategory] = useState(
    editing?.category ?? INTENT_OPTIONS[0]
  );
  const [keywords, setKeywords] = useState(editing?.keywords ?? "");
  const [answer, setAnswer] = useState(editing?.answer ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await onSave(
        {
          title: title.trim(),
          category,
          keywords: keywords.trim(),
          answer: answer.trim(),
        },
        editing
      );
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menyimpan artikel KB."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-[#111919] border border-[#1f2e2d] rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden my-auto">
        <div className="px-5 py-4 border-b border-[#1f2e2d] flex items-center justify-between">
          <h3 className="text-base font-bold text-zinc-50">
            {editing
              ? "Edit Artikel Knowledge Base AI"
              : "Tambah Artikel Knowledge Base AI"}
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

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
          {error && (
            <div className="rounded-xl px-3 py-2 text-xs bg-red-500/10 border border-red-500/30 text-red-300">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-400">
                Judul SOP / FAQ
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Kebijakan Cashback Desember"
                className="w-full rounded-xl bg-[#0a0f0f] border border-[#1f2e2d] px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-teal-500"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-400">
                Kategori Intent
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl bg-[#0a0f0f] border border-[#1f2e2d] px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-teal-500"
              >
                {INTENT_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-medium text-zinc-400">
              Kata Kunci Pemicu AI (pisahkan dengan koma)
            </label>
            <input
              type="text"
              required
              value={keywords}
              onChange={(e) => setKeywords(e.target.value)}
              placeholder="promo, diskon, cashback, voucher"
              className="w-full rounded-xl bg-[#0a0f0f] border border-[#1f2e2d] px-3 py-2 text-sm font-mono text-zinc-100 focus:outline-none focus:border-teal-500"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-medium text-zinc-400">
              Jawaban Standar AI (RAG Grounding)
            </label>
            <textarea
              rows={4}
              required
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Tulis jawaban resmi PT Magnum Sentosa..."
              className="w-full rounded-xl bg-[#0a0f0f] border border-[#1f2e2d] px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-teal-500"
            />
          </div>

          <div className="pt-3 border-t border-[#1f2e2d] flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full text-xs font-medium bg-[#182424] border border-[#1f2e2d] text-zinc-200 hover:bg-[#1f3030] cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-full text-xs font-semibold bg-[#0f766e] hover:bg-[#0d9488] text-white disabled:opacity-50 cursor-pointer"
            >
              {saving ? "Menyimpan..." : "Simpan Artikel"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
