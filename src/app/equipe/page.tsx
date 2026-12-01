"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ClipboardCheck,
  ChefHat,
  Truck,
  Phone,
  MapPin,
  RefreshCw,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { ORDER_STATUS_LABELS, formatBRL } from "@/lib/brand";

interface StaffOrderItem {
  id: string;
  productName: string;
  quantity: number;
  notes: string | null;
  customBuild?: {
    cupSizeName?: string;
    baseIngredientName?: string;
    items?: Array<{ name: string; category: string; quantity: number }>;
    drawingDataUrl?: string | null;
    drawingSauceName?: string | null;
  } | null;
}

interface StaffOrder {
  id: string;
  code: string;
  customerName: string;
  customerPhone: string;
  deliveryType: "DELIVERY" | "PICKUP";
  addressSnapshot?: {
    street?: string;
    number?: string;
    complement?: string;
    neighborhood?: string;
    reference?: string;
  } | null;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  totalCents: number;
  notes: string | null;
  createdAt: string;
  items: StaffOrderItem[];
  assignedDeliverer?: { id: string; name: string } | null;
}

interface DelivererOption {
  id: string;
  name: string;
  phone: string | null;
}

export default function EquipePage() {
  const { user, loadingUser, notify } = useStore();
  const [orders, setOrders] = useState<StaffOrder[]>([]);
  const [deliverers, setDeliverers] = useState<DelivererOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDelivererMap, setSelectedDelivererMap] = useState<
    Record<string, string>
  >({});

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/staff/orders", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setOrders(data.orders || []);
        setDeliverers(data.deliverers || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user && user.role !== "CUSTOMER") {
      loadOrders();
      const timer = setInterval(loadOrders, 12000);
      return () => clearInterval(timer);
    } else if (!loadingUser) {
      setLoading(false);
    }
  }, [user, loadingUser, loadOrders]);

  const updateOrderStatus = async (
    orderId: string,
    status: string,
    extra?: { cancellationReason?: string; assignedDelivererId?: string | null }
  ) => {
    const res = await fetch("/api/staff/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, status, ...extra }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || "Operação não permitida", "error");
      return;
    }
    notify(`Status atualizado para ${ORDER_STATUS_LABELS[status]}!`, "success");
    loadOrders();
  };

  if (loadingUser || loading) {
    return <div className="p-12 text-center text-purple-200">Carregando painel operacional...</div>;
  }

  if (!user || user.role === "CUSTOMER") {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-black text-white">Painel da Equipe</h1>
        <p className="text-sm text-purple-200">
          Acesso restrito a funcionários autorizados (Atendente, Preparador, Entregador ou Proprietário).
        </p>
        <Link
          href="/login"
          className="inline-block px-6 py-3 rounded-xl bg-yellow-400 text-purple-950 font-black text-sm"
        >
          Entrar com Conta da Equipe
        </Link>
      </div>
    );
  }

  const roleBadge =
    user.role === "ATTENDANT"
      ? { label: "Atendente", icon: ClipboardCheck }
      : user.role === "PREPARER"
      ? { label: "Preparador • Cozinha", icon: ChefHat }
      : user.role === "DELIVERER"
      ? { label: "Entregador • Delivery", icon: Truck }
      : { label: "Visão Completa (Admin)", icon: ClipboardCheck };

  const Icon = roleBadge.icon;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-yellow-400/20 border border-yellow-400 flex items-center justify-center">
            <Icon className="w-6 h-6 text-yellow-400" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-yellow-400">
              {roleBadge.label}
            </span>
            <h1 className="text-2xl font-black text-white">
              Operação em Tempo Real — {user.name}
            </h1>
          </div>
        </div>
        <button
          type="button"
          onClick={loadOrders}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-purple-900/80 hover:bg-purple-800 text-xs font-bold text-white border border-purple-500/30"
        >
          <RefreshCw className="w-4 h-4 text-yellow-400" />
          Atualizar Fila
        </button>
      </div>

      {orders.length === 0 ? (
        <div className="glass-card rounded-3xl p-10 text-center text-purple-200">
          Nenhum pedido pendente nesta fila no momento.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {orders.map((order) => (
            <div
              key={order.id}
              className="glass-card rounded-3xl p-5 space-y-4 border border-purple-500/30"
            >
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-purple-500/20">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-black text-white">
                      {order.code}
                    </h2>
                    <span className="px-2.5 py-0.5 rounded-full bg-yellow-400 text-purple-950 text-[11px] font-black">
                      {ORDER_STATUS_LABELS[order.status] || order.status}
                    </span>
                  </div>
                  <p className="text-xs text-purple-200 mt-1">
                    Cliente: <strong>{order.customerName}</strong> •{" "}
                    <span className="inline-flex items-center gap-1">
                      <Phone className="w-3 h-3 text-yellow-400" />
                      {order.customerPhone}
                    </span>
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-black text-yellow-400 text-base">
                    {formatBRL(order.totalCents)}
                  </p>
                  <p className="text-[11px] text-purple-300">
                    {order.paymentMethod} ({order.paymentStatus})
                  </p>
                </div>
              </div>

              {order.deliveryType === "DELIVERY" && order.addressSnapshot && (
                <div className="p-3 rounded-xl bg-purple-950/75 border border-purple-500/25 text-xs text-purple-100 flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-yellow-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">
                      {order.addressSnapshot.street},{" "}
                      {order.addressSnapshot.number}{" "}
                      {order.addressSnapshot.complement
                        ? `• ${order.addressSnapshot.complement}`
                        : ""}
                    </p>
                    <p className="text-purple-300">
                      {order.addressSnapshot.neighborhood}
                      {order.addressSnapshot.reference
                        ? ` • Ref: ${order.addressSnapshot.reference}`
                        : ""}
                    </p>
                  </div>
                </div>
              )}

              {/* Ficha de Preparação Exata */}
              <div className="space-y-2.5">
                <p className="text-xs font-extrabold uppercase tracking-wider text-yellow-300">
                  Ficha de Produção
                </p>
                {order.items.map((item) => (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-2xl bg-purple-950/70 border border-purple-500/20 space-y-2 text-xs"
                  >
                    <p className="font-extrabold text-white text-sm">
                      {item.quantity}x {item.productName}
                    </p>

                    {item.customBuild && (
                      <div className="space-y-1.5 text-purple-100">
                        <p>
                          <strong className="text-yellow-300">Copo:</strong>{" "}
                          {item.customBuild.cupSizeName} •{" "}
                          <strong className="text-yellow-300">Base:</strong>{" "}
                          {item.customBuild.baseIngredientName}
                        </p>
                        {Array.isArray(item.customBuild.items) &&
                          item.customBuild.items.length > 0 && (
                            <div className="grid grid-cols-2 gap-1 pt-1">
                              {item.customBuild.items.map((ing, i) => (
                                <span
                                  key={i}
                                  className="px-2 py-1 rounded-lg bg-purple-900/70 border border-purple-500/20"
                                >
                                  • {ing.quantity}x {ing.name}
                                </span>
                              ))}
                            </div>
                          )}

                        {item.customBuild.drawingDataUrl && (
                          <div className="flex items-center gap-3 pt-2 mt-2 border-t border-purple-500/20">
                            <img
                              src={item.customBuild.drawingDataUrl}
                              alt="Desenho na cobertura"
                              className="w-16 h-16 rounded-full border-2 border-yellow-400 bg-[#3B0764] shrink-0"
                            />
                            <div>
                              <p className="font-bold text-yellow-300">
                                Desenho Personalizado na Cobertura
                              </p>
                              <p className="text-purple-200">
                                Cobertura:{" "}
                                {item.customBuild.drawingSauceName || "Padrão"}
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {item.notes && (
                      <p className="text-amber-300 italic">Obs: {item.notes}</p>
                    )}
                  </div>
                ))}
                {order.notes && (
                  <p className="text-xs text-amber-300 bg-amber-950/40 p-2.5 rounded-xl border border-amber-400/30">
                    Observação geral: {order.notes}
                  </p>
                )}
              </div>

              {/* Ações por função */}
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-purple-500/20">
                {(user.role === "ATTENDANT" || user.role === "ADMIN") && (
                  <>
                    {["RECEIVED", "PAYMENT_CONFIRMED", "PAYMENT_PENDING"].includes(
                      order.status
                    ) && (
                      <button
                        type="button"
                        onClick={() => updateOrderStatus(order.id, "ACCEPTED")}
                        className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-extrabold text-xs flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-4 h-4" /> Aceitar Pedido
                      </button>
                    )}
                    {order.deliveryType === "DELIVERY" &&
                      deliverers.length > 0 &&
                      ["ACCEPTED", "PREPARING", "READY"].includes(order.status) && (
                        <div className="flex items-center gap-1.5">
                          <select
                            value={
                              selectedDelivererMap[order.id] ??
                              order.assignedDeliverer?.id ??
                              ""
                            }
                            onChange={(e) =>
                              setSelectedDelivererMap((prev) => ({
                                ...prev,
                                [order.id]: e.target.value,
                              }))
                            }
                            className="px-2.5 py-2 rounded-xl bg-purple-950 border border-purple-500/30 text-xs text-white"
                          >
                            <option value="">Atribuir entregador</option>
                            {deliverers.map((d) => (
                              <option key={d.id} value={d.id}>
                                {d.name}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() =>
                              updateOrderStatus(order.id, order.status, {
                                assignedDelivererId:
                                  selectedDelivererMap[order.id] || null,
                              })
                            }
                            className="px-3 py-2 rounded-xl bg-purple-700 text-white text-xs font-bold"
                          >
                            Atribuir
                          </button>
                        </div>
                      )}
                    {!["DELIVERED", "CANCELLED"].includes(order.status) && (
                      <button
                        type="button"
                        onClick={() => {
                          const reason = window.prompt(
                            "Informe a justificativa do cancelamento:"
                          );
                          if (reason) {
                            updateOrderStatus(order.id, "CANCELLED", {
                              cancellationReason: reason,
                            });
                          }
                        }}
                        className="px-3 py-2 rounded-xl bg-rose-950/80 hover:bg-rose-900 text-rose-200 text-xs font-bold flex items-center gap-1 border border-rose-500/30"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Recusar/Cancelar
                      </button>
                    )}
                  </>
                )}

                {(user.role === "PREPARER" || user.role === "ADMIN") && (
                  <>
                    {order.status === "ACCEPTED" && (
                      <button
                        type="button"
                        onClick={() => updateOrderStatus(order.id, "PREPARING")}
                        className="px-4 py-2 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-purple-950 font-extrabold text-xs"
                      >
                        Iniciar Preparação
                      </button>
                    )}
                    {order.status === "PREPARING" && (
                      <button
                        type="button"
                        onClick={() => updateOrderStatus(order.id, "READY")}
                        className="px-4 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-emerald-950 font-extrabold text-xs"
                      >
                        Marcar como Pronto
                      </button>
                    )}
                  </>
                )}

                {(user.role === "DELIVERER" || user.role === "ADMIN") && (
                  <>
                    {order.status === "READY" &&
                      order.deliveryType === "DELIVERY" && (
                        <button
                          type="button"
                          onClick={() =>
                            updateOrderStatus(order.id, "OUT_FOR_DELIVERY")
                          }
                          className="px-4 py-2 rounded-xl bg-sky-400 hover:bg-sky-300 text-sky-950 font-extrabold text-xs"
                        >
                          Marcar Saída para Entrega
                        </button>
                      )}
                    {(order.status === "OUT_FOR_DELIVERY" ||
                      (order.status === "READY" &&
                        order.deliveryType === "PICKUP")) && (
                      <button
                        type="button"
                        onClick={() => updateOrderStatus(order.id, "DELIVERED")}
                        className="px-4 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-emerald-950 font-extrabold text-xs"
                      >
                        Confirmar Entrega
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
