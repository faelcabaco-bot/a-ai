import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { logAdminAction } from "@/lib/audit";

export async function GET(req: NextRequest) {
  const auth = await requireAuth(["ADMIN"]);
  if (!auth.ok) return auth.response;

  // Exportação CSV financeira
  if (req.nextUrl.searchParams.get("export") === "csv") {
    const orders = await prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 500,
    });
    const header = "Codigo,Data,Cliente,Status,Pagamento,StatusPagamento,Subtotal,Desconto,Entrega,Total\n";
    const rows = orders
      .map(
        (o) =>
          `${o.code},${o.createdAt.toISOString()},"${o.customerName.replace(/"/g, '""')}",${o.status},${o.paymentMethod},${o.paymentStatus},${(o.subtotalCents / 100).toFixed(2)},${(o.discountCents / 100).toFixed(2)},${(o.deliveryFeeCents / 100).toFixed(2)},${(o.totalCents / 100).toFixed(2)}`
      )
      .join("\n");

    return new NextResponse(header + rows, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="relatorio-top-acaiteria.csv"`,
      },
    });
  }

  const [settings, zones, coupons, expenses] = await Promise.all([
    prisma.storeSettings.findUnique({ where: { id: "default" } }),
    prisma.deliveryZone.findMany({ orderBy: { feeCents: "asc" } }),
    prisma.coupon.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.expense.findMany({ orderBy: { incurredAt: "desc" }, take: 50 }),
  ]);

  return NextResponse.json({ settings, zones, coupons, expenses });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAuth(["ADMIN"]);
  if (!auth.ok) return auth.response;

  const body = await req.json();

  if (body.type === "ZONE") {
    const zone = body.id
      ? await prisma.deliveryZone.update({
          where: { id: String(body.id) },
          data: {
            ...(body.feeCents !== undefined ? { feeCents: Number(body.feeCents) } : {}),
            ...(body.estimatedMinutes !== undefined
              ? { estimatedMinutes: Number(body.estimatedMinutes) }
              : {}),
            ...(body.active !== undefined ? { active: Boolean(body.active) } : {}),
          },
        })
      : await prisma.deliveryZone.create({
          data: {
            name: String(body.name),
            neighborhood: String(body.neighborhood),
            feeCents: Number(body.feeCents),
            estimatedMinutes: Number(body.estimatedMinutes || 40),
          },
        });
    return NextResponse.json({ zone });
  }

  if (body.type === "COUPON") {
    const coupon = await prisma.coupon.create({
      data: {
        code: String(body.code).trim().toUpperCase(),
        description: body.description ? String(body.description) : null,
        discountType: body.discountType === "FIXED" ? "FIXED" : "PERCENT",
        discountValue: Number(body.discountValue),
        minOrderCents: Number(body.minOrderCents || 0),
        maxUses: body.maxUses ? Number(body.maxUses) : null,
      },
    });
    return NextResponse.json({ coupon }, { status: 201 });
  }

  if (body.type === "EXPENSE") {
    const expense = await prisma.expense.create({
      data: {
        title: String(body.title),
        category: String(body.category || "Operacional"),
        amountCents: Number(body.amountCents),
        notes: body.notes ? String(body.notes) : null,
        actorId: auth.user.id,
      },
    });
    return NextResponse.json({ expense }, { status: 201 });
  }

  const settings = await prisma.storeSettings.upsert({
    where: { id: "default" },
    update: {
      ...(body.storeName !== undefined ? { storeName: String(body.storeName) } : {}),
      ...(body.logoUrl !== undefined ? { logoUrl: String(body.logoUrl) } : {}),
      ...(body.phone !== undefined ? { phone: String(body.phone) } : {}),
      ...(body.whatsapp !== undefined ? { whatsapp: String(body.whatsapp) } : {}),
      ...(body.instagram !== undefined ? { instagram: String(body.instagram) } : {}),
      ...(body.address !== undefined ? { address: String(body.address) } : {}),
      ...(body.openingHours !== undefined ? { openingHours: String(body.openingHours) } : {}),
      ...(body.storeStatus !== undefined ? { storeStatus: body.storeStatus } : {}),
      ...(body.defaultDeliveryFeeCents !== undefined
        ? { defaultDeliveryFeeCents: Number(body.defaultDeliveryFeeCents) }
        : {}),
      ...(body.minOrderCents !== undefined
        ? { minOrderCents: Number(body.minOrderCents) }
        : {}),
      ...(body.pixKey !== undefined ? { pixKey: String(body.pixKey) } : {}),
      ...(body.pixKeyType !== undefined ? { pixKeyType: String(body.pixKeyType) } : {}),
      ...(body.paymentMethodsEnabled !== undefined
        ? { paymentMethodsEnabled: body.paymentMethodsEnabled }
        : {}),
    },
    create: { id: "default" },
  });

  await logAdminAction({
    actorId: auth.user.id,
    action: "SETTINGS_UPDATED",
    entityType: "StoreSettings",
    entityId: "default",
    details: { storeStatus: settings.storeStatus },
  });

  return NextResponse.json({ settings });
}
