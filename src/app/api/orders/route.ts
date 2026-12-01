import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, requireAuth } from "@/lib/auth";
import { createPixCharge } from "@/lib/pix";

const customBuildSchema = z.object({
  cupSizeId: z.string().min(1),
  baseIngredientId: z.string().min(1),
  items: z.array(
    z.object({
      ingredientId: z.string().min(1),
      quantity: z.number().int().min(1).max(10),
    })
  ),
  drawingDataUrl: z.string().max(500000).optional().nullable(),
  drawingSauceId: z.string().optional().nullable(),
});

const createOrderSchema = z.object({
  customerName: z.string().min(2, "Informe seu nome"),
  customerPhone: z.string().min(8, "Informe um telefone válido"),
  deliveryType: z.enum(["DELIVERY", "PICKUP"]),
  deliveryZoneId: z.string().optional().nullable(),
  address: z
    .object({
      street: z.string().min(2),
      number: z.string().min(1),
      complement: z.string().optional().nullable(),
      neighborhood: z.string().min(2),
      reference: z.string().optional().nullable(),
      city: z.string().default("Itatiaia"),
      state: z.string().default("RJ"),
    })
    .optional()
    .nullable(),
  paymentMethod: z.enum(["PIX", "CASH", "CARD_ON_DELIVERY"]),
  couponCode: z.string().optional().nullable(),
  notes: z.string().max(500).optional().nullable(),
  items: z
    .array(
      z.object({
        type: z.enum(["PRODUCT", "CUSTOM_ACAI"]),
        productId: z.string().optional(),
        selectedSize: z.string().optional(),
        quantity: z.number().int().min(1).max(20),
        notes: z.string().max(250).optional().nullable(),
        customBuild: customBuildSchema.optional(),
      })
    )
    .min(1, "Adicione pelo menos 1 item ao pedido"),
});

export async function GET() {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const orders = await prisma.order.findMany({
    where: { userId: auth.user.id },
    include: {
      items: true,
      payments: { orderBy: { createdAt: "desc" }, take: 1 },
      delivery: true,
      statusHistory: { orderBy: { createdAt: "asc" } },
    },
    orderBy: { createdAt: "desc" },
    take: 30,
  });

  return NextResponse.json({ orders });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dados do pedido inválidos" },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const currentUser = await getCurrentUser();

    const settings = await prisma.storeSettings.findUnique({
      where: { id: "default" },
    });

    if (settings && settings.storeStatus !== "OPEN") {
      return NextResponse.json(
        {
          error:
            settings.storeStatus === "PAUSED"
              ? "Os pedidos estão pausados temporariamente. Tente em instantes."
              : "A loja está fechada no momento.",
        },
        { status: 400 }
      );
    }

    const enabledMethods = (settings?.paymentMethodsEnabled ?? {
      PIX: true,
      CASH: true,
      CARD_ON_DELIVERY: true,
    }) as Record<string, boolean>;

    if (!enabledMethods[input.paymentMethod]) {
      return NextResponse.json(
        { error: "Forma de pagamento indisponível no momento." },
        { status: 400 }
      );
    }

    if (input.deliveryType === "DELIVERY" && !input.address) {
      return NextResponse.json(
        { error: "Informe o endereço completo para entrega." },
        { status: 400 }
      );
    }

    // Recálculo integral de preços no servidor
    let subtotalCents = 0;
    const resolvedOrderItems: Array<{
      productId: string | null;
      productName: string;
      quantity: number;
      unitPriceCents: number;
      totalPriceCents: number;
      customBuild: Prisma.InputJsonValue | undefined;
      notes: string | null;
    }> = [];

    for (const item of input.items) {
      if (item.type === "PRODUCT") {
        if (!item.productId) {
          return NextResponse.json(
            { error: "Produto inválido no carrinho." },
            { status: 400 }
          );
        }
        const product = await prisma.product.findUnique({
          where: { id: item.productId },
        });
        if (!product || !product.active) {
          return NextResponse.json(
            { error: "Um dos produtos selecionados não está mais disponível." },
            { status: 400 }
          );
        }
        const unitPriceCents = product.promoPriceCents ?? product.priceCents;
        const totalPriceCents = unitPriceCents * item.quantity;
        subtotalCents += totalPriceCents;

        resolvedOrderItems.push({
          productId: product.id,
          productName: item.selectedSize
            ? `${product.name} (${item.selectedSize})`
            : product.name,
          quantity: item.quantity,
          unitPriceCents,
          totalPriceCents,
          customBuild: undefined,
          notes: item.notes || null,
        });
      } else {
        if (!item.customBuild) {
          return NextResponse.json(
            { error: "Configuração do copo personalizado ausente." },
            { status: 400 }
          );
        }
        const cb = item.customBuild;
        const [cupSize, baseIng, extraIngs] = await Promise.all([
          prisma.cupSize.findUnique({ where: { id: cb.cupSizeId } }),
          prisma.ingredient.findUnique({ where: { id: cb.baseIngredientId } }),
          prisma.ingredient.findMany({
            where: {
              id: { in: cb.items.map((x) => x.ingredientId) },
            },
          }),
        ]);

        if (!cupSize || !cupSize.active) {
          return NextResponse.json(
            { error: "Tamanho de copo inválido ou indisponível." },
            { status: 400 }
          );
        }
        if (!baseIng || !baseIng.active || !baseIng.available || baseIng.category !== "BASE") {
          return NextResponse.json(
            { error: "A base selecionada está indisponível no momento." },
            { status: 400 }
          );
        }

        const ingMap = new Map(extraIngs.map((i) => [i.id, i]));
        const categoryCounts = { FRUIT: 0, TOPPING: 0, SAUCE: 0 };
        let unitPriceCents = cupSize.priceCents + baseIng.priceCents;
        const resolvedBuildItems = [];

        for (const entry of cb.items) {
          const ing = ingMap.get(entry.ingredientId);
          if (!ing || !ing.active || !ing.available) {
            return NextResponse.json(
              {
                error: `Ingrediente "${ing?.name || entry.ingredientId}" está indisponível no momento.`,
              },
              { status: 400 }
            );
          }
          if (entry.quantity > ing.maxQuantity) {
            return NextResponse.json(
              { error: `Quantidade excedida para ${ing.name}.` },
              { status: 400 }
            );
          }
          if (ing.category === "FRUIT") categoryCounts.FRUIT += entry.quantity;
          if (ing.category === "TOPPING") categoryCounts.TOPPING += entry.quantity;
          if (ing.category === "SAUCE") categoryCounts.SAUCE += entry.quantity;

          unitPriceCents += ing.priceCents * entry.quantity;
          resolvedBuildItems.push({
            ingredientId: ing.id,
            name: ing.name,
            category: ing.category,
            quantity: entry.quantity,
            unitPriceCents: ing.priceCents,
          });
        }

        if (
          categoryCounts.FRUIT > cupSize.maxFruits ||
          categoryCounts.TOPPING > cupSize.maxToppings ||
          categoryCounts.SAUCE > cupSize.maxSauces
        ) {
          return NextResponse.json(
            { error: `Limites de ingredientes excedidos para o copo ${cupSize.name}.` },
            { status: 400 }
          );
        }

        let drawingSauceName: string | null = null;
        if (cb.drawingSauceId) {
          const ds = await prisma.ingredient.findUnique({
            where: { id: cb.drawingSauceId },
          });
          drawingSauceName = ds?.name ?? null;
        }

        const totalPriceCents = unitPriceCents * item.quantity;
        subtotalCents += totalPriceCents;

        resolvedOrderItems.push({
          productId: null,
          productName: `Açaí Personalizado 3D (${cupSize.name})`,
          quantity: item.quantity,
          unitPriceCents,
          totalPriceCents,
          customBuild: {
            cupSizeId: cupSize.id,
            cupSizeName: cupSize.name,
            volumeMl: cupSize.volumeMl,
            baseIngredientId: baseIng.id,
            baseIngredientName: baseIng.name,
            items: resolvedBuildItems,
            drawingDataUrl: cb.drawingDataUrl || null,
            drawingSauceId: cb.drawingSauceId || null,
            drawingSauceName,
            unitPriceCents,
          } as Prisma.InputJsonValue,
          notes: item.notes || null,
        });
      }
    }

    if (settings && subtotalCents < settings.minOrderCents) {
      return NextResponse.json(
        {
          error: `Pedido mínimo é de R$ ${(settings.minOrderCents / 100).toFixed(2)}.`,
        },
        { status: 400 }
      );
    }

    // Cálculo de entrega
    let deliveryFeeCents = 0;
    let estimatedMinutes = 20;
    let resolvedZoneId: string | null = null;

    if (input.deliveryType === "DELIVERY") {
      if (input.deliveryZoneId) {
        const zone = await prisma.deliveryZone.findUnique({
          where: { id: input.deliveryZoneId },
        });
        if (!zone || !zone.active) {
          return NextResponse.json(
            { error: "Região de entrega indisponível." },
            { status: 400 }
          );
        }
        deliveryFeeCents = zone.feeCents;
        estimatedMinutes = zone.estimatedMinutes;
        resolvedZoneId = zone.id;
      } else {
        deliveryFeeCents = settings?.defaultDeliveryFeeCents ?? 600;
        estimatedMinutes = 40;
      }
    }

    // Validação de cupom no servidor
    let discountCents = 0;
    let appliedCouponCode: string | null = null;
    if (input.couponCode && input.couponCode.trim()) {
      const code = input.couponCode.trim().toUpperCase();
      const coupon = await prisma.coupon.findUnique({ where: { code } });
      if (!coupon || !coupon.active) {
        return NextResponse.json({ error: "Cupom inválido." }, { status: 400 });
      }
      if (coupon.expiresAt && coupon.expiresAt < new Date()) {
        return NextResponse.json({ error: "Cupom expirado." }, { status: 400 });
      }
      if (coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses) {
        return NextResponse.json(
          { error: "Cupom esgotado." },
          { status: 400 }
        );
      }
      if (subtotalCents < coupon.minOrderCents) {
        return NextResponse.json(
          { error: "Valor mínimo não atingido para este cupom." },
          { status: 400 }
        );
      }
      discountCents =
        coupon.discountType === "PERCENT"
          ? Math.round((subtotalCents * coupon.discountValue) / 100)
          : Math.min(subtotalCents, coupon.discountValue);
      appliedCouponCode = coupon.code;
    }

    const totalCents = Math.max(
      0,
      subtotalCents - discountCents + deliveryFeeCents
    );

    const orderCode = `TOP-${Date.now().toString().slice(-5)}${crypto
      .randomBytes(2)
      .toString("hex")
      .toUpperCase()}`;

    const initialStatus =
      input.paymentMethod === "PIX" ? "PAYMENT_PENDING" : "RECEIVED";

    const order = await prisma.$transaction(async (tx) => {
      if (appliedCouponCode) {
        await tx.coupon.update({
          where: { code: appliedCouponCode },
          data: { usedCount: { increment: 1 } },
        });
      }

      const created = await tx.order.create({
        data: {
          code: orderCode,
          userId: currentUser?.id ?? null,
          customerName: input.customerName.trim(),
          customerPhone: input.customerPhone.trim(),
          deliveryType: input.deliveryType,
          addressSnapshot: input.address
            ? (input.address as unknown as Prisma.InputJsonValue)
            : undefined,
          deliveryZoneId: resolvedZoneId,
          deliveryFeeCents,
          subtotalCents,
          discountCents,
          totalCents,
          couponCode: appliedCouponCode,
          paymentMethod: input.paymentMethod,
          paymentStatus: "PENDING",
          status: initialStatus,
          notes: input.notes || null,
          estimatedMinutes,
          items: {
            create: resolvedOrderItems,
          },
          statusHistory: {
            create: {
              status: initialStatus,
              note:
                input.paymentMethod === "PIX"
                  ? "Pedido criado — aguardando confirmação do pagamento Pix"
                  : "Pedido recebido com sucesso",
              actorId: currentUser?.id ?? null,
            },
          },
          delivery:
            input.deliveryType === "DELIVERY"
              ? {
                  create: {
                    status: "WAITING",
                    trackingNote: "Aguardando preparação",
                  },
                }
              : undefined,
        },
        include: {
          items: true,
          statusHistory: true,
        },
      });

      return created;
    });

    // Gera cobrança Pix real (sem simular aprovação!)
    let paymentRecord = null;
    if (input.paymentMethod === "PIX") {
      const idempotencyKey = `pix_${order.id}_${crypto.randomUUID()}`;
      const pix = await createPixCharge({
        orderId: order.id,
        orderCode: order.code,
        amountCents: order.totalCents,
        customerName: order.customerName,
        customerEmail: currentUser?.email,
        pixKey: settings?.pixKey || "contato@topacaiteria.com.br",
        merchantName: settings?.storeName || "Top Acaiteria",
        idempotencyKey,
      });

      paymentRecord = await prisma.payment.create({
        data: {
          orderId: order.id,
          provider: pix.provider,
          externalId: pix.externalId,
          method: "PIX",
          status: "PENDING",
          amountCents: order.totalCents,
          pixQrCode: pix.pixQrCodeDataUrl,
          pixCopyPaste: pix.pixCopyPaste,
          expiresAt: pix.expiresAt,
          rawPayload: pix.rawPayload as Prisma.InputJsonValue,
          idempotencyKey,
        },
      });
    } else {
      paymentRecord = await prisma.payment.create({
        data: {
          orderId: order.id,
          provider: "PAY_ON_DELIVERY",
          method: input.paymentMethod,
          status: "PENDING",
          amountCents: order.totalCents,
          idempotencyKey: `pod_${order.id}_${crypto.randomUUID()}`,
        },
      });
    }

    return NextResponse.json(
      {
        order: {
          ...order,
          payment: paymentRecord,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Erro ao criar pedido:", err);
    return NextResponse.json(
      { error: "Não foi possível processar seu pedido." },
      { status: 500 }
    );
  }
}
