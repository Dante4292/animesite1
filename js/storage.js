/* Модуль сохранения и восстановления настроек сайта (фон и оформление). */

import { restoreAccent } from './theme/accents.js';
import { restoreGradientMode } from './theme/gradientMode.js';
import { restoreShapeMode } from './theme/shapeMode.js';

export const STORAGE_KEYS = {
  customBg: 'aniframe_custom_bg',
};

export function applyCustomBackground(url) {
  const cleanUrl = String(url || '').trim();
  if (typeof document !== 'undefined') {
    if (cleanUrl) {
      const safeUrl = cleanUrl.replace(/"/g, '%22').replace(/\)/g, '%29');
      document.documentElement.style.setProperty('--custom-bg-image', `url("${safeUrl}")`);
      document.documentElement.classList.add('has-custom-bg');
    } else {
      document.documentElement.style.setProperty('--custom-bg-image', 'none');
      document.documentElement.classList.remove('has-custom-bg');
    }
  }
  try {
    if (typeof localStorage !== 'undefined') {
      if (cleanUrl) {
        localStorage.setItem(STORAGE_KEYS.customBg, cleanUrl);
      } else {
        localStorage.removeItem(STORAGE_KEYS.customBg);
      }
    }
  } catch {
    // ignore storage errors
  }
  return cleanUrl;
}

export function loadCustomBackground() {
  try {
    if (typeof localStorage === 'undefined') return '';
    return localStorage.getItem(STORAGE_KEYS.customBg) || '';
  } catch {
    return '';
  }
}

export function restorePreferences() {
  restoreAccent();
  restoreShapeMode();
  restoreGradientMode();
  const savedBg = loadCustomBackground();
  if (savedBg) {
    applyCustomBackground(savedBg);
  }
  return savedBg;
}
