"use client";

import { Component, Suspense, useEffect, useMemo, useState, type ReactNode } from "react";
import * as THREE from "three";
import {
  FRONT_PHI,
  REAR_PHI,
  createEmbroideryTextTextures,
  createSurfacePatchGeometry,
  type PatchSpec,
  type TextEmbroiderySpec,
} from "./geometry";

/* ==========================================================================
 *  Embroidery
 *
 *  The eagle + CD are NOT a flat picture of the logo any more. Each design is a
 *  thin patch built ON the crown surface (see createSurfacePatchGeometry) with:
 *    · colour map  → thread colour (bronze → gold → light gold), alpha = stitched area
 *    · normal map  → padded satin-stitch relief + thread direction
 *    · height map  → real (small) displacement, so the silhouette catches light
 *  The maps in /public/assets/emblem/ are generated from cydeon-logo.webp
 *  (see build_assets.py): dark gaps between feathers are bare fabric, not gold.
 * ========================================================================== */

const ASSETS = "/assets/emblem";

/**
 * If an embroidery texture fails to load (wrong path, 404…), only that piece is
 * skipped and the cap keeps rendering. The real error is logged to the console.
 */
export class AssetBoundary extends Component<{ children: ReactNode; name?: string }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.warn(`[CYDEON] could not load "${this.props.name ?? "asset"}" — check public${ASSETS}/`, error);
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

// Aspect ratios of the generated maps (width / height).
const EMBLEM_ASPECT = 1024 / 876;
const CD_ASPECT = 256 / 211;

// ---- Placement (world units; the crown is ≈ 2.08 wide) ----------------------
/** Eagle width. 0.94 ≈ 45 % of the crown; raise toward 1.05 for ~50 %. */
export const EMBLEM_WIDTH = 0.94;
/** Height of the eagle's centre. Keep the wing tips below ~0.88 so they stay on the panel. */
export const EMBLEM_Y_CENTER = 0.43;

const EAGLE: PatchSpec = {
  phiCenter: FRONT_PHI,
  yCenter: EMBLEM_Y_CENTER,
  width: EMBLEM_WIDTH,
  height: EMBLEM_WIDTH / EMBLEM_ASPECT,
  lift: 0.003,
  segW: 168,
  segH: 144,
};

// Small CD on the wearer's LEFT side, toward the rear.
const SIDE_CD: PatchSpec = {
  phiCenter: Math.PI - 0.55,
  yCenter: 0.27,
  width: 0.19,
  height: 0.19 / CD_ASPECT,
  lift: 0.003,
  segW: 64,
  segH: 56,
};

// ---- Shared material ---------------------------------------------------------

interface ThreadMaps {
  map: THREE.Texture;
  normalMap: THREE.Texture;
  displacementMap: THREE.Texture;
}

function ThreadPatch({
  spec,
  maps,
  relief = 0.006,
  normalStrength = 1.1,
}: {
  spec: PatchSpec;
  maps: ThreadMaps;
  relief?: number;
  normalStrength?: number;
}) {
  const geometry = useMemo(
    () => createSurfacePatchGeometry(spec),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [spec.phiCenter, spec.yCenter, spec.width, spec.height, spec.lift, spec.segW, spec.segH],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <mesh geometry={geometry} renderOrder={2} receiveShadow>
      <meshStandardMaterial
        map={maps.map}
        normalMap={maps.normalMap}
        normalScale={[normalStrength, normalStrength]}
        displacementMap={maps.displacementMap}
        displacementScale={relief}
        displacementBias={0}
        alphaTest={0.5}
        alphaToCoverage
        metalness={0.35}
        roughness={0.5}
        polygonOffset
        polygonOffsetFactor={-2}
        polygonOffsetUnits={-2}
      />
    </mesh>
  );
}

function useThreadMaps(name: "emblem" | "cd"): ThreadMaps | null {
  const [maps, setMaps] = useState<ThreadMaps | null>(null);

  useEffect(() => {
    let cancelled = false;
    const loader = new THREE.TextureLoader();
    const result: Partial<ThreadMaps> = {};
    let pending = 3;

    const load = (key: keyof ThreadMaps, url: string, srgb: boolean) => {
      loader.load(
        url,
        (texture) => {
          if (cancelled) return;
          texture.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
          texture.anisotropy = 8;
          result[key] = texture;
          pending -= 1;
          if (
            pending === 0 &&
            result.map &&
            result.normalMap &&
            result.displacementMap
          ) {
            setMaps(result as ThreadMaps);
          }
        },
        undefined,
        () => {
          pending -= 1;
        },
      );
    };

    load("map", `${ASSETS}/${name}-color.png`, true);
    load("normalMap", `${ASSETS}/${name}-normal.png`, false);
    load("displacementMap", `${ASSETS}/${name}-height.png`, false);

    return () => {
      cancelled = true;
    };
  }, [name]);

  return maps;
}

// ---- Eagle + CD (front) ------------------------------------------------------

function EagleInner() {
  const maps = useThreadMaps("emblem");
  if (!maps) return null;
  return <ThreadPatch spec={EAGLE} maps={maps} relief={0.008} normalStrength={1.15} />;
}

/** Eagle + CD monogram on the two front panels. */
export function Emblem() {
  return (
    <AssetBoundary name="emblem">
      <Suspense fallback={null}>
        <EagleInner />
      </Suspense>
    </AssetBoundary>
  );
}

// ---- Small CD (left side) -------------------------------------------------------

function SideMonogramInner() {
  const maps = useThreadMaps("cd");
  if (!maps) return null;
  return <ThreadPatch spec={SIDE_CD} maps={maps} relief={0.005} normalStrength={1} />;
}

export function SideMonogram() {
  return (
    <AssetBoundary name="cd">
      <Suspense fallback={null}>
        <SideMonogramInner />
      </Suspense>
    </AssetBoundary>
  );
}

// ---- Embroidered lettering (rear / right side) ----------------------------------

function EmbroideredText({
  text,
  worldPerPx,
  phiCenter,
  yCenter,
}: {
  text: TextEmbroiderySpec;
  worldPerPx: number;
  phiCenter: number;
  yCenter: number;
}) {
  const textures = useMemo(() => createEmbroideryTextTextures(text), [text]);
  useEffect(
    () => () => {
      textures?.map.dispose();
      textures?.normalMap.dispose();
      textures?.displacementMap.dispose();
    },
    [textures],
  );
  if (!textures) return null;

  const spec: PatchSpec = {
    phiCenter,
    yCenter,
    width: textures.width * worldPerPx,
    height: textures.height * worldPerPx,
    lift: 0.003,
    segW: 160,
    segH: 48,
  };
  return <ThreadPatch spec={spec} maps={textures} relief={0.004} normalStrength={1} />;
}

// "CYDEON" follows an arch, like the product (rear view).
const REAR_TEXT: TextEmbroiderySpec = {
  lines: ["CYDEON"],
  fontPx: 120,
  letterSpacing: 62,
  arcRadius: 1500,
};

// "FOUNDER / EDITION", two left-aligned lines on the wearer's RIGHT side.
const FOUNDER_TEXT: TextEmbroiderySpec = {
  lines: ["FOUNDER", "EDITION"],
  fontPx: 64,
  letterSpacing: 6,
  align: "left",
  lineHeight: 1.2,
  margin: 14,
};

export function RearText() {
  return <EmbroideredText text={REAR_TEXT} worldPerPx={0.00105} phiCenter={REAR_PHI} yCenter={0.3} />;
}

export function FounderText() {
  return <EmbroideredText text={FOUNDER_TEXT} worldPerPx={0.001} phiCenter={0.55} yCenter={0.28} />;
}