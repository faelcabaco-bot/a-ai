import type { Prisma } from "@prisma/client";
import { prisma } from "./prisma";

interface CustomBuildIngredientEntry {
  ingredientId: string;
  quantity: number;
}

interface CustomBuildSnapshot {
  baseIngredientId?: string;
  items?: CustomBuildIngredientEntry[];
}

/**
 * Executa a baixa de estoque de um pedido de forma idempotente dentro de uma transação.
 * Evita duplicidade caso o pedido seja confirmado ou aceito mais de uma vez.
 */
export async function deductStockForOrder(
  orderId: string,
  actorId?: string | null
): Promise<{ deducted: boolean; reason?: string }> {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });

    if (!order) {
      throw new Error("Pedido não encontrado para baixa de estoque.");
    }

    if (order.stockDeducted) {
      return { deducted: false, reason: "Estoque já baixado anteriormente." };
    }

    // Marca atomicamente antes de processar para impedir corrida entre requisições simultâneas
    const updated = await tx.order.updateMany({
      where: { id: orderId, stockDeducted: false },
      data: { stockDeducted: true },
    });

    if (updated.count === 0) {
      return { deducted: false, reason: "Baixa concorrente ignorada." };
    }

    const ingredientUsage = new Map<string, number>();
    const productUsage = new Map<string, number>();

    for (const item of order.items) {
      if (item.productId) {
        productUsage.set(
          item.productId,
          (productUsage.get(item.productId) ?? 0) + item.quantity
        );
      }

      if (item.customBuild && typeof item.customBuild === "object") {
        const build = item.customBuild as unknown as CustomBuildSnapshot;
        if (build.baseIngredientId) {
          ingredientUsage.set(
            build.baseIngredientId,
            (ingredientUsage.get(build.baseIngredientId) ?? 0) + item.quantity
          );
        }
        if (Array.isArray(build.items)) {
          for (const entry of build.items) {
            if (entry.ingredientId && entry.quantity > 0) {
              ingredientUsage.set(
                entry.ingredientId,
                (ingredientUsage.get(entry.ingredientId) ?? 0) +
                  entry.quantity * item.quantity
              );
            }
          }
        }
      }
    }

    for (const [ingredientId, count] of ingredientUsage.entries()) {
      const ingredient = await tx.ingredient.findUnique({
        where: { id: ingredientId },
        include: { stockItem: true },
      });
      if (!ingredient?.stockItem) continue;

      const qtyToDeduct = ingredient.stockRequiredQty * count;
      const nextQty = Math.max(0, ingredient.stockItem.currentQty - qtyToDeduct);

      await tx.stockItem.update({
        where: { id: ingredient.stockItem.id },
        data: { currentQty: nextQty },
      });

      await tx.stockMovement.create({
        data: {
          stockItemId: ingredient.stockItem.id,
          type: "ORDER_CONSUMPTION",
          quantity: qtyToDeduct,
          reason: `Consumo automático do pedido ${order.code}`,
          referenceOrderId: order.id,
          actorId: actorId ?? null,
        },
      });

      if (nextQty <= 0 && ingredient.available) {
        await tx.ingredient.update({
          where: { id: ingredient.id },
          data: { available: false },
        });
      }
    }

    for (const [productId, count] of productUsage.entries()) {
      const stockItem = await tx.stockItem.findUnique({
        where: { productId },
      });
      if (!stockItem) continue;

      const nextQty = Math.max(0, stockItem.currentQty - count);
      await tx.stockItem.update({
        where: { id: stockItem.id },
        data: { currentQty: nextQty },
      });

      await tx.stockMovement.create({
        data: {
          stockItemId: stockItem.id,
          type: "ORDER_CONSUMPTION",
          quantity: count,
          reason: `Venda de produto no pedido ${order.code}`,
          referenceOrderId: order.id,
          actorId: actorId ?? null,
        },
      });
    }

    return { deducted: true };
  });
}

export async function recordManualStockMovement(params: {
  stockItemId: string;
  type: "ENTRY" | "EXIT" | "LOSS" | "ADJUSTMENT";
  quantity: number;
  reason?: string;
  actorId?: string;
}) {
  return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const item = await tx.stockItem.findUnique({
      where: { id: params.stockItemId },
    });
    if (!item) throw new Error("Item de estoque não encontrado.");

    let nextQty = item.currentQty;
    if (params.type === "ENTRY") nextQty = item.currentQty + params.quantity;
    else if (params.type === "EXIT" || params.type === "LOSS") {
      nextQty = Math.max(0, item.currentQty - params.quantity);
    } else if (params.type === "ADJUSTMENT") {
      nextQty = Math.max(0, params.quantity);
    }

    const updated = await tx.stockItem.update({
      where: { id: item.id },
      data: { currentQty: nextQty },
    });

    await tx.stockMovement.create({
      data: {
        stockItemId: item.id,
        type: params.type,
        quantity: params.quantity,
        reason: params.reason || `Movimentação manual (${params.type})`,
        actorId: params.actorId ?? null,
      },
    });

    if (item.ingredientId) {
      await tx.ingredient.update({
        where: { id: item.ingredientId },
        data: { available: nextQty > 0 },
      });
    }

    return updated;
  });
}
