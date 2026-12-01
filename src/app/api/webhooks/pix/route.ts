import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { verifyWebhookSignature } from "@/lib/pix";
import { deductStockForOrder } from "@/lib/stock";
import { logAdminAction } from "@/lib/audit";

/**
 * Webhook autenticado para confirmação real de pagamentos Pix.
 * Protegido por assinatura HMAC SHA-256 (header x-pix-signature ou x-signature) e idempotente.
 */
export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const signature =
      req.headers.get("x-pix-signature") || req.headers.get("x-signature");

    if (!verifyWebhookSignature(rawBody, signature)) {
      return NextResponse.json(
        { error: "Assinatura de webhook inválida." },
        { status: 401 }
      );
    }

    const payload = JSON.parse(rawBody) as {
      externalId?: string;
      orderId?: string;
      status?: string;
      amountCents?: number;
      data?: { id?: string | number };
      action?: string;
    };

    const externalId =
      payload.externalId ||
      (payload.data?.id ? String(payload.data.id) : undefined);

    const payment = externalId
      ? await prisma.payment.findUnique({ where: { externalId } })
      : payload.orderId
      ? await prisma.payment.findFirst({
          where: { orderId: payload.orderId, method: "PIX" },
          orderBy: { createdAt: "desc" },
        })
      : null;

    if (!payment) {
      return NextResponse.json(
        { error: "Pagamento não localizado." },
        { status: 404 }
      );
    }

    if (payment.status === "PAID") {
      return NextResponse.json({
        ok: true,
        idempotent: true,
        message: "Pagamento já confirmado anteriormente.",
      });
    }

    const normalizedStatus = (payload.status || "approved").toLowerCase();
    if (normalizedStatus !== "approved" && normalizedStatus !== "paid") {
      if (normalizedStatus === "rejected" || normalizedStatus === "cancelled") {
        await prisma.payment.update({
          where: { id: payment.id },
          data: {
            status: "FAILED",
            rawPayload: payload as unknown as Prisma.InputJsonValue,
          },
        });
      }
      return NextResponse.json({ ok: true, status: normalizedStatus });
    }

    // Se amountCents vier no webhook, valida valor exato
    if (
      typeof payload.amountCents === "number" &&
      payload.amountCents !== payment.amountCents
    ) {
      return NextResponse.json(
        { error: "Divergência de valor no pagamento Pix." },
        { status: 400 }
      );
    }

    await prisma.$transaction(async (tx) => {
      await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: "PAID",
          paidAt: new Date(),
          rawPayload: payload as unknown as Prisma.InputJsonValue,
        },
      });

      await tx.order.update({
        where: { id: payment.orderId },
        data: {
          paymentStatus: "PAID",
          status: "PAYMENT_CONFIRMED",
        },
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId: payment.orderId,
          status: "PAYMENT_CONFIRMED",
          note: `Pagamento Pix confirmado (${payment.provider})`,
        },
      });
    });

    await deductStockForOrder(payment.orderId, null);
    await logAdminAction({
      action: "PIX_WEBHOOK_CONFIRMED",
      entityType: "Payment",
      entityId: payment.id,
      details: { orderId: payment.orderId, provider: payment.provider },
    });

    return NextResponse.json({ ok: true, confirmed: true });
  } catch (err) {
    console.error("Erro no webhook Pix:", err);
    return NextResponse.json(
      { error: "Erro ao processar webhook Pix." },
      { status: 500 }
    );
  }
}
