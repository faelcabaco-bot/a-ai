import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

const buildSchema = z.object({
  name: z.string().min(2).max(60),
  cupSizeId: z.string().min(1),
  baseIngredientId: z.string().min(1),
  items: z.array(
    z.object({
      ingredientId: z.string(),
      quantity: z.number().int().min(1).max(10),
    })
  ),
  drawingDataUrl: z.string().optional().nullable(),
  drawingSauceId: z.string().optional().nullable(),
});

export async function GET() {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const builds = await prisma.savedAcaiBuild.findMany({
    where: { userId: auth.user.id },
    include: { cupSize: true },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ builds });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const body = await req.json();
  const parsed = buildSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dados da montagem inválidos" },
      { status: 400 }
    );
  }

  // Recalcula preço no servidor a partir do banco
  const [cupSize, baseIng, allIngredients] = await Promise.all([
    prisma.cupSize.findUnique({ where: { id: parsed.data.cupSizeId } }),
    prisma.ingredient.findUnique({ where: { id: parsed.data.baseIngredientId } }),
    prisma.ingredient.findMany({
      where: {
        id: { in: parsed.data.items.map((i) => i.ingredientId) },
      },
    }),
  ]);

  if (!cupSize || !baseIng) {
    return NextResponse.json(
      { error: "Tamanho ou base não encontrados." },
      { status: 400 }
    );
  }

  const ingMap = new Map(allIngredients.map((i) => [i.id, i]));
  let totalPriceCents = cupSize.priceCents + baseIng.priceCents;
  const resolvedItems = parsed.data.items.map((entry) => {
    const ing = ingMap.get(entry.ingredientId);
    if (!ing) throw new Error("Ingrediente inválido na montagem");
    totalPriceCents += ing.priceCents * entry.quantity;
    return {
      ingredientId: ing.id,
      name: ing.name,
      category: ing.category,
      quantity: entry.quantity,
      unitPriceCents: ing.priceCents,
    };
  });

  const build = await prisma.savedAcaiBuild.create({
    data: {
      userId: auth.user.id,
      name: parsed.data.name,
      cupSizeId: cupSize.id,
      baseIngredientId: baseIng.id,
      items: resolvedItems,
      drawingDataUrl: parsed.data.drawingDataUrl || null,
      drawingSauceId: parsed.data.drawingSauceId || null,
      totalPriceCents,
    },
  });

  return NextResponse.json({ build }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const id = req.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "ID obrigatório" }, { status: 400 });
  }

  await prisma.savedAcaiBuild.deleteMany({
    where: { id, userId: auth.user.id },
  });

  return NextResponse.json({ ok: true });
}
