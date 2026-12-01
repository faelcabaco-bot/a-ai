import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const [settings, categories, products, cupSizes, ingredients, deliveryZones] =
    await Promise.all([
      prisma.storeSettings.findUnique({ where: { id: "default" } }),
      prisma.category.findMany({
        where: { active: true },
        orderBy: { sortOrder: "asc" },
      }),
      prisma.product.findMany({
        where: { active: true },
        include: { category: true },
        orderBy: { createdAt: "asc" },
      }),
      prisma.cupSize.findMany({
        where: { active: true },
        orderBy: { sortOrder: "asc" },
      }),
      prisma.ingredient.findMany({
        where: { active: true },
        orderBy: { sortOrder: "asc" },
      }),
      prisma.deliveryZone.findMany({
        where: { active: true },
        orderBy: { feeCents: "asc" },
      }),
    ]);

  return NextResponse.json({
    settings,
    categories,
    products,
    cupSizes,
    ingredients,
    deliveryZones,
  });
}
