import React, { useEffect, useState } from "react";

export type GarmentMode = "dark" | "light" | "khaki" | "varsity";

export type Point2D = [number, number];

type GarmentImageProps = {
  src: string;
  alt: string;
  mode: GarmentMode;
  targetHex: string;
  secondaryHex?: string;
  isDefaultColor: boolean;
  className?: string;
  preservePortraitCenter?: boolean;
  silhouettePolygon?: Point2D[];
  portraitBounds?: { x1: number; y1: number; x2: number; y2: number };
};

type RGB = [number, number, number];

// Bumped key version so updated clean studio masking engine invalidates old cached previews
const CACHE_VERSION = "v4";
const variantCache = new Map<string, string>();
const sourceImageCache = new Map<string, Promise<HTMLImageElement>>();

function loadImage(src: string): Promise<HTMLImageElement> {
  const cached = sourceImageCache.get(src);
  if (cached) return cached;
  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load ${src}`));
    img.src = src;
  });
  sourceImageCache.set(src, promise);
  return promise;
}

function hexToRgb(hex: string): RGB {
  const clean = hex.replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  const num = parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgbToHsv(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : d / max;
  return [h, s, max];
}

function clamp(v: number, min = 0, max = 255): number {
  return v < min ? min : v > max ? max : v;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Clean photographic studio dye shading.
 * Preserves natural cotton/fleece folds without amplifying black grain or crushing light tones.
 */
function shadeDarkFabric(target: RGB, fold: number): RGB {
  const [tR, tG, tB] = target;
  const targetLum = 0.299 * tR + 0.587 * tG + 0.114 * tB;
  const f = clamp(fold, 0, 1);

  // Jet/obsidian black target
  if (targetLum < 38) {
    const scale = lerp(0.45, 1.45, f);
    const sheen = f > 0.7 ? Math.pow((f - 0.7) / 0.3, 1.5) * 26 : 0;
    return [clamp(tR * scale + sheen), clamp(tG * scale + sheen), clamp(tB * scale + sheen)];
  }

  // Light neutral targets (White, Cream, Sand) applied onto a dark base garment
  if (targetLum > 165) {
    const shadowMul = targetLum > 220 ? 0.66 : 0.54;
    const scale = lerp(shadowMul, 1.04, Math.pow(f, 0.88));
    const lift = f > 0.84 ? Math.pow((f - 0.84) / 0.16, 1.6) * 14 : 0;
    return [clamp(tR * scale + lift), clamp(tG * scale + lift), clamp(tB * scale + lift)];
  }

  // Deep & vibrant dyed colors (Forest Green, Royal Violet, Burgundy, Navy, Olive, Charcoal)
  // Smooth curve around real fabric midtone so flat chest stays rich & true to swatch
  const scale = lerp(0.44, 1.32, Math.pow(f, 0.88));
  const sheen = f > 0.82 ? Math.pow((f - 0.82) / 0.18, 1.8) * 18 : 0;
  return [clamp(tR * scale + sheen), clamp(tG * scale + sheen), clamp(tB * scale + sheen)];
}

/**
 * Natural photographic multiply shading for a white cotton garment.
 * Keeps every real stitch, wrinkle, and fabric fiber crisp with zero banding.
 */
function shadeLightFabric(target: RGB, lum: number, refWhite: number): RGB {
  const [tR, tG, tB] = target;
  const targetLum = 0.299 * tR + 0.587 * tG + 0.114 * tB;
  const ratio = clamp(lum / refWhite, 0.62, 1.06);

  // Obsidian black on white cotton: deeper fold contrast with slight velvety sheen so silhouette stays crisp
  if (targetLum < 45) {
    const liftR = Math.max(tR, 26);
    const liftG = Math.max(tG, 27);
    const liftB = Math.max(tB, 31);
    const deepRatio = Math.pow(ratio, 2.3);
    const sheen = clamp((lum - refWhite * 0.86) / (refWhite * 0.18), 0, 1) * 16;
    return [
      clamp(liftR * deepRatio + sheen),
      clamp(liftG * deepRatio + sheen),
      clamp(liftB * deepRatio + sheen),
    ];
  }

  // Subtle natural darkening in deep creases keeps dyed colors rich (never flat/washed)
  const effectiveRatio = targetLum > 220 ? Math.pow(ratio, 1.05) : Math.pow(ratio, 1.28);
  return [
    clamp(tR * effectiveRatio),
    clamp(tG * effectiveRatio),
    clamp(tB * effectiveRatio),
  ];
}

function shadeLeatherColor(target: RGB, fold: number): RGB {
  const [tR, tG, tB] = target;
  const targetLum = 0.299 * tR + 0.587 * tG + 0.114 * tB;
  const f = clamp(fold, 0, 1);

  if (targetLum < 70) {
    const scale = lerp(0.32, 1.22, f);
    const spec = f > 0.72 ? Math.pow((f - 0.72) / 0.28, 1.6) * 85 : 0;
    return [clamp(tR * scale + spec), clamp(tG * scale + spec), clamp(tB * scale + spec)];
  }
  const scale = lerp(0.58, 1.06, f);
  const spec = f > 0.8 ? Math.pow((f - 0.8) / 0.2, 1.7) * 24 : 0;
  return [clamp(tR * scale + spec), clamp(tG * scale + spec), clamp(tB * scale + spec)];
}

/**
 * Flood-fills connected neutral studio background AND soft wall drop shadows from all 4 borders.
 * Because dark garments and khaki twill have crisp contrast/saturation cliffs at the thread edge,
 * this completely eliminates green/colored shadow halos behind hoods, sleeves, and hems.
 */
function buildStudioBgMask(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  mode: GarmentMode
): Float32Array {
  const visited = new Uint8Array(w * h);

  // Neutral grey wall shadows can dip down to ~105 on dark studio flatlays (e.g. beanie shadow)
  // and ~145 on floating shots (e.g. varsity bottom shadow).
  const lumMin = mode === "khaki" ? 132 : 94;
  const satMax = mode === "khaki" ? 14 : 22;

  const isBgPixel = (idx: number): boolean => {
    const p = idx * 4;
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    if (lum < lumMin) return false;
    const sat = Math.max(r, g, b) - Math.min(r, g, b);
    return sat <= satMax;
  };

  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const pushIfBg = (x: number, y: number) => {
    const idx = y * w + x;
    if (visited[idx]) return;
    if (isBgPixel(idx)) {
      visited[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < w; x++) {
    pushIfBg(x, 0);
    pushIfBg(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    pushIfBg(0, y);
    pushIfBg(w - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % w;
    const y = (idx - x) / w;
    if (x > 0) {
      const n = idx - 1;
      if (!visited[n] && isBgPixel(n)) {
        visited[n] = 1;
        queue[tail++] = n;
      }
    }
    if (x < w - 1) {
      const n = idx + 1;
      if (!visited[n] && isBgPixel(n)) {
        visited[n] = 1;
        queue[tail++] = n;
      }
    }
    if (y > 0) {
      const n = idx - w;
      if (!visited[n] && isBgPixel(n)) {
        visited[n] = 1;
        queue[tail++] = n;
      }
    }
    if (y < h - 1) {
      const n = idx + w;
      if (!visited[n] && isBgPixel(n)) {
        visited[n] = 1;
        queue[tail++] = n;
      }
    }
  }

  // Smooth 1px feather at the garment/background seam so silhouettes stay clean without halos
  const alpha = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      if (visited[idx]) {
        alpha[idx] = 1;
        continue;
      }
      let bgNeighbors = 0;
      if (x > 0 && visited[idx - 1]) bgNeighbors++;
      if (x < w - 1 && visited[idx + 1]) bgNeighbors++;
      if (y > 0 && visited[idx - w]) bgNeighbors++;
      if (y < h - 1 && visited[idx + w]) bgNeighbors++;
      alpha[idx] = bgNeighbors > 0 ? Math.min(0.65, bgNeighbors * 0.22) : 0;
    }
  }
  return alpha;
}

/**
 * Renders a normalized garment silhouette polygon into a smooth anti-aliased alpha mask (0 = background, 1 = garment).
 * Used for white-on-white studio flatlays where background RGB overlaps shirt cotton RGB.
 */
function buildPolygonSubjectMask(polygon: Point2D[], w: number, h: number): Float32Array {
  const maskCanvas = document.createElement("canvas");
  maskCanvas.width = w;
  maskCanvas.height = h;
  const mctx = maskCanvas.getContext("2d", { willReadFrequently: true });
  const mask = new Float32Array(w * h);
  if (!mctx || polygon.length < 3) return mask;

  mctx.clearRect(0, 0, w, h);
  // Subtle 1px feather keeps edges natural against the studio backdrop
  mctx.filter = "blur(1.2px)";
  mctx.fillStyle = "#ffffff";
  mctx.beginPath();
  mctx.moveTo(polygon[0][0] * w, polygon[0][1] * h);
  for (let i = 1; i < polygon.length; i++) {
    mctx.lineTo(polygon[i][0] * w, polygon[i][1] * h);
  }
  mctx.closePath();
  mctx.fill();

  const imgData = mctx.getImageData(0, 0, w, h).data;
  for (let i = 0; i < w * h; i++) {
    mask[i] = imgData[i * 4 + 3] / 255;
  }
  return mask;
}

/**
 * Sensitive metallic gold / warm flame / glow protection mask.
 * Prevents green/blue/purple tint from bleeding into cracked gold lettering, cross halo, flames, or chains.
 */
function getGoldProtect(r: number, g: number, b: number, mode: "dark" | "light" | "khaki" | "varsity"): number {
  const [h, s, v] = rgbToHsv(r, g, b);
  const isWarmHue = mode === "dark" ? h >= 8 && h <= 76 : h >= 14 && h <= 68;
  if (!isWarmHue) return 0;

  if (mode === "dark") {
    if (s < 0.08 || v < 0.08) return 0;
    const sFactor = smoothstep(0.08, 0.22, s);
    const vFactor = smoothstep(0.08, 0.18, v);
    return sFactor * vFactor;
  }
  if (mode === "light") {
    if (s < 0.09 || v < 0.12) return 0;
    const sFactor = smoothstep(0.09, 0.24, s);
    const vFactor = smoothstep(0.12, 0.24, v);
    return sFactor * vFactor;
  }
  if (mode === "varsity") {
    if (s < 0.11 || v < 0.14) return 0;
    return smoothstep(0.11, 0.28, s) * smoothstep(0.14, 0.26, v);
  }
  // khaki: only protect high-brightness gold embroidery (called only inside the pocket flap box)
  if (s < 0.38 || v < 0.42) return 0;
  return smoothstep(0.38, 0.54, s) * smoothstep(0.42, 0.56, v);
}

function percentileFromHistogram(hist: Uint32Array, total: number, pct: number, fallback: number): number {
  if (total < 50) return fallback;
  const target = total * pct;
  let acc = 0;
  for (let i = 0; i < 256; i++) {
    acc += hist[i];
    if (acc >= target) return i;
  }
  return fallback;
}

function renderRecoloredGarment(
  img: HTMLImageElement,
  mode: GarmentMode,
  targetHex: string,
  secondaryHex?: string,
  preservePortraitCenter?: boolean,
  silhouettePolygon?: Point2D[],
  portraitBounds?: { x1: number; y1: number; x2: number; y2: number }
): string {
  const maxDim = 960;
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return img.src;

  ctx.drawImage(img, 0, 0, w, h);
  const imageData = ctx.getImageData(0, 0, w, h);
  const data = imageData.data;

  const targetRgb = hexToRgb(targetHex);
  const secondaryRgb = hexToRgb(secondaryHex || targetHex);
  const targetLum = 0.299 * targetRgb[0] + 0.587 * targetRgb[1] + 0.114 * targetRgb[2];

  // For white-on-white flatlays, use the exact silhouette mask; otherwise use studio shadow flood fill
  const usePolygon = Boolean(silhouettePolygon && silhouettePolygon.length >= 3);
  const subjectMask = usePolygon
    ? buildPolygonSubjectMask(silhouettePolygon!, w, h)
    : null;
  const bgAlpha = !usePolygon ? buildStudioBgMask(data, w, h, mode) : null;

  // Measure real garment luminance distribution (p05, p95) so folds map cleanly without blotches
  const lumHist = new Uint32Array(256);
  const sleeveHist = new Uint32Array(256);
  let fabricCount = 0;
  let sleeveCount = 0;

  for (let idx = 0; idx < w * h; idx++) {
    const inside = subjectMask ? subjectMask[idx] > 0.5 : bgAlpha![idx] < 0.5;
    if (!inside) continue;

    const p = idx * 4;
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    const lum = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
    const sat = Math.max(r, g, b) - Math.min(r, g, b);

    if (mode === "dark" && sat < 26 && lum < 92) {
      lumHist[lum]++;
      fabricCount++;
    } else if (mode === "khaki" && sat > 14 && lum > 50 && lum < 225) {
      lumHist[lum]++;
      fabricCount++;
    } else if (mode === "light" && sat < 14 && lum > 175) {
      lumHist[lum]++;
      fabricCount++;
    } else if (mode === "varsity") {
      if (sat < 24 && lum < 90) {
        lumHist[lum]++;
        fabricCount++;
      } else if (getGoldProtect(r, g, b, "varsity") > 0.35 && lum > 45 && lum < 245) {
        sleeveHist[lum]++;
        sleeveCount++;
      }
    }
  }

  const p05 = percentileFromHistogram(
    lumHist,
    fabricCount,
    0.05,
    mode === "light" ? 196 : mode === "khaki" ? 88 : 8
  );
  const p95 = percentileFromHistogram(
    lumHist,
    fabricCount,
    0.92,
    mode === "light" ? 242 : mode === "khaki" ? 192 : 66
  );
  // Keep a wide minimum denominator for dark garments so cotton grain/JPEG blocks never turn blotchy
  const lumSpan = mode === "dark" || mode === "varsity" ? Math.max(62, p95 - p05) : Math.max(30, p95 - p05);
  const refWhite = Math.max(228, percentileFromHistogram(lumHist, fabricCount, 0.88, 236));
  const khakiMid = Math.max(120, percentileFromHistogram(lumHist, fabricCount, 0.55, 152));

  const sleeveP05 = percentileFromHistogram(sleeveHist, sleeveCount, 0.06, 70);
  const sleeveP95 = percentileFromHistogram(sleeveHist, sleeveCount, 0.94, 215);
  const sleeveSpan = Math.max(36, sleeveP95 - sleeveP05);

  const changeVarsitySleeves =
    mode === "varsity" &&
    Boolean(secondaryHex) &&
    secondaryHex!.toLowerCase() !== "#e3b959";

  const pb = portraitBounds || { x1: 0.335, y1: 0.36, x2: 0.625, y2: 0.61 };
  const px1 = w * pb.x1;
  const px2 = w * pb.x2;
  const py1 = h * pb.y1;
  const py2 = h * pb.y2;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      const garmentMask = subjectMask ? subjectMask[idx] : 1 - bgAlpha![idx];
      if (garmentMask <= 0.01) continue;

      const p = idx * 4;
      const r = data[p];
      const g = data[p + 1];
      const b = data[p + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const satDiff = Math.max(r, g, b) - Math.min(r, g, b);

      // Protect metallic gold prints, embroidery, flames, lightning, cross (†), halo, sunset, and chain
      const goldProtect = getGoldProtect(r, g, b, mode);

      if (mode === "varsity") {
        // Tight bounds strictly covering the DON'S WORLD chest embroidery (keeps right sleeve edge clean)
        const isChestLogo = x > w * 0.525 && x < w * 0.635 && y > h * 0.295 && y < h * 0.42;
        const isCenterSnap = x > w * 0.48 && x < w * 0.52 && y > h * 0.2 && y < h * 0.88;

        if (goldProtect > 0.1) {
          if (changeVarsitySleeves && !isChestLogo && !isCenterSnap) {
            const sFold = clamp((lum - sleeveP05) / sleeveSpan, 0, 1);
            const [nr, ng, nb] = shadeLeatherColor(secondaryRgb, sFold);
            const blend = Math.min(1, goldProtect * 1.15) * garmentMask;
            data[p] = clamp(lerp(r, nr, blend));
            data[p + 1] = clamp(lerp(g, ng, blend));
            data[p + 2] = clamp(lerp(b, nb, blend));
          }
          continue;
        }

        // Strict luminance fade keeps floating shadow under jacket & neutral background untouched
        const fabricWeight = 1 - smoothstep(72, 96, lum);
        if (fabricWeight <= 0.01) continue;

        const fold = clamp((lum - p05) / lumSpan, 0, 1);
        const [nr, ng, nb] = shadeDarkFabric(targetRgb, fold);
        const blend = fabricWeight * garmentMask;
        data[p] = clamp(lerp(r, nr, blend));
        data[p + 1] = clamp(lerp(g, ng, blend));
        data[p + 2] = clamp(lerp(b, nb, blend));
        continue;
      }

      if (mode === "dark") {
        if (goldProtect >= 0.96) continue;
        // Strict dark-fabric gate blocks wall shadows & narrow sleeve-gap shadows plus bright cream cracks in gold lettering
        const fabricWeight = 1 - smoothstep(72, 96, lum);
        if (fabricWeight <= 0.01) continue;

        const fold = clamp((lum - p05) / lumSpan, 0, 1);
        const [nr, ng, nb] = shadeDarkFabric(targetRgb, fold);
        const blend = (1 - goldProtect) * fabricWeight * garmentMask;
        data[p] = clamp(lerp(r, nr, blend));
        data[p + 1] = clamp(lerp(g, ng, blend));
        data[p + 2] = clamp(lerp(b, nb, blend));
        continue;
      }

      if (mode === "khaki") {
        // Protect gold pocket embroidery ONLY inside the left cargo pocket flap box
        // (dark khaki creases have high warm saturation and must still recolour smoothly!)
        const inPocketBox = x > w * 0.23 && x < w * 0.34 && y > h * 0.33 && y < h * 0.38;
        const pocketProtect = inPocketBox ? goldProtect : 0;
        if (pocketProtect >= 0.95) continue;
        // Protect bright neutral studio background pixels
        if (satDiff < 12 && lum > 165) continue;

        const ratio = clamp(lum / khakiMid, 0.42, 1.24);
        const [tR, tG, tB] = targetRgb;
        let nr = clamp(tR * ratio);
        let ng = clamp(tG * ratio);
        let nb = clamp(tB * ratio);
        // Add subtle cool sheen on bright ridges for black/charcoal cargo pants
        if (targetLum < 45 && ratio > 0.98) {
          const sheen = (ratio - 0.98) * 65;
          nr = clamp(nr + sheen);
          ng = clamp(ng + sheen);
          nb = clamp(nb + sheen);
        }
        const blend = (1 - pocketProtect) * garmentMask;
        data[p] = clamp(lerp(r, nr, blend));
        data[p + 1] = clamp(lerp(g, ng, blend));
        data[p + 2] = clamp(lerp(b, nb, blend));
        continue;
      }

      // mode === "light" (white cotton tee with transparent DTG artwork)
      if (goldProtect >= 0.96) continue;

      let portraitKeep = 0;
      if (preservePortraitCenter && x >= px1 && x <= px2 && y >= py1 && y <= py2) {
        // Only protect the actual dark/grey/warm portrait bust — white tee cotton between halo rays dyes cleanly!
        const nonWhiteLum = 1 - smoothstep(166, 196, lum);
        const colorPart = smoothstep(8, 22, satDiff);
        portraitKeep = Math.max(nonWhiteLum, colorPart);
        if (portraitKeep >= 0.98) {
          // On a very dark tee, gently boost portrait midtones so face & sunglasses remain crisp
          if (targetLum < 45 && lum > 18 && lum < 170) {
            data[p] = clamp(r + 18);
            data[p + 1] = clamp(g + 18);
            data[p + 2] = clamp(b + 18);
          }
          continue;
        }
      }

      const [nr, ng, nb] = shadeLightFabric(targetRgb, lum, refWhite);
      const blend = (1 - goldProtect) * (1 - portraitKeep) * garmentMask;
      data[p] = clamp(lerp(r, nr, blend));
      data[p + 1] = clamp(lerp(g, ng, blend));
      data[p + 2] = clamp(lerp(b, nb, blend));
    }
  }

  ctx.putImageData(imageData, 0, 0);
  return canvas.toDataURL("image/jpeg", 0.94);
}

export default function GarmentImage({
  src,
  alt,
  mode,
  targetHex,
  secondaryHex,
  isDefaultColor,
  className = "h-full w-full object-cover",
  preservePortraitCenter = false,
  silhouettePolygon,
  portraitBounds,
}: GarmentImageProps) {
  const polyKey = silhouettePolygon ? silhouettePolygon.length.toString() : "";
  const cacheKey = `${CACHE_VERSION}|${src}|${mode}|${targetHex}|${secondaryHex || ""}|${preservePortraitCenter ? "p" : ""}|${polyKey}`;
  const [displaySrc, setDisplaySrc] = useState<string>(() => {
    if (isDefaultColor) return src;
    return variantCache.get(cacheKey) || src;
  });

  useEffect(() => {
    if (isDefaultColor) {
      setDisplaySrc(src);
      return;
    }
    const cached = variantCache.get(cacheKey);
    if (cached) {
      setDisplaySrc(cached);
      return;
    }

    let cancelled = false;
    loadImage(src)
      .then((img) => {
        if (cancelled) return;
        try {
          const url = renderRecoloredGarment(
            img,
            mode,
            targetHex,
            secondaryHex,
            preservePortraitCenter,
            silhouettePolygon,
            portraitBounds
          );
          variantCache.set(cacheKey, url);
          if (!cancelled) setDisplaySrc(url);
        } catch {
          if (!cancelled) setDisplaySrc(src);
        }
      })
      .catch(() => {
        if (!cancelled) setDisplaySrc(src);
      });

    return () => {
      cancelled = true;
    };
  }, [
    src,
    mode,
    targetHex,
    secondaryHex,
    isDefaultColor,
    preservePortraitCenter,
    silhouettePolygon,
    portraitBounds,
    cacheKey,
  ]);

  return (
    <img
      src={displaySrc}
      alt={alt}
      referrerPolicy="no-referrer"
      className={className}
    />
  );
}
