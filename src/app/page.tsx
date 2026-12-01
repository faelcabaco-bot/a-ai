import React from "react";
import { prisma } from "@/lib/prisma";
import { BRAND } from "@/lib/brand";
import { HomeShowcaseClient } from "@/components/home/HomeShowcaseClient";
import type { CategoryDTO, ProductDTO, StoreSettingsDTO } from "@/types/store";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [settingsRaw, categoriesRaw, productsRaw, reviewsRaw] = await Promise.all([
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
    prisma.review.findMany({
      where: { featured: true },
      orderBy: { createdAt: "desc" },
      take: 6,
    }),
  ]);

  const settings: StoreSettingsDTO = settingsRaw
    ? {
        storeName: settingsRaw.storeName,
        logoUrl: settingsRaw.logoUrl,
        phone: settingsRaw.phone,
        whatsapp: settingsRaw.whatsapp,
        instagram: settingsRaw.instagram,
        address: settingsRaw.address,
        openingHours: settingsRaw.openingHours,
        storeStatus: settingsRaw.storeStatus,
        defaultDeliveryFeeCents: settingsRaw.defaultDeliveryFeeCents,
        minOrderCents: settingsRaw.minOrderCents,
        pixKey: settingsRaw.pixKey,
        pixKeyType: settingsRaw.pixKeyType,
        paymentMethodsEnabled: settingsRaw.paymentMethodsEnabled as StoreSettingsDTO["paymentMethodsEnabled"],
      }
    : {
        storeName: BRAND.name,
        logoUrl: BRAND.logoUrl,
        phone: "(24) 99999-1200",
        whatsapp: "5524999991200",
        instagram: BRAND.instagram,
        address: BRAND.address,
        openingHours: BRAND.openingHours,
        storeStatus: "OPEN",
        defaultDeliveryFeeCents: 600,
        minOrderCents: 1500,
        pixKey: "contato@topacaiteria.com.br",
        pixKeyType: "EMAIL",
        paymentMethodsEnabled: { PIX: true, CASH: true, CARD_ON_DELIVERY: true },
      };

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
    <HomeShowcaseClient
      settings={settings}
      categories={categories}
      products={products}
      reviews={reviewsRaw}
    />
  );
}
