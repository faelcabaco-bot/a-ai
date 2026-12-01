"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Search, ShoppingCart, Sparkles, Flame, Heart } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { formatBRL } from "@/lib/brand";
import type { CategoryDTO, ProductDTO } from "@/types/store";

export function CatalogClient({
  categories,
  products,
  initialCategorySlug,
}: {
  categories: CategoryDTO[];
  products: ProductDTO[];
  initialCategorySlug?: string;
}) {
  const { addCartItem, user, notify } = useStore();
  const [selectedSlug, setSelectedSlug] = useState<string>(
    initialCategorySlug || "todos"
  );
  const [search, setSearch] = useState("");
  const [selectedSizes, setSelectedSizes] = useState<Record<string, string>>({});
  const [favorites, setFavorites] = useState<string[]>([]);

  const filtered = useMemo(() => {
    return products.filter((p) => {
      const matchCat =
        selectedSlug === "todos" || p.categorySlug === selectedSlug;
      const q = search.trim().toLowerCase();
      const matchQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        (p.ingredientsSummary || "").toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [products, selectedSlug, search]);

  const toggleFavorite = async (productId: string) => {
    if (!user) {
      notify("Entre na sua conta para favoritar produtos.", "info");
      return;
    }
    const res = await fetch("/api/customer/favorites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId }),
    });
    if (res.ok) {
      const data = await res.json();
      setFavorites(data.favoriteProductIds || []);
      notify(
        data.favorited ? "Adicionado aos favoritos!" : "Removido dos favoritos.",
        "info"
      );
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-yellow-400">
            Top Açaíteria • Itatiaia - RJ
          </span>
          <h1 className="text-3xl sm:text-4xl font-black text-white">
            Cardápio Completo
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-purple-300 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar açaí, barca, combo..."
              className="pl-10 pr-4 py-2.5 rounded-xl bg-purple-950/80 border border-purple-500/30 text-sm text-white placeholder:text-purple-400 w-64"
            />
          </div>
          <Link
            href="/montar"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-purple-950 font-extrabold text-sm"
          >
            <Sparkles className="w-4 h-4" />
            Montar em 3D
          </Link>
        </div>
      </div>

      {/* Filtro de categorias */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        <button
          type="button"
          onClick={() => setSelectedSlug("todos")}
          className={`px-4 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap transition ${
            selectedSlug === "todos"
              ? "bg-yellow-400 text-purple-950"
              : "bg-purple-900/60 text-purple-200 hover:bg-purple-800 border border-purple-500/25"
          }`}
        >
          Todos
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setSelectedSlug(cat.slug)}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap transition ${
              selectedSlug === cat.slug
                ? "bg-yellow-400 text-purple-950"
                : "bg-purple-900/60 text-purple-200 hover:bg-purple-800 border border-purple-500/25"
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="glass-card rounded-3xl p-12 text-center text-purple-200">
          Nenhum produto encontrado para o filtro selecionado.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {filtered.map((product) => {
            const effectivePrice = product.promoPriceCents ?? product.priceCents;
            const chosenSize =
              selectedSizes[product.id] ?? product.availableSizes[0] ?? "";
            const isFav = favorites.includes(product.id);

            return (
              <div
                key={product.id}
                className="glass-card rounded-3xl p-4 flex flex-col justify-between gap-4"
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
                        <Flame className="w-3 h-3" /> Oferta
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => toggleFavorite(product.id)}
                      aria-label="Favoritar"
                      className="absolute top-3 right-3 w-8 h-8 rounded-full bg-purple-950/80 border border-purple-400/30 flex items-center justify-center text-pink-300 hover:text-pink-400"
                    >
                      <Heart
                        className={`w-4 h-4 ${isFav ? "fill-current text-pink-400" : ""}`}
                      />
                    </button>
                  </div>

                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-purple-300">
                      {product.categoryName}
                    </span>
                    <h2 className="font-extrabold text-base text-white mt-0.5">
                      {product.name}
                    </h2>
                    <p className="text-xs text-purple-200/85 mt-1 line-clamp-2">
                      {product.description}
                    </p>
                  </div>

                  {product.availableSizes.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {product.availableSizes.map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          onClick={() =>
                            setSelectedSizes((prev) => ({
                              ...prev,
                              [product.id]: sz,
                            }))
                          }
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                            chosenSize === sz
                              ? "bg-yellow-400/20 border-yellow-400 text-yellow-200"
                              : "bg-purple-950/60 border-purple-500/25 text-purple-300"
                          }`}
                        >
                          {sz}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-purple-500/20">
                  <div>
                    {product.promoPriceCents && (
                      <span className="block text-[11px] line-through text-purple-400">
                        {formatBRL(product.priceCents)}
                      </span>
                    )}
                    <span className="text-lg font-black text-yellow-400">
                      {formatBRL(effectivePrice)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      addCartItem({
                        type: "PRODUCT",
                        productId: product.id,
                        name: product.name,
                        subtitle: chosenSize || undefined,
                        imageUrl: product.imageUrl,
                        quantity: 1,
                        unitPriceCents: effectivePrice,
                        selectedSize: chosenSize || undefined,
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-purple-950 font-extrabold text-xs transition"
                  >
                    <ShoppingCart className="w-4 h-4" />
                    Adicionar
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
