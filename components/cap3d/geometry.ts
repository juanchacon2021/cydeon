"use client";

import * as THREE from "three";

/* ==========================================================================
 *  CYDEON cap — shared geometry
 *
 *  Coordinate system (unchanged from the previous version):
 *    +Y up · FRONT = -Z · REAR = +Z · wearer's RIGHT = +X
 *
 *  Everything (panels, seams, eyelets, visor root, embroidery, strap) is built
 *  from ONE surface function, crownPoint(phi, theta). That is what keeps
 *  stitching, patches and text glued to the fabric instead of floating.
 *
 *    phi   = azimuth.  FRONT_PHI (1.5π) = front centre, REAR_PHI (0.5π) = rear.
 *            Seen from outside, increasing phi moves toward the viewer's LEFT.
 *    theta = 0 at the apex, increasing downward to CROWN_THETA_MAX (hem).
 * ========================================================================== */

// ---- Crown dimensions -------------------------------------------------------
export const CROWN_RX = 1.04; // half-width (ear to ear)
export const CROWN_RY = 0.96; // height from the equator to the apex
export const CROWN_RZ = 1.0; // half-depth
/** Meridian exponent. 2 = sphere; >2 = more upright "structured" front, flatter top. */
export const CROWN_P = 2.3;
export const CROWN_THETA_MAX = 1.73; // hem sits slightly below the equator

export const FRONT_PHI = Math.PI * 1.5;
export const REAR_PHI = Math.PI * 0.5;

const PANEL = Math.PI / 3; // six panels
const SEAM0 = Math.PI / 6; // seams at 30°, 90°, 150°… → centre seam front AND rear

// Rear opening (semi-elliptical notch where the snapback strap passes)
export const NOTCH_HALF = 0.5; // rad each side of the rear centre
export const NOTCH_DEPTH = 0.26; // rad of theta removed at the centre

/** Azimuth of seam k (k = 0..5). */
export const seamPhi = (k: number) => SEAM0 + k * PANEL;

function seamDistance(phi: number): number {
  let m = (phi - SEAM0) % PANEL;
  if (m < 0) m += PANEL;
  return Math.min(m, PANEL - m);
}

/** Lower edge of the crown (theta) at a given azimuth — includes the rear notch. */
export function thetaEnd(phi: number): number {
  let d = Math.abs(phi - REAR_PHI);
  d = Math.min(d, Math.abs(d - Math.PI * 2));
  if (d >= NOTCH_HALF) return CROWN_THETA_MAX;
  const q = d / NOTCH_HALF;
  return CROWN_THETA_MAX - NOTCH_DEPTH * Math.sqrt(1 - q * q);
}

/**
 * Point on the crown surface.
 * `lift` is a radial offset (≈ world units): >0 outside the fabric, <0 inside.
 * Includes recessed seams (groove) and slightly puffed panels.
 */
export function crownPoint(
  phi: number,
  theta: number,
  lift = 0,
  out: THREE.Vector3 = new THREE.Vector3(),
): THREE.Vector3 {
  const c = Math.cos(theta);
  const rh = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(c), CROWN_P)), 1 / CROWN_P);

  const d = seamDistance(phi);
  const groove = 0.011 * Math.exp(-Math.pow((d * rh) / 0.026, 2));
  const q = d / (PANEL / 2);
  const puff = 0.013 * Math.pow(Math.sin((q * Math.PI) / 2), 2) * Math.min(1, rh * 2.5);
  const k = 1 - groove + puff + lift;

  return out.set(
    CROWN_RX * rh * Math.cos(phi) * k,
    CROWN_RY * c * k,
    CROWN_RZ * rh * Math.sin(phi) * k,
  );
}

/**
 * Local frame on the crown: +Z = outward normal, +Y = toward the apex,
 * +X = viewer's right (as seen from outside). Text/decals oriented with this
 * quaternion read correctly (never mirrored).
 */
export function crownFrame(phi: number, theta: number, lift = 0) {
  const e = 1e-3;
  const position = crownPoint(phi, theta, lift);
  const dPhi = crownPoint(phi + e, theta, lift).sub(crownPoint(phi - e, theta, lift));
  const dTheta = crownPoint(phi, theta + e, lift).sub(crownPoint(phi, theta - e, lift));
  const normal = new THREE.Vector3().crossVectors(dPhi, dTheta).normalize();
  const up = dTheta.clone().multiplyScalar(-1).normalize();
  up.sub(normal.clone().multiplyScalar(up.dot(normal))).normalize();
  const right = new THREE.Vector3().crossVectors(up, normal).normalize();
  const quaternion = new THREE.Quaternion().setFromRotationMatrix(
    new THREE.Matrix4().makeBasis(right, up, normal),
  );
  return { position, quaternion, normal };
}

/** Height (y) of the apex — used to seat the top button. */
export const CROWN_TOP_Y = crownPoint(0, 0).y;

// ---- Crown geometry ---------------------------------------------------------

/** One of the six panels (k = 0..5). Rear panels get the notch. */
export function createCrownPanelGeometry(k: number, segU = 40, segV = 72): THREE.BufferGeometry {
  const phi0 = seamPhi(k);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const tmp = new THREE.Vector3();
  const stride = segU + 1;

  for (let j = 0; j <= segV; j++) {
    const v = j / segV;
    for (let i = 0; i <= segU; i++) {
      const u = i / segU;
      const phi = phi0 + u * PANEL;
      crownPoint(phi, thetaEnd(phi) * v, 0, tmp);
      positions.push(tmp.x, tmp.y, tmp.z);
      uvs.push(u, v);
    }
  }
  for (let j = 0; j < segV; j++) {
    for (let i = 0; i < segU; i++) {
      const a = j * stride + i;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, b, c, b, d, c); // outward-facing
    }
  }
  const geo = finish(positions, uvs, indices);
  // The apex row collapses to a single point → zero-area triangles → zero normals. Point them up.
  const nrm = geo.attributes.normal as THREE.BufferAttribute;
  for (let i = 0; i <= segU; i++) nrm.setXYZ(i, 0, 1, 0);
  return geo;
}

/** Inner sweatband: dark strip just inside the hem, following the rear notch. */
export function createSweatbandGeometry(seg = 192, rows = 6, height = 0.22): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const tmp = new THREE.Vector3();
  const stride = seg + 1;
  for (let j = 0; j <= rows; j++) {
    const v = j / rows;
    for (let i = 0; i <= seg; i++) {
      const phi = (i / seg) * Math.PI * 2;
      crownPoint(phi, thetaEnd(phi) - height * (1 - v), -0.016, tmp);
      positions.push(tmp.x, tmp.y, tmp.z);
      uvs.push(i / seg, v);
    }
  }
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < seg; i++) {
      const a = j * stride + i;
      indices.push(a, a + 1, a + stride, a + 1, a + stride + 1, a + stride);
    }
  }
  return finish(positions, uvs, indices);
}

/** Points along a seam (phi fixed), optionally offset sideways by dPhi for top-stitch lines. */
export function seamPoints(phi: number, dPhi = 0, lift = 0.001, steps = 44): THREE.Vector3[] {
  const pts: THREE.Vector3[] = [];
  const th0 = 0.14;
  const p = phi + dPhi;
  const th1 = thetaEnd(p) - 0.02;
  for (let s = 0; s <= steps; s++) {
    const t = th0 + (th1 - th0) * (s / steps);
    // offset narrows toward the apex so the two stitch lines converge like the real panels
    const spread = dPhi === 0 ? 0 : dPhi * (0.35 + 0.65 * Math.min(1, Math.sin(t) / 0.6));
    pts.push(crownPoint(phi + spread, t, lift));
  }
  return pts;
}

/** Closed hem top-stitch loop (follows the rear notch). */
export function hemStitchCurve(offset = 0.05, lift = 0.0015): THREE.CatmullRomCurve3 {
  const pts: THREE.Vector3[] = [];
  const n = 360;
  for (let i = 0; i < n; i++) {
    const phi = (i / n) * Math.PI * 2;
    pts.push(crownPoint(phi, thetaEnd(phi) - offset, lift));
  }
  return new THREE.CatmullRomCurve3(pts, true);
}

/** Edge of the rear notch (binding) — offset moves it up into the panel for the stitch line. */
export function notchCurve(offset = 0, lift = 0.001): THREE.CatmullRomCurve3 {
  const pts: THREE.Vector3[] = [];
  const n = 72;
  for (let i = 0; i <= n; i++) {
    const phi = REAR_PHI - NOTCH_HALF + (i / n) * NOTCH_HALF * 2;
    pts.push(crownPoint(phi, thetaEnd(phi) - offset, lift));
  }
  return new THREE.CatmullRomCurve3(pts);
}

// ---- Visor ------------------------------------------------------------------

export const VISOR_A = 1.06; // half-angle of the visor root around the front
export const VISOR_L = 0.55; // length at the centre
export const VISOR_T = 0.05; // physical thickness
const VISOR_ROOT_THETA = CROWN_THETA_MAX - 0.18;

/**
 * Point on the visor.
 *  a    = angle around the front (-VISOR_A .. VISOR_A)
 *  t    = 0 at the crown, 1 at the front edge
 *  drop = vertical offset downward (used for thickness)
 *  push = horizontal offset outward (used to round the edge)
 */
export function visorPoint(
  a: number,
  t: number,
  drop = 0,
  push = 0,
  out: THREE.Vector3 = new THREE.Vector3(),
): THREE.Vector3 {
  crownPoint(FRONT_PHI + a, VISOR_ROOT_THETA, -0.012, out); // root hides inside the crown wall
  const q = Math.max(-1, Math.min(1, a / VISOR_A));
  const side = Math.abs(q);

  // Distance grows from the sides toward the centre, making a clean curved bill.
  const reach = VISOR_L * Math.pow(Math.max(0, 1 - Math.pow(side, 2.2)), 0.5);
  const len = reach * t + push * Math.min(1, reach * 20);

  // A visor advances straight toward the front (negative Z), not radially from
  // the crown ellipsoid. This keeps the curved front edge from folding or pinching.
  const sideDroop = 0.055 * side * side * t;
  const y = -(0.055 * t + 0.035 * t * t) - sideDroop - drop;

  out.z -= len;
  out.y += y;
  return out;
}

/** Visor as ONE continuous surface: top → rounded front rim → underside. */
export function createVisorGeometry(): THREE.BufferGeometry {
  const NA = 120;
  const NT = 16;
  const NR = 6;
  const T = VISOR_T;
  const rows: [number, number, number][] = []; // [t, drop, push]
  for (let j = 0; j <= NT; j++) rows.push([j / NT, 0, 0]);
  for (let k = 1; k <= NR; k++) {
    const psi = (Math.PI * k) / (NR + 1);
    rows.push([1, (T / 2) * (1 - Math.cos(psi)), (T / 2) * Math.sin(psi)]);
  }
  for (let j = NT; j >= 0; j--) rows.push([j / NT, T, 0]);

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const tmp = new THREE.Vector3();
  const stride = NA + 1;

  rows.forEach(([t, drop, push]) => {
    for (let i = 0; i <= NA; i++) {
      const a = -VISOR_A + (2 * VISOR_A * i) / NA;
      visorPoint(a, t, drop, push, tmp);
      positions.push(tmp.x, tmp.y, tmp.z);
      uvs.push(tmp.x, -tmp.z * 0.5);
    }
  });
  for (let r = 0; r < rows.length - 1; r++) {
    for (let i = 0; i < NA; i++) {
      const a = r * stride + i;
      indices.push(a, a + 1, a + stride, a + 1, a + stride + 1, a + stride); // top faces +Y
    }
  }
  return finish(positions, uvs, indices);
}

/** Gold piping: runs along the middle of the rounded front rim. */
export function visorEdgeCurve(): THREE.CatmullRomCurve3 {
  const pts: THREE.Vector3[] = [];
  const N = 120;
  for (let i = 0; i <= N; i++) {
    const a = -VISOR_A + (2 * VISOR_A * i) / N;
    pts.push(visorPoint(a, 1, VISOR_T / 2, VISOR_T / 2));
  }
  return new THREE.CatmullRomCurve3(pts);
}

/** Row of top-stitching parallel to the front edge. */
export function visorStitchCurve(t: number, lift = 0.0015): THREE.CatmullRomCurve3 {
  const pts: THREE.Vector3[] = [];
  const N = 96;
  for (let i = 0; i <= N; i++) {
    const a = -VISOR_A * 0.94 + (2 * VISOR_A * 0.94 * i) / N;
    pts.push(visorPoint(a, t, -lift));
  }
  return new THREE.CatmullRomCurve3(pts);
}

// ---- Snapback strap ---------------------------------------------------------

export const STRAP_A = 0.66; // half-angle (hidden ends tuck behind the panels)
export const STRAP_THETA1 = CROWN_THETA_MAX - 0.012;
export const STRAP_THETA0 = STRAP_THETA1 - 0.11;
export const STRAP_THETA_MID = (STRAP_THETA0 + STRAP_THETA1) / 2;
export const STRAP_LIFT = -0.01;

export function createStrapGeometry(seg = 56, rows = 4): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const tmp = new THREE.Vector3();
  const stride = seg + 1;
  for (let j = 0; j <= rows; j++) {
    const v = j / rows;
    for (let i = 0; i <= seg; i++) {
      const a = -STRAP_A + (2 * STRAP_A * i) / seg;
      crownPoint(REAR_PHI + a, STRAP_THETA0 + (STRAP_THETA1 - STRAP_THETA0) * v, STRAP_LIFT, tmp);
      positions.push(tmp.x, tmp.y, tmp.z);
      uvs.push(i / seg, v);
    }
  }
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < seg; i++) {
      const a = j * stride + i;
      indices.push(a, a + 1, a + stride, a + 1, a + stride + 1, a + stride);
    }
  }
  return finish(positions, uvs, indices);
}

export function strapEdgeCurve(theta: number): THREE.CatmullRomCurve3 {
  const pts: THREE.Vector3[] = [];
  const N = 48;
  for (let i = 0; i <= N; i++) {
    const a = -STRAP_A + (2 * STRAP_A * i) / N;
    pts.push(crownPoint(REAR_PHI + a, theta, STRAP_LIFT + 0.002));
  }
  return new THREE.CatmullRomCurve3(pts);
}

// ---- Surface patches (embroidery) ------------------------------------------

export interface PatchSpec {
  /** Azimuth of the patch centre (FRONT_PHI = front, REAR_PHI = rear …). */
  phiCenter: number;
  /** Height (y) of the patch centre, measured in the front-view plane. */
  yCenter: number;
  /** World size of the patch (no distortion: the design keeps its proportions). */
  width: number;
  height: number;
  /** Radial offset above the fabric. */
  lift?: number;
  segW?: number;
  segH?: number;
}

/**
 * Planar (front-view) → crown surface. The design keeps its proportions as seen
 * from the front, and every vertex is evaluated with crownPoint(), so the patch
 * lies exactly on the fabric (seam grooves and panel puff included).
 */
function frontToSurface(
  x0: number,
  y0: number,
  lift: number,
  phiOffset: number,
  out: THREE.Vector3,
): THREE.Vector3 {
  const nx = x0 / CROWN_RX;
  const ny = Math.max(-0.995, Math.min(0.995, y0 / CROWN_RY));
  const rh = Math.pow(1 - Math.pow(Math.abs(ny), CROWN_P), 1 / CROWN_P);
  const nz = -Math.sqrt(Math.max(rh * rh - nx * nx, 1e-4));
  const phi = Math.atan2(nz, nx) + phiOffset;
  const theta = Math.acos(ny);
  return crownPoint(phi, theta, lift, out);
}

/** Patch with UVs: u → viewer's right, v → up. Faces outward. */
export function createSurfacePatchGeometry(spec: PatchSpec): THREE.BufferGeometry {
  const { phiCenter, yCenter, width, height, lift = 0.003, segW = 96, segH = 72 } = spec;
  const phiOffset = phiCenter - FRONT_PHI;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const tmp = new THREE.Vector3();
  const stride = segW + 1;

  for (let j = 0; j <= segH; j++) {
    const v = j / segH;
    const y0 = yCenter + (0.5 - v) * height;
    for (let i = 0; i <= segW; i++) {
      const u = i / segW;
      const x0 = (0.5 - u) * width; // front-frame +X is the viewer's LEFT
      frontToSurface(x0, y0, lift, phiOffset, tmp);
      positions.push(tmp.x, tmp.y, tmp.z);
      uvs.push(u, 1 - v);
    }
  }
  for (let j = 0; j < segH; j++) {
    for (let i = 0; i < segW; i++) {
      const a = j * stride + i;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  return finish(positions, uvs, indices);
}

// ---- Textures ---------------------------------------------------------------

/** Procedural cotton-twill: diagonal weave + micro fibre noise (colour + bump). */
export function createFabricTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.fillStyle = "#1a1a19";
  ctx.fillRect(0, 0, size, size);

  const spacing = 5;
  ctx.strokeStyle = "rgba(66,63,58,0.55)";
  ctx.lineWidth = 2.5;
  for (let i = -size; i < size; i += spacing) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size, size);
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(24,23,22,0.6)";
  ctx.lineWidth = 1.5;
  for (let i = -size; i < size; i += spacing) {
    ctx.beginPath();
    ctx.moveTo(i + spacing / 2, 0);
    ctx.lineTo(i + spacing / 2 + size, size);
    ctx.stroke();
  }
  for (let i = 0; i < 1400; i++) {
    const v = 22 + Math.floor(Math.random() * 12);
    ctx.fillStyle = `rgba(${v},${v},${v},0.5)`;
    ctx.fillRect(Math.random() * size, Math.random() * size, 1, 1);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 6); // ≈ isotropic on the crown panels
  texture.anisotropy = 8;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export interface TextEmbroiderySpec {
  lines: string[];
  fontPx: number;
  /** Extra tracking in canvas px (classic wide-spaced lettering). */
  letterSpacing?: number;
  /** Radius (canvas px) of the arch the text follows. 0 / undefined = straight. Single line only. */
  arcRadius?: number;
  align?: "center" | "left";
  lineHeight?: number;
  margin?: number;
  font?: string;
}

export interface EmbroideryTextures {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  displacementMap: THREE.CanvasTexture;
  /** Canvas size in px — multiply by your world-per-px scale to size the patch. */
  width: number;
  height: number;
}

const THREAD_DARK = [135, 96, 43];
const THREAD_MID = [196, 154, 75];
const THREAD_LIGHT = [224, 185, 103];

function boxBlur(src: Float32Array, w: number, h: number, r: number): Float32Array {
  const tmp = new Float32Array(src.length);
  const out = new Float32Array(src.length);
  const d = 2 * r + 1;
  const cl = (v: number, m: number) => Math.min(m - 1, Math.max(0, v));
  for (let y = 0; y < h; y++) {
    const row = y * w;
    let acc = 0;
    for (let x = -r; x <= r; x++) acc += src[row + cl(x, w)];
    for (let x = 0; x < w; x++) {
      tmp[row + x] = acc / d;
      acc += src[row + cl(x + r + 1, w)] - src[row + cl(x - r, w)];
    }
  }
  for (let x = 0; x < w; x++) {
    let acc = 0;
    for (let y = -r; y <= r; y++) acc += tmp[cl(y, h) * w + x];
    for (let y = 0; y < h; y++) {
      out[y * w + x] = acc / d;
      acc += tmp[cl(y + r + 1, h) * w + x] - tmp[cl(y - r, h) * w + x];
    }
  }
  return out;
}

/**
 * Embroidered lettering as colour + height + normal maps, generated in the browser
 * (so CYDEON / FOUNDER EDITION get the same padded-thread relief as the eagle).
 * Returns null on the server.
 */
export function createEmbroideryTextTextures(spec: TextEmbroiderySpec): EmbroideryTextures | null {
  if (typeof document === "undefined") return null;

  const {
    lines,
    fontPx,
    letterSpacing = 0,
    arcRadius = 0,
    align = "center",
    lineHeight = 1.25,
    margin = 28,
    font = `"Cinzel", "Trajan Pro", "Cormorant Garamond", Georgia, "Times New Roman", serif`,
  } = spec;

  const measure = document.createElement("canvas").getContext("2d");
  if (!measure) return null;
  measure.font = `600 ${fontPx}px ${font}`;
  const widthOf = (s: string) => [...s].map((ch) => measure.measureText(ch).width + letterSpacing);
  const lineTotals = lines.map((l) => widthOf(l).reduce((a, b) => a + b, 0) - letterSpacing);
  const textW = Math.max(...lineTotals);

  const arch = arcRadius > 0 && lines.length === 1;
  let rise = 0;
  let maxAng = 0;
  if (arch) {
    maxAng = Math.min(1.2, textW / 2 / arcRadius);
    rise = arcRadius * (1 - Math.cos(maxAng));
  }
  const W = Math.ceil(textW + margin * 2 + (arch ? fontPx * 0.5 : 0));
  const H = Math.ceil(
    margin * 2 + (arch ? fontPx * 1.1 + rise + fontPx * 0.3 : fontPx * lineHeight * lines.length),
  );

  const mc = document.createElement("canvas");
  mc.width = W;
  mc.height = H;
  const g = mc.getContext("2d");
  if (!g) return null;
  g.fillStyle = "#fff";
  g.textBaseline = "middle";
  g.textAlign = "center";
  g.font = `600 ${fontPx}px ${font}`;

  if (arch) {
    const chars = [...lines[0]];
    const ws = widthOf(lines[0]);
    const cx = W / 2;
    const cy = margin + fontPx * 0.55 + arcRadius;
    let cum = 0;
    chars.forEach((ch, i) => {
      const glyphW = ws[i] - letterSpacing;
      const ang = (cum + glyphW / 2 - textW / 2) / arcRadius;
      g.save();
      g.translate(cx, cy);
      g.rotate(ang);
      g.fillText(ch, 0, -arcRadius);
      g.restore();
      cum += ws[i];
    });
  } else {
    lines.forEach((line, li) => {
      const ws = widthOf(line);
      const y = margin + fontPx * lineHeight * (li + 0.5);
      let x = align === "left" ? margin : (W - lineTotals[li]) / 2;
      [...line].forEach((ch, i) => {
        const glyphW = ws[i] - letterSpacing;
        g.fillText(ch, x + glyphW / 2, y);
        x += ws[i];
      });
    });
  }

  // ---- mask → height / normal / colour
  const px = g.getImageData(0, 0, W, H).data;
  const N = W * H;
  const mask = new Float32Array(N);
  for (let i = 0; i < N; i++) mask[i] = px[i * 4 + 3] / 255;

  const soft = boxBlur(boxBlur(mask, W, H, 2), W, H, 2);
  const dome = boxBlur(boxBlur(boxBlur(mask, W, H, 4), W, H, 4), W, H, 4);

  const height = new Float32Array(N);
  const shade = new Float32Array(N);
  const ang = (62 * Math.PI) / 180;
  const ca = Math.cos(ang);
  const sa = Math.sin(ang);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const wob = Math.sin(x * 0.07 + y * 0.05) * 0.8 + Math.sin(y * 0.13) * 0.4; // thread irregularity
      const s = 0.5 + 0.5 * Math.sin(((x * ca + y * sa) * Math.PI * 2) / 3.1 + wob);
      height[i] = Math.min(1, 0.55 * dome[i] * 2 + 0.25 * soft[i] + 0.1 * s) * mask[i];
      shade[i] = Math.min(1, Math.max(0, 0.28 + 0.5 * dome[i] * 1.6 + 0.3 * (s - 0.5)));
    }
  }

  const mk = () => {
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const cx = c.getContext("2d")!;
    return { c, cx, img: cx.createImageData(W, H) };
  };
  const col = mk();
  const hgt = mk();
  const nrm = mk();
  const k = 5;
  const hAt = (x: number, y: number) =>
    height[Math.min(H - 1, Math.max(0, y)) * W + Math.min(W - 1, Math.max(0, x))];

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const o = i * 4;
      const s = shade[i];
      const a = s < 0.5 ? THREAD_DARK : THREAD_MID;
      const b = s < 0.5 ? THREAD_MID : THREAD_LIGHT;
      const t = s < 0.5 ? s * 2 : (s - 0.5) * 2;
      col.img.data[o] = a[0] + (b[0] - a[0]) * t;
      col.img.data[o + 1] = a[1] + (b[1] - a[1]) * t;
      col.img.data[o + 2] = a[2] + (b[2] - a[2]) * t;
      col.img.data[o + 3] = Math.round(mask[i] * 255);

      const hv = Math.round(height[i] * 255);
      hgt.img.data[o] = hgt.img.data[o + 1] = hgt.img.data[o + 2] = hv;
      hgt.img.data[o + 3] = 255;

      const gx = (hAt(x + 1, y) - hAt(x - 1, y)) * 0.5;
      const gy = (hAt(x, y + 1) - hAt(x, y - 1)) * 0.5;
      let nx = -gx * k;
      let ny = gy * k; // +Y = image top
      let nz = 1;
      const ln = Math.hypot(nx, ny, nz);
      nx /= ln;
      ny /= ln;
      nz /= ln;
      nrm.img.data[o] = (nx * 0.5 + 0.5) * 255;
      nrm.img.data[o + 1] = (ny * 0.5 + 0.5) * 255;
      nrm.img.data[o + 2] = (nz * 0.5 + 0.5) * 255;
      nrm.img.data[o + 3] = 255;
    }
  }
  col.cx.putImageData(col.img, 0, 0);
  hgt.cx.putImageData(hgt.img, 0, 0);
  nrm.cx.putImageData(nrm.img, 0, 0);

  const map = new THREE.CanvasTexture(col.c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const normalMap = new THREE.CanvasTexture(nrm.c);
  normalMap.colorSpace = THREE.NoColorSpace;
  const displacementMap = new THREE.CanvasTexture(hgt.c);
  displacementMap.colorSpace = THREE.NoColorSpace;

  return { map, normalMap, displacementMap, width: W, height: H };
}

// ---- helpers ----------------------------------------------------------------

function finish(positions: number[], uvs: number[], indices: number[]): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
