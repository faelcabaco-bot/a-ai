import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const couponSchema = z.object({
  code: z.string().min(2),
  subtotalCents: z.number().int().min(0),
});

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = couponSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Cupom inválido" }, { status: 400 });
  }

  const code = parsed.data.code.trim().toUpperCase();
  const coupon = await prisma.coupon.findUnique({ where: { code } });

  if (!coupon || !coupon.active) {
    return NextResponse.json(
      { error: "Cupom não encontrado ou inativo." },
      { status: 404 }
    );
  }
  if (coupon.expiresAt && coupon.expiresAt < new Date()) {
    return NextResponse.json({ error: "Cupom expirado." }, { status: 400 });
  }
  if (coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses) {
    return NextResponse.json(
      { error: "Limite de usos deste cupom foi atingido." },
      { status: 400 }
    );
  }
  if (parsed.data.subtotalCents < coupon.minOrderCents) {
    return NextResponse.json(
      {
        error: `Pedido mínimo de R$ ${(coupon.minOrderCents / 100).toFixed(2)} para este cupom.`,
      },
      { status: 400 }
    );
  }

  const discountCents =
    coupon.discountType === "PERCENT"
      ? Math.round((parsed.data.subtotalCents * coupon.discountValue) / 100)
      : Math.min(parsed.data.subtotalCents, coupon.discountValue);

  return NextResponse.json({
    valid: true,
    code: coupon.code,
    description: coupon.description,
    discountCents,
  });
}
