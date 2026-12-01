import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { uploadToExternalStorage } from "@/lib/storage";

export async function POST(req: NextRequest) {
  const auth = await requireAuth(["ADMIN"]);
  if (!auth.ok) return auth.response;

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const folder = (formData.get("folder") as string) || "products";

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Arquivo não enviado." },
        { status: 400 }
      );
    }

    const allowedFolders = ["products", "ingredients", "models", "branding"];
    const safeFolder = allowedFolders.includes(folder)
      ? (folder as "products" | "ingredients" | "models" | "branding")
      : "products";

    const arrayBuffer = await file.arrayBuffer();
    const uploaded = await uploadToExternalStorage({
      fileName: file.name,
      contentType: file.type || "application/octet-stream",
      buffer: Buffer.from(arrayBuffer),
      folder: safeFolder,
    });

    return NextResponse.json({ asset: uploaded }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Erro ao enviar arquivo para armazenamento externo.",
      },
      { status: 400 }
    );
  }
}
