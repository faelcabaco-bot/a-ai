"use client";

import React, { useEffect, useRef, useState } from "react";
import { Undo2, Trash2, Sparkles, Heart, Check } from "lucide-react";
import type { IngredientDTO } from "@/types/store";

interface ToppingCanvasDrawerProps {
  sauces: IngredientDTO[];
  selectedSauceId: string;
  onSelectSauceId: (id: string) => void;
  onApplyDrawing: (dataUrl: string | null, sauceId: string) => void;
  currentDrawingUrl: string | null;
}

export function ToppingCanvasDrawer({
  sauces,
  selectedSauceId,
  onSelectSauceId,
  onApplyDrawing,
  currentDrawingUrl,
}: ToppingCanvasDrawerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const [brushSize, setBrushSize] = useState(10);
  const [customText, setCustomText] = useState("");

  const activeSauce =
    sauces.find((s) => s.id === selectedSauceId) ?? sauces[0] ?? null;
  const strokeColor = activeSauce?.colorHex || "#3E1F0D";

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (currentDrawingUrl) {
      const img = new Image();
      img.onload = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      };
      img.src = currentDrawingUrl;
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }, [currentDrawingUrl]);

  const pushHistory = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setHistory((prev) => [...prev.slice(-15), canvas.toDataURL("image/png")]);
  };

  const getPoint = (
    e: React.PointerEvent<HTMLCanvasElement>
  ): { x: number; y: number } => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    pushHistory();
    const { x, y } = getPoint(e);
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = brushSize;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { x, y } = getPoint(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const handlePointerUp = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
  };

  const handleUndo = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (history.length === 0) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    const last = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    const img = new Image();
    img.onload = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
    };
    img.src = last;
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    pushHistory();
    const ctx = canvas.getContext("2d");
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
    onApplyDrawing(null, selectedSauceId);
  };

  const drawHeartPreset = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    pushHistory();
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = brushSize;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    const cx = canvas.width / 2;
    const cy = canvas.height / 2 + 10;
    for (let t = 0; t <= Math.PI * 2 + 0.1; t += 0.1) {
      const x = cx + 6 * Math.pow(Math.sin(t), 3) * 11;
      const y =
        cy -
        (5 * Math.cos(t) -
          2 * Math.cos(2 * t) -
          Math.cos(3 * t) -
          0.5 * Math.cos(4 * t)) *
          10;
      if (t === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  };

  const drawSpiralPreset = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    pushHistory();
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = brushSize;
    ctx.lineCap = "round";
    ctx.beginPath();
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    for (let a = 0; a < Math.PI * 6; a += 0.12) {
      const r = 6 + a * 5.2;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (a === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  };

  const stampNameText = () => {
    if (!customText.trim()) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    pushHistory();
    ctx.fillStyle = strokeColor;
    ctx.font = "bold 40px cursive, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(customText.trim().slice(0, 12), canvas.width / 2, canvas.height / 2);
  };

  const applyToCup = () => {
    const canvas = canvasRef.current;
    if (!canvas || !activeSauce) return;
    onApplyDrawing(canvas.toDataURL("image/png"), activeSauce.id);
  };

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-xs font-bold text-purple-200 mb-2">
          1. Escolha a cobertura para desenhar
        </label>
        <div className="flex flex-wrap gap-2">
          {sauces.map((sauce) => (
            <button
              key={sauce.id}
              type="button"
              onClick={() => onSelectSauceId(sauce.id)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                activeSauce?.id === sauce.id
                  ? "border-yellow-400 bg-yellow-400/20 text-yellow-200"
                  : "border-purple-500/30 bg-purple-950/60 text-purple-200 hover:border-purple-400"
              }`}
            >
              <span
                className="w-3.5 h-3.5 rounded-full border border-white/40"
                style={{ backgroundColor: sauce.colorHex }}
              />
              {sauce.name}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 items-center">
        <div className="relative w-56 h-56 rounded-full border-4 border-yellow-400/50 bg-[#3B0764] shadow-inner overflow-hidden shrink-0">
          <canvas
            ref={canvasRef}
            width={260}
            height={260}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
            className="w-full h-full touch-none cursor-crosshair"
          />
          <span className="absolute bottom-2 inset-x-0 text-center text-[10px] text-purple-200/70 pointer-events-none">
            Desenhe no topo do açaí
          </span>
        </div>

        <div className="flex-1 w-full space-y-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={drawHeartPreset}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-900/80 hover:bg-purple-800 text-xs font-bold text-pink-200 border border-pink-400/30"
            >
              <Heart className="w-3.5 h-3.5" /> Coração
            </button>
            <button
              type="button"
              onClick={drawSpiralPreset}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-900/80 hover:bg-purple-800 text-xs font-bold text-yellow-200 border border-yellow-400/30"
            >
              <Sparkles className="w-3.5 h-3.5" /> Espiral
            </button>
            <button
              type="button"
              onClick={handleUndo}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-900/80 hover:bg-purple-800 text-xs font-bold text-purple-100 border border-purple-400/30"
            >
              <Undo2 className="w-3.5 h-3.5" /> Desfazer
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-950/70 hover:bg-rose-900 text-xs font-bold text-rose-200 border border-rose-400/30"
            >
              <Trash2 className="w-3.5 h-3.5" /> Limpar
            </button>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={customText}
              onChange={(e) => setCustomText(e.target.value)}
              placeholder="Escrever nome (ex: Ana)"
              maxLength={12}
              className="flex-1 px-3 py-2 rounded-xl bg-purple-950/80 border border-purple-500/30 text-xs text-white placeholder:text-purple-400"
            />
            <button
              type="button"
              onClick={stampNameText}
              className="px-3 py-2 rounded-xl bg-purple-700 hover:bg-purple-600 text-xs font-bold text-white"
            >
              Escrever
            </button>
          </div>

          <div className="flex items-center gap-3 text-xs text-purple-200">
            <span>Espessura:</span>
            <input
              type="range"
              min={4}
              max={18}
              value={brushSize}
              onChange={(e) => setBrushSize(Number(e.target.value))}
              className="flex-1 accent-yellow-400"
            />
          </div>

          <button
            type="button"
            onClick={applyToCup}
            className="w-full py-2.5 px-4 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-purple-950 font-extrabold text-xs flex items-center justify-center gap-2 shadow-lg transition"
          >
            <Check className="w-4 h-4" />
            Aplicar Desenho ao Copo 3D
          </button>
        </div>
      </div>
    </div>
  );
}
