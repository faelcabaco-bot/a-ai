"use client";

import React, { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Environment, OrbitControls } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import type {
  CupSizeDTO,
  CustomBuildItemEntry,
  IngredientDTO,
} from "@/types/store";
import {
  AcaiBaseLayerMesh,
  AnimatedDropGroup,
  DrawingSurfaceDecal,
  IngredientPiece3D,
  PlasticCupMesh,
  SauceDrizzleMesh,
  detectWebGLAvailable,
} from "./CupGeometry3D";
import { WebGLFallbackCup } from "./WebGLFallbackCup";

interface AcaiBuilder3DProps {
  cupSize: CupSizeDTO;
  baseIngredient: IngredientDTO;
  selectedItems: CustomBuildItemEntry[];
  ingredientsCatalog: IngredientDTO[];
  drawingDataUrl: string | null;
  cameraPreset: "default" | "front" | "top" | "side";
  onDropIngredientId?: (ingredientId: string) => void;
}

function deterministicSpot(
  index: number,
  total: number,
  radius: number,
  yBase: number
): [number, number, number] {
  const angle = index * 2.3999632; // ângulo áureo para distribuição natural
  const distFactor = Math.sqrt((index + 0.6) / Math.max(1, total)) * 0.76;
  const r = radius * distFactor;
  return [
    Math.cos(angle) * r,
    yBase + (index % 3) * 0.032,
    Math.sin(angle) * r,
  ];
}

function InteractiveCupScene({
  cupSize,
  baseIngredient,
  selectedItems,
  ingredientsCatalog,
  drawingDataUrl,
  cameraPreset,
}: Omit<AcaiBuilder3DProps, "onDropIngredientId">) {
  const controlsRef = useRef<OrbitControlsImpl>(null);

  const ingredientById = useMemo(() => {
    const map = new Map<string, IngredientDTO>();
    for (const ing of ingredientsCatalog) map.set(ing.id, ing);
    return map;
  }, [ingredientsCatalog]);

  const height = cupSize.cupHeight || 1.92;
  const radiusTop = cupSize.cupRadiusTop || 0.76;
  const radiusBottom = cupSize.cupRadiusBottom || 0.52;
  const topY = -height / 2 + 0.04 + height * 0.86;

  // Expande quantidades em peças visuais dentro do copo
  const fruitAndToppingPieces = useMemo(() => {
    const list: Array<{
      key: string;
      ing: IngredientDTO;
      layerOffset: number;
    }> = [];

    for (const entry of selectedItems) {
      if (entry.category === "SAUCE") continue;
      const ing = ingredientById.get(entry.ingredientId);
      if (!ing) continue;
      const piecesPerUnit = entry.category === "FRUIT" ? 3 : 4;
      const count = entry.quantity * piecesPerUnit;
      for (let i = 0; i < count; i++) {
        list.push({
          key: `${entry.ingredientId}-${i}`,
          ing,
          layerOffset: entry.category === "TOPPING" ? 0.09 : 0.02,
        });
      }
    }
    return list;
  }, [selectedItems, ingredientById]);

  const sauces = useMemo(() => {
    return selectedItems
      .filter((e) => e.category === "SAUCE")
      .map((e) => ({
        entry: e,
        ing: ingredientById.get(e.ingredientId),
      }))
      .filter((s) => Boolean(s.ing));
  }, [selectedItems, ingredientById]);

  useFrame(({ camera }) => {
    if (!controlsRef.current) return;
    if (cameraPreset === "top") {
      camera.position.lerp(
        { x: 0, y: 3.7, z: 0.4 } as unknown as Parameters<typeof camera.position.lerp>[0],
        0.08
      );
    } else if (cameraPreset === "front") {
      camera.position.lerp(
        { x: 0, y: 0.45, z: 3.85 } as unknown as Parameters<typeof camera.position.lerp>[0],
        0.08
      );
    } else if (cameraPreset === "side") {
      camera.position.lerp(
        { x: 3.1, y: 1.45, z: 2.3 } as unknown as Parameters<typeof camera.position.lerp>[0],
        0.08
      );
    }
  });

  return (
    <>
      <group position={[0, -0.15, 0]}>
        <AcaiBaseLayerMesh
          height={height}
          radiusTop={radiusTop}
          radiusBottom={radiusBottom}
          fillRatio={1}
          colorHex={baseIngredient.colorHex}
          accentColorHex={baseIngredient.accentColorHex}
        />

        {fruitAndToppingPieces.map((piece, idx) => {
          const spot = deterministicSpot(
            idx,
            fruitAndToppingPieces.length,
            radiusTop * 0.78,
            topY + piece.layerOffset
          );
          return (
            <AnimatedDropGroup
              key={piece.key}
              targetPosition={spot}
              targetRotation={[
                (idx % 4) * 0.2,
                idx * 0.7,
                (idx % 3) * 0.15,
              ]}
              delay={(idx % 4) * 0.05}
            >
              <IngredientPiece3D
                modelType={piece.ing.modelType}
                colorHex={piece.ing.colorHex}
                accentColorHex={piece.ing.accentColorHex}
              />
            </AnimatedDropGroup>
          );
        })}

        {sauces.map((s, idx) => (
          <SauceDrizzleMesh
            key={s.entry.ingredientId}
            topY={topY + idx * 0.03}
            topRadius={radiusTop * (0.9 - idx * 0.05)}
            colorHex={s.ing!.colorHex}
            modelType={s.ing!.modelType}
            progress={1}
          />
        ))}

        <DrawingSurfaceDecal
          drawingDataUrl={drawingDataUrl}
          topY={topY}
          topRadius={radiusTop}
        />

        <PlasticCupMesh
          height={height}
          radiusTop={radiusTop}
          radiusBottom={radiusBottom}
        />
      </group>

      <ContactShadows
        position={[0, -height / 2 - 0.22, 0]}
        opacity={0.48}
        scale={5.5}
        blur={2}
      />
      <Environment preset="studio" />
      <OrbitControls
        ref={controlsRef}
        enablePan={false}
        minDistance={2.4}
        maxDistance={5.8}
        minPolarAngle={0.2}
        maxPolarAngle={Math.PI * 0.56}
      />
    </>
  );
}

/**
 * SISTEMA B — Configurador Interativo 3D independente.
 */
export function AcaiBuilder3D(props: AcaiBuilder3DProps) {
  const [webglReady, setWebglReady] = React.useState(true);
  const [isDragOver, setIsDragOver] = React.useState(false);

  React.useEffect(() => {
    setWebglReady(detectWebGLAvailable());
  }, []);

  if (!webglReady) {
    return (
      <WebGLFallbackCup
        cupSizeName={props.cupSize.name}
        baseName={props.baseIngredient.name}
        baseColor={props.baseIngredient.colorHex}
        items={props.selectedItems}
        drawingDataUrl={props.drawingDataUrl}
      />
    );
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragOver(false);
        const ingredientId = e.dataTransfer.getData("text/ingredient-id");
        if (ingredientId && props.onDropIngredientId) {
          props.onDropIngredientId(ingredientId);
        }
      }}
      className={`relative w-full h-full min-h-[360px] rounded-3xl overflow-hidden transition border-2 ${
        isDragOver
          ? "border-yellow-400 bg-purple-900/50 shadow-[0_0_35px_rgba(250,204,21,0.35)]"
          : "border-purple-500/30 bg-gradient-to-b from-[#2A0E4F] via-[#1C0836] to-[#120522]"
      }`}
    >
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0, 1.15, 3.85], fov: 37 }}
      >
        <ambientLight intensity={0.8} />
        <directionalLight position={[4, 7, 4]} intensity={1.55} castShadow />
        <pointLight position={[-3, 2, -2]} intensity={0.85} color="#FACC15" />
        <pointLight position={[3, -1, 3]} intensity={0.65} color="#C084FC" />
        <InteractiveCupScene
          cupSize={props.cupSize}
          baseIngredient={props.baseIngredient}
          selectedItems={props.selectedItems}
          ingredientsCatalog={props.ingredientsCatalog}
          drawingDataUrl={props.drawingDataUrl}
          cameraPreset={props.cameraPreset}
        />
      </Canvas>

      {isDragOver && (
        <div className="absolute inset-0 flex items-center justify-center bg-purple-950/55 pointer-events-none">
          <div className="px-5 py-3 rounded-2xl bg-yellow-400 text-purple-950 font-black text-sm shadow-2xl">
            Solte aqui para adicionar ao copo 3D!
          </div>
        </div>
      )}
    </div>
  );
}
