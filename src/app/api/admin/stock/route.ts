import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { recordManualStockMovement } from "@/lib/stock";
import { logAdminAction } from "@/lib/audit";

export async function GET() {
  const auth = await requireAuth(["ADMIN"]);
  if (!auth.ok) return auth.response;

  const [items, movements] = await Promise.all([
    prisma.stockItem.findMany({
      include: {
        ingredient: { select: { id: true, name: true, category: true, available: true } },
        product: { select: { id: true, name: true, active: true } },
      },
      orderBy: { name: "asc" },
    }),
    prisma.stockMovement.findMany({
      include: {
        stockItem: { select: { name: true, unit: true } },
        actor: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 60,
    }),
  ]);

  return NextResponse.json({ items, movements });
}

const movementSchema = z.object({
  stockItemId: z.string().min(1),
  type: z.enum(["ENTRY", "EXIT", "LOSS", "ADJUSTMENT"]),
  quantity: z.number().min(0),
  reason: z.string().optional(),
  minQty: z.number().min(0).optional(),
});

export async function POST(req: NextRequest) {
  const auth = await requireAuth(["ADMIN"]);
  if (!auth.ok) return auth.response;

  const body = await req.json();
  const parsed = movementSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Dados de estoque inválidos" }, { status: 400 });
  }

  if (parsed.data.minQty !== undefined) {
    await prisma.stockItem.update({
      where: { id: parsed.data.stockItemId },
      data: { minQty: parsed.data.minQty },
    });
  }

  const updated = await recordManualStockMovement({
    stockItemId: parsed.data.stockItemId,
    type: parsed.data.type,
    quantity: parsed.data.quantity,
    reason: parsed.data.reason,
    actorId: auth.user.id,
  });

  await logAdminAction({
    actorId: auth.user.id,
    action: "STOCK_MOVEMENT",
    entityType: "StockItem",
    entityId: parsed.data.stockItemId,
    details: { type: parsed.data.type, quantity: parsed.data.quantity },
  });

  return NextResponse.json({ item: updated });
}
