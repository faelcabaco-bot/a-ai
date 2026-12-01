import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { logAdminAction } from "@/lib/audit";

export async function GET() {
  const auth = await requireAuth(["ADMIN"]);
  if (!auth.ok) return auth.response;

  const [ingredients, cupSizes] = await Promise.all([
    prisma.ingredient.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.cupSize.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);

  return NextResponse.json({ ingredients, cupSizes });
}

const ingredientSchema = z.object({
  name: z.string().min(2),
  category: z.enum(["BASE", "FRUIT", "TOPPING", "SAUCE"]),
  priceCents: z.number().int().min(0),
  imageUrl: z.string().min(1),
  modelType: z.string().default("granola-clusters"),
  modelUrl: z.string().optional().nullable(),
  colorHex: z.string().default("#7E22CE"),
  accentColorHex: z.string().default("#FACC15"),
  maxQuantity: z.number().int().min(1).max(10).default(3),
  allowedCupSizes: z.array(z.number().int()).default([300, 400, 500, 700, 1000]),
  stockRequiredQty: z.number().positive().default(30),
  available: z.boolean().default(true),
});

export async function POST(req: NextRequest) {
  const auth = await requireAuth(["ADMIN"]);
  if (!auth.ok) return auth.response;

  const body = await req.json();

  if (body?.type === "CUP_SIZE") {
    const cupSize = await prisma.cupSize.create({
      data: {
        name: String(body.name),
        volumeMl: Number(body.volumeMl),
        priceCents: Number(body.priceCents),
        maxFruits: Number(body.maxFruits || 4),
        maxToppings: Number(body.maxToppings || 5),
        maxSauces: Number(body.maxSauces || 3),
        cupHeight: Number(body.cupHeight || 1.9),
        cupRadiusTop: Number(body.cupRadiusTop || 0.76),
        cupRadiusBottom: Number(body.cupRadiusBottom || 0.52),
      },
    });
    return NextResponse.json({ cupSize }, { status: 201 });
  }

  const parsed = ingredientSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Dados inválidos" }, { status: 400 });
  }

  const slugBase = parsed.data.name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-");

  const ingredient = await prisma.ingredient.create({
    data: {
      ...parsed.data,
      slug: `${slugBase}-${Date.now().toString().slice(-4)}`,
      stockItem: {
        create: {
          name: parsed.data.name,
          unit: "g",
          currentQty: 3000,
          minQty: 400,
          unitCostCents: Math.max(40, Math.round(parsed.data.priceCents * 0.35)),
        },
      },
    },
  });

  await logAdminAction({
    actorId: auth.user.id,
    action: "INGREDIENT_CREATED",
    entityType: "Ingredient",
    entityId: ingredient.id,
  });

  return NextResponse.json({ ingredient }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAuth(["ADMIN"]);
  if (!auth.ok) return auth.response;

  const body = await req.json();

  if (body?.type === "CUP_SIZE") {
    const cupSize = await prisma.cupSize.update({
      where: { id: String(body.id) },
      data: {
        ...(body.name !== undefined ? { name: String(body.name) } : {}),
        ...(body.priceCents !== undefined ? { priceCents: Number(body.priceCents) } : {}),
        ...(body.maxFruits !== undefined ? { maxFruits: Number(body.maxFruits) } : {}),
        ...(body.maxToppings !== undefined ? { maxToppings: Number(body.maxToppings) } : {}),
        ...(body.maxSauces !== undefined ? { maxSauces: Number(body.maxSauces) } : {}),
        ...(body.active !== undefined ? { active: Boolean(body.active) } : {}),
      },
    });
    return NextResponse.json({ cupSize });
  }

  const id = String(body.id || "");
  if (!id) return NextResponse.json({ error: "ID obrigatório" }, { status: 400 });

  const ingredient = await prisma.ingredient.update({
    where: { id },
    data: {
      ...(body.name !== undefined ? { name: String(body.name) } : {}),
      ...(body.priceCents !== undefined ? { priceCents: Number(body.priceCents) } : {}),
      ...(body.available !== undefined ? { available: Boolean(body.available) } : {}),
      ...(body.active !== undefined ? { active: Boolean(body.active) } : {}),
      ...(body.maxQuantity !== undefined ? { maxQuantity: Number(body.maxQuantity) } : {}),
      ...(body.imageUrl !== undefined ? { imageUrl: String(body.imageUrl) } : {}),
      ...(body.modelType !== undefined ? { modelType: String(body.modelType) } : {}),
      ...(body.allowedCupSizes !== undefined ? { allowedCupSizes: body.allowedCupSizes } : {}),
    },
  });

  await logAdminAction({
    actorId: auth.user.id,
    action: "INGREDIENT_UPDATED",
    entityType: "Ingredient",
    entityId: ingredient.id,
    details: { available: ingredient.available, priceCents: ingredient.priceCents },
  });

  return NextResponse.json({ ingredient });
}
