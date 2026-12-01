"use client";

import React from "react";
import Link from "next/link";
import {
  Sparkles,
  ShoppingCart,
  Star,
  Truck,
  QrCode,
  Clock,
  MapPin,
  Flame,
  ArrowRight,
  Award,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { BRAND, formatBRL } from "@/lib/brand";
import type { CategoryDTO, ProductDTO, StoreSettingsDTO } from "@/types/store";
import { ScrollDemoCup3D } from "@/components/three/ScrollDemoCup3D";

interface ReviewDTO {
  id: string;
  authorName: string;
  rating: number;
  comment: string;
}

interface HomeShowcaseClientProps {
  settings: StoreSettingsDTO;
  categories: CategoryDTO[];
  products: ProductDTO[];
  reviews: ReviewDTO[];
}

export function HomeShowcaseClient({
  settings,
  categories,
  products,
  reviews,
}: HomeShowcaseClientProps) {
  const { addCartItem } = useStore();

  const featured = products.filter((p) => p.isFeatured);
  const promos = products.filter((p) => p.isPromo);
  const combos = products.filter((p) => p.isCombo);
  const bestSellers = products.filter((p) => p.isBestSeller);

  const handleQuickAdd = (p: ProductDTO) => {
    const effectivePrice = p.promoPriceCents ?? p.priceCents;
    addCartItem({
      type: "PRODUCT",
      productId: p.id,
      name: p.name,
      subtitle: p.availableSizes[0] || undefined,
      imageUrl: p.imageUrl,
      quantity: 1,
      unitPriceCents: effectivePrice,
      selectedSize: p.availableSizes[0] || undefined,
    });
  };

  const statusBadge =
    settings.storeStatus === "OPEN"
      ? { label: "Loja Aberta • Recebendo Pedidos", cls: "bg-emerald-500/20 text-emerald-300 border-emerald-400/40" }
      : settings.storeStatus === "PAUSED"
      ? { label: "Pedidos Pausados Temporariamente", cls: "bg-amber-500/20 text-amber-300 border-amber-400/40" }
      : { label: "Loja Fechada no Momento", cls: "bg-rose-500/20 text-rose-300 border-rose-400/40" };

  return (
    <div className="space-y-0">
      {/* BANNER PRINCIPAL */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#16062B] via-[#340E63] to-[#1B0733] pt-10 pb-20">
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-yellow-400/15 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-96 h-96 rounded-full bg-purple-500/25 blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center relative z-10">
          <div className="lg:col-span-7 space-y-6">
            <div className="flex flex-wrap items-center gap-3">
              <span
                className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold border ${statusBadge.cls}`}
              >
                <span className="w-2 h-2 rounded-full bg-current animate-pulse" />
                {statusBadge.label}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-purple-900/70 border border-purple-400/25 text-xs font-semibold text-purple-200">
                {settings.instagram}
              </span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-white leading-[1.08] tracking-tight">
              Monte seu próprio{" "}
              <span className="text-yellow-400">Açaí em 3D!</span>
            </h1>

            <p className="text-base sm:text-lg text-purple-100/90 max-w-xl leading-relaxed">
              Escolha o tamanho do copo, adicione frutas frescas, complementos crocantes, desenhe sua cobertura na superfície e receba geladinho em Campo Alegre e toda Itatiaia.
            </p>

            <div className="flex flex-wrap gap-3.5 pt-1">
              <Link
                href="/montar"
                className="inline-flex items-center gap-2.5 px-7 py-4 rounded-2xl bg-yellow-400 hover:bg-yellow-300 text-purple-950 font-black text-base glow-yellow transition transform hover:-translate-y-0.5"
              >
                <Sparkles className="w-5 h-5" />
                Criar meu Açaí 3D
              </Link>
              <Link
                href="/cardapio"
                className="inline-flex items-center gap-2 px-6 py-4 rounded-2xl bg-purple-900/70 hover:bg-purple-800 text-white font-bold text-base border border-purple-400/35 transition"
              >
                Ver Cardápio
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4">
              {[
                { icon: Truck, label: "Delivery Rápido" },
                { icon: QrCode, label: "Pagamento Pix" },
                { icon: Clock, label: "Rastreio Real" },
                { icon: Award, label: "Qualidade Top" },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl bg-purple-950/65 border border-purple-500/25 text-xs font-bold text-purple-100"
                >
                  <item.icon className="w-4 h-4 text-yellow-400 shrink-0" />
                  {item.label}
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 flex justify-center">
            <div className="relative w-full max-w-md glass-card rounded-[2rem] p-6 text-center space-y-4">
              <div className="flex items-center justify-center gap-3">
                <img
                  src={settings.logoUrl || BRAND.logoUrl}
                  alt="Top Açaíteria"
                  className="w-16 h-16 rounded-full border-2 border-yellow-400 bg-white object-cover shadow-xl"
                />
                <div className="text-left">
                  <p className="text-xs font-bold uppercase tracking-wider text-yellow-400">
                    Sabor • Qualidade • Felicidade
                  </p>
                  <p className="text-lg font-black text-white">{settings.storeName}</p>
                </div>
              </div>

              <img
                src="/images/products/acai-especial.svg"
                alt="Açaí Especial Top"
                className="w-full h-56 object-contain animate-float-slow"
              />

              <div className="grid grid-cols-2 gap-2.5 text-left text-xs">
                <div className="p-3 rounded-xl bg-purple-950/80 border border-purple-500/25">
                  <p className="text-purple-300">A partir de</p>
                  <p className="text-lg font-black text-yellow-400">R$ 14,90</p>
                </div>
                <div className="p-3 rounded-xl bg-purple-950/80 border border-purple-500/25">
                  <p className="text-purple-300">Entrega média</p>
                  <p className="text-lg font-black text-white">25 - 40 min</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SISTEMA A: DEMONSTRAÇÃO 3D AUTOMÁTICA COM SCROLL */}
      <ScrollDemoCup3D />

      {/* CATEGORIAS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 space-y-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-yellow-400">
              Explore por categoria
            </p>
            <h2 className="text-2xl sm:text-3xl font-black text-white">
              Tudo o que você ama em um só lugar
            </h2>
          </div>
          <Link
            href="/cardapio"
            className="text-sm font-bold text-yellow-300 hover:underline shrink-0"
          >
            Ver tudo →
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/cardapio?categoria=${cat.slug}`}
              className="glass-card rounded-2xl p-4 text-center hover:border-yellow-400/60 transition group"
            >
              <p className="text-xs font-extrabold text-white group-hover:text-yellow-300 transition">
                {cat.name}
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* PRODUTOS EM DESTAQUE */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-yellow-400">
              Favoritos da casa
            </p>
            <h2 className="text-2xl sm:text-3xl font-black text-white">
              Destaques & Mais Vendidos
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {(featured.length > 0 ? featured : bestSellers)
            .slice(0, 4)
            .map((product) => {
              const price = product.promoPriceCents ?? product.priceCents;
              return (
                <div
                  key={product.id}
                  className="glass-card rounded-3xl p-4 flex flex-col justify-between gap-4 hover:border-yellow-400/50 transition"
                >
                  <div className="space-y-3">
                    <div className="relative rounded-2xl overflow-hidden bg-purple-950/60">
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        className="w-full h-44 object-cover"
                      />
                      {product.isPromo && (
                        <span className="absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-yellow-400 text-purple-950 text-[11px] font-black">
                          <Flame className="w-3 h-3" /> Promoção
                        </span>
                      )}
                    </div>
                    <div>
                      <h3 className="font-extrabold text-base text-white">
                        {product.name}
                      </h3>
                      <p className="text-xs text-purple-200/85 mt-1 line-clamp-2">
                        {product.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-purple-500/20">
                    <div>
                      {product.promoPriceCents && (
                        <span className="block text-[11px] line-through text-purple-400">
                          {formatBRL(product.priceCents)}
                        </span>
                      )}
                      <span className="text-lg font-black text-yellow-400">
                        {formatBRL(price)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleQuickAdd(product)}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-purple-950 font-extrabold text-xs transition"
                    >
                      <ShoppingCart className="w-4 h-4" />
                      Pedir
                    </button>
                  </div>
                </div>
              );
            })}
        </div>
      </section>

      {/* PROMOÇÕES & COMBOS */}
      {(promos.length > 0 || combos.length > 0) && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-yellow-400">
              Economize com sabor
            </p>
            <h2 className="text-2xl sm:text-3xl font-black text-white">
              Promoções & Combos Especiais
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[...promos, ...combos]
              .filter((p, idx, arr) => arr.findIndex((x) => x.id === p.id) === idx)
              .slice(0, 3)
              .map((product) => {
                const price = product.promoPriceCents ?? product.priceCents;
                return (
                  <div
                    key={product.id}
                    className="rounded-3xl p-5 bg-gradient-to-br from-purple-900/80 to-fuchsia-950/70 border border-yellow-400/35 flex items-center gap-4"
                  >
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      className="w-24 h-24 rounded-2xl object-cover shrink-0 border border-purple-400/25"
                    />
                    <div className="flex-1 min-w-0 space-y-2">
                      <h3 className="font-extrabold text-white text-sm truncate">
                        {product.name}
                      </h3>
                      <p className="text-xs text-purple-200 line-clamp-2">
                        {product.ingredientsSummary || product.description}
                      </p>
                      <div className="flex items-center justify-between pt-1">
                        <span className="font-black text-yellow-400 text-base">
                          {formatBRL(price)}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleQuickAdd(product)}
                          className="px-3 py-1.5 rounded-xl bg-yellow-400 text-purple-950 font-extrabold text-xs hover:bg-yellow-300"
                        >
                          Adicionar
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>
        </section>
      )}

      {/* CTA MONTAGEM PERSONALIZADA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="rounded-[2rem] p-8 sm:p-12 bg-gradient-to-r from-purple-800 via-fuchsia-800 to-purple-900 border border-yellow-400/40 flex flex-col lg:flex-row items-center justify-between gap-8 shadow-2xl">
          <div className="space-y-3 max-w-2xl">
            <span className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-yellow-300">
              <Sparkles className="w-4 h-4" /> Exclusivo Top Açaíteria
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-white">
              Desenhe sobre sua cobertura e gire seu copo em 360°!
            </h2>
            <p className="text-purple-100 text-sm sm:text-base">
              Nosso montador 3D interativo permite escolher o tamanho (300ml a 1L), arrastar frutas e complementos para dentro do copo e personalizar sua cobertura com corações, espirais ou seu nome.
            </p>
          </div>
          <Link
            href="/montar"
            className="shrink-0 inline-flex items-center gap-2.5 px-8 py-4 rounded-2xl bg-yellow-400 hover:bg-yellow-300 text-purple-950 font-black text-base shadow-xl transition"
          >
            Abrir Montador 3D
            <ArrowRight className="w-5 h-5" />
          </Link>
        </div>
      </section>

      {/* AVALIAÇÕES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <div className="text-center space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-yellow-400">
            Quem prova recomenda
          </p>
          <h2 className="text-2xl sm:text-3xl font-black text-white">
            Avaliações de nossos clientes
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {reviews.map((rev) => (
            <div key={rev.id} className="glass-card rounded-3xl p-6 space-y-3">
              <div className="flex items-center gap-1 text-yellow-400">
                {Array.from({ length: rev.rating }).map((_, idx) => (
                  <Star key={idx} className="w-4 h-4 fill-current" />
                ))}
              </div>
              <p className="text-sm text-purple-100 leading-relaxed">
                “{rev.comment}”
              </p>
              <p className="text-xs font-extrabold text-yellow-300">
                — {rev.authorName}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* DELIVERY, ENDEREÇO & HORÁRIO */}
      <section id="sobre" className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="glass-card rounded-3xl p-6 sm:p-10 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-yellow-400/20 border border-yellow-400/40 flex items-center justify-center shrink-0">
              <MapPin className="w-6 h-6 text-yellow-400" />
            </div>
            <div>
              <h3 className="font-extrabold text-white text-base">
                Endereço Oficial
              </h3>
              <p className="text-sm text-purple-200 mt-1">{settings.address}</p>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-yellow-400/20 border border-yellow-400/40 flex items-center justify-center shrink-0">
              <Clock className="w-6 h-6 text-yellow-400" />
            </div>
            <div>
              <h3 className="font-extrabold text-white text-base">
                Horário de Funcionamento
              </h3>
              <p className="text-sm text-purple-200 mt-1">
                {settings.openingHours}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-yellow-400/20 border border-yellow-400/40 flex items-center justify-center shrink-0">
              <Truck className="w-6 h-6 text-yellow-400" />
            </div>
            <div>
              <h3 className="font-extrabold text-white text-base">
                Delivery & Retirada
              </h3>
              <p className="text-sm text-purple-200 mt-1">
                Entrega rápida em Campo Alegre, Centro, Vila Maia, Jardim Itatiaia e Penedo, ou retire no balcão sem taxa.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
