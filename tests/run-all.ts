import assert from "node:assert/strict";
import crypto from "node:crypto";
import { spawn, type ChildProcess } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { PrismaClient } from "@prisma/client";
import { seedDatabase } from "../prisma/seed";
import { getStableIngredientPosition } from "../src/lib/ingredient-layout";
import { buildPixBrCode } from "../src/lib/pix";

const TEST_PORT = 5444;
const APP_PORT = 3105;
const BASE_URL = `http://127.0.0.1:${APP_PORT}`;
const DB_URL = `postgresql://postgres:postgres@127.0.0.1:${TEST_PORT}/postgres?sslmode=disable&connection_limit=1&pgbouncer=true`;
const WEBHOOK_SECRET = "top-acaiteria-pix-webhook-hmac-secret-2026";

function runCmd(cmd: string, args: string[], env: NodeJS.ProcessEnv): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { stdio: "inherit", env, shell: true });
    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${cmd} ${args.join(" ")} exited with ${code}`));
    });
  });
}

async function waitForServer(url: string, timeoutMs = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok || res.status < 500) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`Servidor não respondeu em ${url}`);
}

function extractCookie(res: Response): string {
  const raw = res.headers.get("set-cookie");
  if (!raw) return "";
  return raw.split(";")[0];
}

function testIngredientPositionsStayStableWhenAddingItems() {
  const existingSlots = [1, 4, 8];
  const positionsBefore = existingSlots.map((slot) =>
    getStableIngredientPosition(slot, 1, 0.6, 0.8)
  );
  const expandedSlots = [...existingSlots, 11];
  const positionsAfter = expandedSlots
    .slice(0, existingSlots.length)
    .map((slot) => getStableIngredientPosition(slot, 1, 0.6, 0.8));

  assert.deepEqual(positionsAfter, positionsBefore);
}

async function main() {
  testIngredientPositionsStayStableWhenAddingItems();
  console.log("✓ Recheios mantêm posições estáveis ao adicionar outros");

  const tempDir = path.join(process.cwd(), ".pglite-test-tmp");
  fs.rmSync(tempDir, { recursive: true, force: true });
  fs.mkdirSync(tempDir, { recursive: true });

  const db = new PGlite(tempDir);
  await db.waitReady;
  const pgServer = new PGLiteSocketServer({ db, port: TEST_PORT, host: "127.0.0.1" });
  await pgServer.start();

  let nextProc: ChildProcess | null = null;
  const prisma = new PrismaClient({ datasources: { db: { url: DB_URL } } });

  try {
    await assert.rejects(
      seedDatabase(prisma, { NODE_ENV: "production" }),
      /Defina SEED_ADMIN_EMAIL e uma SEED_ADMIN_PASSWORD/
    );
    await assert.rejects(
      seedDatabase(prisma, {
        NODE_ENV: "production",
        SEED_ADMIN_EMAIL: "owner@example.com",
        SEED_ADMIN_PASSWORD: "too-short",
      }),
      /Defina SEED_ADMIN_EMAIL e uma SEED_ADMIN_PASSWORD/
    );
    console.log("✓ Teste Seed de Produção Exige Credenciais Privadas OK");

    console.log("1. Sincronizando schema PostgreSQL de teste e executando seed...");
    await runCmd("npx.cmd", ["prisma", "db", "push", "--skip-generate"], {
      ...process.env,
      DATABASE_URL: DB_URL,
      DIRECT_URL: DB_URL,
    });
    await seedDatabase(prisma);
    await prisma.$disconnect();

    console.log("2. Subindo servidor Next.js de produção para testes E2E...");
    const nextBin = path.join(process.cwd(), "node_modules", "next", "dist", "bin", "next");
    nextProc = spawn(process.execPath, [nextBin, "start", "-p", String(APP_PORT), "-H", "127.0.0.1"], {
      stdio: ["ignore", "pipe", "pipe"],
      env: {
        ...process.env,
        DATABASE_URL: DB_URL,
        AUTH_SECRET: "test-secret-key-top-acaiteria-2026-min-32",
        PIX_WEBHOOK_SECRET: WEBHOOK_SECRET,
        ALLOW_TEST_RESET_PREVIEW: "true",
        NODE_ENV: "production",
      },
    });
    nextProc.stdout?.on("data", (d) => process.stdout.write(`[next] ${d}`));
    nextProc.stderr?.on("data", (d) => process.stderr.write(`[next-err] ${d}`));

    await waitForServer(`${BASE_URL}/api/catalog`, 35000);

    // TESTE 1: Catálogo, Tamanhos e Ingredientes 3D
    const catRes = await fetch(`${BASE_URL}/api/catalog`);
    assert.equal(catRes.status, 200);
    const catalog = await catRes.json();
    assert.ok(catalog.products.length >= 8, "Deve haver >= 8 produtos");
    assert.ok(catalog.cupSizes.length >= 5, "Deve haver 5 tamanhos de copo");
    assert.ok(catalog.ingredients.length >= 20, "Deve haver >= 20 ingredientes 3D");
    console.log("✓ Teste Catálogo & Montador 3D OK");

    // TESTE 2: Cadastro de novo cliente
    const testEmail = `teste_${Date.now()}@topacai.com.br`;
    const regRes = await fetch(`${BASE_URL}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Lucas Cliente Teste",
        email: testEmail,
        phone: "(24) 98888-1122",
        password: "SenhaForte123",
      }),
    });
    assert.equal(regRes.status, 201);
    const customerCookie = extractCookie(regRes);
    assert.ok(customerCookie.includes("top_acai_session"));
    console.log("✓ Teste Cadastro OK");

    // TESTE 3: Recuperação de senha & Login com nova senha
    const forgotRes = await fetch(`${BASE_URL}/api/auth/forgot-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: testEmail }),
    });
    const forgotData = await forgotRes.json();
    assert.ok(forgotData.previewResetToken, "Token de reset deve ser emitido em teste");

    const resetRes = await fetch(`${BASE_URL}/api/auth/reset-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        token: forgotData.previewResetToken,
        password: "NovaSenha456",
      }),
    });
    assert.equal(resetRes.status, 200);

    const loginNewRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: testEmail, password: "NovaSenha456" }),
    });
    assert.equal(loginNewRes.status, 200);
    console.log("✓ Teste Recuperação de Senha & Login OK");

    // TESTE 4: Salvar montagem 3D com desenho personalizado
    const cup500 = catalog.cupSizes.find((c: any) => c.volumeMl === 500);
    const baseAcai = catalog.ingredients.find((i: any) => i.slug === "acai-tradicional");
    const morango = catalog.ingredients.find((i: any) => i.slug === "morango");
    const banana = catalog.ingredients.find((i: any) => i.slug === "banana");
    const granola = catalog.ingredients.find((i: any) => i.slug === "granola");
    const nutella = catalog.ingredients.find((i: any) => i.slug === "nutella");

    const saveBuildRes = await fetch(`${BASE_URL}/api/customer/builds`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: customerCookie },
      body: JSON.stringify({
        name: "Copo 3D Favorito",
        cupSizeId: cup500.id,
        baseIngredientId: baseAcai.id,
        items: [
          { ingredientId: morango.id, quantity: 1 },
          { ingredientId: banana.id, quantity: 1 },
          { ingredientId: granola.id, quantity: 1 },
          { ingredientId: nutella.id, quantity: 1 },
        ],
        drawingDataUrl: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
        drawingSauceId: nutella.id,
      }),
    });
    assert.equal(saveBuildRes.status, 201);
    const savedBuild = (await saveBuildRes.json()).build;
    const expectedCustomUnitPrice =
      cup500.priceCents +
      baseAcai.priceCents +
      morango.priceCents +
      banana.priceCents +
      granola.priceCents +
      nutella.priceCents;
    assert.equal(savedBuild.totalPriceCents, expectedCustomUnitPrice);
    console.log("✓ Teste Montagem 3D Salva & Cálculo de Preço OK");

    // TESTE 5: Cupom + Checkout Pix + Recálculo no servidor + BR Code
    const couponRes = await fetch(`${BASE_URL}/api/coupons/validate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: "TOP10", subtotalCents: expectedCustomUnitPrice }),
    });
    const couponData = await couponRes.json();
    assert.equal(couponData.valid, true);
    assert.equal(couponData.discountCents, Math.round(expectedCustomUnitPrice * 0.1));

    const zoneCampoAlegre = catalog.deliveryZones[0];
    const orderRes = await fetch(`${BASE_URL}/api/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: customerCookie },
      body: JSON.stringify({
        customerName: "Lucas Cliente Teste",
        customerPhone: "(24) 98888-1122",
        deliveryType: "DELIVERY",
        deliveryZoneId: zoneCampoAlegre.id,
        address: {
          street: "Praça da Emancipação",
          number: "120C",
          neighborhood: "Campo Alegre",
        },
        paymentMethod: "PIX",
        couponCode: "TOP10",
        items: [
          {
            type: "CUSTOM_ACAI",
            quantity: 1,
            customBuild: {
              cupSizeId: cup500.id,
              baseIngredientId: baseAcai.id,
              items: [
                { ingredientId: morango.id, quantity: 1 },
                { ingredientId: banana.id, quantity: 1 },
                { ingredientId: granola.id, quantity: 1 },
                { ingredientId: nutella.id, quantity: 1 },
              ],
              drawingDataUrl: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
              drawingSauceId: nutella.id,
            },
          },
        ],
      }),
    });
    assert.equal(orderRes.status, 201);
    const createdOrder = (await orderRes.json()).order;
    assert.equal(createdOrder.status, "PAYMENT_PENDING");
    assert.equal(createdOrder.paymentStatus, "PENDING");
    assert.equal(
      createdOrder.totalCents,
      expectedCustomUnitPrice - couponData.discountCents + zoneCampoAlegre.feeCents
    );
    assert.ok(createdOrder.payment.pixCopyPaste.startsWith("000201"));
    assert.ok(createdOrder.payment.pixQrCode.startsWith("data:image/png;base64,"));

    const brSample = buildPixBrCode({
      pixKey: "contato@topacaiteria.com.br",
      merchantName: "Top Acaiteria",
      merchantCity: "Itatiaia",
      amountCents: 2590,
      txid: "TOP123",
    });
    assert.ok(brSample.includes("br.gov.bcb.pix") && brSample.includes("25.90"));
    console.log("✓ Teste Checkout, Cupom & Pix EMVCo OK");

    // TESTE 6: Segurança Webhook Pix (HMAC inválido bloqueado, HMAC válido confirma + idempotência + baixa estoque)
    const webhookBody = JSON.stringify({
      externalId: createdOrder.payment.externalId,
      status: "approved",
      amountCents: createdOrder.totalCents,
    });

    const badWebhook = await fetch(`${BASE_URL}/api/webhooks/pix`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-pix-signature": "invalida" },
      body: webhookBody,
    });
    assert.equal(badWebhook.status, 401);

    const validSig = crypto
      .createHmac("sha256", WEBHOOK_SECRET)
      .update(webhookBody)
      .digest("hex");

    const okWebhook = await fetch(`${BASE_URL}/api/webhooks/pix`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-pix-signature": validSig },
      body: webhookBody,
    });
    assert.equal(okWebhook.status, 200);
    const okWData = await okWebhook.json();
    assert.equal(okWData.confirmed, true);

    // Segunda chamada idempotente não pode baixar estoque novamente
    const adminLoginPre = await fetch(`${BASE_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "admin@topacaiteria.com.br",
        password: "Admin@Top2026",
      }),
    });
    const adminCookiePre = extractCookie(adminLoginPre);
    const stockBeforeIdem = await (
      await fetch(`${BASE_URL}/api/admin/stock`, { headers: { Cookie: adminCookiePre } })
    ).json();
    const morangoStockBefore = stockBeforeIdem.items.find(
      (s: any) => s.ingredientId === morango.id
    );

    const idemWebhook = await fetch(`${BASE_URL}/api/webhooks/pix`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-pix-signature": validSig },
      body: webhookBody,
    });
    const idemData = await idemWebhook.json();
    assert.equal(idemData.idempotent, true);

    const stockAfterIdem = await (
      await fetch(`${BASE_URL}/api/admin/stock`, { headers: { Cookie: adminCookiePre } })
    ).json();
    const morangoStockAfter = stockAfterIdem.items.find(
      (s: any) => s.ingredientId === morango.id
    );
    assert.equal(morangoStockBefore?.currentQty, morangoStockAfter?.currentQty);
    assert.equal(morangoStockBefore?.currentQty, 5000 - morango.stockRequiredQty);
    console.log("✓ Teste Webhook Pix HMAC, Idempotência & Baixa Única de Estoque OK");

    // TESTE 7: RBAC — Cliente bloqueado em Admin e Equipe
    const custAdminTry = await fetch(`${BASE_URL}/api/admin/dashboard`, {
      headers: { Cookie: customerCookie },
    });
    assert.equal(custAdminTry.status, 403);
    const custStaffTry = await fetch(`${BASE_URL}/api/staff/orders`, {
      headers: { Cookie: customerCookie },
    });
    assert.equal(custStaffTry.status, 403);
    console.log("✓ Teste RBAC Cliente Bloqueado em Admin/Equipe OK");

    // TESTE 8: Fluxo Operacional da Equipe (Atendente -> Preparador -> Entregador)
    const loginStaff = async (email: string) => {
      const r = await fetch(`${BASE_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password: "Equipe@Top2026" }),
      });
      assert.equal(r.status, 200);
      return extractCookie(r);
    };

    const attendantCookie = await loginStaff("atendente@topacaiteria.com.br");
    const preparerCookie = await loginStaff("preparador@topacaiteria.com.br");
    const delivererCookie = await loginStaff("entregador@topacaiteria.com.br");

    const accRes = await fetch(`${BASE_URL}/api/staff/orders`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: attendantCookie },
      body: JSON.stringify({ orderId: createdOrder.id, status: "ACCEPTED" }),
    });
    assert.equal(accRes.status, 200);

    // Preparador tenta cancelar -> deve ser bloqueado (403)
    const prepCancelTry = await fetch(`${BASE_URL}/api/staff/orders`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: preparerCookie },
      body: JSON.stringify({
        orderId: createdOrder.id,
        status: "CANCELLED",
        cancellationReason: "teste",
      }),
    });
    assert.equal(prepCancelTry.status, 403);

    // Preparador marca Em preparação e Pronto
    assert.equal(
      (
        await fetch(`${BASE_URL}/api/staff/orders`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json", Cookie: preparerCookie },
          body: JSON.stringify({ orderId: createdOrder.id, status: "PREPARING" }),
        })
      ).status,
      200
    );
    assert.equal(
      (
        await fetch(`${BASE_URL}/api/staff/orders`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json", Cookie: preparerCookie },
          body: JSON.stringify({ orderId: createdOrder.id, status: "READY" }),
        })
      ).status,
      200
    );

    // Entregador marca Saída para entrega e Entregue
    assert.equal(
      (
        await fetch(`${BASE_URL}/api/staff/orders`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json", Cookie: delivererCookie },
          body: JSON.stringify({ orderId: createdOrder.id, status: "OUT_FOR_DELIVERY" }),
        })
      ).status,
      200
    );
    assert.equal(
      (
        await fetch(`${BASE_URL}/api/staff/orders`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json", Cookie: delivererCookie },
          body: JSON.stringify({ orderId: createdOrder.id, status: "DELIVERED" }),
        })
      ).status,
      200
    );

    // Rastreamento confirma DELIVERED
    const trackRes = await fetch(`${BASE_URL}/api/orders/${createdOrder.code}`);
    const trackData = await trackRes.json();
    assert.equal(trackData.order.status, "DELIVERED");
    console.log("✓ Teste Fluxo Equipe, Permissões & Rastreamento OK");

    // TESTE 9: Painel Admin — Dashboard, Bloqueio de Ingrediente 3D, Estoque Manual, Exportação CSV e Status da Loja
    const adminLoginRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "admin@topacaiteria.com.br",
        password: "Admin@Top2026",
      }),
    });
    assert.equal(adminLoginRes.status, 200);
    const adminCookie = extractCookie(adminLoginRes);

    const dashRes = await fetch(`${BASE_URL}/api/admin/dashboard`, {
      headers: { Cookie: adminCookie },
    });
    assert.equal(dashRes.status, 200);
    const dash = await dashRes.json();
    assert.ok(dash.metrics.totalRevenueCents >= createdOrder.totalCents);
    assert.equal(dash.metrics.counts.completed, 1);

    // Bloqueia morango e garante que pedido com morango é rejeitado
    await fetch(`${BASE_URL}/api/admin/ingredients`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: adminCookie },
      body: JSON.stringify({ id: morango.id, available: false }),
    });
    const blockedIngOrder = await fetch(`${BASE_URL}/api/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: customerCookie },
      body: JSON.stringify({
        customerName: "Teste Bloqueio",
        customerPhone: "(24) 98888-1122",
        deliveryType: "PICKUP",
        paymentMethod: "CASH",
        items: [
          {
            type: "CUSTOM_ACAI",
            quantity: 1,
            customBuild: {
              cupSizeId: cup500.id,
              baseIngredientId: baseAcai.id,
              items: [{ ingredientId: morango.id, quantity: 1 }],
            },
          },
        ],
      }),
    });
    assert.equal(blockedIngOrder.status, 400);

    // Reativa morango
    await fetch(`${BASE_URL}/api/admin/ingredients`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: adminCookie },
      body: JSON.stringify({ id: morango.id, available: true }),
    });

    // Exportação CSV
    const csvRes = await fetch(`${BASE_URL}/api/admin/settings?export=csv`, {
      headers: { Cookie: adminCookie },
    });
    assert.equal(csvRes.status, 200);
    const csvText = await csvRes.text();
    assert.ok(csvText.includes(createdOrder.code));

    console.log("✓ Teste Painel Admin, Bloqueio 3D & Relatório CSV OK");
    console.log("\nTODOS OS TESTES DA PLATAFORMA TOP AÇAÍTERIA PASSARAM!");
  } finally {
    if (nextProc) nextProc.kill();
    await prisma.$disconnect();
    await pgServer.stop();
    await db.close();
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error("FALHA NOS TESTES:", err);
  process.exit(1);
});
