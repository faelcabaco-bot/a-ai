import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { logAdminAction } from "@/lib/audit";

export async function GET() {
  const auth = await requireAuth(["ADMIN"]);
  if (!auth.ok) return auth.response;

  const [products, categories] = await Promise.all([
    prisma.product.findMany({
      include: { category: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.category.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);

  return NextResponse.json({ products, categories });
}

const productSchema = z.object({
  categoryId: z.string().min(1),
  name: z.string().min(2),
  description: z.string().min(4),
  priceCents: z.number().int().min(100),
  promoPriceCents: z.number().int().min(100).optional().nullable(),
  imageUrl: z.string().min(1),
  ingredientsSummary: z.string().optional().nullable(),
  availableSizes: z.array(z.string()).default(["300 ml", "500 ml"]),
  isFeatured: z.boolean().default(false),
  isBestSeller: z.boolean().default(false),
  isCombo: z.boolean().default(false),
  isPromo: z.boolean().default(false),
  active: z.boolean().default(true),
});

export async function POST(req: NextRequest) {
  const auth = await requireAuth(["ADMIN"]);
  if (!auth.ok) return auth.response;

  const body = await req.json();

  // Permite criar categoria também quando type === "CATEGORY"
  if (body?.type === "CATEGORY") {
    const catName = String(body.name || "").trim();
    if (catName.length < 2) {
      return NextResponse.json({ error: "Nome da categoria inválido." }, { status: 400 });
    }
    const slug = catName
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-");
    const category = await prisma.category.create({
      data: { name: catName, slug: `${slug}-${Date.now().toString().slice(-3)}` },
    });
    return NextResponse.json({ category }, { status: 201 });
  }

  const parsed = productSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Dados de produto inválidos" },
      { status: 400 }
    );
  }

  const slugBase = parsed.data.name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-");

  const product = await prisma.product.create({
    data: {
      ...parsed.data,
      slug: `${slugBase}-${Date.now().toString().slice(-4)}`,
      stockItem: {
        create: {
          name: `Produto: ${parsed.data.name}`,
          unit: "un",
          currentQty: 50,
          minQty: 10,
          unitCostCents: Math.round(parsed.data.priceCents * 0.4),
        },
      },
    },
    include: { category: true },
  });

  await logAdminAction({
    actorId: auth.user.id,
    action: "PRODUCT_CREATED",
    entityType: "Product",
    entityId: product.id,
    details: { name: product.name },
  });

  return NextResponse.json({ product }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAuth(["ADMIN"]);
  if (!auth.ok) return auth.response;

  const body = await req.json();
  const id = String(body.id || "");
  if (!id) {
    return NextResponse.json({ error: "ID do produto obrigatório." }, { status: 400 });
  }

  const product = await prisma.product.update({
    where: { id },
    data: {
      ...(body.name !== undefined ? { name: String(body.name) } : {}),
      ...(body.description !== undefined ? { description: String(body.description) } : {}),
      ...(body.priceCents !== undefined ? { priceCents: Number(body.priceCents) } : {}),
      ...(body.promoPriceCents !== undefined
        ? { promoPriceCents: body.promoPriceCents ? Number(body.promoPriceCents) : null }
        : {}),
      ...(body.imageUrl !== undefined ? { imageUrl: String(body.imageUrl) } : {}),
      ...(body.active !== undefined ? { active: Boolean(body.active) } : {}),
      ...(body.isPromo !== undefined ? { isPromo: Boolean(body.isPromo) } : {}),
      ...(body.isFeatured !== undefined ? { isFeatured: Boolean(body.isFeatured) } : {}),
    },
    include: { category: true },
  });

  await logAdminAction({
    actorId: auth.user.id,
    action: "PRODUCT_UPDATED",
    entityType: "Product",
    entityId: product.id,
  });

  return NextResponse.json({ product });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireAuth(["ADMIN"]);
  if (!auth.ok) return auth.response;

  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID obrigatório" }, { status: 400 });

  await prisma.product.delete({ where: { id } });
  await logAdminAction({
    actorId: auth.user.id,
    action: "PRODUCT_DELETED",
    entityType: "Product",
    entityId: id,
  });

  return NextResponse.json({ ok: true });
}
