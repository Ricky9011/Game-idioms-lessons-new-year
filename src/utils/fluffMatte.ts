/**
 * Pure pixel-level alpha matting & white-halo decontamination for 3D character cutouts.
 * Uses border flood-fill so interior white pixels (like eyes and teeth) are 100% preserved,
 * then applies soft edge feathering + color un-premultiplication against pure white (#FFFFFF)
 * so fur fringes blend seamlessly over dark backgrounds.
 */

export interface MatteOptions {
  /** Luminance threshold above which low-chroma exterior pixels are considered background */
  whiteThreshold?: number;
  /** Maximum channel spread (max(r,g,b) - min(r,g,b)) for pure background flood fill */
  chromaThreshold?: number;
  /** Number of edge dilation rings around exterior mask to de-fringe fur strands */
  fringeRings?: number;
}

export function computeChroma(r: number, g: number, b: number): number {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return max - min;
}

export function isNearWhiteBackground(
  r: number,
  g: number,
  b: number,
  whiteThreshold = 236,
  chromaThreshold = 24
): boolean {
  const minC = Math.min(r, g, b);
  return minC >= whiteThreshold && computeChroma(r, g, b) <= chromaThreshold;
}

/**
 * Decontaminates a boundary pixel blended with pure white (255, 255, 255).
 * Given observed C = a * F + (1 - a) * 255, recovers F = (C - (1 - a) * 255) / a.
 */
export function decontaminateWhitePixel(
  r: number,
  g: number,
  b: number,
  alphaNorm: number
): [number, number, number] {
  if (alphaNorm <= 0.02) return [r, g, b];
  const inv = 1 - alphaNorm;
  const nr = Math.max(0, Math.min(255, Math.round((r - inv * 255) / alphaNorm)));
  const ng = Math.max(0, Math.min(255, Math.round((g - inv * 255) / alphaNorm)));
  const nb = Math.max(0, Math.min(255, Math.round((b - inv * 255) / alphaNorm)));
  return [nr, ng, nb];
}

/**
 * Mutates an RGBA Uint8ClampedArray in-place to remove exterior white background
 * and softly de-fringe fur edges while preserving interior white eyes & teeth.
 */
export function matteWhiteBackgroundPixels(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  options: MatteOptions = {}
): void {
  const whiteThreshold = options.whiteThreshold ?? 234;
  const chromaThreshold = options.chromaThreshold ?? 28;
  const fringeRings = options.fringeRings ?? 3;

  const total = width * height;
  // 0 = unknown/foreground, 1 = confirmed exterior white background, 2 = fringe ring
  const mask = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const trySeed = (idx: number) => {
    if (mask[idx] !== 0) return;
    const p = idx * 4;
    if (isNearWhiteBackground(data[p], data[p + 1], data[p + 2], whiteThreshold, chromaThreshold)) {
      mask[idx] = 1;
      queue[tail++] = idx;
    }
  };

  // Seed along all 4 image edges
  for (let x = 0; x < width; x++) {
    trySeed(x);
    trySeed((height - 1) * width + x);
  }
  for (let y = 1; y < height - 1; y++) {
    trySeed(y * width);
    trySeed(y * width + (width - 1));
  }

  // BFS flood fill for exterior white background
  while (head < tail) {
    const idx = queue[head++];
    const x = idx % width;
    const y = (idx - x) / width;

    if (x > 0) trySeed(idx - 1);
    if (x < width - 1) trySeed(idx + 1);
    if (y > 0) trySeed(idx - width);
    if (y < height - 1) trySeed(idx + width);
  }

  // Clear exterior pixels to fully transparent
  for (let i = 0; i < total; i++) {
    if (mask[i] === 1) {
      data[i * 4 + 3] = 0;
    }
  }

  // Multi-ring soft fur edge decontamination
  let currentFrontier: number[] = [];
  for (let i = 0; i < total; i++) {
    if (mask[i] !== 0) continue;
    const x = i % width;
    const y = (i - x) / width;
    if (
      (x > 0 && mask[i - 1] === 1) ||
      (x < width - 1 && mask[i + 1] === 1) ||
      (y > 0 && mask[i - width] === 1) ||
      (y < height - 1 && mask[i + width] === 1)
    ) {
      mask[i] = 2;
      currentFrontier.push(i);
    }
  }

  for (let ring = 0; ring < fringeRings && currentFrontier.length > 0; ring++) {
    const nextFrontier: number[] = [];
    const ringStrength = 1 - ring / (fringeRings + 0.5);

    for (let k = 0; k < currentFrontier.length; k++) {
      const idx = currentFrontier[k];
      const p = idx * 4;
      const r = data[p];
      const g = data[p + 1];
      const b = data[p + 2];

      // Measure how close this fur-edge pixel is to white
      const minC = Math.min(r, g, b);
      const chroma = computeChroma(r, g, b);
      // Pure white has minC = 255, chroma = 0
      const whiteness = Math.max(0, (minC - 165) / 90);
      const lowChromaFactor = Math.max(0, 1 - chroma / 85);
      const bgMix = whiteness * (0.55 + 0.45 * lowChromaFactor) * ringStrength;

      if (bgMix > 0.04) {
        const newAlpha = Math.max(0, Math.min(1, 1 - bgMix * 1.15));
        const [nr, ng, nb] = decontaminateWhitePixel(r, g, b, Math.max(0.22, newAlpha));
        data[p] = nr;
        data[p + 1] = ng;
        data[p + 2] = nb;
        data[p + 3] = Math.round(newAlpha * 255);
      }

      if (ring < fringeRings - 1) {
        const x = idx % width;
        const y = (idx - x) / width;
        const neighbors = [
          x > 0 ? idx - 1 : -1,
          x < width - 1 ? idx + 1 : -1,
          y > 0 ? idx - width : -1,
          y < height - 1 ? idx + width : -1,
        ];
        for (const nIdx of neighbors) {
          if (nIdx >= 0 && mask[nIdx] === 0) {
            mask[nIdx] = 2;
            nextFrontier.push(nIdx);
          }
        }
      }
    }
    currentFrontier = nextFrontier;
  }
}

const matteCache = new Map<string, Promise<string>>();

/**
 * Loads an image in the browser, runs flood-fill white background matting
 * and fur-edge decontamination on an offscreen canvas, and returns a PNG data URL.
 */
export function loadMattedCharacterImage(src: string): Promise<string> {
  const existing = matteCache.get(src);
  if (existing) return existing;

  const promise = new Promise<string>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        // Cap working size at 900px height for crisp retina fidelity & fast processing
        const maxH = 900;
        const scale = img.naturalHeight > maxH ? maxH / img.naturalHeight : 1;
        const w = Math.max(1, Math.round(img.naturalWidth * scale));
        const h = Math.max(1, Math.round(img.naturalHeight * scale));

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve(src);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const imageData = ctx.getImageData(0, 0, w, h);
        matteWhiteBackgroundPixels(imageData.data, w, h, {
          whiteThreshold: 232,
          chromaThreshold: 30,
          fringeRings: 4,
        });
        ctx.putImageData(imageData, 0, 0);
        resolve(canvas.toDataURL('image/png'));
      } catch {
        resolve(src);
      }
    };
    img.onerror = () => resolve(src);
    img.src = src;
  });

  matteCache.set(src, promise);
  return promise;
}
