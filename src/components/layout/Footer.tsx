import React from "react";
import Link from "next/link";
import { MapPin, Clock, Instagram, Phone, ShieldCheck } from "lucide-react";
import { BRAND } from "@/lib/brand";

export function Footer() {
  return (
    <footer className="border-t border-purple-500/25 bg-[#0F041C] text-purple-200 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <img
              src={BRAND.logoUrl}
              alt="Top Açaíteria"
              className="w-12 h-12 rounded-full border-2 border-yellow-400 bg-white object-cover"
            />
            <div>
              <h3 className="text-lg font-extrabold text-white">
                Top <span className="text-yellow-400">Açaíteria</span>
              </h3>
              <p className="text-xs text-purple-300">Sabor • Qualidade • Felicidade</p>
            </div>
          </div>
          <p className="text-sm leading-relaxed text-purple-300">
            Açaí cremoso de verdade, frutas frescas selecionadas e o primeiro montador 3D interativo de Itatiaia.
          </p>
        </div>

        <div className="space-y-3">
          <h4 className="font-bold text-white text-sm uppercase tracking-wider">
            Navegação
          </h4>
          <ul className="space-y-2 text-sm">
            <li>
              <Link href="/" className="hover:text-yellow-300 transition">
                Página Inicial
              </Link>
            </li>
            <li>
              <Link href="/montar" className="hover:text-yellow-300 transition">
                Monte seu Açaí em 3D
              </Link>
            </li>
            <li>
              <Link href="/cardapio" className="hover:text-yellow-300 transition">
                Cardápio Completo
              </Link>
            </li>
            <li>
              <Link href="/rastreamento" className="hover:text-yellow-300 transition">
                Acompanhar Pedido
              </Link>
            </li>
            <li>
              <Link href="/conta" className="hover:text-yellow-300 transition">
                Área do Cliente
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <h4 className="font-bold text-white text-sm uppercase tracking-wider">
            Atendimento & Loja
          </h4>
          <ul className="space-y-2.5 text-sm">
            <li className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-yellow-400 shrink-0 mt-0.5" />
              <span>{BRAND.address}</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Clock className="w-4 h-4 text-yellow-400 shrink-0 mt-0.5" />
              <span>{BRAND.openingHours}</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Instagram className="w-4 h-4 text-yellow-400 shrink-0" />
              <span>{BRAND.instagram}</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Phone className="w-4 h-4 text-yellow-400 shrink-0" />
              <span>Delivery próprio em Itatiaia - RJ</span>
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <h4 className="font-bold text-white text-sm uppercase tracking-wider">
            Pagamentos & Portais
          </h4>
          <div className="flex flex-wrap gap-2">
            <span className="px-3 py-1 rounded-lg bg-purple-900/70 border border-purple-500/30 text-xs font-semibold text-emerald-300">
              Pix Instantâneo
            </span>
            <span className="px-3 py-1 rounded-lg bg-purple-900/70 border border-purple-500/30 text-xs font-semibold text-yellow-300">
              Cartão na Entrega
            </span>
            <span className="px-3 py-1 rounded-lg bg-purple-900/70 border border-purple-500/30 text-xs font-semibold text-purple-100">
              Dinheiro
            </span>
          </div>
          <div className="pt-3 flex items-center gap-3 text-xs">
            <Link
              href="/equipe"
              className="text-purple-300 hover:text-yellow-300 underline"
            >
              Painel da Equipe
            </Link>
            <span>•</span>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1 text-purple-300 hover:text-yellow-300 underline"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Painel Admin
            </Link>
          </div>
        </div>
      </div>

      <div className="border-t border-purple-500/15 py-5 text-center text-xs text-purple-400 px-4">
        © {new Date().getFullYear()} Top Açaíteria — {BRAND.address}. Todos os direitos reservados.
      </div>
    </footer>
  );
}
