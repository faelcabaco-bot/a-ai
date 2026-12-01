import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET() {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const [user, addresses, builds, orders] = await Promise.all([
    prisma.user.findUnique({
      where: { id: auth.user.id },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        customerProfile: true,
      },
    }),
    prisma.address.findMany({
      where: { userId: auth.user.id },
      include: { deliveryZone: true },
      orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
    }),
    prisma.savedAcaiBuild.findMany({
      where: { userId: auth.user.id },
      include: { cupSize: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.order.findMany({
      where: { userId: auth.user.id },
      include: {
        items: true,
        payments: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
        statusHistory: { orderBy: { createdAt: "asc" } },
        delivery: true,
      },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
  ]);

  return NextResponse.json({ user, addresses, builds, orders });
}

const updateProfileSchema = z.object({
  name: z.string().min(2),
  phone: z.string().min(8).optional().nullable(),
});

export async function PUT(req: NextRequest) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const body = await req.json();
  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Dados inválidos" }, { status: 400 });
  }

  const updated = await prisma.user.update({
    where: { id: auth.user.id },
    data: {
      name: parsed.data.name.trim(),
      phone: parsed.data.phone?.trim() || null,
    },
    select: { id: true, name: true, email: true, phone: true, role: true },
  });

  return NextResponse.json({ user: updated });
}
