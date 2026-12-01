"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  Package,
  ShoppingBag,
  Sparkles,
  Boxes,
  DollarSign,
  Users,
  Settings,
  Download,
  AlertTriangle,
  Plus,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { ORDER_STATUS_LABELS, formatBRL } from "@/lib/brand";

type AdminTab =
  | "dashboard"
  | "orders"
  | "products"
  | "ingredients"
  | "stock"
  | "finance"
  | "staff"
  | "settings";

export default function AdminPage() {
  const { user, loadingUser, notify } = useStore();
  const [tab, setTab] = useState<AdminTab>("dashboard");

  const [dashboard, setDashboard] = useState<any>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [productsData, setProductsData] = useState<{
    products: any[];
    categories: any[];
  }>({ products: [], categories: [] });
  const [ingredientsData, setIngredientsData] = useState<{
    ingredients: any[];
    cupSizes: any[];
  }>({ ingredients: [], cupSizes: [] });
  const [stockData, setStockData] = useState<{
    items: any[];
    movements: any[];
  }>({ items: [], movements: [] });
  const [settingsData, setSettingsData] = useState<any>(null);
  const [staffList, setStaffList] = useState<any[]>([]);

  // Formulários rápidos Admin
  const [newProdName, setNewProdName] = useState("");
  const [newProdPrice, setNewProdPrice] = useState("19.90");
  const [newProdCat, setNewProdCat] = useState("");
  const [newProdDesc, setNewProdDesc] = useState("");

  const [newIngName, setNewIngName] = useState("");
  const [newIngCat, setNewIngCat] = useState("TOPPING");
  const [newIngPrice, setNewIngPrice] = useState("2.50");

  const [newStaffName, setNewStaffName] = useState("");
  const [newStaffEmail, setNewStaffEmail] = useState("");
  const [newStaffPassword, setNewStaffPassword] = useState("Equipe@2026");
  const [newStaffRole, setNewStaffRole] = useState("ATTENDANT");

  const [newExpenseTitle, setNewExpenseTitle] = useState("");
  const [newExpenseAmount, setNewExpenseAmount] = useState("100.00");

  const [newCouponCode, setNewCouponCode] = useState("");
  const [newCouponValue, setNewCouponValue] = useState("10");

  const loadAll = useCallback(async () => {
    const [dRes, oRes, pRes, iRes, stRes, setRes, sfRes] = await Promise.all([
      fetch("/api/admin/dashboard", { cache: "no-store" }),
      fetch("/api/staff/orders", { cache: "no-store" }),
      fetch("/api/admin/products", { cache: "no-store" }),
      fetch("/api/admin/ingredients", { cache: "no-store" }),
      fetch("/api/admin/stock", { cache: "no-store" }),
      fetch("/api/admin/settings", { cache: "no-store" }),
      fetch("/api/admin/staff", { cache: "no-store" }),
    ]);

    if (dRes.ok) setDashboard(await dRes.json());
    if (oRes.ok) {
      const d = await oRes.json();
      setOrders(d.orders || []);
    }
    if (pRes.ok) {
      const pd = await pRes.json();
      setProductsData(pd);
      if (pd.categories?.[0]) setNewProdCat((c) => c || pd.categories[0].id);
    }
    if (iRes.ok) setIngredientsData(await iRes.json());
    if (stRes.ok) setStockData(await stRes.json());
    if (setRes.ok) setSettingsData(await setRes.json());
    if (sfRes.ok) {
      const sf = await sfRes.json();
      setStaffList(sf.staff || []);
    }
  }, []);

  useEffect(() => {
    if (user?.role === "ADMIN") loadAll();
  }, [user, loadAll]);

  if (loadingUser) {
    return <div className="p-12 text-center text-purple-200">Carregando painel administrativo...</div>;
  }

  if (!user || user.role !== "ADMIN") {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-black text-white">Painel do Proprietário</h1>
        <p className="text-sm text-purple-200">
          Área exclusiva do proprietário da Top Açaíteria.
        </p>
        <Link
          href="/login"
          className="inline-block px-6 py-3 rounded-xl bg-yellow-400 text-purple-950 font-black text-sm"
        >
          Entrar como Administrador
        </Link>
      </div>
    );
  }

  const tabs: Array<{ id: AdminTab; label: string; icon: any }> = [
    { id: "dashboard", label: "Dashboard", icon: BarChart3 },
    { id: "orders", label: "Pedidos", icon: Package },
    { id: "products", label: "Produtos", icon: ShoppingBag },
    { id: "ingredients", label: "Ingredientes 3D", icon: Sparkles },
    { id: "stock", label: "Estoque", icon: Boxes },
    { id: "finance", label: "Financeiro", icon: DollarSign },
    { id: "staff", label: "Funcionários", icon: Users },
    { id: "settings", label: "Configurações", icon: Settings },
  ];

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        categoryId: newProdCat,
        name: newProdName,
        description: newProdDesc || "Açaí artesanal Top Açaíteria",
        priceCents: Math.round(parseFloat(newProdPrice) * 100),
        imageUrl: "/images/products/acai-especial.svg",
      }),
    });
    if (res.ok) {
      setNewProdName("");
      setNewProdDesc("");
      notify("Produto criado!", "success");
      loadAll();
    }
  };

  const handleToggleIngredient = async (id: string, available: boolean) => {
    await fetch("/api/admin/ingredients", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, available: !available }),
    });
    notify("Disponibilidade atualizada no montador 3D!", "success");
    loadAll();
  };

  const handleCreateIngredient = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/ingredients", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newIngName,
        category: newIngCat,
        priceCents: Math.round(parseFloat(newIngPrice) * 100),
        imageUrl: "/images/ingredients/granola.svg",
        modelType:
          newIngCat === "FRUIT"
            ? "strawberry"
            : newIngCat === "SAUCE"
            ? "drizzle-thick"
            : "granola-clusters",
      }),
    });
    if (res.ok) {
      setNewIngName("");
      notify("Ingrediente adicionado ao 3D!", "success");
      loadAll();
    }
  };

  const handleStockMovement = async (
    stockItemId: string,
    type: "ENTRY" | "LOSS" | "ADJUSTMENT",
    quantity: number
  ) => {
    const res = await fetch("/api/admin/stock", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stockItemId, type, quantity }),
    });
    if (res.ok) {
      notify("Estoque atualizado!", "success");
      loadAll();
    }
  };

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/staff", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newStaffName,
        email: newStaffEmail,
        password: newStaffPassword,
        role: newStaffRole,
      }),
    });
    const d = await res.json();
    if (!res.ok) {
      notify(d.error || "Erro ao criar funcionário", "error");
      return;
    }
    setNewStaffName("");
    setNewStaffEmail("");
    notify("Funcionário cadastrado!", "success");
    loadAll();
  };

  const handleOrderAction = async (
    orderId: string,
    status: string,
    confirmPixManual = false
  ) => {
    const res = await fetch("/api/staff/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, status, confirmPixManual }),
    });
    if (res.ok) {
      notify("Pedido atualizado!", "success");
      loadAll();
    }
  };

  const maxChartRev = Math.max(
    100,
    ...(dashboard?.dailySeries?.map((d: any) => d.revenueCents) || [100])
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-yellow-400">
            Gestão Empresarial • Top Açaíteria
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-white">
            Painel Administrativo do Proprietário
          </h1>
        </div>
        <div className="flex gap-2">
          <a
            href="/api/admin/settings?export=csv"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-900/80 border border-purple-500/30 text-xs font-bold text-yellow-300 hover:bg-purple-800"
          >
            <Download className="w-4 h-4" /> Exportar CSV
          </a>
        </div>
      </div>

      {/* Navegação por abas */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-extrabold whitespace-nowrap transition ${
                tab === t.id
                  ? "bg-yellow-400 text-purple-950 shadow-lg"
                  : "bg-purple-950/75 text-purple-200 hover:bg-purple-900 border border-purple-500/25"
              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* DASHBOARD */}
      {tab === "dashboard" && dashboard && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: "Faturamento Hoje", val: formatBRL(dashboard.metrics.dailyRevenueCents) },
              { label: "Faturamento Mensal", val: formatBRL(dashboard.metrics.monthlyRevenueCents) },
              { label: "Ticket Médio", val: formatBRL(dashboard.metrics.averageTicketCents) },
              { label: "Total de Pedidos", val: String(dashboard.metrics.totalOrders) },
            ].map((kpi) => (
              <div key={kpi.label} className="glass-card rounded-2xl p-5">
                <p className="text-xs text-purple-300 font-semibold">{kpi.label}</p>
                <p className="text-2xl font-black text-yellow-400 mt-1">{kpi.val}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 glass-card rounded-3xl p-6 space-y-4">
              <h2 className="font-extrabold text-white text-sm">
                Faturamento dos Últimos 7 Dias
              </h2>
              <div className="h-48 flex items-end gap-3 pt-4">
                {dashboard.dailySeries.map((d: any) => {
                  const pct = Math.max(
                    8,
                    Math.round((d.revenueCents / maxChartRev) * 100)
                  );
                  return (
                    <div
                      key={d.day}
                      className="flex-1 flex flex-col items-center gap-2 h-full justify-end"
                    >
                      <span className="text-[10px] font-bold text-yellow-300">
                        {formatBRL(d.revenueCents)}
                      </span>
                      <div
                        className="w-full rounded-t-xl bg-gradient-to-t from-purple-600 to-yellow-400 transition-all"
                        style={{ height: `${pct}%` }}
                      />
                      <span className="text-[11px] text-purple-300">{d.day}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-5 glass-card rounded-3xl p-6 space-y-4">
              <h2 className="font-extrabold text-white text-sm">
                Status dos Pedidos
              </h2>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-purple-950/70">
                  <p className="text-purple-300">Recebidos</p>
                  <p className="text-xl font-black text-white">
                    {dashboard.metrics.counts.received}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-purple-950/70">
                  <p className="text-purple-300">Em Andamento</p>
                  <p className="text-xl font-black text-yellow-400">
                    {dashboard.metrics.counts.inProgress}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-purple-950/70">
                  <p className="text-purple-300">Concluídos</p>
                  <p className="text-xl font-black text-emerald-400">
                    {dashboard.metrics.counts.completed}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-purple-950/70">
                  <p className="text-purple-300">Cancelados</p>
                  <p className="text-xl font-black text-rose-400">
                    {dashboard.metrics.counts.cancelled}
                  </p>
                </div>
              </div>

              {dashboard.lowStockItems?.length > 0 && (
                <div className="p-3 rounded-xl bg-amber-950/60 border border-amber-400/40 text-xs text-amber-200 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                  {dashboard.lowStockItems.length} itens abaixo do estoque mínimo!
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="glass-card rounded-3xl p-6 space-y-3">
              <h2 className="font-extrabold text-white text-sm">
                Produtos Mais Vendidos
              </h2>
              {dashboard.topProducts.length === 0 ? (
                <p className="text-xs text-purple-300">Sem vendas registradas ainda.</p>
              ) : (
                dashboard.topProducts.map((p: any) => (
                  <div key={p.name} className="flex justify-between text-xs">
                    <span className="text-purple-100">{p.name}</span>
                    <span className="font-bold text-yellow-400">{p.qty}x</span>
                  </div>
                ))
              )}
            </div>
            <div className="glass-card rounded-3xl p-6 space-y-3">
              <h2 className="font-extrabold text-white text-sm">
                Ingredientes Mais Utilizados (3D)
              </h2>
              {dashboard.topIngredients.length === 0 ? (
                <p className="text-xs text-purple-300">Sem montagens registradas ainda.</p>
              ) : (
                dashboard.topIngredients.map((i: any) => (
                  <div key={i.name} className="flex justify-between text-xs">
                    <span className="text-purple-100">{i.name}</span>
                    <span className="font-bold text-yellow-400">{i.qty}x</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* PEDIDOS */}
      {tab === "orders" && (
        <div className="glass-card rounded-3xl p-6 space-y-4">
          <h2 className="font-extrabold text-white">Gestão Completa de Pedidos</h2>
          <div className="space-y-3">
            {orders.map((o) => (
              <div
                key={o.id}
                className="p-4 rounded-2xl bg-purple-950/70 border border-purple-500/25 flex flex-wrap items-center justify-between gap-4 text-xs"
              >
                <div>
                  <p className="font-black text-white text-sm">
                    {o.code} — {o.customerName} ({o.customerPhone})
                  </p>
                  <p className="text-purple-300 mt-0.5">
                    Status: <strong className="text-yellow-300">{ORDER_STATUS_LABELS[o.status]}</strong> •{" "}
                    Pagamento: {o.paymentMethod} ({o.paymentStatus}) • Total:{" "}
                    <strong className="text-yellow-400">{formatBRL(o.totalCents)}</strong>
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {o.paymentMethod === "PIX" && o.paymentStatus === "PENDING" && (
                    <button
                      type="button"
                      onClick={() => handleOrderAction(o.id, "PAYMENT_CONFIRMED", true)}
                      className="px-3 py-1.5 rounded-xl bg-emerald-500 text-emerald-950 font-extrabold"
                    >
                      Confirmar Pix Recebido
                    </button>
                  )}
                  <select
                    value={o.status}
                    onChange={(e) => handleOrderAction(o.id, e.target.value)}
                    className="px-3 py-1.5 rounded-xl bg-purple-900 text-white border border-purple-500/40"
                  >
                    {Object.entries(ORDER_STATUS_LABELS).map(([k, lbl]) => (
                      <option key={k} value={k}>
                        {lbl}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PRODUTOS */}
      {tab === "products" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleCreateProduct}
            className="lg:col-span-4 glass-card rounded-3xl p-6 space-y-3 h-fit"
          >
            <h2 className="font-extrabold text-white flex items-center gap-2">
              <Plus className="w-4 h-4 text-yellow-400" /> Novo Produto
            </h2>
            <select
              value={newProdCat}
              onChange={(e) => setNewProdCat(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-purple-950 border border-purple-500/30 text-xs text-white"
            >
              {productsData.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <input
              required
              value={newProdName}
              onChange={(e) => setNewProdName(e.target.value)}
              placeholder="Nome do produto"
              className="w-full px-3 py-2 rounded-xl bg-purple-950 border border-purple-500/30 text-xs text-white"
            />
            <input
              required
              value={newProdPrice}
              onChange={(e) => setNewProdPrice(e.target.value)}
              placeholder="Preço (ex: 22.90)"
              className="w-full px-3 py-2 rounded-xl bg-purple-950 border border-purple-500/30 text-xs text-white"
            />
            <textarea
              value={newProdDesc}
              onChange={(e) => setNewProdDesc(e.target.value)}
              placeholder="Descrição e ingredientes"
              className="w-full px-3 py-2 rounded-xl bg-purple-950 border border-purple-500/30 text-xs text-white"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-yellow-400 text-purple-950 font-black text-xs"
            >
              Cadastrar Produto
            </button>
          </form>

          <div className="lg:col-span-8 glass-card rounded-3xl p-6 space-y-3">
            <h2 className="font-extrabold text-white">Produtos Cadastrados</h2>
            {productsData.products.map((p) => (
              <div
                key={p.id}
                className="p-3.5 rounded-2xl bg-purple-950/70 border border-purple-500/20 flex items-center justify-between gap-3 text-xs"
              >
                <div>
                  <p className="font-bold text-white">{p.name}</p>
                  <p className="text-purple-300">
                    {p.category?.name} • {formatBRL(p.promoPriceCents ?? p.priceCents)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await fetch("/api/admin/products", {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ id: p.id, active: !p.active }),
                    });
                    loadAll();
                  }}
                  className={`px-3 py-1.5 rounded-xl font-bold ${
                    p.active
                      ? "bg-emerald-500/20 text-emerald-300"
                      : "bg-rose-500/20 text-rose-300"
                  }`}
                >
                  {p.active ? "Ativo" : "Inativo"}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* INGREDIENTES 3D */}
      {tab === "ingredients" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleCreateIngredient}
              className="lg:col-span-4 glass-card rounded-3xl p-6 space-y-3 h-fit"
            >
              <h2 className="font-extrabold text-white">Novo Ingrediente 3D</h2>
              <input
                required
                value={newIngName}
                onChange={(e) => setNewIngName(e.target.value)}
                placeholder="Nome (ex: Oreo Triturado)"
                className="w-full px-3 py-2 rounded-xl bg-purple-950 border border-purple-500/30 text-xs text-white"
              />
              <select
                value={newIngCat}
                onChange={(e) => setNewIngCat(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-purple-950 border border-purple-500/30 text-xs text-white"
              >
                <option value="BASE">Base</option>
                <option value="FRUIT">Fruta</option>
                <option value="TOPPING">Complemento</option>
                <option value="SAUCE">Cobertura</option>
              </select>
              <input
                required
                value={newIngPrice}
                onChange={(e) => setNewIngPrice(e.target.value)}
                placeholder="Preço (ex: 3.00)"
                className="w-full px-3 py-2 rounded-xl bg-purple-950 border border-purple-500/30 text-xs text-white"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-yellow-400 text-purple-950 font-black text-xs"
              >
                Adicionar Ingrediente
              </button>
            </form>

            <div className="lg:col-span-8 glass-card rounded-3xl p-6 space-y-3">
              <h2 className="font-extrabold text-white">
                Catálogo 3D & Disponibilidade Automática
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {ingredientsData.ingredients.map((ing) => (
                  <div
                    key={ing.id}
                    className="p-3 rounded-2xl bg-purple-950/70 border border-purple-500/20 flex items-center justify-between text-xs"
                  >
                    <div>
                      <p className="font-bold text-white">{ing.name}</p>
                      <p className="text-purple-300">
                        {ing.category} • {formatBRL(ing.priceCents)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleIngredient(ing.id, ing.available)}
                      className={`px-3 py-1.5 rounded-xl font-bold ${
                        ing.available
                          ? "bg-emerald-500/20 text-emerald-300"
                          : "bg-rose-500/20 text-rose-300"
                      }`}
                    >
                      {ing.available ? "Disponível" : "Bloqueado"}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ESTOQUE */}
      {tab === "stock" && (
        <div className="glass-card rounded-3xl p-6 space-y-4">
          <h2 className="font-extrabold text-white">Controle de Estoque Integrado</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {stockData.items.map((item) => {
              const low = item.currentQty <= item.minQty;
              return (
                <div
                  key={item.id}
                  className={`p-4 rounded-2xl border flex items-center justify-between gap-3 text-xs ${
                    low
                      ? "bg-amber-950/40 border-amber-400/50"
                      : "bg-purple-950/70 border-purple-500/20"
                  }`}
                >
                  <div>
                    <p className="font-bold text-white">{item.name}</p>
                    <p className="text-purple-300">
                      Atual: <strong className="text-yellow-300">{item.currentQty} {item.unit}</strong> • Mín: {item.minQty} {item.unit}
                    </p>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleStockMovement(item.id, "ENTRY", 500)}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-500/20 text-emerald-300 font-bold"
                    >
                      + Entrada
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStockMovement(item.id, "LOSS", 100)}
                      className="px-2.5 py-1.5 rounded-lg bg-rose-500/20 text-rose-300 font-bold"
                    >
                      - Perda
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* FINANCEIRO */}
      {tab === "finance" && settingsData && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="glass-card rounded-3xl p-6 space-y-4">
            <h2 className="font-extrabold text-white">Registrar Despesa</h2>
            <input
              value={newExpenseTitle}
              onChange={(e) => setNewExpenseTitle(e.target.value)}
              placeholder="Descrição da despesa"
              className="w-full px-3 py-2 rounded-xl bg-purple-950 border border-purple-500/30 text-xs text-white"
            />
            <input
              value={newExpenseAmount}
              onChange={(e) => setNewExpenseAmount(e.target.value)}
              placeholder="Valor (ex: 120.00)"
              className="w-full px-3 py-2 rounded-xl bg-purple-950 border border-purple-500/30 text-xs text-white"
            />
            <button
              type="button"
              onClick={async () => {
                await fetch("/api/admin/settings", {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    type: "EXPENSE",
                    title: newExpenseTitle,
                    amountCents: Math.round(parseFloat(newExpenseAmount) * 100),
                  }),
                });
                setNewExpenseTitle("");
                notify("Despesa registrada!", "success");
                loadAll();
              }}
              className="w-full py-2.5 rounded-xl bg-yellow-400 text-purple-950 font-black text-xs"
            >
              Lançar Despesa
            </button>
          </div>

          <div className="glass-card rounded-3xl p-6 space-y-4">
            <h2 className="font-extrabold text-white">Criar Cupom Promocional</h2>
            <input
              value={newCouponCode}
              onChange={(e) => setNewCouponCode(e.target.value)}
              placeholder="Código (ex: ACAI15)"
              className="w-full px-3 py-2 rounded-xl bg-purple-950 border border-purple-500/30 text-xs text-white uppercase"
            />
            <input
              value={newCouponValue}
              onChange={(e) => setNewCouponValue(e.target.value)}
              placeholder="Desconto % (ex: 15)"
              className="w-full px-3 py-2 rounded-xl bg-purple-950 border border-purple-500/30 text-xs text-white"
            />
            <button
              type="button"
              onClick={async () => {
                await fetch("/api/admin/settings", {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    type: "COUPON",
                    code: newCouponCode,
                    discountType: "PERCENT",
                    discountValue: Number(newCouponValue),
                  }),
                });
                setNewCouponCode("");
                notify("Cupom criado!", "success");
                loadAll();
              }}
              className="w-full py-2.5 rounded-xl bg-yellow-400 text-purple-950 font-black text-xs"
            >
              Criar Cupom
            </button>
          </div>
        </div>
      )}

      {/* FUNCIONÁRIOS */}
      {tab === "staff" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleCreateStaff}
            className="lg:col-span-4 glass-card rounded-3xl p-6 space-y-3 h-fit"
          >
            <h2 className="font-extrabold text-white">Novo Funcionário</h2>
            <input
              required
              value={newStaffName}
              onChange={(e) => setNewStaffName(e.target.value)}
              placeholder="Nome completo"
              className="w-full px-3 py-2 rounded-xl bg-purple-950 border border-purple-500/30 text-xs text-white"
            />
            <input
              required
              type="email"
              value={newStaffEmail}
              onChange={(e) => setNewStaffEmail(e.target.value)}
              placeholder="E-mail de acesso"
              className="w-full px-3 py-2 rounded-xl bg-purple-950 border border-purple-500/30 text-xs text-white"
            />
            <input
              required
              value={newStaffPassword}
              onChange={(e) => setNewStaffPassword(e.target.value)}
              placeholder="Senha inicial"
              className="w-full px-3 py-2 rounded-xl bg-purple-950 border border-purple-500/30 text-xs text-white"
            />
            <select
              value={newStaffRole}
              onChange={(e) => setNewStaffRole(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-purple-950 border border-purple-500/30 text-xs text-white"
            >
              <option value="ATTENDANT">Atendente</option>
              <option value="PREPARER">Preparador</option>
              <option value="DELIVERER">Entregador</option>
            </select>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-yellow-400 text-purple-950 font-black text-xs"
            >
              Cadastrar Funcionário
            </button>
          </form>

          <div className="lg:col-span-8 glass-card rounded-3xl p-6 space-y-3">
            <h2 className="font-extrabold text-white">Equipe Ativa</h2>
            {staffList.map((m) => (
              <div
                key={m.id}
                className="p-3.5 rounded-2xl bg-purple-950/70 border border-purple-500/20 flex items-center justify-between text-xs"
              >
                <div>
                  <p className="font-bold text-white">
                    {m.name} ({m.role})
                  </p>
                  <p className="text-purple-300">{m.email}</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await fetch("/api/admin/staff", {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ id: m.id, active: !m.active }),
                    });
                    loadAll();
                  }}
                  className={`px-3 py-1.5 rounded-xl font-bold ${
                    m.active
                      ? "bg-emerald-500/20 text-emerald-300"
                      : "bg-rose-500/20 text-rose-300"
                  }`}
                >
                  {m.active ? "Ativo" : "Desativado"}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CONFIGURAÇÕES */}
      {tab === "settings" && settingsData?.settings && (
        <div className="glass-card rounded-3xl p-6 space-y-4 max-w-2xl">
          <h2 className="font-extrabold text-white">
            Configurações Gerais da Loja
          </h2>
          <div className="space-y-3 text-xs">
            <label className="block font-bold text-purple-200">
              Status de Funcionamento
            </label>
            <div className="flex gap-2">
              {(["OPEN", "PAUSED", "CLOSED"] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={async () => {
                    await fetch("/api/admin/settings", {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ storeStatus: st }),
                    });
                    notify(`Status da loja alterado para ${st}`, "success");
                    loadAll();
                  }}
                  className={`px-4 py-2 rounded-xl font-extrabold ${
                    settingsData.settings.storeStatus === st
                      ? "bg-yellow-400 text-purple-950"
                      : "bg-purple-950 text-purple-200 border border-purple-500/30"
                  }`}
                >
                  {st === "OPEN"
                    ? "Aberta"
                    : st === "PAUSED"
                    ? "Pedidos Pausados"
                    : "Fechada"}
                </button>
              ))}
            </div>
            <p className="text-purple-300 pt-2">
              Endereço: <strong>{settingsData.settings.address}</strong>
            </p>
            <p className="text-purple-300">
              Horário: <strong>{settingsData.settings.openingHours}</strong>
            </p>
            <p className="text-purple-300">
              Chave Pix configurada:{" "}
              <strong>{settingsData.settings.pixKey}</strong>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
