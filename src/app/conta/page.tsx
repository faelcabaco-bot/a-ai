"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { User, MapPin, Bookmark, Package, Repeat, Trash2, Plus } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { ORDER_STATUS_LABELS, formatBRL } from "@/lib/brand";
import type { CustomBuildItemEntry } from "@/types/store";

interface AddressItem {
  id: string;
  label: string;
  street: string;
  number: string;
  complement: string | null;
  neighborhood: string;
  reference: string | null;
}

interface SavedBuildItem {
  id: string;
  name: string;
  cupSizeId: string;
  baseIngredientId: string;
  items: CustomBuildItemEntry[];
  drawingDataUrl: string | null;
  drawingSauceId: string | null;
  totalPriceCents: number;
  cupSize: { name: string; volumeMl: number; priceCents: number };
}

interface OrderHistoryItem {
  id: string;
  code: string;
  status: string;
  totalCents: number;
  createdAt: string;
  items: Array<{
    id: string;
    productId: string | null;
    productName: string;
    quantity: number;
    unitPriceCents: number;
  }>;
}

export default function ContaPage() {
  const { user, loadingUser, addCartItem, notify, refreshUser } = useStore();
  const [addresses, setAddresses] = useState<AddressItem[]>([]);
  const [builds, setBuilds] = useState<SavedBuildItem[]>([]);
  const [orders, setOrders] = useState<OrderHistoryItem[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");

  const [newAddrStreet, setNewAddrStreet] = useState("");
  const [newAddrNumber, setNewAddrNumber] = useState("");
  const [newAddrNeighborhood, setNewAddrNeighborhood] = useState("Campo Alegre");

  const loadAccountData = useCallback(async () => {
    const res = await fetch("/api/customer/profile", { cache: "no-store" });
    if (!res.ok) return;
    const data = await res.json();
    setAddresses(data.addresses || []);
    setBuilds(data.builds || []);
    setOrders(data.orders || []);
    if (data.user) {
      setName(data.user.name || "");
      setPhone(data.user.phone || "");
    }
  }, []);

  useEffect(() => {
    if (user) loadAccountData();
  }, [user, loadAccountData]);

  if (loadingUser) {
    return <div className="p-12 text-center text-purple-200">Carregando conta...</div>;
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-black text-white">Área do Cliente</h1>
        <p className="text-sm text-purple-200">
          Entre na sua conta para ver pedidos, endereços e montagens salvas.
        </p>
        <Link
          href="/login"
          className="inline-block px-6 py-3 rounded-xl bg-yellow-400 text-purple-950 font-black text-sm"
        >
          Fazer Login / Cadastro
        </Link>
      </div>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/customer/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, phone }),
    });
    if (res.ok) {
      await refreshUser();
      notify("Perfil atualizado!", "success");
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/customer/addresses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        label: "Endereço",
        street: newAddrStreet,
        number: newAddrNumber,
        neighborhood: newAddrNeighborhood,
      }),
    });
    if (res.ok) {
      setNewAddrStreet("");
      setNewAddrNumber("");
      loadAccountData();
      notify("Endereço salvo!", "success");
    }
  };

  const handleDeleteAddress = async (id: string) => {
    await fetch(`/api/customer/addresses?id=${id}`, { method: "DELETE" });
    loadAccountData();
  };

  const handleOrderSavedBuild = (b: SavedBuildItem) => {
    addCartItem({
      type: "CUSTOM_ACAI",
      name: b.name,
      subtitle: `${b.cupSize.name} • Montagem salva`,
      imageUrl: "/images/products/copo-personalizado.svg",
      quantity: 1,
      unitPriceCents: b.totalPriceCents,
      customBuild: {
        cupSizeId: b.cupSizeId,
        cupSizeName: b.cupSize.name,
        volumeMl: b.cupSize.volumeMl,
        cupPriceCents: b.cupSize.priceCents,
        baseIngredientId: b.baseIngredientId,
        baseIngredientName: "Base salva",
        basePriceCents: 0,
        items: b.items || [],
        drawingDataUrl: b.drawingDataUrl,
        drawingSauceId: b.drawingSauceId,
        drawingSauceName: null,
        totalPriceCents: b.totalPriceCents,
      },
    });
  };

  const handleRepeatOrder = (o: OrderHistoryItem) => {
    let added = 0;
    for (const item of o.items) {
      if (item.productId) {
        addCartItem({
          type: "PRODUCT",
          productId: item.productId,
          name: item.productName,
          imageUrl: "/images/products/acai-tradicional.svg",
          quantity: item.quantity,
          unitPriceCents: item.unitPriceCents,
        });
        added++;
      }
    }
    if (added === 0) {
      notify("Abra suas montagens salvas para repetir copos personalizados.", "info");
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-yellow-400">
            Área do Cliente
          </span>
          <h1 className="text-3xl font-black text-white">Olá, {user.name}</h1>
        </div>
        <Link
          href="/montar"
          className="px-5 py-2.5 rounded-xl bg-yellow-400 text-purple-950 font-extrabold text-sm"
        >
          Nova Montagem 3D
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Perfil e Endereços */}
        <div className="lg:col-span-5 space-y-6">
          <form
            onSubmit={handleSaveProfile}
            className="glass-card rounded-3xl p-6 space-y-4"
          >
            <h2 className="font-extrabold text-white flex items-center gap-2">
              <User className="w-4 h-4 text-yellow-400" /> Meus Dados
            </h2>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nome"
              className="w-full px-3.5 py-2.5 rounded-xl bg-purple-950/80 border border-purple-500/30 text-sm text-white"
            />
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Telefone"
              className="w-full px-3.5 py-2.5 rounded-xl bg-purple-950/80 border border-purple-500/30 text-sm text-white"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-yellow-400 text-purple-950 font-extrabold text-xs"
            >
              Salvar Alterações
            </button>
          </form>

          <div className="glass-card rounded-3xl p-6 space-y-4">
            <h2 className="font-extrabold text-white flex items-center gap-2">
              <MapPin className="w-4 h-4 text-yellow-400" /> Endereços Salvos
            </h2>
            <div className="space-y-2">
              {addresses.map((addr) => (
                <div
                  key={addr.id}
                  className="flex items-center justify-between gap-2 p-3 rounded-xl bg-purple-950/70 border border-purple-500/20 text-xs"
                >
                  <div>
                    <p className="font-bold text-white">
                      {addr.street}, {addr.number}
                    </p>
                    <p className="text-purple-300">{addr.neighborhood}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteAddress(addr.id)}
                    className="text-rose-300 hover:text-rose-200 p-1"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            <form onSubmit={handleAddAddress} className="space-y-2 pt-2 border-t border-purple-500/20">
              <div className="grid grid-cols-3 gap-2">
                <input
                  required
                  value={newAddrStreet}
                  onChange={(e) => setNewAddrStreet(e.target.value)}
                  placeholder="Rua"
                  className="col-span-2 px-3 py-2 rounded-xl bg-purple-950/80 border border-purple-500/30 text-xs text-white"
                />
                <input
                  required
                  value={newAddrNumber}
                  onChange={(e) => setNewAddrNumber(e.target.value)}
                  placeholder="Nº"
                  className="px-3 py-2 rounded-xl bg-purple-950/80 border border-purple-500/30 text-xs text-white"
                />
              </div>
              <div className="flex gap-2">
                <input
                  required
                  value={newAddrNeighborhood}
                  onChange={(e) => setNewAddrNeighborhood(e.target.value)}
                  placeholder="Bairro"
                  className="flex-1 px-3 py-2 rounded-xl bg-purple-950/80 border border-purple-500/30 text-xs text-white"
                />
                <button
                  type="submit"
                  className="px-3.5 py-2 rounded-xl bg-purple-700 hover:bg-purple-600 text-xs font-bold text-white flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Montagens Salvas e Histórico de Pedidos */}
        <div className="lg:col-span-7 space-y-6">
          <div className="glass-card rounded-3xl p-6 space-y-4">
            <h2 className="font-extrabold text-white flex items-center gap-2">
              <Bookmark className="w-4 h-4 text-yellow-400" /> Minhas Montagens Salvas
            </h2>
            {builds.length === 0 ? (
              <p className="text-xs text-purple-300">
                Você ainda não salvou nenhuma montagem 3D.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {builds.map((b) => (
                  <div
                    key={b.id}
                    className="p-4 rounded-2xl bg-purple-950/70 border border-purple-500/25 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <p className="font-bold text-sm text-white">{b.name}</p>
                      <span className="font-black text-yellow-400 text-sm">
                        {formatBRL(b.totalPriceCents)}
                      </span>
                    </div>
                    <p className="text-xs text-purple-300">
                      {b.cupSize.name} • {(b.items || []).length} itens
                    </p>
                    <button
                      type="button"
                      onClick={() => handleOrderSavedBuild(b)}
                      className="w-full py-2 rounded-xl bg-yellow-400 text-purple-950 font-extrabold text-xs"
                    >
                      Pedir esta Montagem
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="glass-card rounded-3xl p-6 space-y-4">
            <h2 className="font-extrabold text-white flex items-center gap-2">
              <Package className="w-4 h-4 text-yellow-400" /> Histórico de Pedidos
            </h2>
            {orders.length === 0 ? (
              <p className="text-xs text-purple-300">Nenhum pedido realizado ainda.</p>
            ) : (
              <div className="space-y-3">
                {orders.map((o) => (
                  <div
                    key={o.id}
                    className="p-4 rounded-2xl bg-purple-950/70 border border-purple-500/25 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-extrabold text-white text-sm">
                        {o.code} •{" "}
                        <span className="text-yellow-300">
                          {ORDER_STATUS_LABELS[o.status] || o.status}
                        </span>
                      </p>
                      <p className="text-xs text-purple-300 mt-0.5">
                        {o.items.map((i) => `${i.quantity}x ${i.productName}`).join(", ")}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-black text-yellow-400 text-sm">
                        {formatBRL(o.totalCents)}
                      </span>
                      <Link
                        href={`/rastreamento?codigo=${o.code}`}
                        className="px-3 py-1.5 rounded-xl bg-purple-800 text-white text-xs font-bold"
                      >
                        Acompanhar
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleRepeatOrder(o)}
                        className="px-3 py-1.5 rounded-xl bg-yellow-400/20 border border-yellow-400/40 text-yellow-300 text-xs font-bold flex items-center gap-1"
                      >
                        <Repeat className="w-3.5 h-3.5" /> Repetir
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
