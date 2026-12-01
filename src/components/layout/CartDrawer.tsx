"use client";

import React from "react";
import Link from "next/link";
import { X, Trash2, Plus, Minus, ShoppingBag, Sparkles, ArrowRight } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { formatBRL } from "@/lib/brand";

export function CartDrawer() {
  const {
    cart,
    cartSubtotalCents,
    isCartOpen,
    setIsCartOpen,
    updateCartQuantity,
    removeCartItem,
  } = useStore();

  if (!isCartOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm">
      <div className="relative w-full max-w-md bg-[#1B0933] border-l border-purple-500/30 h-full flex flex-col shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-purple-500/20">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-yellow-400" />
            <h2 className="text-lg font-bold text-white">Seu Carrinho</h2>
          </div>
          <button
            type="button"
            onClick={() => setIsCartOpen(false)}
            aria-label="Fechar carrinho"
            className="p-2 rounded-lg text-purple-200 hover:bg-purple-800/50 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {cart.length === 0 ? (
            <div className="text-center py-14 space-y-4">
              <div className="w-16 h-16 mx-auto rounded-full bg-purple-900/60 flex items-center justify-center border border-purple-500/30">
                <ShoppingBag className="w-8 h-8 text-yellow-400" />
              </div>
              <p className="text-purple-200 text-sm">
                Seu carrinho ainda está vazio. Que tal montar um açaí 3D incrível?
              </p>
              <Link
                href="/montar"
                onClick={() => setIsCartOpen(false)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-yellow-400 text-purple-950 font-bold text-sm hover:bg-yellow-300 transition"
              >
                <Sparkles className="w-4 h-4" />
                Monte seu Açaí em 3D
              </Link>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl bg-purple-950/70 border border-purple-500/25 p-4 space-y-3"
              >
                <div className="flex gap-3">
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className="w-16 h-16 rounded-xl object-cover bg-purple-900/60 border border-purple-400/20 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-bold text-sm text-white truncate">
                        {item.name}
                      </h3>
                      <button
                        type="button"
                        onClick={() => removeCartItem(item.id)}
                        aria-label={`Remover ${item.name}`}
                        className="text-purple-300 hover:text-rose-400 transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    {item.subtitle && (
                      <p className="text-xs text-purple-200/80 mt-0.5">
                        {item.subtitle}
                      </p>
                    )}
                    {item.customBuild && (
                      <div className="mt-2 space-y-1 text-xs text-purple-200 bg-purple-900/40 rounded-xl p-2.5 border border-purple-500/20">
                        <p>
                          <span className="text-yellow-300 font-semibold">Copo:</span>{" "}
                          {item.customBuild.cupSizeName} •{" "}
                          {item.customBuild.baseIngredientName}
                        </p>
                        {item.customBuild.items.length > 0 && (
                          <p className="leading-relaxed">
                            <span className="text-yellow-300 font-semibold">Itens:</span>{" "}
                            {item.customBuild.items
                              .map((e) => `${e.quantity}x ${e.name}`)
                              .join(", ")}
                          </p>
                        )}
                        {item.customBuild.drawingDataUrl && (
                          <div className="flex items-center gap-2 pt-1">
                            <img
                              src={item.customBuild.drawingDataUrl}
                              alt="Desenho personalizado na cobertura"
                              className="w-8 h-8 rounded-full border border-yellow-400/50 bg-purple-950"
                            />
                            <span className="text-yellow-300">
                              Desenho personalizado ({item.customBuild.drawingSauceName})
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                    {item.notes && (
                      <p className="text-xs text-amber-200/90 mt-1 italic">
                        Obs: {item.notes}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-purple-500/15">
                  <div className="flex items-center gap-2 bg-purple-900/70 rounded-xl p-1 border border-purple-500/25">
                    <button
                      type="button"
                      onClick={() => updateCartQuantity(item.id, item.quantity - 1)}
                      className="w-7 h-7 rounded-lg flex items-center justify-center text-white hover:bg-purple-700/60"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-6 text-center text-sm font-bold text-white">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateCartQuantity(item.id, item.quantity + 1)}
                      className="w-7 h-7 rounded-lg flex items-center justify-center text-white hover:bg-purple-700/60"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <span className="font-extrabold text-yellow-400 text-base">
                    {formatBRL(item.unitPriceCents * item.quantity)}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>

        {cart.length > 0 && (
          <div className="p-5 border-t border-purple-500/25 bg-[#150629] space-y-3">
            <div className="flex items-center justify-between text-sm text-purple-200">
              <span>Subtotal</span>
              <span className="text-lg font-extrabold text-yellow-400">
                {formatBRL(cartSubtotalCents)}
              </span>
            </div>
            <Link
              href="/checkout"
              onClick={() => setIsCartOpen(false)}
              className="w-full py-3.5 px-5 rounded-2xl bg-yellow-400 hover:bg-yellow-300 text-purple-950 font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg transition"
            >
              Finalizar Pedido
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
