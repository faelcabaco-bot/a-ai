"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search, CheckCircle2, Clock, Truck, RefreshCw, QrCode, Copy, Check } from "lucide-react";
import { ORDER_STATUS_FLOW, ORDER_STATUS_LABELS, formatBRL } from "@/lib/brand";

interface TrackedOrder {
  code: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  deliveryType: string;
  estimatedMinutes: number;
  totalCents: number;
  customerName: string;
  cancellationReason: string | null;
  createdAt: string;
  items: Array<{
    id: string;
    productName: string;
    quantity: number;
    totalPriceCents: number;
  }>;
  statusHistory: Array<{
    id: string;
    status: string;
    note: string | null;
    createdAt: string;
  }>;
  delivery?: {
    status: string;
    trackingNote: string | null;
    deliverer?: { name: string; phone: string | null } | null;
  } | null;
  payment?: {
    status: string;
    pixQrCode: string | null;
    pixCopyPaste: string | null;
  } | null;
}

function TrackingContent() {
  const searchParams = useSearchParams();
  const initialCode = searchParams.get("codigo") || "";
  const [codeInput, setCodeInput] = useState(initialCode);
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const fetchOrder = useCallback(async (code: string) => {
    if (!code.trim()) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch(
        `/api/orders/${encodeURIComponent(code.trim().toUpperCase())}`,
        { cache: "no-store" }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Pedido não encontrado.");
      setOrder(data.order);
    } catch (err) {
      setOrder(null);
      setError(err instanceof Error ? err.message : "Erro ao buscar pedido.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialCode) fetchOrder(initialCode);
  }, [initialCode, fetchOrder]);

  useEffect(() => {
    if (!order || ["DELIVERED", "CANCELLED"].includes(order.status)) return;
    const timer = setInterval(() => {
      fetchOrder(order.code);
    }, 8000);
    return () => clearInterval(timer);
  }, [order, fetchOrder]);

  const currentFlowIndex = order
    ? ORDER_STATUS_FLOW.indexOf(
        order.status as (typeof ORDER_STATUS_FLOW)[number]
      )
    : -1;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="text-center space-y-2">
        <span className="text-xs font-bold uppercase tracking-wider text-yellow-400">
          Delivery Top Açaíteria
        </span>
        <h1 className="text-3xl font-black text-white">
          Acompanhe seu Pedido em Tempo Real
        </h1>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          fetchOrder(codeInput);
        }}
        className="flex gap-2 max-w-lg mx-auto"
      >
        <input
          value={codeInput}
          onChange={(e) => setCodeInput(e.target.value)}
          placeholder="Digite o código (ex: TOP-12345ABCD)"
          className="flex-1 px-4 py-3 rounded-2xl bg-purple-950/85 border border-purple-500/35 text-sm text-white uppercase"
        />
        <button
          type="submit"
          disabled={loading}
          className="px-5 py-3 rounded-2xl bg-yellow-400 hover:bg-yellow-300 text-purple-950 font-extrabold text-sm flex items-center gap-2"
        >
          <Search className="w-4 h-4" />
          Buscar
        </button>
      </form>

      {error && (
        <div className="max-w-lg mx-auto p-4 rounded-2xl bg-rose-950/70 border border-rose-500/40 text-rose-200 text-sm text-center">
          {error}
        </div>
      )}

      {order && (
        <div className="glass-card rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-purple-500/25">
            <div>
              <p className="text-xs text-purple-300">Pedido</p>
              <h2 className="text-2xl font-black text-white">{order.code}</h2>
              <p className="text-xs text-purple-200 mt-0.5">
                Cliente: {order.customerName} • Previsão: ~{order.estimatedMinutes} min
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="px-4 py-2 rounded-xl bg-yellow-400 text-purple-950 font-black text-xs">
                {ORDER_STATUS_LABELS[order.status] || order.status}
              </span>
              <button
                type="button"
                onClick={() => fetchOrder(order.code)}
                title="Atualizar"
                className="p-2.5 rounded-xl bg-purple-900/70 text-purple-200 hover:text-white"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {order.status === "CANCELLED" ? (
            <div className="p-4 rounded-2xl bg-rose-950/70 border border-rose-500/40 text-rose-200 text-sm">
              <strong>Pedido cancelado:</strong>{" "}
              {order.cancellationReason || "Cancelado pelo atendimento."}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
              {ORDER_STATUS_FLOW.map((st, idx) => {
                const done =
                  currentFlowIndex >= idx ||
                  (order.status === "PAYMENT_PENDING" && idx === 0);
                return (
                  <div
                    key={st}
                    className={`p-3 rounded-2xl border text-center space-y-1.5 ${
                      done
                        ? "bg-purple-800/70 border-yellow-400 text-white"
                        : "bg-purple-950/50 border-purple-500/20 text-purple-400"
                    }`}
                  >
                    {done ? (
                      <CheckCircle2 className="w-5 h-5 text-yellow-400 mx-auto" />
                    ) : (
                      <Clock className="w-5 h-5 mx-auto opacity-50" />
                    )}
                    <p className="text-[11px] font-bold leading-tight">
                      {ORDER_STATUS_LABELS[st]}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          {order.paymentMethod === "PIX" &&
            order.paymentStatus === "PENDING" &&
            order.payment?.pixQrCode && (
              <div className="rounded-2xl bg-purple-950/75 border border-yellow-400/40 p-5 flex flex-col sm:flex-row items-center gap-5">
                <img
                  src={order.payment.pixQrCode}
                  alt="QR Code Pix"
                  className="w-36 h-36 rounded-xl bg-white p-1.5 shrink-0"
                />
                <div className="space-y-2 flex-1 w-full">
                  <p className="text-sm font-extrabold text-yellow-300 flex items-center gap-2">
                    <QrCode className="w-4 h-4" /> Aguardando Pagamento Pix
                  </p>
                  {order.payment.pixCopyPaste && (
                    <div className="flex gap-2">
                      <input
                        readOnly
                        value={order.payment.pixCopyPaste}
                        className="flex-1 px-3 py-2 rounded-xl bg-purple-900/70 border border-purple-500/30 text-xs text-purple-100"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(
                            order.payment?.pixCopyPaste || ""
                          );
                          setCopied(true);
                          setTimeout(() => setCopied(false), 2000);
                        }}
                        className="px-3 py-2 rounded-xl bg-yellow-400 text-purple-950 font-bold text-xs flex items-center gap-1"
                      >
                        {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        Copiar
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

          {order.delivery?.deliverer && (
            <div className="rounded-2xl bg-emerald-950/40 border border-emerald-400/30 p-4 flex items-center gap-3 text-sm text-emerald-100">
              <Truck className="w-5 h-5 text-emerald-400 shrink-0" />
              <span>
                Entregador responsável: <strong>{order.delivery.deliverer.name}</strong>
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            <div className="space-y-2">
              <h3 className="text-sm font-extrabold text-yellow-300">
                Itens do Pedido
              </h3>
              <div className="space-y-2">
                {order.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex justify-between text-xs bg-purple-950/60 px-3.5 py-2.5 rounded-xl border border-purple-500/20"
                  >
                    <span className="text-white font-semibold">
                      {item.quantity}x {item.productName}
                    </span>
                    <span className="text-yellow-400 font-bold">
                      {formatBRL(item.totalPriceCents)}
                    </span>
                  </div>
                ))}
                <div className="flex justify-between text-sm font-black text-yellow-400 pt-2">
                  <span>Total</span>
                  <span>{formatBRL(order.totalCents)}</span>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-extrabold text-yellow-300">
                Histórico de Atualizações
              </h3>
              <div className="space-y-2 max-h-52 overflow-y-auto">
                {order.statusHistory.map((ev) => (
                  <div
                    key={ev.id}
                    className="text-xs bg-purple-950/60 px-3.5 py-2 rounded-xl border border-purple-500/20"
                  >
                    <p className="font-bold text-white">
                      {ORDER_STATUS_LABELS[ev.status] || ev.status}
                    </p>
                    {ev.note && (
                      <p className="text-purple-300 text-[11px]">{ev.note}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function RastreamentoPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-purple-200">Carregando rastreamento...</div>}>
      <TrackingContent />
    </Suspense>
  );
}
