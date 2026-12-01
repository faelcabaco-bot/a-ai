"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Environment } from "@react-three/drei";
import * as THREE from "three";
import { Sparkles, ArrowRight } from "lucide-react";
import {
  AcaiBaseLayerMesh,
  IngredientPiece3D,
  PlasticCupMesh,
  SauceDrizzleMesh,
  detectWebGLAvailable,
} from "./CupGeometry3D";

const DEMO_STEPS = [
  { threshold: 0.0, title: "1. Copo Transparente", desc: "Copo cristalino com parede resistente e design Top Açaíteria." },
  { threshold: 0.14, title: "2. Açaí Cremoso", desc: "Açaí puro batido na hora preenchendo o copo." },
  { threshold: 0.28, title: "3. Camadas Perfeitas", desc: "Textura aveludada e espiral artesanal no topo." },
  { threshold: 0.42, title: "4. Morangos Frescos", desc: "Morangos selecionados caindo sobre a base." },
  { threshold: 0.56, title: "5. Bananas Fatiadas", desc: "Rodelas doces na medida certa." },
  { threshold: 0.7, title: "6. Granola & Ninho", desc: "Crocância e cremosidade em equilíbrio." },
  { threshold: 0.84, title: "7. Nutella Escorrendo", desc: "Calda irresistível envolvendo todo o topo." },
  { threshold: 0.94, title: "8. Produto Finalizado", desc: "Agora é sua vez de criar!" },
];

const STRAWBERRY_SPOTS: Array<[number, number, number]> = [
  [-0.28, 0.88, 0.14],
  [0.24, 0.9, -0.18],
  [0.05, 0.92, 0.29],
  [-0.18, 0.9, -0.25],
];

const BANANA_SPOTS: Array<[number, number, number]> = [
  [0.28, 0.94, 0.18],
  [-0.31, 0.95, -0.06],
  [0.02, 0.96, -0.3],
  [-0.08, 0.97, 0.12],
];

const GRANOLA_SPOTS: Array<[number, number, number]> = [
  [0.16, 0.99, 0.08],
  [-0.2, 0.99, 0.2],
  [0.18, 0.99, -0.2],
  [-0.14, 0.99, -0.18],
  [0, 1.02, 0],
];

function ScrollDemoScene({ progress }: { progress: number }) {
  const rootRef = useRef<THREE.Group>(null);

  useFrame(() => {
    if (!rootRef.current) return;
    // Rotação contínua vinculada exclusivamente ao scroll (Sistema A isolado)
    rootRef.current.rotation.y = progress * Math.PI * 2.2 - 0.35;
  });

  const baseFill = Math.min(1, Math.max(0, (progress - 0.1) / 0.25));
  const strawberryProgress = Math.min(1, Math.max(0, (progress - 0.4) / 0.15));
  const bananaProgress = Math.min(1, Math.max(0, (progress - 0.54) / 0.15));
  const granolaProgress = Math.min(1, Math.max(0, (progress - 0.68) / 0.14));
  const nutellaProgress = Math.min(1, Math.max(0, (progress - 0.82) / 0.14));

  const height = 1.92;
  const radiusTop = 0.76;
  const radiusBottom = 0.52;
  const topY = -height / 2 + 0.04 + height * 0.86 * baseFill;

  return (
    <group ref={rootRef} position={[0, -0.15, 0]}>
      <AcaiBaseLayerMesh
        height={height}
        radiusTop={radiusTop}
        radiusBottom={radiusBottom}
        fillRatio={baseFill}
        colorHex="#3B0764"
        accentColorHex="#7E22CE"
      />

      {strawberryProgress > 0 &&
        STRAWBERRY_SPOTS.map((pos, idx) => {
          const dropY = pos[1] + (1 - strawberryProgress) * 1.4;
          return (
            <group
              key={`sd-${idx}`}
              position={[pos[0], dropY, pos[2]]}
              scale={Math.min(1, strawberryProgress * 1.5)}
            >
              <IngredientPiece3D
                modelType="strawberry"
                colorHex="#E11D48"
                accentColorHex="#FDA4AF"
              />
            </group>
          );
        })}

      {bananaProgress > 0 &&
        BANANA_SPOTS.map((pos, idx) => {
          const dropY = pos[1] + (1 - bananaProgress) * 1.4;
          return (
            <group
              key={`bd-${idx}`}
              position={[pos[0], dropY, pos[2]]}
              scale={Math.min(1, bananaProgress * 1.5)}
            >
              <IngredientPiece3D
                modelType="banana-slice"
                colorHex="#FEF08A"
                accentColorHex="#CA8A04"
              />
            </group>
          );
        })}

      {granolaProgress > 0 &&
        GRANOLA_SPOTS.map((pos, idx) => (
          <group
            key={`gd-${idx}`}
            position={[pos[0], pos[1] + (1 - granolaProgress) * 0.8, pos[2]]}
            scale={Math.min(1, granolaProgress * 1.3)}
          >
            <IngredientPiece3D
              modelType={idx % 2 === 0 ? "granola-clusters" : "powder-dust"}
              colorHex={idx % 2 === 0 ? "#B45309" : "#FFFBEB"}
              accentColorHex={idx % 2 === 0 ? "#F59E0B" : "#FEF3C7"}
            />
          </group>
        ))}

      {nutellaProgress > 0 && (
        <SauceDrizzleMesh
          topY={topY}
          topRadius={radiusTop * 0.92}
          colorHex="#3E1F0D"
          modelType="drizzle-thick"
          progress={nutellaProgress}
        />
      )}

      <PlasticCupMesh
        height={height}
        radiusTop={radiusTop}
        radiusBottom={radiusBottom}
      />
    </group>
  );
}

/**
 * SISTEMA A — Demonstração automática sincronizada com o scroll.
 * Totalmente isolada do configurador interativo (Sistema B).
 */
export function ScrollDemoCup3D() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0.05);
  const [webglReady, setWebglReady] = useState(true);

  useEffect(() => {
    setWebglReady(detectWebGLAvailable());
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const totalScrollable = rect.height - window.innerHeight;
      if (totalScrollable <= 0) return;
      const raw = -rect.top / totalScrollable;
      setProgress(Math.min(1, Math.max(0, raw)));
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll);
    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
    };
  }, []);

  let activeStepIndex = 0;
  for (let i = 0; i < DEMO_STEPS.length; i++) {
    if (progress >= DEMO_STEPS[i].threshold) activeStepIndex = i;
  }
  const activeStep = DEMO_STEPS[activeStepIndex];

  return (
    <section
      ref={sectionRef}
      id="demonstracao-3d"
      className="relative min-h-[260vh] bg-gradient-to-b from-[#140624] via-[#21093E] to-[#140624]"
    >
      <div className="sticky top-20 h-[calc(100vh-5rem)] flex items-center">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 space-y-5">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-yellow-400/15 border border-yellow-400/40 text-yellow-300 text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              Experiência 3D ao Rolar a Página
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-white leading-tight">
              Veja seu copo ganhando vida{" "}
              <span className="text-yellow-400">camada por camada</span>
            </h2>

            <div className="glass-card rounded-2xl p-5 space-y-2">
              <div className="flex items-center justify-between text-xs text-purple-300 font-semibold">
                <span>Progresso da Demonstração</span>
                <span className="text-yellow-400 font-bold">
                  {Math.round(progress * 100)}%
                </span>
              </div>
              <div className="h-2 rounded-full bg-purple-950 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-purple-500 via-fuchsia-500 to-yellow-400 transition-all duration-150"
                  style={{ width: `${Math.round(progress * 100)}%` }}
                />
              </div>
              <h3 className="text-xl font-extrabold text-yellow-300 pt-2">
                {activeStep.title}
              </h3>
              <p className="text-sm text-purple-100">{activeStep.desc}</p>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {DEMO_STEPS.map((st, idx) => (
                <button
                  key={st.title}
                  type="button"
                  onClick={() => {
                    const el = sectionRef.current;
                    if (!el) return;
                    const scrollable = el.offsetHeight - window.innerHeight;
                    const targetY =
                      el.offsetTop + st.threshold * scrollable + 10;
                    window.scrollTo({ top: targetY, behavior: "smooth" });
                  }}
                  className={`h-2.5 rounded-full transition ${
                    idx <= activeStepIndex
                      ? "bg-yellow-400"
                      : "bg-purple-800/70 hover:bg-purple-600"
                  }`}
                  title={st.title}
                />
              ))}
            </div>

            {progress >= 0.9 && (
              <div className="rounded-2xl p-5 bg-gradient-to-r from-yellow-400 to-amber-300 text-purple-950 shadow-2xl space-y-3 animate-fade-in">
                <p className="text-lg font-black">Agora é sua vez de criar!</p>
                <p className="text-xs font-semibold opacity-90">
                  Escolha seu copo, arraste ingredientes em 3D e desenhe sua cobertura exclusiva.
                </p>
                <Link
                  href="/montar"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-purple-950 text-yellow-300 font-extrabold text-sm hover:bg-purple-900 transition"
                >
                  Monte seu Açaí
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            )}
          </div>

          <div className="lg:col-span-7 h-[400px] sm:h-[500px] lg:h-[560px] rounded-3xl glass-card overflow-hidden relative">
            {webglReady ? (
              <Canvas
                shadows
                dpr={[1, 1.75]}
                camera={{ position: [0, 0.95, 4.1], fov: 36 }}
              >
                <ambientLight intensity={0.75} />
                <directionalLight
                  position={[4, 6, 4]}
                  intensity={1.5}
                  castShadow
                />
                <pointLight
                  position={[-3, 2, -2]}
                  intensity={0.9}
                  color="#FACC15"
                />
                <pointLight
                  position={[3, -1, 2]}
                  intensity={0.7}
                  color="#C084FC"
                />
                <ScrollDemoScene progress={progress} />
                <ContactShadows
                  position={[0, -1.25, 0]}
                  opacity={0.45}
                  scale={5}
                  blur={2.2}
                />
                <Environment preset="studio" />
              </Canvas>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center space-y-4">
                <img
                  src="/images/products/acai-especial.svg"
                  alt="Demonstração Top Açaíteria"
                  className="w-56 h-44 object-contain"
                />
                <p className="text-yellow-300 font-bold">{activeStep.title}</p>
                <p className="text-sm text-purple-200">{activeStep.desc}</p>
              </div>
            )}
            <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-xs text-purple-200/80 pointer-events-none">
              <span>Role para baixo ou clique nos marcadores</span>
              <span className="px-2.5 py-1 rounded-full bg-purple-950/80 border border-purple-400/20">
                Demonstração Automática 3D
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
