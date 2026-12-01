import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { OrderStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { hasStaffPermission, requireAuth } from "@/lib/auth";
import { deductStockForOrder } from "@/lib/stock";
import { logAdminAction } from "@/lib/audit";

export async function GET() {
  const auth = await requireAuth([
    "ADMIN",
    "ATTENDANT",
    "PREPARER",
    "DELIVERER",
  ]);
  if (!auth.ok) return auth.response;

  const role = auth.user.role;
  const whereClause =
    role === "PREPARER"
      ? { status: { in: [OrderStatus.ACCEPTED, OrderStatus.PREPARING, OrderStatus.READY] } }
      : role === "DELIVERER"
      ? {
          deliveryType: "DELIVERY" as const,
          OR: [
            { assignedDelivererId: auth.user.id },
            { status: { in: [OrderStatus.READY, OrderStatus.OUT_FOR_DELIVERY] } },
          ],
        }
      : {};

  const [orders, deliverers] = await Promise.all([
    prisma.order.findMany({
      where: whereClause,
      include: {
        items: true,
        payments: { orderBy: { createdAt: "desc" }, take: 1 },
        delivery: true,
        deliveryZone: true,
        assignedDeliverer: { select: { id: true, name: true, phone: true } },
        statusHistory: { orderBy: { createdAt: "desc" }, take: 5 },
      },
      orderBy: { createdAt: "desc" },
      take: 60,
    }),
    prisma.user.findMany({
      where: { role: "DELIVERER", active: true },
      select: { id: true, name: true, phone: true },
    }),
  ]);

  return NextResponse.json({ orders, deliverers });
}

const updateOrderSchema = z.object({
  orderId: z.string().min(1),
  status: z.enum([
    "RECEIVED",
    "PAYMENT_PENDING",
    "PAYMENT_CONFIRMED",
    "ACCEPTED",
    "PREPARING",
    "READY",
    "OUT_FOR_DELIVERY",
    "DELIVERED",
    "CANCELLED",
  ]),
  note: z.string().optional(),
  cancellationReason: z.string().optional(),
  assignedDelivererId: z.string().optional().nullable(),
  confirmPixManual: z.boolean().optional(),
});

export async function PATCH(req: NextRequest) {
  const auth = await requireAuth([
    "ADMIN",
    "ATTENDANT",
    "PREPARER",
    "DELIVERER",
  ]);
  if (!auth.ok) return auth.response;

  const body = await req.json();
  const parsed = updateOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Dados inválidos" }, { status: 400 });
  }

  const { user } = auth;
  const { orderId, status, note, cancellationReason, assignedDelivererId, confirmPixManual } =
    parsed.data;

  // Verifica permissões por função
  if (user.role === "ATTENDANT") {
    if (status === "ACCEPTED" && !hasStaffPermission(user, "acceptOrders")) {
      return NextResponse.json(
        { error: "Atendente sem permissão para aceitar pedidos." },
        { status: 403 }
      );
    }
    if (
      !["ACCEPTED", "CANCELLED", "READY"].includes(status) &&
      !hasStaffPermission(user, "updateOrderStatus")
    ) {
      return NextResponse.json(
        { error: "Sem permissão para alterar este status." },
        { status: 403 }
      );
    }
  }

  if (user.role === "PREPARER") {
    if (!["PREPARING", "READY"].includes(status)) {
      return NextResponse.json(
        { error: "Preparador só pode mover para Em preparação ou Pronto." },
        { status: 403 }
      );
    }
  }

  if (user.role === "DELIVERER") {
    if (!["OUT_FOR_DELIVERY", "DELIVERED"].includes(status)) {
      return NextResponse.json(
        { error: "Entregador só pode marcar Saída para entrega ou Entregue." },
        { status: 403 }
      );
    }
  }

  const existing = await prisma.order.findUnique({
    where: { id: orderId },
    include: { payments: true, delivery: true },
  });

  if (!existing) {
    return NextResponse.json({ error: "Pedido não encontrado." }, { status: 404 });
  }

  if (status === "CANCELLED" && !cancellationReason?.trim()) {
    return NextResponse.json(
      { error: "Informe a justificativa do cancelamento." },
      { status: 400 }
    );
  }

  // Somente ADMIN pode conciliar Pix manualmente (atendente/preparador nunca aprovam Pix)
  const shouldConfirmPayment = Boolean(confirmPixManual && user.role === "ADMIN");

  const updated = await prisma.$transaction(async (tx) => {
    if (shouldConfirmPayment) {
      await tx.payment.updateMany({
        where: { orderId, status: "PENDING" },
        data: { status: "PAID", paidAt: new Date() },
      });
    }

    const order = await tx.order.update({
      where: { id: orderId },
      data: {
        status,
        ...(shouldConfirmPayment ? { paymentStatus: "PAID" } : {}),
        ...(cancellationReason ? { cancellationReason: cancellationReason.trim() } : {}),
        ...(assignedDelivererId !== undefined ? { assignedDelivererId } : {}),
        ...(user.role === "ATTENDANT" ? { assignedAttendantId: user.id } : {}),
        ...(user.role === "PREPARER" ? { assignedPreparerId: user.id } : {}),
        ...(user.role === "DELIVERER" ? { assignedDelivererId: user.id } : {}),
      },
      include: {
        items: true,
        delivery: true,
      },
    });

    await tx.orderStatusHistory.create({
      data: {
        orderId,
        status,
        note: note || `Atualizado por ${user.name} (${user.role})`,
        actorId: user.id,
      },
    });

    if (existing.delivery) {
      await tx.delivery.update({
        where: { id: existing.delivery.id },
        data: {
          ...(assignedDelivererId !== undefined ? { delivererId: assignedDelivererId } : {}),
          ...(user.role === "DELIVERER" ? { delivererId: user.id } : {}),
          status:
            status === "OUT_FOR_DELIVERY"
              ? "DISPATCHED"
              : status === "DELIVERED"
              ? "DELIVERED"
              : existing.delivery.status,
          ...(status === "OUT_FOR_DELIVERY" ? { dispatchedAt: new Date() } : {}),
          ...(status === "DELIVERED" ? { deliveredAt: new Date() } : {}),
          trackingNote: note || existing.delivery.trackingNote,
        },
      });
    }

    return order;
  });

  if (["PAYMENT_CONFIRMED", "ACCEPTED", "PREPARING"].includes(status)) {
    await deductStockForOrder(orderId, user.id);
  }

  await logAdminAction({
    actorId: user.id,
    action: "ORDER_STATUS_UPDATED",
    entityType: "Order",
    entityId: orderId,
    details: { status, cancellationReason, confirmPixManual: shouldConfirmPayment },
  });

  return NextResponse.json({ order: updated });
}
