import crypto from "crypto";
import QRCode from "qrcode";

function emvField(id: string, value: string): string {
  const len = String(value.length).padStart(2, "0");
  return `${id}${len}${value}`;
}

function crc16Ccitt(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

function sanitizePixText(input: string, maxLen: number): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9 .\-]/g, "")
    .trim()
    .slice(0, maxLen);
}

/**
 * Gera payload EMVCo BR Code oficial compatível com o padrão Pix do Banco Central.
 */
export function buildPixBrCode(params: {
  pixKey: string;
  merchantName: string;
  merchantCity: string;
  amountCents: number;
  txid: string;
}): string {
  const gui = emvField("00", "br.gov.bcb.pix");
  const key = emvField("01", params.pixKey.trim());
  const merchantAccountInfo = emvField("26", `${gui}${key}`);

  const amountStr = (params.amountCents / 100).toFixed(2);
  const txidClean =
    params.txid.replace(/[^a-zA-Z0-9]/g, "").slice(0, 25) || "TOPACAI";
  const additionalData = emvField("62", emvField("05", txidClean));

  const base = [
    emvField("00", "01"),
    emvField("01", "12"),
    merchantAccountInfo,
    emvField("52", "0000"),
    emvField("53", "986"),
    emvField("54", amountStr),
    emvField("58", "BR"),
    emvField("59", sanitizePixText(params.merchantName, 25) || "TOP ACAITERIA"),
    emvField("60", sanitizePixText(params.merchantCity, 15) || "ITATIAIA"),
    additionalData,
    "6304",
  ].join("");

  return `${base}${crc16Ccitt(base)}`;
}

export interface PixChargeResult {
  provider: string;
  externalId: string;
  pixCopyPaste: string;
  pixQrCodeDataUrl: string;
  expiresAt: Date;
  rawPayload: Record<string, unknown>;
}

/**
 * Cria cobrança Pix real:
 * - Se MERCADOPAGO_ACCESS_TOKEN estiver definido, integra via API v1/payments do Mercado Pago.
 * - Caso contrário, gera BR Code EMVCo oficial vinculado à chave Pix configurada da loja,
 *   aguardando validação real via webhook autenticado ou conciliação administrativa.
 */
export async function createPixCharge(params: {
  orderId: string;
  orderCode: string;
  amountCents: number;
  customerName: string;
  customerEmail?: string;
  pixKey: string;
  merchantName: string;
  idempotencyKey: string;
}): Promise<PixChargeResult> {
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
  const mpToken = process.env.MERCADOPAGO_ACCESS_TOKEN;

  if (mpToken) {
    const response = await fetch("https://api.mercadopago.com/v1/payments", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${mpToken}`,
        "Content-Type": "application/json",
        "X-Idempotency-Key": params.idempotencyKey,
      },
      body: JSON.stringify({
        transaction_amount: Number((params.amountCents / 100).toFixed(2)),
        description: `Pedido ${params.orderCode} - Top Açaíteria`,
        payment_method_id: "pix",
        external_reference: params.orderId,
        date_of_expiration: expiresAt.toISOString(),
        payer: {
          email: params.customerEmail || "cliente@topacaiteria.com.br",
          first_name: params.customerName.split(" ")[0] || "Cliente",
        },
      }),
    });

    if (!response.ok) {
      const errBody = await response.text();
      throw new Error(`Falha ao gerar cobrança Pix no gateway: ${errBody}`);
    }

    const data = (await response.json()) as {
      id: number | string;
      point_of_interaction?: {
        transaction_data?: {
          qr_code?: string;
          qr_code_base64?: string;
        };
      };
    };

    const copyPaste =
      data.point_of_interaction?.transaction_data?.qr_code || "";
    const qrBase64 =
      data.point_of_interaction?.transaction_data?.qr_code_base64;

    const qrDataUrl = qrBase64
      ? `data:image/png;base64,${qrBase64}`
      : await QRCode.toDataURL(copyPaste, { width: 320, margin: 1 });

    return {
      provider: "MERCADO_PAGO",
      externalId: String(data.id),
      pixCopyPaste: copyPaste,
      pixQrCodeDataUrl: qrDataUrl,
      expiresAt,
      rawPayload: data as unknown as Record<string, unknown>,
    };
  }

  const copyPaste = buildPixBrCode({
    pixKey: params.pixKey,
    merchantName: params.merchantName,
    merchantCity: "Itatiaia",
    amountCents: params.amountCents,
    txid: params.orderCode,
  });

  const qrDataUrl = await QRCode.toDataURL(copyPaste, {
    width: 320,
    margin: 1,
    color: { dark: "#260D47", light: "#FFFFFF" },
  });

  return {
    provider: "EMVCO_PIX_STATIC",
    externalId: `pix_${params.orderCode}_${crypto.randomUUID().slice(0, 8)}`,
    pixCopyPaste: copyPaste,
    pixQrCodeDataUrl: qrDataUrl,
    expiresAt,
    rawPayload: {
      mode: "EMVCO_PIX_STATIC",
      pixKey: params.pixKey,
      txid: params.orderCode,
    },
  };
}

export function verifyWebhookSignature(
  rawBody: string,
  signatureHeader: string | null
): boolean {
  const secret =
    process.env.PIX_WEBHOOK_SECRET || process.env.MERCADOPAGO_WEBHOOK_SECRET;

  if (!secret) {
    return false;
  }

  if (!signatureHeader) return false;

  const expected = crypto
    .createHmac("sha256", secret)
    .update(rawBody)
    .digest("hex");

  const provided = signatureHeader.replace(/^sha256=/i, "").trim();
  if (provided.length !== expected.length) return false;

  return crypto.timingSafeEqual(
    Buffer.from(provided, "utf8"),
    Buffer.from(expected, "utf8")
  );
}
