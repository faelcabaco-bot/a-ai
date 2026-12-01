"use client";

import React from "react";
import type { CustomBuildItemEntry } from "@/types/store";

export function WebGLFallbackCup({
  cupSizeName,
  baseName,
  baseColor,
  items,
  drawingDataUrl,
}: {
  cupSizeName: string;
  baseName: string;
  baseColor: string;
  items: CustomBuildItemEntry[];
  drawingDataUrl: string | null;
}) {
  return (
    <div className="w-full h-full min-h-[340px] flex flex-col items-center justify-center p-6 rounded-2xl bg-gradient-to-b from-purple-900/50 to-purple-950/90 border border-purple-500/30">
      <p className="text-xs text-yellow-300 font-semibold mb-3 text-center">
        Visualização interativa adaptada ({cupSizeName})
      </p>
      <div className="relative w-44 h-56 flex items-end justify-center">
        <div
          className="w-36 h-48 rounded-b-3xl rounded-t-lg border-2 border-white/40 overflow-hidden relative shadow-2xl"
          style={{ background: "rgba(255,255,255,0.12)" }}
        >
          <div
            className="absolute bottom-0 inset-x-0 h-4/5 transition-all"
            style={{ backgroundColor: baseColor }}
          />
          {drawingDataUrl && (
            <img
              src={drawingDataUrl}
              alt="Desenho da cobertura"
              className="absolute top-3 left-1/2 -translate-x-1/2 w-16 h-16 rounded-full border border-yellow-400/60"
            />
          )}
          <img
            src="/images/logo-top.png"
            alt="Top Açaíteria"
            className="absolute bottom-4 left-1/2 -translate-x-1/2 w-14 h-14 rounded-full object-cover border border-yellow-300"
          />
        </div>
      </div>
      <p className="text-xs text-purple-200 mt-3 text-center">
        {baseName} • {items.length} ingredientes selecionados
      </p>
    </div>
  );
}
