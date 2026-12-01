import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

const addressSchema = z.object({
  label: z.string().min(1).default("Casa"),
  street: z.string().min(2),
  number: z.string().min(1),
  complement: z.string().optional().nullable(),
  neighborhood: z.string().min(2),
  reference: z.string().optional().nullable(),
  city: z.string().default("Itatiaia"),
  state: z.string().default("RJ"),
  zipCode: z.string().optional().nullable(),
  deliveryZoneId: z.string().optional().nullable(),
  isDefault: z.boolean().default(false),
});

export async function GET() {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const addresses = await prisma.address.findMany({
    where: { userId: auth.user.id },
    include: { deliveryZone: true },
    orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
  });

  return NextResponse.json({ addresses });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const body = await req.json();
  const parsed = addressSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Endereço inválido" }, { status: 400 });
  }

  if (parsed.data.isDefault) {
    await prisma.address.updateMany({
      where: { userId: auth.user.id },
      data: { isDefault: false },
    });
  }

  const address = await prisma.address.create({
    data: {
      userId: auth.user.id,
      ...parsed.data,
    },
    include: { deliveryZone: true },
  });

  return NextResponse.json({ address }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const id = req.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "ID obrigatório" }, { status: 400 });
  }

  await prisma.address.deleteMany({
    where: { id, userId: auth.user.id },
  });

  return NextResponse.json({ ok: true });
}
