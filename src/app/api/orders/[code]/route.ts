import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const phoneQuery = req.nextUrl.searchParams.get("phone")?.replace(/\D/g, "");
  const user = await getCurrentUser();

  const order = await prisma.order.findUnique({
    where: { code: code.trim().toUpperCase() },
    include: {
      items: true,
      payments: { orderBy: { createdAt: "desc" }, take: 1 },
      statusHistory: { orderBy: { createdAt: "asc" } },
      delivery: {
        include: {
          deliverer: { select: { name: true, phone: true } },
        },
      },
      deliveryZone: true,
    },
  });

  if (!order) {
    return NextResponse.json({ error: "Pedido não encontrado." }, { status: 404 });
  }

  const isStaffOrOwner = user && user.role !== "CUSTOMER";
  const isOwnerCustomer = user && order.userId === user.id;
  const orderPhoneDigits = order.customerPhone.replace(/\D/g, "");
  const phoneMatches =
    Boolean(phoneQuery) &&
    phoneQuery!.length >= 4 &&
    orderPhoneDigits.endsWith(phoneQuery!.slice(-4));

  // Se o pedido for consultado por código exato (formato TOP-XXXX) na tela de rastreamento,
  // exibimos informações seguras de rastreamento; se quiser dados completos de endereço,
  // exige ser o dono, equipe ou confirmar últimos dígitos do telefone.
  const canSeePrivateDetails = Boolean(
    isStaffOrOwner || isOwnerCustomer || phoneMatches
  );

  return NextResponse.json({
    order: {
      id: order.id,
      code: order.code,
      status: order.status,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      deliveryType: order.deliveryType,
      estimatedMinutes: order.estimatedMinutes,
      subtotalCents: order.subtotalCents,
      discountCents: order.discountCents,
      deliveryFeeCents: order.deliveryFeeCents,
      totalCents: order.totalCents,
      createdAt: order.createdAt,
      items: order.items,
      statusHistory: order.statusHistory,
      delivery: order.delivery,
      payment: order.payments[0]
        ? {
            id: order.payments[0].id,
            status: order.payments[0].status,
            pixQrCode: order.payments[0].pixQrCode,
            pixCopyPaste: order.payments[0].pixCopyPaste,
            expiresAt: order.payments[0].expiresAt,
            paidAt: order.payments[0].paidAt,
          }
        : null,
      customerName: canSeePrivateDetails
        ? order.customerName
        : order.customerName.split(" ")[0],
      addressSnapshot: canSeePrivateDetails ? order.addressSnapshot : null,
      cancellationReason: order.cancellationReason,
    },
  });
}
