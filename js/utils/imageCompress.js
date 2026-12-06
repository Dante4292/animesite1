export const DEFAULT_AVATAR_MAX_DIM = 512;
export const DEFAULT_BG_MAX_DIM = 1920;
export const DEFAULT_COMPRESS_QUALITY = 0.82;

export function computeCompressedDimensions(width, height, maxDimension = DEFAULT_AVATAR_MAX_DIM) {
  const w = Number(width);
  const h = Number(height);
  const maxDim = Math.max(32, Math.round(Number(maxDimension) || DEFAULT_AVATAR_MAX_DIM));

  if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) {
    return { width: maxDim, height: maxDim, resized: false };
  }

  if (w <= maxDim && h <= maxDim) {
    return { width: Math.round(w), height: Math.round(h), resized: false };
  }

  const ratio = Math.min(maxDim / w, maxDim / h);
  return {
    width: Math.max(1, Math.round(w * ratio)),
    height: Math.max(1, Math.round(h * ratio)),
    resized: true,
  };
}

export function estimateDataUrlBytes(dataUrl) {
  const str = String(dataUrl || '');
  const commaIdx = str.indexOf(',');
  if (commaIdx === -1) return 0;
  const base64 = str.slice(commaIdx + 1);
  return Math.floor((base64.length * 3) / 4);
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener('load', () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read file as Data URL'));
      }
    });
    reader.addEventListener('error', () => {
      reject(new Error('FileReader error'));
    });
    reader.readAsDataURL(file);
  });
}

function loadImageElement(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.addEventListener('load', () => resolve(img));
    img.addEventListener('error', () => reject(new Error('Image decode failed')));
    img.src = src;
  });
}

export async function compressImageFile(
  file,
  {
    maxDimension = DEFAULT_AVATAR_MAX_DIM,
    quality = DEFAULT_COMPRESS_QUALITY,
    preserveGif = true,
  } = {}
) {
  if (!file) {
    throw new Error('No file provided');
  }

  const originalBytes = Number(file.size) || 0;
  const mime = String(file.type || '').toLowerCase();

  if (preserveGif && mime === 'image/gif') {
    const dataUrl = await readFileAsDataUrl(file);
    return {
      dataUrl,
      originalBytes,
      compressedBytes: estimateDataUrlBytes(dataUrl),
      compressed: false,
      width: 0,
      height: 0,
    };
  }

  const rawDataUrl = await readFileAsDataUrl(file);

  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    return {
      dataUrl: rawDataUrl,
      originalBytes,
      compressedBytes: estimateDataUrlBytes(rawDataUrl),
      compressed: false,
      width: 0,
      height: 0,
    };
  }

  try {
    const img = await loadImageElement(rawDataUrl);
    const dims = computeCompressedDimensions(
      img.naturalWidth || img.width,
      img.naturalHeight || img.height,
      maxDimension
    );

    const canvas = document.createElement('canvas');
    canvas.width = dims.width;
    canvas.height = dims.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return {
        dataUrl: rawDataUrl,
        originalBytes,
        compressedBytes: estimateDataUrlBytes(rawDataUrl),
        compressed: false,
        width: dims.width,
        height: dims.height,
      };
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, dims.width, dims.height);

    const safeQuality = Math.min(0.95, Math.max(0.45, Number(quality) || DEFAULT_COMPRESS_QUALITY));
    let output = canvas.toDataURL('image/webp', safeQuality);
    if (!output.startsWith('data:image/webp')) {
      output = canvas.toDataURL('image/jpeg', safeQuality);
    }

    const compressedBytes = estimateDataUrlBytes(output);
    const rawBytes = estimateDataUrlBytes(rawDataUrl);

    if (!dims.resized && compressedBytes >= rawBytes) {
      return {
        dataUrl: rawDataUrl,
        originalBytes,
        compressedBytes: rawBytes,
        compressed: false,
        width: dims.width,
        height: dims.height,
      };
    }

    return {
      dataUrl: output,
      originalBytes,
      compressedBytes,
      compressed: true,
      width: dims.width,
      height: dims.height,
    };
  } catch {
    return {
      dataUrl: rawDataUrl,
      originalBytes,
      compressedBytes: estimateDataUrlBytes(rawDataUrl),
      compressed: false,
      width: 0,
      height: 0,
    };
  }
}
