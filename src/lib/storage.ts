import crypto from "crypto";

const ALLOWED_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/svg+xml",
  "model/gltf-binary",
  "application/octet-stream",
]);

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5MB

export interface UploadedAsset {
  url: string;
  pathname: string;
  contentType: string;
  size: number;
}

/**
 * Faz upload seguro de arquivos para armazenamento externo (Vercel Blob).
 * Não grava arquivos enviados em armazenamento local temporário.
 */
export async function uploadToExternalStorage(params: {
  fileName: string;
  contentType: string;
  buffer: Buffer;
  folder: "products" | "ingredients" | "models" | "branding";
}): Promise<UploadedAsset> {
  if (!ALLOWED_MIME_TYPES.has(params.contentType)) {
    throw new Error("Tipo de arquivo não permitido.");
  }

  if (params.buffer.byteLength > MAX_UPLOAD_BYTES) {
    throw new Error("Arquivo excede o limite de 5 MB.");
  }

  const blobToken = process.env.BLOB_READ_WRITE_TOKEN;
  if (!blobToken) {
    throw new Error(
      "Armazenamento externo não configurado (defina BLOB_READ_WRITE_TOKEN no ambiente)."
    );
  }

  const safeName = params.fileName.replace(/[^a-zA-Z0-9._-]/g, "-");
  const pathname = `top-acaiteria/${params.folder}/${Date.now()}-${crypto
    .randomBytes(4)
    .toString("hex")}-${safeName}`;

  const response = await fetch(
    `https://blob.vercel-storage.com/${encodeURIComponent(pathname)}`,
    {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${blobToken}`,
        "Content-Type": params.contentType,
        "x-api-version": "7",
      },
      body: new Uint8Array(params.buffer),
    }
  );

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Erro no armazenamento externo: ${errText}`);
  }

  const result = (await response.json()) as { url: string; pathname: string };
  return {
    url: result.url,
    pathname: result.pathname,
    contentType: params.contentType,
    size: params.buffer.byteLength,
  };
}
