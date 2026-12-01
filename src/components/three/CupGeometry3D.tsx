"use client";

import React, { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";

export function detectWebGLAvailable(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl2") || canvas.getContext("webgl"))
    );
  } catch {
    return false;
  }
}

export interface CupDimensions {
  height: number;
  radiusTop: number;
  radiusBottom: number;
}

function createAcaiMarbleTexture(
  colorHex: string,
  accentColorHex: string
): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;

  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const context = canvas.getContext("2d");
  if (!context) return null;

  const gradient = context.createRadialGradient(170, 150, 25, 260, 260, 380);
  gradient.addColorStop(0, accentColorHex);
  gradient.addColorStop(0.5, colorHex);
  gradient.addColorStop(1, "#26103F");
  context.fillStyle = gradient;
  context.fillRect(0, 0, canvas.width, canvas.height);

  for (let i = 0; i < 24; i++) {
    const x = (i * 137) % canvas.width;
    const y = (i * 89) % canvas.height;
    context.beginPath();
    context.moveTo(x - 100, y - 45);
    context.bezierCurveTo(
      x - 30,
      y + 80,
      x + 70,
      y - 95,
      x + 145,
      y + 30
    );
    context.strokeStyle = i % 3 === 0 ? "#FFFFFF" : accentColorHex;
    context.globalAlpha = i % 3 === 0 ? 0.1 : 0.2;
    context.lineWidth = 3 + (i % 5) * 2;
    context.stroke();
  }
  context.globalAlpha = 1;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Copo plástico transparente realista com borda arredondada, espessura e logotipo oficial Top Açaíteria.
 */
export function PlasticCupMesh({
  height = 1.9,
  radiusTop = 0.76,
  radiusBottom = 0.52,
}: CupDimensions) {
  const logoTexture = useMemo(() => {
    if (typeof window === "undefined") return null;
    const loader = new THREE.TextureLoader();
    const tex = loader.load("/images/logo-top.png");
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);

  const stickerRadius = (radiusTop + radiusBottom) * 0.505;

  return (
    <group>
      {/* Parede externa transparente com material físico */}
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[radiusTop, radiusBottom, height, 48, 1, true]} />
        <meshPhysicalMaterial
          color="#f8f5ff"
          transparent
          opacity={0.34}
          roughness={0.07}
          metalness={0.02}
          transmission={0.78}
          thickness={0.18}
          ior={1.49}
          clearcoat={1}
          clearcoatRoughness={0.06}
          reflectivity={0.9}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* Base do copo */}
      <mesh position={[0, -height / 2 + 0.02, 0]} receiveShadow>
        <cylinderGeometry args={[radiusBottom * 0.99, radiusBottom * 0.95, 0.05, 40]} />
        <meshPhysicalMaterial
          color="#efe7ff"
          transparent
          opacity={0.5}
          roughness={0.12}
          clearcoat={1}
        />
      </mesh>

      {/* Borda superior arredondada do copo */}
      <mesh position={[0, height / 2, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radiusTop, 0.03, 18, 48]} />
        <meshPhysicalMaterial
          color="#ffffff"
          transparent
          opacity={0.62}
          roughness={0.08}
          clearcoat={1}
        />
      </mesh>

      {/* Anel inferior */}
      <mesh position={[0, -height / 2 + 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radiusBottom * 0.96, 0.022, 14, 42]} />
        <meshPhysicalMaterial
          color="#f3e8ff"
          transparent
          opacity={0.52}
          roughness={0.1}
        />
      </mesh>

      {/* Adesivo curvo com a marca Top Açaíteria */}
      {logoTexture && (
        <mesh position={[0, -height * 0.04, 0]} rotation={[0, -Math.PI * 0.25, 0]}>
          <cylinderGeometry
            args={[
              stickerRadius * 1.03,
              stickerRadius * 0.95,
              height * 0.42,
              32,
              1,
              true,
              0,
              Math.PI * 0.5,
            ]}
          />
          <meshStandardMaterial
            map={logoTexture}
            transparent
            opacity={0.95}
            roughness={0.25}
            metalness={0.05}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}
    </group>
  );
}

/**
 * Camada cremosa de base (Açaí, Cupuaçu, Ninho) com preenchimento animado e topo em espiral.
 */
export function AcaiBaseLayerMesh({
  height,
  radiusTop,
  radiusBottom,
  fillRatio,
  colorHex,
  accentColorHex,
}: CupDimensions & {
  fillRatio: number;
  colorHex: string;
  accentColorHex: string;
}) {
  const clampedFill = Math.max(0.001, Math.min(1, fillRatio));
  const fillHeight = height * 0.86 * clampedFill;
  const currentTopRadius =
    radiusBottom + (radiusTop - radiusBottom) * (fillHeight / height);
  const bottomY = -height / 2 + 0.04;
  const centerY = bottomY + fillHeight / 2;
  const topY = bottomY + fillHeight;
  const surfaceRadius = currentTopRadius * 0.9;
  const surfaceTexture = useMemo(
    () => createAcaiMarbleTexture(colorHex, accentColorHex),
    [colorHex, accentColorHex]
  );
  const swirlCurve = useMemo(() => {
    const points: THREE.Vector3[] = [];
    for (let i = 0; i <= 56; i++) {
      const progress = i / 56;
      const radiusFactor = 0.05 + progress * 0.84;
      const angle = progress * Math.PI * 4.5;
      const domeY =
        topY +
        0.035 +
        0.13 * Math.sqrt(1 - radiusFactor * radiusFactor) +
        0.01;
      points.push(
        new THREE.Vector3(
          Math.cos(angle) * surfaceRadius * radiusFactor,
          domeY,
          Math.sin(angle) * surfaceRadius * radiusFactor
        )
      );
    }
    return new THREE.CatmullRomCurve3(points);
  }, [surfaceRadius, topY]);

  useEffect(() => () => surfaceTexture?.dispose(), [surfaceTexture]);

  return (
    <group visible={fillRatio > 0.01}>
      {/* Corpo da base dentro do copo */}
      <mesh position={[0, centerY, 0]} castShadow receiveShadow>
        <cylinderGeometry
          args={[
            currentTopRadius * 0.94,
            radiusBottom * 0.93,
            fillHeight,
            40,
          ]}
        />
        <meshPhysicalMaterial
          map={surfaceTexture ?? undefined}
          bumpMap={surfaceTexture ?? undefined}
          bumpScale={0.018}
          color={surfaceTexture ? "#FFFFFF" : colorHex}
          roughness={0.3}
          metalness={0.01}
          clearcoat={0.22}
        />
      </mesh>

      {/* Anel intermediário de textura cremosa */}
      {clampedFill > 0.45 && (
        <mesh position={[0, bottomY + fillHeight * 0.52, 0]}>
          <cylinderGeometry
            args={[
              (radiusBottom + (currentTopRadius - radiusBottom) * 0.55) * 0.945,
              (radiusBottom + (currentTopRadius - radiusBottom) * 0.45) * 0.945,
              fillHeight * 0.14,
              36,
            ]}
          />
          <meshStandardMaterial color={accentColorHex} roughness={0.48} />
        </mesh>
      )}

      {/* Superfície superior cremosa + swirl */}
      <mesh position={[0, topY, 0]} receiveShadow>
        <cylinderGeometry args={[surfaceRadius * 0.98, surfaceRadius, 0.06, 40]} />
        <meshPhysicalMaterial color={colorHex} roughness={0.3} clearcoat={0.2} />
      </mesh>
      <mesh
        position={[0, topY + 0.035, 0]}
        scale={[surfaceRadius, 0.13, surfaceRadius]}
      >
        <sphereGeometry args={[1, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshPhysicalMaterial color={colorHex} roughness={0.28} clearcoat={0.24} />
      </mesh>
      <mesh>
        <tubeGeometry args={[swirlCurve, 72, 0.022, 8, false]} />
        <meshStandardMaterial color={accentColorHex} roughness={0.3} />
      </mesh>
    </group>
  );
}

/**
 * Wrapper reutilizável de animação de queda com quique suave para qualquer ingrediente.
 */
export function AnimatedDropGroup({
  targetPosition,
  targetRotation = [0, 0, 0],
  delay = 0,
  children,
}: {
  targetPosition: [number, number, number];
  targetRotation?: [number, number, number];
  delay?: number;
  children: React.ReactNode;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const progressRef = useRef(-delay);
  const previousTargetRef = useRef<[number, number, number] | null>(null);

  useLayoutEffect(() => {
    const previous = previousTargetRef.current;
    if (
      previous &&
      previous[0] === targetPosition[0] &&
      previous[1] === targetPosition[1] &&
      previous[2] === targetPosition[2]
    ) {
      return;
    }

    previousTargetRef.current = [...targetPosition];
    progressRef.current = -delay;
    groupRef.current?.position.set(
      targetPosition[0],
      targetPosition[1] + 1.45,
      targetPosition[2]
    );
  }, [targetPosition[0], targetPosition[1], targetPosition[2], delay]);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    if (progressRef.current < 1) {
      progressRef.current = Math.min(1, progressRef.current + delta * 2.2);
      const t = Math.max(0, progressRef.current);
      // Ease out bounce approximation
      const inv = 1 - t;
      const bounce =
        t < 0.75
          ? 1 - Math.pow(1 - t / 0.75, 2.2)
          : 1 - Math.abs(Math.sin((t - 0.75) * Math.PI * 4)) * 0.09 * inv;
      const startY = targetPosition[1] + 1.45;
      groupRef.current.position.set(
        targetPosition[0],
        startY + (targetPosition[1] - startY) * bounce,
        targetPosition[2]
      );
      const s = Math.min(1, t * 2.5);
      groupRef.current.scale.setScalar(0.35 + 0.65 * s);
    }
  });

  return (
    <group
      ref={groupRef}
      rotation={targetRotation}
    >
      {children}
    </group>
  );
}

/**
 * Geometrias reutilizáveis de frutas e complementos.
 */
export function IngredientPiece3D({
  modelType,
  colorHex,
  accentColorHex,
}: {
  modelType: string;
  colorHex: string;
  accentColorHex: string;
}) {
  switch (modelType) {
    case "strawberry":
      return (
        <group scale={0.95}>
          <mesh castShadow>
            <coneGeometry args={[0.11, 0.2, 16]} />
            <meshStandardMaterial color={colorHex} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.08, 0]}>
            <sphereGeometry args={[0.105, 16, 12]} />
            <meshStandardMaterial color={colorHex} roughness={0.35} />
          </mesh>
          {/* Folhinha verde */}
          <mesh position={[0, 0.16, 0]} rotation={[0.1, 0.4, 0]}>
            <cylinderGeometry args={[0.085, 0.02, 0.04, 6]} />
            <meshStandardMaterial color="#16A34A" roughness={0.5} />
          </mesh>
        </group>
      );

    case "banana-slice":
      return (
        <group>
          <mesh castShadow>
            <cylinderGeometry args={[0.125, 0.125, 0.055, 20]} />
            <meshStandardMaterial color={colorHex} roughness={0.42} />
          </mesh>
          <mesh position={[0, 0.029, 0]}>
            <cylinderGeometry args={[0.05, 0.05, 0.008, 12]} />
            <meshStandardMaterial color={accentColorHex} roughness={0.55} />
          </mesh>
        </group>
      );

    case "kiwi-slice":
      return (
        <group>
          <mesh castShadow>
            <cylinderGeometry args={[0.135, 0.135, 0.045, 22]} />
            <meshStandardMaterial color={colorHex} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.024, 0]}>
            <cylinderGeometry args={[0.055, 0.055, 0.008, 14]} />
            <meshStandardMaterial color={accentColorHex} roughness={0.4} />
          </mesh>
          {Array.from({ length: 10 }, (_, index) => {
            const angle = (index / 10) * Math.PI * 2;
            return (
              <mesh
                key={index}
                position={[
                  Math.cos(angle) * 0.078,
                  0.034,
                  Math.sin(angle) * 0.078,
                ]}
                scale={[1, 0.35, 1]}
              >
                <sphereGeometry args={[0.01, 8, 6]} />
                <meshStandardMaterial color="#26321D" roughness={0.52} />
              </mesh>
            );
          })}
        </group>
      );

    case "grape":
      return (
        <mesh castShadow>
          <sphereGeometry args={[0.09, 16, 14]} />
          <meshPhysicalMaterial
            color={colorHex}
            roughness={0.18}
            clearcoat={0.8}
          />
        </mesh>
      );

    case "mango-cube":
      return (
        <mesh castShadow rotation={[0.3, 0.5, 0.2]}>
          <boxGeometry args={[0.14, 0.12, 0.14]} />
          <meshStandardMaterial color={colorHex} roughness={0.32} />
        </mesh>
      );

    case "granola-clusters":
    case "crumbles":
    case "peanuts":
      return (
        <group>
          <mesh position={[0, 0, 0]} rotation={[0.4, 0.2, 0.1]} castShadow>
            <dodecahedronGeometry args={[0.052, 0]} />
            <meshStandardMaterial color={colorHex} roughness={0.78} />
          </mesh>
          <mesh position={[0.07, 0.015, 0.04]} rotation={[0.1, 0.8, 0.3]}>
            <dodecahedronGeometry args={[0.038, 0]} />
            <meshStandardMaterial color={accentColorHex} roughness={0.72} />
          </mesh>
          <mesh position={[-0.06, 0.01, -0.04]} rotation={[0.8, 0.1, 0.2]}>
            <boxGeometry args={[0.055, 0.03, 0.04]} />
            <meshStandardMaterial color={colorHex} roughness={0.82} />
          </mesh>
        </group>
      );

    case "powder-dust":
      return (
        <group>
          <mesh position={[0, 0, 0]}>
            <sphereGeometry args={[0.075, 12, 10]} />
            <meshStandardMaterial color={colorHex} roughness={0.95} />
          </mesh>
          <mesh position={[0.07, -0.01, 0.03]}>
            <sphereGeometry args={[0.055, 10, 8]} />
            <meshStandardMaterial color={accentColorHex} roughness={0.95} />
          </mesh>
        </group>
      );

    case "confetti":
      return (
        <group>
          <mesh position={[0, 0, 0]}>
            <cylinderGeometry args={[0.055, 0.055, 0.025, 14]} />
            <meshPhysicalMaterial color="#EC4899" roughness={0.18} clearcoat={0.9} />
          </mesh>
          <mesh position={[0.07, 0.01, 0.04]}>
            <cylinderGeometry args={[0.05, 0.05, 0.025, 14]} />
            <meshPhysicalMaterial color="#38BDF8" roughness={0.18} clearcoat={0.9} />
          </mesh>
          <mesh position={[-0.06, 0.01, -0.03]}>
            <cylinderGeometry args={[0.05, 0.05, 0.025, 14]} />
            <meshPhysicalMaterial color="#FACC15" roughness={0.18} clearcoat={0.9} />
          </mesh>
        </group>
      );

    case "sprinkles":
      return (
        <group>
          <mesh position={[0, 0, 0]} rotation={[0.5, 0.2, 0.7]}>
            <capsuleGeometry args={[0.018, 0.065, 6, 8]} />
            <meshStandardMaterial color={colorHex} roughness={0.35} />
          </mesh>
          <mesh position={[0.06, 0.01, 0.03]} rotation={[0.2, 0.8, 0.3]}>
            <capsuleGeometry args={[0.018, 0.06, 6, 8]} />
            <meshStandardMaterial color={accentColorHex} roughness={0.35} />
          </mesh>
        </group>
      );

    default:
      return (
        <mesh castShadow>
          <sphereGeometry args={[0.07, 12, 12]} />
          <meshStandardMaterial color={colorHex} roughness={0.4} />
        </mesh>
      );
  }
}

/**
 * Caldas e coberturas escorrendo sobre o topo e pelas laterais internas do copo.
 */
export function SauceDrizzleMesh({
  topY,
  topRadius,
  colorHex,
  modelType,
  progress = 1,
}: {
  topY: number;
  topRadius: number;
  colorHex: string;
  modelType: string;
  progress?: number;
}) {
  const scale = Math.max(0.01, Math.min(1, progress));
  const dripAngles = [0, 1.1, 2.2, 3.4, 4.7, 5.5];

  return (
    <group visible={progress > 0.02}>
      {/* Espiral de calda no topo */}
      <mesh
        position={[0, topY + 0.16, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        scale={[scale, scale, 1]}
      >
        <torusGeometry args={[topRadius * 0.56, 0.042, 14, 40]} />
        <meshPhysicalMaterial
          color={colorHex}
          roughness={0.16}
          clearcoat={0.9}
          clearcoatRoughness={0.12}
        />
      </mesh>
      {modelType !== "drizzle-spread" && (
        <mesh
          position={[0, topY + 0.18, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[scale, scale, 1]}
        >
          <torusGeometry args={[topRadius * 0.3, 0.034, 12, 30]} />
          <meshPhysicalMaterial color={colorHex} roughness={0.15} clearcoat={0.9} />
        </mesh>
      )}
      {/* Gotas escorrendo pela borda */}
      {dripAngles.map((ang, idx) => {
        const dripLen = (0.18 + (idx % 3) * 0.12) * scale;
        const r = topRadius * 0.89;
        return (
          <mesh
            key={ang}
            position={[
              Math.cos(ang) * r,
              topY + 0.04 - dripLen / 2,
              Math.sin(ang) * r,
            ]}
          >
            <capsuleGeometry args={[0.028, dripLen, 8, 12]} />
            <meshPhysicalMaterial color={colorHex} roughness={0.14} clearcoat={0.9} />
          </mesh>
        );
      })}
    </group>
  );
}

/**
 * Decal de desenho personalizado (corações, espirais, nomes) aplicado sobre a superfície do açaí.
 */
export function DrawingSurfaceDecal({
  drawingDataUrl,
  topY,
  topRadius,
}: {
  drawingDataUrl: string | null;
  topY: number;
  topRadius: number;
}) {
  const textureRef = useRef<THREE.Texture | null>(null);
  const [texture, setTexture] = React.useState<THREE.Texture | null>(null);

  useEffect(() => {
    if (!drawingDataUrl) {
      setTexture(null);
      return;
    }
    const img = new Image();
    img.onload = () => {
      const tex = new THREE.Texture(img);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      textureRef.current?.dispose();
      textureRef.current = tex;
      setTexture(tex);
    };
    img.src = drawingDataUrl;

    return () => {
      textureRef.current?.dispose();
    };
  }, [drawingDataUrl]);

  if (!texture) return null;

  return (
    <mesh position={[0, topY + 0.155, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[topRadius * 0.78, 40]} />
      <meshStandardMaterial
        map={texture}
        transparent
        alphaTest={0.05}
        roughness={0.2}
      />
    </mesh>
  );
}
