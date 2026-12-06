function toHex2(n) {
  return Math.max(0, Math.min(255, Math.round(n)))
    .toString(16)
    .padStart(2, '0')
    .toUpperCase();
}

export function extractDominantColorFromRgba(rgbaPixels) {
  if (!rgbaPixels || rgbaPixels.length < 4) return null;

  const buckets = new Map();
  let opaqueCount = 0;
  let totalR = 0;
  let totalG = 0;
  let totalB = 0;

  for (let i = 0; i + 3 < rgbaPixels.length; i += 4) {
    const r = rgbaPixels[i];
    const g = rgbaPixels[i + 1];
    const b = rgbaPixels[i + 2];
    const a = rgbaPixels[i + 3];
    if (a < 128) continue;

    opaqueCount += 1;
    totalR += r;
    totalG += g;
    totalB += b;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const sat = max === 0 ? 0 : (max - min) / max;
    const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;

    const lumWeight = lum < 0.06 || lum > 0.96 ? 0.35 : 1;
    const weight = (1 + sat * 3.2) * lumWeight;

    const key = `${r >> 4}_${g >> 4}_${b >> 4}`;
    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = { score: 0, count: 0, rSum: 0, gSum: 0, bSum: 0 };
      buckets.set(key, bucket);
    }
    bucket.score += weight;
    bucket.count += 1;
    bucket.rSum += r;
    bucket.gSum += g;
    bucket.bSum += b;
  }

  if (opaqueCount === 0) return null;

  let best = null;
  for (const bucket of buckets.values()) {
    if (!best || bucket.score > best.score) {
      best = bucket;
    }
  }

  if (!best || best.count === 0) {
    return `#${toHex2(totalR / opaqueCount)}${toHex2(totalG / opaqueCount)}${toHex2(totalB / opaqueCount)}`;
  }

  const avgR = best.rSum / best.count;
  const avgG = best.gSum / best.count;
  const avgB = best.bSum / best.count;
  return `#${toHex2(avgR)}${toHex2(avgG)}${toHex2(avgB)}`;
}

export function extractDominantColorFromImageUrl(imageUrl) {
  const cleanUrl = String(imageUrl || '').trim();
  if (!cleanUrl || typeof Image === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve({ hex: null, reason: 'empty' });
  }

  return new Promise((resolve) => {
    const img = new Image();
    if (!cleanUrl.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }

    img.addEventListener('load', () => {
      try {
        const size = 32;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve({ hex: null, reason: 'canvas' });
          return;
        }
        ctx.drawImage(img, 0, 0, size, size);
        const data = ctx.getImageData(0, 0, size, size).data;
        const hex = extractDominantColorFromRgba(data);
        resolve(hex ? { hex } : { hex: null, reason: 'empty' });
      } catch {
        resolve({ hex: null, reason: 'cors' });
      }
    });

    img.addEventListener('error', () => {
      resolve({ hex: null, reason: 'load' });
    });

    img.src = cleanUrl;
  });
}
