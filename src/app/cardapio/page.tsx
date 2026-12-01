import React from "react";
import { prisma } from "@/lib/prisma";
import { CatalogClient } from "@/components/catalog/CatalogClient";
import type { CategoryDTO, ProductDTO } from "@/types/store";

export const dynamic = "force-dynamic";

export default async function CardapioPage({
  searchParams,
}: {
  searchParams: Promise<{ categoria?: string }>;
}) {
  const sp = await searchParams;

  const [categoriesRaw, productsRaw] = await Promise.all([
    prisma.category.findMany({
      where: { active: true },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.product.findMany({
      where: { active: true },
      include: { category: true },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  const categories: CategoryDTO[] = categoriesRaw.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    description: c.description,
    sortOrder: c.sortOrder,
  }));

  const products: ProductDTO[] = productsRaw.map((p) => ({
    id: p.id,
    categoryId: p.categoryId,
    categoryName: p.category.name,
    categorySlug: p.category.slug,
    name: p.name,
    slug: p.slug,
    description: p.description,
    priceCents: p.priceCents,
    promoPriceCents: p.promoPriceCents,
    imageUrl: p.imageUrl,
    ingredientsSummary: p.ingredientsSummary,
    availableSizes: Array.isArray(p.availableSizes)
      ? (p.availableSizes as string[])
      : [],
    availableAddons: Array.isArray(p.availableAddons)
      ? (p.availableAddons as string[])
      : [],
    isFeatured: p.isFeatured,
    isBestSeller: p.isBestSeller,
    isCombo: p.isCombo,
    isPromo: p.isPromo,
    active: p.active,
  }));

  return (
    <CatalogClient
      categories={categories}
      products={products}
      initialCategorySlug={sp.categoria}
    />
  );
}
