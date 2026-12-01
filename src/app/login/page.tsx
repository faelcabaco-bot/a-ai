"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogIn, UserPlus } from "lucide-react";
import { useStore } from "@/context/StoreContext";

export default function LoginPage() {
  const router = useRouter();
  const { refreshUser, notify } = useStore();
  const [mode, setMode] = useState<"login" | "register">("login");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const endpoint =
        mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login"
          ? { email, password }
          : { name, email, phone: phone || undefined, password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro na autenticação");

      await refreshUser();
      notify(
        mode === "login"
          ? `Bem-vindo de volta, ${data.user.name}!`
          : "Conta criada com sucesso!",
        "success"
      );

      if (data.user.role === "ADMIN") router.push("/admin");
      else if (data.user.role !== "CUSTOMER") router.push("/equipe");
      else router.push("/conta");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao autenticar");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="glass-card rounded-3xl p-7 space-y-6">
        <div className="flex rounded-2xl bg-purple-950/80 p-1 border border-purple-500/25">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError("");
            }}
            className={`flex-1 py-2.5 rounded-xl text-xs font-extrabold transition flex items-center justify-center gap-1.5 ${
              mode === "login"
                ? "bg-yellow-400 text-purple-950"
                : "text-purple-200 hover:text-white"
            }`}
          >
            <LogIn className="w-4 h-4" /> Entrar
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError("");
            }}
            className={`flex-1 py-2.5 rounded-xl text-xs font-extrabold transition flex items-center justify-center gap-1.5 ${
              mode === "register"
                ? "bg-yellow-400 text-purple-950"
                : "text-purple-200 hover:text-white"
            }`}
          >
            <UserPlus className="w-4 h-4" /> Criar Conta
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "register" && (
            <>
              <div>
                <label className="block text-xs font-bold text-purple-200 mb-1">
                  Nome completo
                </label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Seu nome"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-purple-950/85 border border-purple-500/30 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-purple-200 mb-1">
                  WhatsApp / Telefone
                </label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="(24) 99999-9999"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-purple-950/85 border border-purple-500/30 text-sm text-white"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-bold text-purple-200 mb-1">
              E-mail
            </label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seu@email.com"
              className="w-full px-3.5 py-2.5 rounded-xl bg-purple-950/85 border border-purple-500/30 text-sm text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-purple-200 mb-1">
              Senha
            </label>
            <input
              required
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 rounded-xl bg-purple-950/85 border border-purple-500/30 text-sm text-white"
            />
          </div>

          {error && (
            <p className="text-xs text-rose-300 bg-rose-950/60 p-3 rounded-xl border border-rose-500/30">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-2xl bg-yellow-400 hover:bg-yellow-300 text-purple-950 font-black text-sm shadow-lg transition"
          >
            {loading
              ? "Processando..."
              : mode === "login"
              ? "Entrar na Top Açaíteria"
              : "Criar Minha Conta"}
          </button>
        </form>

        <div className="text-center text-xs text-purple-300">
          <Link href="/recuperar-senha" className="hover:text-yellow-300 underline">
            Esqueci minha senha
          </Link>
        </div>
      </div>
    </div>
  );
}
