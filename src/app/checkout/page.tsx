"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Truck,
  Store,
  QrCode,
  Banknote,
  CreditCard,
  Ticket,
  Copy,
  Check,
  ArrowRight,
  ShoppingBag,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { formatBRL } from "@/lib/brand";
import type { DeliveryZoneDTO, StoreSettingsDTO } from "@/types/store";

interface CreatedOrderResponse {
  id: string;
  code: string;
  totalCents: number;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  payment?: {
    pixQrCode?: string | null;
    pixCopyPaste?: string | null;
    expiresAt?: string | null;
  } | null;
}

export default function CheckoutPage() {
  const { cart, cartSubtotalCents, clearCart, user, notify } = useStore();

  const [zones, setZones] = useState<DeliveryZoneDTO[]>([]);
  const [settings, setSettings] = useState<StoreSettingsDTO | null>(null);

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [deliveryType, setDeliveryType] = useState<"DELIVERY" | "PICKUP">(
    "DELIVERY"
  );
  const [deliveryZoneId, setDeliveryZoneId] = useState("");
  const [street, setStreet] = useState("");
  const [number, setNumber] = useState("");
  const [complement, setComplement] = useState("");
  const [reference, setReference] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<
    "PIX" | "CASH" | "CARD_ON_DELIVERY"
  >("PIX");
  const [notes, setNotes] = useState("");

  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountCents: number;
  } | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [createdOrder, setCreatedOrder] = useState<CreatedOrderResponse | null>(
    null
  );
  const [copiedPix, setCopiedPix] = useState(false);

  useEffect(() => {
    fetch("/api/catalog")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.deliveryZones)) {
          setZones(data.deliveryZones);
          if (data.deliveryZones[0]) setDeliveryZoneId(data.deliveryZones[0].id);
        }
        if (data.settings) setSettings(data.settings);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!user) return;
    setCustomerName((prev) => prev || user.name);
    setCustomerPhone((prev) => prev || user.phone || "");
    fetch("/api/customer/addresses")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const def = data?.addresses?.[0];
        if (def) {
          setStreet((s) => s || def.street);
          setNumber((n) => n || def.number);
          setComplement((c) => c || def.complement || "");
          setReference((r) => r || def.reference || "");
          if (def.deliveryZoneId) setDeliveryZoneId(def.deliveryZoneId);
        }
      })
      .catch(() => {});
  }, [user]);

  const selectedZone = zones.find((z) => z.id === deliveryZoneId);
  const deliveryFeeCents =
    deliveryType === "PICKUP" ? 0 : selectedZone?.feeCents ?? 600;
  const discountCents = appliedCoupon?.discountCents ?? 0;
  const totalCents = Math.max(
    0,
    cartSubtotalCents - discountCents + deliveryFeeCents
  );

  const handleApplyCoupon = async () => {
    if (!couponInput.trim()) return;
    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: couponInput.trim(),
          subtotalCents: cartSubtotalCents,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Cupom inválido");
      setAppliedCoupon({
        code: data.code,
        discountCents: data.discountCents,
      });
      notify(`Cupom ${data.code} aplicado!`, "success");
    } catch (err) {
      setAppliedCoupon(null);
      notify(err instanceof Error ? err.message : "Erro no cupom", "error");
    }
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) {
      notify("Seu carrinho está vazio.", "error");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerPhone,
          deliveryType,
          deliveryZoneId: deliveryType === "DELIVERY" ? deliveryZoneId : null,
          address:
            deliveryType === "DELIVERY"
              ? {
                  street,
                  number,
                  complement: complement || null,
                  neighborhood: selectedZone?.neighborhood || "Campo Alegre",
                  reference: reference || null,
                  city: "Itatiaia",
                  state: "RJ",
                }
              : null,
          paymentMethod,
          couponCode: appliedCoupon?.code || null,
          notes: notes || null,
          items: cart.map((item) => ({
            type: item.type,
            productId: item.productId,
            selectedSize: item.selectedSize,
            quantity: item.quantity,
            notes: item.notes,
            customBuild: item.customBuild
              ? {
                  cupSizeId: item.customBuild.cupSizeId,
                  baseIngredientId: item.customBuild.baseIngredientId,
                  items: item.customBuild.items.map((x) => ({
                    ingredientId: x.ingredientId,
                    quantity: x.quantity,
                  })),
                  drawingDataUrl: item.customBuild.drawingDataUrl,
                  drawingSauceId: item.customBuild.drawingSauceId,
                }
              : undefined,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao finalizar pedido");

      setCreatedOrder(data.order);
      clearCart();
      notify(`Pedido ${data.order.code} criado com sucesso!`, "success");
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Erro ao enviar pedido",
        "error"
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (createdOrder) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12">
        <div className="glass-card rounded-3xl p-6 sm:p-8 space-y-6 text-center">
          <div className="w-16 h-16 mx-auto rounded-full bg-yellow-400/20 border border-yellow-400 flex items-center justify-center">
            <QrCode className="w-8 h-8 text-yellow-400" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-yellow-400">
              Pedido Registrado
            </p>
            <h1 className="text-3xl font-black text-white mt-1">
              {createdOrder.code}
            </h1>
            <p className="text-sm text-purple-200 mt-1">
              Total:{" "}
              <strong className="text-yellow-400">
                {formatBRL(createdOrder.totalCents)}
              </strong>
            </p>
          </div>

          {createdOrder.paymentMethod === "PIX" && createdOrder.payment && (
            <div className="rounded-2xl bg-purple-950/80 border border-yellow-400/40 p-5 space-y-4">
              <p className="text-sm font-bold text-yellow-300">
                Pague com Pix para confirmar automaticamente seu pedido
              </p>
              {createdOrder.payment.pixQrCode && (
                <img
                  src={createdOrder.payment.pixQrCode}
                  alt="QR Code Pix"
                  className="w-52 h-52 mx-auto rounded-2xl bg-white p-2"
                />
              )}
              {createdOrder.payment.pixCopyPaste && (
                <div className="space-y-2">
                  <p className="text-xs text-purple-300">Pix Copia e Cola:</p>
                  <div className="flex gap-2">
                    <input
                      readOnly
                      value={createdOrder.payment.pixCopyPaste}
                      className="flex-1 px-3 py-2 rounded-xl bg-purple-900/70 border border-purple-500/30 text-xs text-purple-100"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(
                          createdOrder.payment?.pixCopyPaste || ""
                        );
                        setCopiedPix(true);
                        setTimeout(() => setCopiedPix(false), 2000);
                      }}
                      className="px-3.5 py-2 rounded-xl bg-yellow-400 text-purple-950 font-bold text-xs flex items-center gap-1"
                    >
                      {copiedPix ? (
                        <Check className="w-4 h-4" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                      {copiedPix ? "Copiado" : "Copiar"}
                    </button>
                  </div>
                </div>
              )}
              <p className="text-[11px] text-purple-300">
                Assim que o gateway/banco confirmar o pagamento via webhook, o pedido avançará automaticamente para preparação.
              </p>
            </div>
          )}

          <Link
            href={`/rastreamento?codigo=${createdOrder.code}`}
            className="inline-flex items-center justify-center gap-2 w-full py-3.5 rounded-2xl bg-yellow-400 hover:bg-yellow-300 text-purple-950 font-black text-sm transition"
          >
            Acompanhar Pedido em Tempo Real
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-5">
        <ShoppingBag className="w-12 h-12 text-yellow-400 mx-auto" />
        <h1 className="text-2xl font-black text-white">Seu carrinho está vazio</h1>
        <p className="text-sm text-purple-200">
          Monte seu açaí em 3D ou escolha uma delícia do nosso cardápio antes de finalizar.
        </p>
        <div className="flex justify-center gap-3">
          <Link
            href="/montar"
            className="px-5 py-3 rounded-xl bg-yellow-400 text-purple-950 font-extrabold text-sm"
          >
            Monte seu Açaí
          </Link>
          <Link
            href="/cardapio"
            className="px-5 py-3 rounded-xl bg-purple-800 text-white font-bold text-sm"
          >
            Ver Cardápio
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <h1 className="text-3xl font-black text-white">Finalizar Pedido</h1>

      <form
        onSubmit={handleSubmitOrder}
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
      >
        <div className="lg:col-span-7 space-y-6">
          {/* Dados do Cliente */}
          <div className="glass-card rounded-3xl p-6 space-y-4">
            <h2 className="text-lg font-extrabold text-white">
              1. Seus Dados
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-purple-200 mb-1">
                  Nome completo *
                </label>
                <input
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Ex: Mariana Oliveira"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-purple-950/80 border border-purple-500/30 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-purple-200 mb-1">
                  WhatsApp / Telefone *
                </label>
                <input
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="(24) 99999-9999"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-purple-950/80 border border-purple-500/30 text-sm text-white"
                />
              </div>
            </div>
          </div>

          {/* Entrega ou Retirada */}
          <div className="glass-card rounded-3xl p-6 space-y-4">
            <h2 className="text-lg font-extrabold text-white">
              2. Entrega ou Retirada
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setDeliveryType("DELIVERY")}
                className={`p-3.5 rounded-2xl border flex items-center gap-3 text-left transition ${
                  deliveryType === "DELIVERY"
                    ? "bg-purple-800/75 border-yellow-400 text-white"
                    : "bg-purple-950/60 border-purple-500/25 text-purple-200"
                }`}
              >
                <Truck className="w-5 h-5 text-yellow-400 shrink-0" />
                <div>
                  <p className="font-extrabold text-sm">Delivery</p>
                  <p className="text-[11px] opacity-80">Entrega em Itatiaia</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setDeliveryType("PICKUP")}
                className={`p-3.5 rounded-2xl border flex items-center gap-3 text-left transition ${
                  deliveryType === "PICKUP"
                    ? "bg-purple-800/75 border-yellow-400 text-white"
                    : "bg-purple-950/60 border-purple-500/25 text-purple-200"
                }`}
              >
                <Store className="w-5 h-5 text-yellow-400 shrink-0" />
                <div>
                  <p className="font-extrabold text-sm">Retirar na Loja</p>
                  <p className="text-[11px] opacity-80">Sem taxa • Campo Alegre</p>
                </div>
              </button>
            </div>

            {deliveryType === "DELIVERY" && (
              <div className="space-y-4 pt-2">
                <div>
                  <label className="block text-xs font-bold text-purple-200 mb-1">
                    Bairro / Região atendida *
                  </label>
                  <select
                    value={deliveryZoneId}
                    onChange={(e) => setDeliveryZoneId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-purple-950/90 border border-purple-500/30 text-sm text-white"
                  >
                    {zones.map((z) => (
                      <option key={z.id} value={z.id}>
                        {z.name} — Taxa {formatBRL(z.feeCents)} (~
                        {z.estimatedMinutes} min)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-purple-200 mb-1">
                      Rua / Avenida *
                    </label>
                    <input
                      required
                      value={street}
                      onChange={(e) => setStreet(e.target.value)}
                      placeholder="Ex: Rua das Palmeiras"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-purple-950/80 border border-purple-500/30 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-purple-200 mb-1">
                      Número *
                    </label>
                    <input
                      required
                      value={number}
                      onChange={(e) => setNumber(e.target.value)}
                      placeholder="120"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-purple-950/80 border border-purple-500/30 text-sm text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-purple-200 mb-1">
                      Complemento
                    </label>
                    <input
                      value={complement}
                      onChange={(e) => setComplement(e.target.value)}
                      placeholder="Apto, casa, bloco..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-purple-950/80 border border-purple-500/30 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-purple-200 mb-1">
                      Ponto de referência
                    </label>
                    <input
                      value={reference}
                      onChange={(e) => setReference(e.target.value)}
                      placeholder="Próximo à praça..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-purple-950/80 border border-purple-500/30 text-sm text-white"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Forma de Pagamento */}
          <div className="glass-card rounded-3xl p-6 space-y-4">
            <h2 className="text-lg font-extrabold text-white">
              3. Forma de Pagamento
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { id: "PIX", label: "Pix", icon: QrCode, sub: "QR Code seguro", enabled: settings?.paymentMethodsEnabled?.PIX ?? true },
                { id: "CARD_ON_DELIVERY", label: "Cartão", icon: CreditCard, sub: "Na entrega", enabled: settings?.paymentMethodsEnabled?.CARD_ON_DELIVERY ?? true },
                { id: "CASH", label: "Dinheiro", icon: Banknote, sub: "Na entrega", enabled: settings?.paymentMethodsEnabled?.CASH ?? true },
              ]
                .filter((m) => m.enabled)
                .map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() =>
                      setPaymentMethod(
                        m.id as "PIX" | "CASH" | "CARD_ON_DELIVERY"
                      )
                    }
                    className={`p-3.5 rounded-2xl border flex items-center gap-3 text-left transition ${
                      paymentMethod === m.id
                        ? "bg-purple-800/75 border-yellow-400 text-white"
                        : "bg-purple-950/60 border-purple-500/25 text-purple-200"
                    }`}
                  >
                    <m.icon className="w-5 h-5 text-yellow-400 shrink-0" />
                    <div>
                      <p className="font-extrabold text-sm">{m.label}</p>
                      <p className="text-[11px] opacity-80">{m.sub}</p>
                    </div>
                  </button>
                ))}
            </div>

            <div>
              <label className="block text-xs font-bold text-purple-200 mb-1">
                Observações do pedido (ex: troco para R$ 50, sem colher)
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-purple-950/80 border border-purple-500/30 text-sm text-white"
              />
            </div>
          </div>
        </div>

        {/* Resumo lateral */}
        <div className="lg:col-span-5 glass-card rounded-3xl p-6 space-y-5 sticky top-24">
          <h2 className="text-lg font-extrabold text-white">Resumo do Pedido</h2>

          <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
            {cart.map((item) => (
              <div
                key={item.id}
                className="flex justify-between gap-3 text-xs border-b border-purple-500/15 pb-2"
              >
                <div>
                  <p className="font-bold text-white">
                    {item.quantity}x {item.name}
                  </p>
                  {item.customBuild && (
                    <p className="text-purple-300 text-[11px]">
                      {item.customBuild.baseIngredientName} •{" "}
                      {item.customBuild.items
                        .map((i) => `${i.quantity}x ${i.name}`)
                        .join(", ")}
                    </p>
                  )}
                </div>
                <span className="font-bold text-yellow-400 shrink-0">
                  {formatBRL(item.unitPriceCents * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="flex gap-2">
            <input
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value)}
              placeholder="Cupom (ex: TOP10)"
              className="flex-1 px-3 py-2 rounded-xl bg-purple-950/80 border border-purple-500/30 text-xs text-white uppercase"
            />
            <button
              type="button"
              onClick={handleApplyCoupon}
              className="px-4 py-2 rounded-xl bg-purple-700 hover:bg-purple-600 text-xs font-bold text-white flex items-center gap-1"
            >
              <Ticket className="w-3.5 h-3.5 text-yellow-400" />
              Aplicar
            </button>
          </div>

          <div className="space-y-2 text-sm border-t border-purple-500/20 pt-4">
            <div className="flex justify-between text-purple-200">
              <span>Subtotal</span>
              <span>{formatBRL(cartSubtotalCents)}</span>
            </div>
            {discountCents > 0 && (
              <div className="flex justify-between text-emerald-300 font-semibold">
                <span>Desconto ({appliedCoupon?.code})</span>
                <span>- {formatBRL(discountCents)}</span>
              </div>
            )}
            <div className="flex justify-between text-purple-200">
              <span>Taxa de entrega</span>
              <span>
                {deliveryFeeCents === 0 ? "Grátis" : formatBRL(deliveryFeeCents)}
              </span>
            </div>
            <div className="flex justify-between text-lg font-black text-yellow-400 pt-2 border-t border-purple-500/20">
              <span>Total</span>
              <span>{formatBRL(totalCents)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-4 rounded-2xl bg-yellow-400 hover:bg-yellow-300 disabled:opacity-50 text-purple-950 font-black text-sm shadow-xl transition"
          >
            {submitting ? "Enviando Pedido..." : "Confirmar Pedido"}
          </button>
        </div>
      </form>
    </div>
  );
}
