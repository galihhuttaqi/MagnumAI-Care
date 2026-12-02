"use client";

import React, { useState } from "react";
import { Lock, Mail, MessageSquareText, ShieldCheck, User } from "lucide-react";
import { isSupabaseConfigured } from "@/lib/supabase";
import { signInCare, signUpCare } from "@/lib/careService";
import { CareRole, CareUser } from "@/types/care";

interface LoginViewProps {
  onSuccess: (user: CareUser) => void;
  onDemoLogin: (role: CareRole) => void;
}

export default function LoginView({ onSuccess, onDemoLogin }: LoginViewProps) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("galih@magnumsentosa.co.id");
  const [password, setPassword] = useState("MagnumAI2026!");
  const [role, setRole] = useState<CareRole>("manager");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    if (!isSupabaseConfigured) {
      onDemoLogin(role);
      return;
    }

    setLoading(true);
    try {
      if (mode === "login") {
        const u = await signInCare(email, password);
        if (u) onSuccess(u);
      } else {
        const res = await signUpCare(
          fullName.trim() || "Admin Magnum",
          email,
          password,
          role
        );
        if (res.needsConfirmation) {
          setMessage({
            type: "success",
            text: "Akun terdaftar! Cek email untuk konfirmasi (atau matikan Confirm Email di Supabase Auth).",
          });
        } else if (res.user) {
          onSuccess(res.user);
        }
      }
    } catch (err) {
      setMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Autentikasi gagal.",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 bg-[#0a0f0f] text-zinc-100">
      <div className="w-full max-w-2xl bg-[#111919] border border-[#1f2e2d] rounded-2xl overflow-hidden shadow-2xl grid grid-cols-1 md:grid-cols-12">
        {/* Left Deep Emerald Brand Panel */}
        <div className="md:col-span-5 p-6 sm:p-7 flex flex-col justify-between space-y-6 bg-[#0d5c56] text-white">
          <div className="space-y-3">
            <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center">
              <MessageSquareText className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold tracking-tight">MagnumAI Care</h1>
            <p className="text-xs text-teal-100 leading-relaxed">
              Platform Otomatisasi Layanan Pelanggan Berbasis Kecerdasan Buatan
              &mdash; PT Magnum Sentosa.
            </p>
          </div>

          <div className="space-y-2.5 text-xs text-teal-50">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-400" />
              <span>Respon AI Instan &lt; 5 Detik (24/7)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-400" />
              <span>Knowledge Base RAG Resmi</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-400" />
              <span>Auto-Eskalasi Sentimen Negatif</span>
            </div>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="md:col-span-7 p-6 sm:p-7 space-y-5">
          <div>
            <h2 className="text-lg font-bold text-zinc-50">
              Masuk ke Helpdesk
            </h2>
            <p className="text-xs text-zinc-400">
              Portal CS Manager &amp; CS Agent PT Magnum Sentosa
            </p>
          </div>

          {isSupabaseConfigured && (
            <div className="grid grid-cols-2 p-1 rounded-xl bg-[#0a0f0f] border border-[#1f2e2d] text-xs">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setMessage(null);
                }}
                className={`py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                  mode === "login"
                    ? "bg-[#0f766e] text-white"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                Masuk (Login)
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("register");
                  setMessage(null);
                }}
                className={`py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                  mode === "register"
                    ? "bg-[#0f766e] text-white"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                Daftar Akun
              </button>
            </div>
          )}

          {message && (
            <div
              className={`rounded-xl px-3.5 py-2.5 text-xs border ${
                message.type === "error"
                  ? "bg-red-500/10 border-red-500/30 text-red-300"
                  : "bg-teal-500/10 border-teal-500/30 text-teal-300"
              }`}
            >
              {message.text}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === "register" && isSupabaseConfigured && (
              <div className="space-y-1">
                <label className="block text-xs font-medium text-zinc-400">
                  Nama Lengkap
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Muhammad Galih Huttaqi"
                    className="w-full rounded-xl bg-[#0a0f0f] border border-[#1f2e2d] pl-9 pr-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-teal-500"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-400">
                Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl bg-[#0a0f0f] border border-[#1f2e2d] pl-9 pr-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-teal-500"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-400">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl bg-[#0a0f0f] border border-[#1f2e2d] pl-9 pr-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-teal-500"
                />
              </div>
            </div>

            {(mode === "register" || !isSupabaseConfigured) && (
              <div className="space-y-1">
                <label className="block text-xs font-medium text-zinc-400">
                  Role Akses (RBAC)
                </label>
                <div className="relative">
                  <ShieldCheck className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as CareRole)}
                    className="w-full rounded-xl bg-[#0a0f0f] border border-[#1f2e2d] pl-9 pr-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-teal-500"
                  >
                    <option value="manager">CS Manager (Akses Penuh)</option>
                    <option value="agent">
                      CS Agent (Hapus Permanen Dikunci)
                    </option>
                  </select>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-full py-2.5 text-sm font-semibold bg-[#0f766e] hover:bg-[#0d9488] text-white transition-colors disabled:opacity-50 cursor-pointer"
            >
              {loading
                ? "Memproses..."
                : mode === "register" && isSupabaseConfigured
                ? "Daftar & Masuk"
                : "Masuk Portal"}
            </button>
          </form>

          {!isSupabaseConfigured && (
            <div className="pt-3 border-t border-[#1f2e2d] grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onDemoLogin("manager")}
                className="rounded-full py-2 text-xs font-medium bg-[#182424] border border-[#1f2e2d] hover:bg-[#1f3030] text-zinc-100 cursor-pointer"
              >
                Demo Manager
              </button>
              <button
                type="button"
                onClick={() => onDemoLogin("agent")}
                className="rounded-full py-2 text-xs font-medium bg-[#182424] border border-[#1f2e2d] hover:bg-[#1f3030] text-zinc-100 cursor-pointer"
              >
                Demo Agent
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
