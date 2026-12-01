import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET() {
  const auth = await requireAuth(["ADMIN"]);
  if (!auth.ok) return auth.response;

  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [orders, payments, expenses, stockItems, auditLogs] = await Promise.all([
    prisma.order.findMany({
      include: { items: true },
      orderBy: { createdAt: "desc" },
      take: 300,
    }),
    prisma.payment.findMany({
      include: { order: { select: { code: true, customerName: true } } },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.expense.findMany({
      orderBy: { incurredAt: "desc" },
      take: 50,
    }),
    prisma.stockItem.findMany({
      include: { ingredient: true, product: true },
      orderBy: { currentQty: "asc" },
    }),
    prisma.adminAuditLog.findMany({
      include: { actor: { select: { name: true, role: true } } },
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
  ]);

  const validOrders = orders.filter((o) => o.status !== "CANCELLED");
  const dailyRevenueCents = validOrders
    .filter((o) => o.createdAt >= startOfDay)
    .reduce((sum, o) => sum + o.totalCents, 0);

  const monthlyRevenueCents = validOrders
    .filter((o) => o.createdAt >= startOfMonth)
    .reduce((sum, o) => sum + o.totalCents, 0);

  const totalRevenueCents = validOrders.reduce(
    (sum, o) => sum + o.totalCents,
    0
  );
  const averageTicketCents =
    validOrders.length > 0 ? Math.round(totalRevenueCents / validOrders.length) : 0;

  const counts = {
    received: orders.filter((o) =>
      ["RECEIVED", "PAYMENT_PENDING", "PAYMENT_CONFIRMED"].includes(o.status)
    ).length,
    inProgress: orders.filter((o) =>
      ["ACCEPTED", "PREPARING", "READY", "OUT_FOR_DELIVERY"].includes(o.status)
    ).length,
    completed: orders.filter((o) => o.status === "DELIVERED").length,
    cancelled: orders.filter((o) => o.status === "CANCELLED").length,
  };

  // Top produtos e ingredientes mais utilizados
  const productCounts = new Map<string, number>();
  const ingredientCounts = new Map<string, number>();

  for (const o of validOrders) {
    for (const item of o.items) {
      productCounts.set(
        item.productName,
        (productCounts.get(item.productName) ?? 0) + item.quantity
      );
      if (item.customBuild && typeof item.customBuild === "object") {
        const cb = item.customBuild as {
          baseIngredientName?: string;
          items?: Array<{ name: string; quantity: number }>;
        };
        if (cb.baseIngredientName) {
          ingredientCounts.set(
            cb.baseIngredientName,
            (ingredientCounts.get(cb.baseIngredientName) ?? 0) + item.quantity
          );
        }
        if (Array.isArray(cb.items)) {
          for (const ing of cb.items) {
            ingredientCounts.set(
              ing.name,
              (ingredientCounts.get(ing.name) ?? 0) + ing.quantity * item.quantity
            );
          }
        }
      }
    }
  }

  const topProducts = Array.from(productCounts.entries())
    .map(([name, qty]) => ({ name, qty }))
    .sort((a, b) => b.qty - a.qty)
    .slice(0, 6);

  const topIngredients = Array.from(ingredientCounts.entries())
    .map(([name, qty]) => ({ name, qty }))
    .sort((a, b) => b.qty - a.qty)
    .slice(0, 6);

  // Série dos últimos 7 dias
  const dailySeries: Array<{ day: string; revenueCents: number; orders: number }> = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    const next = new Date(d.getTime() + 86400000);
    const dayOrders = validOrders.filter(
      (o) => o.createdAt >= d && o.createdAt < next
    );
    dailySeries.push({
      day: d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }),
      revenueCents: dayOrders.reduce((s, o) => s + o.totalCents, 0),
      orders: dayOrders.length,
    });
  }

  const totalExpensesCents = expenses.reduce((s, e) => s + e.amountCents, 0);
  const lowStockItems = stockItems.filter((s) => s.currentQty <= s.minQty);

  return NextResponse.json({
    metrics: {
      dailyRevenueCents,
      monthlyRevenueCents,
      totalRevenueCents,
      totalExpensesCents,
      averageTicketCents,
      totalOrders: orders.length,
      counts,
    },
    topProducts,
    topIngredients,
    dailySeries,
    payments,
    expenses,
    lowStockItems,
    auditLogs,
  });
}
