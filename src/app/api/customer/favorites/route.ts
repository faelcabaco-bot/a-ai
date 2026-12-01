import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

const favSchema = z.object({
  productId: z.string().min(1),
});

export async function POST(req: NextRequest) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const body = await req.json();
  const parsed = favSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Produto inválido" }, { status: 400 });
  }

  const profile = await prisma.customerProfile.upsert({
    where: { userId: auth.user.id },
    update: {},
    create: { userId: auth.user.id, favoriteProductIds: [] },
  });

  const current = Array.isArray(profile.favoriteProductIds)
    ? (profile.favoriteProductIds as string[])
    : [];
  const exists = current.includes(parsed.data.productId);
  const next = exists
    ? current.filter((id) => id !== parsed.data.productId)
    : [...current, parsed.data.productId];

  await prisma.customerProfile.update({
    where: { userId: auth.user.id },
    data: { favoriteProductIds: next },
  });

  return NextResponse.json({ favoriteProductIds: next, favorited: !exists });
}
