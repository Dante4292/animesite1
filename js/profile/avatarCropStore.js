import { readJsonStorage, writeJsonStorage } from '../storage.js';

const AVATAR_CROP_STORAGE_KEY = 'anime_avatar_crops_v1';
const MAX_CROP_ENTRIES = 16;

const memoryCropMap = new Map();

export function fingerprintAvatarUrl(avatarUrl) {
  const str = String(avatarUrl || '').trim();
  if (!str) return '';
  let hash = 2166136261;
  const step = Math.max(1, Math.floor(str.length / 256));
  for (let i = 0; i < str.length; i += step) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `${str.length}_${(hash >>> 0).toString(36)}`;
}

export function normalizeCropBox(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const x = Number(raw.x);
  const y = Number(raw.y);
  const w = Number(raw.w);
  const h = Number(raw.h);
  if (
    !Number.isFinite(x) ||
    !Number.isFinite(y) ||
    !Number.isFinite(w) ||
    !Number.isFinite(h)
  ) {
    return null;
  }
  if (w <= 0.01 || h <= 0.01 || w > 1.001 || h > 1.001) return null;
  const clampedW = Math.min(1, Math.max(0.01, w));
  const clampedH = Math.min(1, Math.max(0.01, h));
  const clampedX = Math.min(1 - clampedW, Math.max(0, x));
  const clampedY = Math.min(1 - clampedH, Math.max(0, y));
  return {
    x: Number(clampedX.toFixed(5)),
    y: Number(clampedY.toFixed(5)),
    w: Number(clampedW.toFixed(5)),
    h: Number(clampedH.toFixed(5)),
  };
}

export function computeNormalizedCrop(cropRect, naturalWidth, naturalHeight) {
  const nw = Math.max(1, Number(naturalWidth) || 1);
  const nh = Math.max(1, Number(naturalHeight) || 1);
  if (!cropRect) return null;
  return normalizeCropBox({
    x: cropRect.sx / nw,
    y: cropRect.sy / nh,
    w: cropRect.sw / nw,
    h: cropRect.sh / nh,
  });
}

function loadStoredCropMap() {
  const raw = readJsonStorage(AVATAR_CROP_STORAGE_KEY, null);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  return raw;
}

export function saveAvatarCropRect(avatarUrl, crop) {
  const key = fingerprintAvatarUrl(avatarUrl);
  const clean = normalizeCropBox(crop);
  if (!key) return null;
  if (!clean) {
    clearAvatarCropRect(avatarUrl);
    return null;
  }
  memoryCropMap.set(key, clean);
  const stored = loadStoredCropMap();
  stored[key] = clean;
  const keys = Object.keys(stored);
  if (keys.length > MAX_CROP_ENTRIES) {
    keys.slice(0, keys.length - MAX_CROP_ENTRIES).forEach((oldKey) => {
      delete stored[oldKey];
    });
  }
  writeJsonStorage(AVATAR_CROP_STORAGE_KEY, stored);
  return clean;
}

export function getAvatarCropRect(avatarUrl) {
  const key = fingerprintAvatarUrl(avatarUrl);
  if (!key) return null;
  if (memoryCropMap.has(key)) {
    return memoryCropMap.get(key);
  }
  const stored = loadStoredCropMap();
  const clean = normalizeCropBox(stored[key]);
  if (clean) {
    memoryCropMap.set(key, clean);
  }
  return clean;
}

export function clearAvatarCropRect(avatarUrl) {
  const key = fingerprintAvatarUrl(avatarUrl);
  if (!key) return;
  memoryCropMap.delete(key);
  const stored = loadStoredCropMap();
  if (key in stored) {
    delete stored[key];
    writeJsonStorage(AVATAR_CROP_STORAGE_KEY, stored);
  }
}

export function applyAvatarCropToImage(boxEl, imgEl, avatarUrl) {
  if (!boxEl || !imgEl) return false;
  const crop = getAvatarCropRect(avatarUrl);
  if (!crop) {
    boxEl.classList.remove('has-cropped-avatar');
    imgEl.classList.remove('is-cropped');
    imgEl.style.width = '';
    imgEl.style.height = '';
    imgEl.style.left = '';
    imgEl.style.top = '';
    return false;
  }

  boxEl.classList.add('has-cropped-avatar');
  imgEl.classList.add('is-cropped');
  imgEl.style.width = `${(100 / crop.w).toFixed(4)}%`;
  imgEl.style.height = `${(100 / crop.h).toFixed(4)}%`;
  imgEl.style.left = `${(-(crop.x / crop.w) * 100).toFixed(4)}%`;
  imgEl.style.top = `${(-(crop.y / crop.h) * 100).toFixed(4)}%`;
  return true;
}
