"use client";

import { Suspense, useEffect, useMemo } from "react";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";
import {
  CROWN_TOP_Y,
  REAR_PHI,
  STRAP_LIFT,
  STRAP_THETA0,
  STRAP_THETA1,
  STRAP_THETA_MID,
  createCrownPanelGeometry,
  createFabricTexture,
  createStrapGeometry,
  createSweatbandGeometry,
  createVisorGeometry,
  crownFrame,
  hemStitchCurve,
  notchCurve,
  seamPhi,
  seamPoints,
  strapEdgeCurve,
  visorEdgeCurve,
  visorStitchCurve,
} from "./geometry";
import { AssetBoundary, Emblem, FounderText, RearText, SideMonogram } from "./emblem";

// ---- Palette ----------------------------------------------------------------
// The fabric albedo lives in the twill texture; these tints only add small
// panel-to-panel variation so the six panels read as separate pieces of cloth.
const PANEL_TINTS = ["#ffffff", "#f3f3f3", "#fbfbfb", "#f6f6f6", "#fdfdfd", "#f1f1f1"];
const FABRIC_SOLID = "#171717"; // untextured black parts (button, binding…)
const STITCH = "#5b4a2e"; // bronze top-stitching, as seen in the product photos
const GOLD = "#c49a4b";
const GOLD_DARK = "#87602b";

function ThreadMaterial({ color = STITCH }: { color?: string }) {
  return <meshStandardMaterial color={color} roughness={0.55} metalness={0.25} />;
}

// ---- Crown: six independent panels + inner sweatband -----------------------------
function Crown({ texture }: { texture: THREE.Texture }) {
  const panels = useMemo(() => Array.from({ length: 6 }, (_, k) => createCrownPanelGeometry(k)), []);
  const band = useMemo(() => createSweatbandGeometry(), []);
  useEffect(
    () => () => {
      panels.forEach((g) => g.dispose());
      band.dispose();
    },
    [panels, band],
  );

  return (
    <group>
      {panels.map((geo, i) => (
        <mesh key={i} geometry={geo} castShadow receiveShadow>
          <meshStandardMaterial
            color={PANEL_TINTS[i]}
            metalness={0}
            roughness={0.88}
            map={texture}
            bumpMap={texture}
            bumpScale={0.03}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
      <mesh geometry={band}>
        <meshStandardMaterial color="#0a0a0a" roughness={1} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

// ---- Seams: two top-stitch lines per seam + hem + rear-opening binding ----------
function Seams() {
  const lines = useMemo(() => {
    const list: THREE.CatmullRomCurve3[] = [];
    for (let k = 0; k < 6; k++) {
      for (const off of [-0.016, 0.016]) {
        list.push(new THREE.CatmullRomCurve3(seamPoints(seamPhi(k), off, 0.0015)));
      }
    }
    return list;
  }, []);
  const hem = useMemo(() => hemStitchCurve(0.05), []);
  const notchEdge = useMemo(() => notchCurve(0, 0.001), []);
  const notchStitch = useMemo(() => notchCurve(0.035, 0.0015), []);

  return (
    <group>
      {lines.map((curve, i) => (
        <mesh key={i}>
          <tubeGeometry args={[curve, 64, 0.0025, 5, false]} />
          <ThreadMaterial />
        </mesh>
      ))}
      <mesh>
        <tubeGeometry args={[hem, 360, 0.0022, 5, true]} />
        <ThreadMaterial />
      </mesh>
      <mesh>
        <tubeGeometry args={[notchEdge, 72, 0.007, 8, false]} />
        <meshStandardMaterial color={FABRIC_SOLID} roughness={0.9} />
      </mesh>
      <mesh>
        <tubeGeometry args={[notchStitch, 72, 0.002, 5, false]} />
        <ThreadMaterial />
      </mesh>
    </group>
  );
}

// ---- Top button -----------------------------------------------------------------
function TopButton() {
  return (
    <mesh position={[0, CROWN_TOP_Y + 0.012, 0]} scale={[1, 0.72, 1]} castShadow>
      <sphereGeometry args={[0.065, 28, 18]} />
      <meshStandardMaterial color={FABRIC_SOLID} roughness={0.92} />
    </mesh>
  );
}

// ---- Eyelets (on the four non-front panels, like a real 6-panel cap) ------------------
function Eyelets() {
  const frames = useMemo(
    () => [Math.PI / 3, (2 * Math.PI) / 3, Math.PI, 0].map((phi) => crownFrame(phi, 0.62, 0.002)),
    [],
  );
  return (
    <group>
      {frames.map((f, i) => (
        <group key={i} position={f.position} quaternion={f.quaternion}>
          <mesh>
            <torusGeometry args={[0.026, 0.0045, 8, 24]} />
            <meshStandardMaterial color="#3a2f1c" roughness={0.55} metalness={0.35} />
          </mesh>
          <mesh position={[0, 0, -0.0015]}>
            <circleGeometry args={[0.022, 24]} />
            <meshStandardMaterial color="#000000" roughness={1} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// ---- Visor: thick, curved, rounded edge, thin gold piping, top-stitching ----------------
function Visor({ texture }: { texture: THREE.Texture }) {
  const geometry = useMemo(() => createVisorGeometry(), []);
  const edge = useMemo(() => visorEdgeCurve(), []);
  const stitches = useMemo(() => [0.93, 0.84, 0.75].map((t) => visorStitchCurve(t)), []);
  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <group>
      <mesh geometry={geometry} castShadow receiveShadow>
        <meshStandardMaterial
          color="#ffffff"
          metalness={0}
          roughness={0.88}
          map={texture}
          bumpMap={texture}
          bumpScale={0.03}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh>
        <tubeGeometry args={[edge, 160, 0.0048, 6, false]} />
        <meshStandardMaterial color={GOLD} metalness={0.45} roughness={0.4} />
      </mesh>
      {stitches.map((curve, i) => (
        <mesh key={i}>
          <tubeGeometry args={[curve, 96, 0.0022, 5, false]} />
          <ThreadMaterial />
        </mesh>
      ))}
    </group>
  );
}

// ---- Snapback: curved strap through the rear opening, holes, gold label --------------
function LabelMonogram() {
  const map = useTexture(`/assets/emblem/cd-color.png`, (texture) => {
    const t = texture as unknown as THREE.Texture;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
  });
  return (
    <mesh position={[0, 0, 0.0068]}>
      <planeGeometry args={[0.046, 0.046 / (256 / 211)]} />
      <meshStandardMaterial map={map} color="#3a2610" alphaTest={0.5} roughness={0.6} metalness={0.2} />
    </mesh>
  );
}

function Snapback() {
  const strap = useMemo(() => createStrapGeometry(), []);
  const edges = useMemo(
    () => [strapEdgeCurve(STRAP_THETA0 + 0.004), strapEdgeCurve(STRAP_THETA1 - 0.004)],
    [],
  );
  const holes = useMemo(
    () => [0.2, 0.1, 0, -0.1, -0.2, -0.3, -0.4].map((a) => crownFrame(REAR_PHI + a, STRAP_THETA_MID, STRAP_LIFT + 0.003)),
    [],
  );
  // Rear view: viewer's LEFT = -X, which is +a around the rear.
  const label = useMemo(() => crownFrame(REAR_PHI + 0.38, STRAP_THETA_MID, STRAP_LIFT + 0.006), []);
  useEffect(() => () => strap.dispose(), [strap]);

  return (
    <group>
      <mesh geometry={strap}>
        <meshStandardMaterial color="#0e0e0e" roughness={0.55} metalness={0.1} side={THREE.DoubleSide} />
      </mesh>
      {edges.map((c, i) => (
        <mesh key={i}>
          <tubeGeometry args={[c, 56, 0.0055, 6, false]} />
          <meshStandardMaterial color="#0e0e0e" roughness={0.55} metalness={0.1} />
        </mesh>
      ))}
      {holes.map((f, i) => (
        <group key={i} position={f.position} quaternion={f.quaternion}>
          <mesh>
            <torusGeometry args={[0.0125, 0.0028, 8, 20]} />
            <meshStandardMaterial color="#222222" roughness={0.5} metalness={0.3} />
          </mesh>
          <mesh position={[0, 0, -0.0008]}>
            <circleGeometry args={[0.0105, 20]} />
            <meshStandardMaterial color="#000000" roughness={1} />
          </mesh>
        </group>
      ))}
      <group position={label.position} quaternion={label.quaternion}>
        <mesh>
          <boxGeometry args={[0.07, 0.118, 0.012]} />
          <meshStandardMaterial color={GOLD_DARK} metalness={0.85} roughness={0.32} />
        </mesh>
        <mesh position={[0, 0, 0.0062]}>
          <planeGeometry args={[0.066, 0.114]} />
          <meshStandardMaterial color={GOLD} metalness={0.85} roughness={0.3} />
        </mesh>
        <AssetBoundary name="strap label">
          <Suspense fallback={null}>
            <LabelMonogram />
          </Suspense>
        </AssetBoundary>
      </group>
    </group>
  );
}

// ---- Composed model ----------------------------------------------------------------
export function CapModel() {
  const fabric = useMemo(() => createFabricTexture(), []);
  useEffect(() => () => fabric.dispose(), [fabric]);

  return (
    <group>
      <Crown texture={fabric} />
      <Seams />
      <TopButton />
      <Eyelets />
      <Visor texture={fabric} />
      <Snapback />
      <Emblem />
      <SideMonogram />
      <RearText />
      <FounderText />
    </group>
  );
}