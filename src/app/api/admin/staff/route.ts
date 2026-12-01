import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword, requireAuth } from "@/lib/auth";
import { logAdminAction } from "@/lib/audit";

export async function GET() {
  const auth = await requireAuth(["ADMIN"]);
  if (!auth.ok) return auth.response;

  const staff = await prisma.user.findMany({
    where: { role: { in: ["ATTENDANT", "PREPARER", "DELIVERER"] } },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      active: true,
      createdAt: true,
      staffProfile: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ staff });
}

const createStaffSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().optional(),
  password: z.string().min(6),
  role: z.enum(["ATTENDANT", "PREPARER", "DELIVERER"]),
  permissions: z.record(z.boolean()).optional(),
});

export async function POST(req: NextRequest) {
  const auth = await requireAuth(["ADMIN"]);
  if (!auth.ok) return auth.response;

  const body = await req.json();
  const parsed = createStaffSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Dados inválidos" },
      { status: 400 }
    );
  }

  const email = parsed.data.email.trim().toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json(
      { error: "Já existe um usuário com este e-mail." },
      { status: 409 }
    );
  }

  const passwordHash = await hashPassword(parsed.data.password);
  const positionLabel =
    parsed.data.role === "ATTENDANT"
      ? "Atendente"
      : parsed.data.role === "PREPARER"
      ? "Preparador"
      : "Entregador";

  const defaultPermissions =
    parsed.data.permissions ??
    (parsed.data.role === "ATTENDANT"
      ? { viewOrders: true, acceptOrders: true, updateOrderStatus: true }
      : parsed.data.role === "PREPARER"
      ? { viewAcceptedOrders: true, startPreparation: true, markReady: true }
      : { viewAssignedDeliveries: true, markOutForDelivery: true, confirmDelivery: true });

  const created = await prisma.user.create({
    data: {
      name: parsed.data.name.trim(),
      email,
      phone: parsed.data.phone?.trim() || null,
      passwordHash,
      role: parsed.data.role,
      staffProfile: {
        create: {
          position: positionLabel,
          permissions: defaultPermissions,
          active: true,
        },
      },
    },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      active: true,
      staffProfile: true,
    },
  });

  await logAdminAction({
    actorId: auth.user.id,
    action: "STAFF_CREATED",
    entityType: "User",
    entityId: created.id,
    details: { role: created.role },
  });

  return NextResponse.json({ member: created }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAuth(["ADMIN"]);
  if (!auth.ok) return auth.response;

  const body = await req.json();
  const id = String(body.id || "");
  if (!id) return NextResponse.json({ error: "ID obrigatório" }, { status: 400 });

  const updated = await prisma.user.update({
    where: { id },
    data: {
      ...(body.role ? { role: body.role } : {}),
      ...(body.active !== undefined ? { active: Boolean(body.active) } : {}),
      ...(body.permissions || body.role
        ? {
            staffProfile: {
              update: {
                ...(body.role
                  ? {
                      position:
                        body.role === "ATTENDANT"
                          ? "Atendente"
                          : body.role === "PREPARER"
                          ? "Preparador"
                          : "Entregador",
                    }
                  : {}),
                ...(body.permissions ? { permissions: body.permissions } : {}),
                ...(body.active !== undefined ? { active: Boolean(body.active) } : {}),
              },
            },
          }
        : {}),
    },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      active: true,
      staffProfile: true,
    },
  });

  await logAdminAction({
    actorId: auth.user.id,
    action: "STAFF_UPDATED",
    entityType: "User",
    entityId: id,
    details: { role: updated.role, active: updated.active },
  });

  return NextResponse.json({ member: updated });
}
