import React from "react";
import { prisma } from "@/lib/prisma";
import { InteractiveBuilderClient } from "@/components/builder/InteractiveBuilderClient";
import type { CupSizeDTO, IngredientDTO } from "@/types/store";

export const dynamic = "force-dynamic";

export default async function MontarPage() {
  const [cupSizesRaw, ingredientsRaw] = await Promise.all([
    prisma.cupSize.findMany({
      where: { active: true },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.ingredient.findMany({
      where: { active: true },
      orderBy: { sortOrder: "asc" },
    }),
  ]);

  const cupSizes: CupSizeDTO[] = cupSizesRaw.map((c) => ({
    id: c.id,
    name: c.name,
    volumeMl: c.volumeMl,
    priceCents: c.priceCents,
    maxFruits: c.maxFruits,
    maxToppings: c.maxToppings,
    maxSauces: c.maxSauces,
    cupHeight: c.cupHeight,
    cupRadiusTop: c.cupRadiusTop,
    cupRadiusBottom: c.cupRadiusBottom,
  }));

  const ingredients: IngredientDTO[] = ingredientsRaw.map((i) => ({
    id: i.id,
    name: i.name,
    slug: i.slug,
    category: i.category,
    priceCents: i.priceCents,
    imageUrl: i.imageUrl,
    modelType: i.modelType,
    modelUrl: i.modelUrl,
    colorHex: i.colorHex,
    accentColorHex: i.accentColorHex,
    textureType: i.textureType,
    maxQuantity: i.maxQuantity,
    allowedCupSizes: Array.isArray(i.allowedCupSizes)
      ? (i.allowedCupSizes as number[])
      : [],
    stockRequiredQty: i.stockRequiredQty,
    available: i.available,
    active: i.active,
  }));

  return <InteractiveBuilderClient cupSizes={cupSizes} ingredients={ingredients} />;
}
