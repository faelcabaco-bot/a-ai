"use client";

import React, { useMemo, useState } from "react";
import {
  RotateCcw,
  Trash2,
  Plus,
  Minus,
  ShoppingCart,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Eye,
  Paintbrush,
  Lock,
  Sparkles,
  ChevronUp,
  ChevronDown,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { formatBRL } from "@/lib/brand";
import type {
  CupSizeDTO,
  CustomBuildConfig,
  CustomBuildItemEntry,
  IngredientDTO,
} from "@/types/store";
import { AcaiBuilder3D } from "@/components/three/AcaiBuilder3D";
import { ToppingCanvasDrawer } from "./ToppingCanvasDrawer";

interface InteractiveBuilderClientProps {
  cupSizes: CupSizeDTO[];
  ingredients: IngredientDTO[];
  initialBuild?: Partial<CustomBuildConfig> | null;
}

const STEPS = [
  { id: 1, label: "Tamanho" },
  { id: 2, label: "Base" },
  { id: 3, label: "Frutas" },
  { id: 4, label: "Complementos" },
  { id: 5, label: "Coberturas & Desenho" },
] as const;

export function InteractiveBuilderClient({
  cupSizes,
  ingredients,
  initialBuild,
}: InteractiveBuilderClientProps) {
  const { addCartItem, user, notify } = useStore();

  const bases = useMemo(
    () => ingredients.filter((i) => i.category === "BASE"),
    [ingredients]
  );
  const fruits = useMemo(
    () => ingredients.filter((i) => i.category === "FRUIT"),
    [ingredients]
  );
  const toppings = useMemo(
    () => ingredients.filter((i) => i.category === "TOPPING"),
    [ingredients]
  );
  const sauces = useMemo(
    () => ingredients.filter((i) => i.category === "SAUCE"),
    [ingredients]
  );

  const [step, setStep] = useState<number>(1);
  const [selectedCupId, setSelectedCupId] = useState<string>(
    initialBuild?.cupSizeId || cupSizes[2]?.id || cupSizes[0]?.id || ""
  );
  const [selectedBaseId, setSelectedBaseId] = useState<string>(
    initialBuild?.baseIngredientId || bases[0]?.id || ""
  );
  const [items, setItems] = useState<CustomBuildItemEntry[]>(
    initialBuild?.items || []
  );
  const [drawingDataUrl, setDrawingDataUrl] = useState<string | null>(
    initialBuild?.drawingDataUrl || null
  );
  const [drawingSauceId, setDrawingSauceId] = useState<string>(
    initialBuild?.drawingSauceId || sauces[0]?.id || ""
  );
  const [cameraPreset, setCameraPreset] = useState<
    "default" | "front" | "top" | "side"
  >("default");
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);
  const [savingBuild, setSavingBuild] = useState(false);

  const cupSize =
    cupSizes.find((c) => c.id === selectedCupId) ?? cupSizes[0];
  const baseIngredient =
    bases.find((b) => b.id === selectedBaseId) ?? bases[0];

  const countByCategory = useMemo(() => {
    const counts = { FRUIT: 0, TOPPING: 0, SAUCE: 0, BASE: 1 };
    for (const item of items) {
      counts[item.category] += item.quantity;
    }
    return counts;
  }, [items]);

  const totalPriceCents = useMemo(() => {
    if (!cupSize || !baseIngredient) return 0;
    const itemsSum = items.reduce(
      (sum, entry) => sum + entry.unitPriceCents * entry.quantity,
      0
    );
    return cupSize.priceCents + baseIngredient.priceCents + itemsSum;
  }, [cupSize, baseIngredient, items]);

  const addOrIncrementIngredient = (ing: IngredientDTO) => {
    if (!ing.available) {
      notify(`${ing.name} está indisponível no momento.`, "error");
      return;
    }
    if (
      ing.allowedCupSizes.length > 0 &&
      cupSize &&
      !ing.allowedCupSizes.includes(cupSize.volumeMl)
    ) {
      notify(
        `${ing.name} não está habilitado para o copo ${cupSize.name}.`,
        "error"
      );
      return;
    }

    if (ing.category === "BASE") {
      setSelectedBaseId(ing.id);
      notify(`Base alterada para ${ing.name}!`, "success");
      return;
    }

    const catLimit =
      ing.category === "FRUIT"
        ? cupSize.maxFruits
        : ing.category === "TOPPING"
        ? cupSize.maxToppings
        : cupSize.maxSauces;

    if (countByCategory[ing.category] >= catLimit) {
      notify(
        `Limite de ${catLimit} porções dessa categoria atingido para ${cupSize.name}.`,
        "error"
      );
      return;
    }

    setItems((prev) => {
      const existing = prev.find((p) => p.ingredientId === ing.id);
      if (existing) {
        if (existing.quantity >= ing.maxQuantity) {
          notify(
            `Máximo de ${ing.maxQuantity}x ${ing.name} por copo.`,
            "info"
          );
          return prev;
        }
        return prev.map((p) =>
          p.ingredientId === ing.id ? { ...p, quantity: p.quantity + 1 } : p
        );
      }
      return [
        ...prev,
        {
          ingredientId: ing.id,
          name: ing.name,
          category: ing.category,
          quantity: 1,
          unitPriceCents: ing.priceCents,
        },
      ];
    });
  };

  const decrementIngredient = (ingredientId: string) => {
    setItems((prev) =>
      prev
        .map((p) =>
          p.ingredientId === ingredientId
            ? { ...p, quantity: p.quantity - 1 }
            : p
        )
        .filter((p) => p.quantity > 0)
    );
  };

  const removeIngredient = (ingredientId: string) => {
    setItems((prev) => prev.filter((p) => p.ingredientId !== ingredientId));
  };

  const clearBuild = () => {
    setItems([]);
    setDrawingDataUrl(null);
    setStep(1);
    notify("Montagem limpa.", "info");
  };

  const handleDropOnCup = (ingredientId: string) => {
    const ing = ingredients.find((i) => i.id === ingredientId);
    if (ing) addOrIncrementIngredient(ing);
  };

  const buildPayload = (): CustomBuildConfig => {
    const drawingSauce = sauces.find((s) => s.id === drawingSauceId) ?? null;
    return {
      cupSizeId: cupSize.id,
      cupSizeName: cupSize.name,
      volumeMl: cupSize.volumeMl,
      cupPriceCents: cupSize.priceCents,
      baseIngredientId: baseIngredient.id,
      baseIngredientName: baseIngredient.name,
      basePriceCents: baseIngredient.priceCents,
      items,
      drawingDataUrl,
      drawingSauceId: drawingDataUrl ? drawingSauce?.id ?? null : null,
      drawingSauceName: drawingDataUrl ? drawingSauce?.name ?? null : null,
      totalPriceCents,
    };
  };

  const handleAddToCart = () => {
    if (!cupSize || !baseIngredient) return;
    const config = buildPayload();
    addCartItem({
      type: "CUSTOM_ACAI",
      name: `Açaí Personalizado ${cupSize.name}`,
      subtitle: `${baseIngredient.name} • ${items.length} ingredientes`,
      imageUrl: "/images/products/copo-personalizado.svg",
      quantity: 1,
      unitPriceCents: totalPriceCents,
      customBuild: config,
    });
  };

  const handleSaveFavoriteBuild = async () => {
    if (!user) {
      notify("Faça login para salvar sua montagem favorita!", "info");
      return;
    }
    setSavingBuild(true);
    try {
      const config = buildPayload();
      const res = await fetch("/api/customer/builds", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: `Meu Açaí ${cupSize.name}`,
          cupSizeId: config.cupSizeId,
          baseIngredientId: config.baseIngredientId,
          items: config.items,
          drawingDataUrl: config.drawingDataUrl,
          drawingSauceId: config.drawingSauceId,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Erro ao salvar montagem");
      }
      notify("Montagem salva nos seus favoritos!", "success");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Erro ao salvar", "error");
    } finally {
      setSavingBuild(false);
    }
  };

  const renderIngredientGrid = (list: IngredientDTO[], maxLabel?: string) => (
    <div className="space-y-3">
      {maxLabel && (
        <div className="flex items-center justify-between text-xs text-purple-200 bg-purple-950/60 px-3 py-2 rounded-xl border border-purple-500/20">
          <span>Clique para adicionar ou arraste até o copo 3D</span>
          <span className="font-bold text-yellow-300">{maxLabel}</span>
        </div>
      )}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {list.map((ing) => {
          const selected = items.find((i) => i.ingredientId === ing.id);
          const isBaseSelected =
            ing.category === "BASE" && selectedBaseId === ing.id;
          const activeQty = selected?.quantity ?? 0;

          return (
            <div
              key={ing.id}
              draggable={ing.available}
              onDragStart={(e) => {
                e.dataTransfer.setData("text/ingredient-id", ing.id);
              }}
              className={`rounded-2xl p-3 border transition flex flex-col justify-between gap-2 ${
                !ing.available
                  ? "bg-purple-950/30 border-purple-800/30 opacity-50 cursor-not-allowed"
                  : activeQty > 0 || isBaseSelected
                  ? "bg-purple-800/60 border-yellow-400 shadow-lg"
                  : "bg-purple-950/65 border-purple-500/25 hover:border-yellow-400/60 cursor-pointer"
              }`}
              onClick={() => ing.available && addOrIncrementIngredient(ing)}
            >
              <div className="flex items-center gap-2.5">
                <img
                  src={ing.imageUrl}
                  alt={ing.name}
                  className="w-11 h-11 rounded-xl object-cover shrink-0 border border-purple-400/20"
                />
                <div className="min-w-0">
                  <p className="font-bold text-xs text-white truncate">
                    {ing.name}
                  </p>
                  <p className="text-[11px] font-bold text-yellow-400">
                    {ing.priceCents === 0 ? "Incluso" : `+ ${formatBRL(ing.priceCents)}`}
                  </p>
                </div>
              </div>

              {!ing.available ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-300">
                  <Lock className="w-3 h-3" /> Indisponível
                </span>
              ) : ing.category === "BASE" ? (
                <span
                  className={`text-[11px] font-bold text-center py-1 rounded-lg ${
                    isBaseSelected
                      ? "bg-yellow-400 text-purple-950"
                      : "bg-purple-900/70 text-purple-200"
                  }`}
                >
                  {isBaseSelected ? "Base Selecionada" : "Selecionar"}
                </span>
              ) : (
                <div
                  className="flex items-center justify-between pt-1"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => decrementIngredient(ing.id)}
                    disabled={activeQty === 0}
                    className="w-7 h-7 rounded-lg bg-purple-900/80 disabled:opacity-30 flex items-center justify-center text-white hover:bg-purple-700"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-xs font-extrabold text-white">
                    {activeQty}/{ing.maxQuantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => addOrIncrementIngredient(ing)}
                    className="w-7 h-7 rounded-lg bg-yellow-400 flex items-center justify-center text-purple-950 hover:bg-yellow-300"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  if (!cupSize || !baseIngredient) {
    return (
      <div className="max-w-4xl mx-auto p-8 text-center text-purple-200">
        Nenhum tamanho ou ingrediente cadastrado no momento.
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-yellow-400">
            <Sparkles className="w-4 h-4" />
            Configurador Interativo 3D
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-white">
            Monte seu Açaí em Tempo Real
          </h1>
        </div>

        {/* Barra de Etapas */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {STEPS.map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setStep(st.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap transition ${
                step === st.id
                  ? "bg-yellow-400 text-purple-950 shadow-lg"
                  : "bg-purple-900/70 text-purple-200 hover:bg-purple-800 border border-purple-500/25"
              }`}
            >
              {st.id}. {st.label}
            </button>
          ))}
        </div>
      </div>

      {/* Layout Desktop: Catálogo esquerda | Copo 3D centro | Resumo direita */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Visor 3D (primeiro no mobile, centralizado) */}
        <div className="lg:col-span-5 lg:order-2 space-y-3">
          <div className="h-[370px] sm:h-[470px] relative">
            <AcaiBuilder3D
              cupSize={cupSize}
              baseIngredient={baseIngredient}
              selectedItems={items}
              ingredientsCatalog={ingredients}
              drawingDataUrl={drawingDataUrl}
              cameraPreset={cameraPreset}
              onDropIngredientId={handleDropOnCup}
            />
            <div className="absolute top-3 left-3 px-3 py-1.5 rounded-full bg-purple-950/85 border border-yellow-400/40 text-xs font-extrabold text-yellow-300">
              {cupSize.name} • {formatBRL(totalPriceCents)}
            </div>
          </div>

          {/* Controles de ângulo da câmera */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            {(
              [
                ["default", "45° Padrão"],
                ["front", "Frontal"],
                ["top", "Visão Topo"],
                ["side", "Lateral"],
              ] as const
            ).map(([preset, label]) => (
              <button
                key={preset}
                type="button"
                onClick={() => setCameraPreset(preset)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                  cameraPreset === preset
                    ? "bg-yellow-400 text-purple-950 border-yellow-400"
                    : "bg-purple-950/70 text-purple-200 border-purple-500/30 hover:border-purple-400"
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Painel de Etapas & Ingredientes */}
        <div className="lg:col-span-4 lg:order-1 glass-card rounded-3xl p-5 space-y-5">
          {step === 1 && (
            <div className="space-y-4">
              <h2 className="text-lg font-extrabold text-white">
                Etapa 1 — Escolha o Tamanho do Copo
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
                {cupSizes.map((size) => (
                  <button
                    key={size.id}
                    type="button"
                    onClick={() => setSelectedCupId(size.id)}
                    className={`flex items-center justify-between p-4 rounded-2xl border text-left transition ${
                      cupSize.id === size.id
                        ? "bg-purple-800/75 border-yellow-400 shadow-lg"
                        : "bg-purple-950/60 border-purple-500/25 hover:border-purple-400"
                    }`}
                  >
                    <div>
                      <p className="font-extrabold text-white text-sm">
                        Copo {size.name}
                      </p>
                      <p className="text-xs text-purple-200">
                        Até {size.maxFruits} frutas • {size.maxToppings} complementos •{" "}
                        {size.maxSauces} coberturas
                      </p>
                    </div>
                    <span className="font-black text-yellow-400 text-base">
                      {formatBRL(size.priceCents)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <h2 className="text-lg font-extrabold text-white">
                Etapa 2 — Escolha a Base
              </h2>
              {renderIngredientGrid(bases, "Selecione 1 base principal")}
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <h2 className="text-lg font-extrabold text-white">
                Etapa 3 — Frutas Frescas
              </h2>
              {renderIngredientGrid(
                fruits,
                `${countByCategory.FRUIT}/${cupSize.maxFruits} porções`
              )}
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <h2 className="text-lg font-extrabold text-white">
                Etapa 4 — Complementos
              </h2>
              {renderIngredientGrid(
                toppings,
                `${countByCategory.TOPPING}/${cupSize.maxToppings} porções`
              )}
            </div>
          )}

          {step === 5 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-extrabold text-white">
                  Etapa 5 — Coberturas & Desenho
                </h2>
                <p className="text-xs text-purple-200 mt-1">
                  Adicione caldas escorrendo e personalize o topo com seu desenho!
                </p>
              </div>
              {renderIngredientGrid(
                sauces,
                `${countByCategory.SAUCE}/${cupSize.maxSauces} coberturas`
              )}

              <div className="pt-4 border-t border-purple-500/25 space-y-3">
                <h3 className="text-sm font-extrabold text-yellow-300 flex items-center gap-2">
                  <Paintbrush className="w-4 h-4" />
                  Desenho Personalizado na Cobertura
                </h3>
                <ToppingCanvasDrawer
                  sauces={sauces}
                  selectedSauceId={drawingSauceId}
                  onSelectSauceId={setDrawingSauceId}
                  currentDrawingUrl={drawingDataUrl}
                  onApplyDrawing={(url, sauceId) => {
                    setDrawingDataUrl(url);
                    setDrawingSauceId(sauceId);
                    if (url) notify("Desenho aplicado sobre o açaí 3D!", "success");
                  }}
                />
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-3 border-t border-purple-500/20">
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              disabled={step === 1}
              className="inline-flex items-center gap-1 px-4 py-2.5 rounded-xl bg-purple-900/70 disabled:opacity-40 text-xs font-bold text-white hover:bg-purple-800"
            >
              <ChevronLeft className="w-4 h-4" /> Voltar
            </button>
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(5, s + 1))}
              disabled={step === 5}
              className="inline-flex items-center gap-1 px-4 py-2.5 rounded-xl bg-yellow-400 disabled:opacity-40 text-xs font-extrabold text-purple-950 hover:bg-yellow-300"
            >
              Próxima Etapa <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Resumo da Montagem (Direita no desktop / Expansível no mobile) */}
        <div className="lg:col-span-3 lg:order-3 glass-card rounded-3xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-white">
              Resumo da Montagem
            </h2>
            <button
              type="button"
              onClick={() => setMobileSummaryOpen((v) => !v)}
              className="lg:hidden p-1.5 rounded-lg bg-purple-900 text-yellow-300"
            >
              {mobileSummaryOpen ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>
          </div>

          <div
            className={`space-y-3 ${
              mobileSummaryOpen ? "block" : "hidden lg:block"
            }`}
          >
            <div className="rounded-2xl bg-purple-950/70 p-3.5 border border-purple-500/20 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-purple-300">Tamanho ({cupSize.name})</span>
                <span className="font-bold text-white">
                  {formatBRL(cupSize.priceCents)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-purple-300">
                  Base ({baseIngredient.name})
                </span>
                <span className="font-bold text-white">
                  {baseIngredient.priceCents === 0
                    ? "Incluso"
                    : formatBRL(baseIngredient.priceCents)}
                </span>
              </div>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {items.length === 0 ? (
                <p className="text-xs text-purple-300 text-center py-4">
                  Nenhum adicional escolhido ainda.
                </p>
              ) : (
                items.map((item) => (
                  <div
                    key={item.ingredientId}
                    className="flex items-center justify-between gap-2 bg-purple-950/60 px-3 py-2 rounded-xl border border-purple-500/20 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-white truncate">
                        {item.quantity}x {item.name}
                      </p>
                      <p className="text-[11px] text-yellow-300">
                        {formatBRL(item.unitPriceCents * item.quantity)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeIngredient(item.ingredientId)}
                      title="Remover ingrediente"
                      className="text-purple-300 hover:text-rose-400 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}

              {drawingDataUrl && (
                <div className="flex items-center justify-between gap-2 bg-purple-900/50 px-3 py-2 rounded-xl border border-yellow-400/30 text-xs">
                  <div className="flex items-center gap-2">
                    <img
                      src={drawingDataUrl}
                      alt="Desenho"
                      className="w-8 h-8 rounded-full border border-yellow-400 bg-purple-950"
                    />
                    <span className="font-bold text-yellow-200">
                      Desenho na cobertura
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDrawingDataUrl(null)}
                    className="text-rose-300 hover:text-rose-200"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-purple-500/25 flex items-center justify-between">
              <span className="text-sm font-bold text-purple-200">Total</span>
              <span className="text-2xl font-black text-yellow-400">
                {formatBRL(totalPriceCents)}
              </span>
            </div>

            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={handleAddToCart}
                className="w-full py-3.5 px-4 rounded-2xl bg-yellow-400 hover:bg-yellow-300 text-purple-950 font-black text-sm flex items-center justify-center gap-2 shadow-xl transition"
              >
                <ShoppingCart className="w-4 h-4" />
                Adicionar ao Carrinho
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleSaveFavoriteBuild}
                  disabled={savingBuild}
                  className="py-2.5 px-3 rounded-xl bg-purple-900/80 hover:bg-purple-800 text-purple-100 text-xs font-bold flex items-center justify-center gap-1.5 border border-purple-500/30"
                >
                  <Bookmark className="w-3.5 h-3.5 text-yellow-400" />
                  {savingBuild ? "Salvando..." : "Salvar"}
                </button>
                <button
                  type="button"
                  onClick={clearBuild}
                  className="py-2.5 px-3 rounded-xl bg-purple-950/80 hover:bg-rose-950/60 text-purple-200 hover:text-rose-200 text-xs font-bold flex items-center justify-center gap-1.5 border border-purple-500/25"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Limpar
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
