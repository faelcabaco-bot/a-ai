"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ShoppingCart,
  User,
  Menu,
  X,
  Sparkles,
  LogOut,
  ShieldCheck,
  ClipboardList,
  MapPin,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { BRAND } from "@/lib/brand";
import { CartDrawer } from "./CartDrawer";

export function Header() {
  const { user, cartCount, setIsCartOpen, logout } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { href: "/", label: "Início" },
    { href: "/cardapio", label: "Cardápio" },
    { href: "/montar", label: "Monte seu Açaí", highlight: true },
    { href: "/rastreamento", label: "Acompanhar Pedido" },
    { href: "/#sobre", label: "Delivery & Loja" },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 glass-purple">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-3 group shrink-0">
            <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-yellow-400 shadow-lg group-hover:scale-105 transition bg-white">
              <img
                src={BRAND.logoUrl}
                alt="Top Açaíteria"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="leading-tight">
              <span className="block text-lg font-extrabold tracking-tight text-white">
                Top <span className="text-yellow-400">Açaíteria</span>
              </span>
              <span className="hidden sm:flex items-center gap-1 text-[11px] text-purple-200">
                <MapPin className="w-3 h-3 text-yellow-400" />
                Itatiaia - RJ • Campo Alegre
              </span>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-6">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={
                  link.highlight
                    ? "inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-yellow-400 text-purple-950 font-extrabold text-sm hover:bg-yellow-300 shadow-md transition"
                    : "text-sm font-semibold text-purple-100 hover:text-yellow-300 transition"
                }
              >
                {link.highlight && <Sparkles className="w-4 h-4" />}
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2.5">
            {user ? (
              <div className="hidden sm:flex items-center gap-2">
                {user.role === "ADMIN" && (
                  <Link
                    href="/admin"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-purple-800/70 hover:bg-purple-700 text-yellow-300 text-xs font-bold border border-yellow-400/30 transition"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    Admin
                  </Link>
                )}
                {(user.role === "ATTENDANT" ||
                  user.role === "PREPARER" ||
                  user.role === "DELIVERER" ||
                  user.role === "ADMIN") && (
                  <Link
                    href="/equipe"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-purple-800/70 hover:bg-purple-700 text-emerald-300 text-xs font-bold border border-emerald-400/30 transition"
                  >
                    <ClipboardList className="w-4 h-4" />
                    Equipe
                  </Link>
                )}
                <Link
                  href="/conta"
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-purple-900/80 hover:bg-purple-800 text-white text-xs font-bold border border-purple-400/30 transition"
                >
                  <User className="w-4 h-4 text-yellow-400" />
                  <span className="max-w-[100px] truncate">{user.name.split(" ")[0]}</span>
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  title="Sair"
                  className="p-2 rounded-xl bg-purple-900/60 hover:bg-rose-900/60 text-purple-200 hover:text-white transition"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-purple-800/80 hover:bg-purple-700 text-white text-sm font-bold border border-purple-400/30 transition"
              >
                <User className="w-4 h-4 text-yellow-400" />
                Entrar
              </Link>
            )}

            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              aria-label="Abrir carrinho"
              className="relative inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-purple-950 font-extrabold text-sm shadow-lg transition"
            >
              <ShoppingCart className="w-4 h-4" />
              <span className="hidden md:inline">Carrinho</span>
              {cartCount > 0 && (
                <span className="inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-purple-950 text-yellow-400 text-xs font-black">
                  {cartCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Menu"
              className="lg:hidden p-2.5 rounded-xl bg-purple-900/80 text-white border border-purple-400/20"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="lg:hidden border-t border-purple-500/25 bg-[#1B0933] px-4 py-4 space-y-2">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className={`block px-4 py-2.5 rounded-xl font-bold text-sm ${
                  link.highlight
                    ? "bg-yellow-400 text-purple-950"
                    : "text-purple-100 hover:bg-purple-900/70"
                }`}
              >
                {link.label}
              </Link>
            ))}
            <div className="pt-2 border-t border-purple-500/20 flex flex-wrap gap-2">
              {user ? (
                <>
                  <Link
                    href="/conta"
                    onClick={() => setMobileOpen(false)}
                    className="px-4 py-2 rounded-xl bg-purple-800 text-white text-xs font-bold"
                  >
                    Minha Conta ({user.name.split(" ")[0]})
                  </Link>
                  {user.role === "ADMIN" && (
                    <Link
                      href="/admin"
                      onClick={() => setMobileOpen(false)}
                      className="px-4 py-2 rounded-xl bg-yellow-400/20 text-yellow-300 text-xs font-bold"
                    >
                      Painel Admin
                    </Link>
                  )}
                  {user.role !== "CUSTOMER" && (
                    <Link
                      href="/equipe"
                      onClick={() => setMobileOpen(false)}
                      className="px-4 py-2 rounded-xl bg-emerald-400/20 text-emerald-300 text-xs font-bold"
                    >
                      Painel Equipe
                    </Link>
                  )}
                </>
              ) : (
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="px-4 py-2 rounded-xl bg-purple-800 text-white text-xs font-bold"
                >
                  Entrar / Cadastrar
                </Link>
              )}
            </div>
          </div>
        )}
      </header>
      <CartDrawer />
    </>
  );
}
