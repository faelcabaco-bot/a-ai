"use client";

import React, { useState } from "react";
import Link from "next/link";
import { KeyRound } from "lucide-react";
import { useStore } from "@/context/StoreContext";

export default function RecuperarSenhaPage() {
  const { notify } = useStore();
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [step, setStep] = useState<"request" | "reset">("request");
  const [info, setInfo] = useState("");

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const data = await res.json();
    if (res.ok) {
      setInfo(data.message);
      if (data.previewResetToken) setToken(data.previewResetToken);
      setStep("reset");
    } else {
      notify(data.error || "Erro ao solicitar redefinição", "error");
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/auth/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, password }),
    });
    const data = await res.json();
    if (res.ok) {
      notify("Senha atualizada! Faça login.", "success");
      setInfo("Senha redefinida com sucesso.");
    } else {
      notify(data.error || "Erro ao redefinir senha", "error");
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="glass-card rounded-3xl p-7 space-y-5">
        <div className="flex items-center gap-2.5">
          <KeyRound className="w-6 h-6 text-yellow-400" />
          <h1 className="text-xl font-black text-white">Recuperar Senha</h1>
        </div>

        {info && (
          <div className="p-3 rounded-xl bg-purple-900/70 border border-yellow-400/30 text-xs text-yellow-200">
            {info}
          </div>
        )}

        {step === "request" ? (
          <form onSubmit={handleRequest} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-purple-200 mb-1">
                E-mail cadastrado
              </label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-purple-950/85 border border-purple-500/30 text-sm text-white"
              />
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-yellow-400 text-purple-950 font-black text-sm"
            >
              Enviar Token de Recuperação
            </button>
          </form>
        ) : (
          <form onSubmit={handleReset} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-purple-200 mb-1">
                Token de redefinição
              </label>
              <input
                required
                value={token}
                onChange={(e) => setToken(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-purple-950/85 border border-purple-500/30 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-purple-200 mb-1">
                Nova senha (mín. 6 caracteres)
              </label>
              <input
                required
                type="password"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-purple-950/85 border border-purple-500/30 text-sm text-white"
              />
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-yellow-400 text-purple-950 font-black text-sm"
            >
              Confirmar Nova Senha
            </button>
          </form>
        )}

        <div className="text-center text-xs">
          <Link href="/login" className="text-purple-300 hover:text-yellow-300 underline">
            Voltar para o login
          </Link>
        </div>
      </div>
    </div>
  );
}
