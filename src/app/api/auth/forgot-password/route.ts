import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const forgotSchema = z.object({
  email: z.string().email(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = forgotSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "E-mail inválido." }, { status: 400 });
    }

    const email = parsed.data.email.trim().toLowerCase();
    const user = await prisma.user.findUnique({ where: { email } });

    // Resposta genérica para evitar enumeração de contas em produção
    let previewResetToken: string | undefined;

    if (user && user.active) {
      const rawToken = crypto.randomBytes(24).toString("hex");
      const tokenHash = crypto
        .createHash("sha256")
        .update(rawToken)
        .digest("hex");

      await prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash,
          expiresAt: new Date(Date.now() + 60 * 60 * 1000),
        },
      });

      if (
        process.env.NODE_ENV !== "production" ||
        process.env.ALLOW_TEST_RESET_PREVIEW === "true"
      ) {
        previewResetToken = rawToken;
      }
    }

    return NextResponse.json({
      message:
        "Se o e-mail existir em nossa base, enviamos instruções para redefinição de senha.",
      ...(previewResetToken ? { previewResetToken } : {}),
    });
  } catch (err) {
    console.error("Erro em forgot-password:", err);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
