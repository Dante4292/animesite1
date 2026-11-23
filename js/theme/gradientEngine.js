/* Чистая логика двухцветного градиента: расчёт оттенков, HEX-нормализация,
   контраст текста, 4 режима покрытия (Хром, Металлик, Хамелеон, Матовый) и localStorage. */

import { ACCENT_OPTIONS, normalizeAccent } from './accents.js';

export const GRADIENT_STORAGE_KEY = 'aniframe_gradient_mode';
export const DEFAULT_GRADIENT_COLOR_1 = 'crimson';
export const DEFAULT_GRADIENT_COLOR_2 = 'aquamarine';
export const DEFAULT_GRADIENT_FINISH = 'matte';

export const GRADIENT_FINISH_MODES = [
  { key: 'chrome', label: 'Хром' },
  { key: 'metallic', label: 'Металлик' },
  { key: 'chameleon', label: 'Хамелеон' },
  { key: 'matte', label: 'Матовый' },
];

export function isValidHexColor(value) {
  const clean = String(value || '').trim();
  const withHash = clean.startsWith('#') ? clean : `#${clean}`;
  return /^#[0-9a-fA-F]{6}$/.test(withHash);
}

export function normalizeHexColor(value) {
  const clean = String(value || '').trim();
  const withHash = clean.startsWith('#') ? clean : `#${clean}`;
  return /^#[0-9a-fA-F]{6}$/.test(withHash) ? withHash.toUpperCase() : '';
}

export function normalizeGradientColor(value, fallbackKey) {
  const hex = normalizeHexColor(value);
  if (hex) return hex;
  if (ACCENT_OPTIONS.some((item) => item.key === value)) {
    return value;
  }
  return normalizeAccent(fallbackKey);
}

export function normalizeGradientFinish(value) {
  const found = GRADIENT_FINISH_MODES.find((item) => item.key === value);
  return found ? found.key : DEFAULT_GRADIENT_FINISH;
}

export function resolveGradientColorMeta(value, fallbackKey = DEFAULT_GRADIENT_COLOR_1) {
  const hex = normalizeHexColor(value);
  if (hex) {
    return {
      value: hex,
      hex,
      label: `Свой (${hex})`,
      isCustom: true,
    };
  }
  const key = normalizeAccent(value || fallbackKey);
  const found = ACCENT_OPTIONS.find((item) => item.key === key) || ACCENT_OPTIONS[0];
  return {
    value: found.key,
    hex: found.color.toUpperCase(),
    label: found.label,
    isCustom: false,
  };
}

function hexToRgb(hex) {
  const clean = normalizeHexColor(hex).replace('#', '') || '8B5CF6';
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function rgbToHex({ r, g, b }) {
  const clamp = (n) => Math.max(0, Math.min(255, Math.round(n)));
  const toHex = (n) => clamp(n).toString(16).padStart(2, '0').toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function mixHexColors(hex1, hex2, ratio = 0.5) {
  const t = Math.max(0, Math.min(1, ratio));
  const c1 = hexToRgb(hex1);
  const c2 = hexToRgb(hex2);
  return rgbToHex({
    r: c1.r + (c2.r - c1.r) * t,
    g: c1.g + (c2.g - c1.g) * t,
    b: c1.b + (c2.b - c1.b) * t,
  });
}

function rgbToHsl({ r, g, b }) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      default:
        h = (rn - gn) / d + 4;
        break;
    }
    h /= 6;
  }

  return { h: h * 360, s, l };
}

function hslToHex({ h, s, l }) {
  const hue = ((h % 360) + 360) % 360 / 360;
  const sat = Math.max(0, Math.min(1, s));
  const lig = Math.max(0, Math.min(1, l));

  if (sat === 0) {
    const v = Math.round(lig * 255);
    return rgbToHex({ r: v, g: v, b: v });
  }

  const hue2rgb = (p, q, t) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };

  const q = lig < 0.5 ? lig * (1 + sat) : lig + sat - lig * sat;
  const p = 2 * lig - q;

  return rgbToHex({
    r: hue2rgb(p, q, hue + 1 / 3) * 255,
    g: hue2rgb(p, q, hue) * 255,
    b: hue2rgb(p, q, hue - 1 / 3) * 255,
  });
}

function shiftHueHex(hex, degOffset) {
  const hsl = rgbToHsl(hexToRgb(hex));
  return hslToHex({
    h: hsl.h + degOffset,
    s: Math.max(hsl.s, 0.58),
    l: Math.max(0.42, Math.min(0.64, hsl.l)),
  });
}

function hexToLinearChannel(c) {
  const srgb = c / 255;
  return srgb <= 0.03928 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
}

export function computeHexLuminance(hex) {
  const clean = normalizeHexColor(hex).replace('#', '');
  if (clean.length !== 6) return 0.2;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (
    0.2126 * hexToLinearChannel(r) +
    0.7152 * hexToLinearChannel(g) +
    0.0722 * hexToLinearChannel(b)
  );
}

export function getGradientContrast(hex1, hex2, finish = DEFAULT_GRADIENT_FINISH) {
  const baseLum = (computeHexLuminance(hex1) + computeHexLuminance(hex2)) / 2;
  const lumBoost = finish === 'chrome' ? 0.06 : 0;
  return baseLum + lumBoost > 0.42 ? 'dark' : 'light';
}

export function buildGradientCss(hex1, hex2, finish = DEFAULT_GRADIENT_FINISH) {
  const c1 = normalizeHexColor(hex1) || '#E11D48';
  const c2 = normalizeHexColor(hex2) || '#2DD4BF';
  const mode = normalizeGradientFinish(finish);

  if (mode === 'chrome') {
    const deep1 = mixHexColors(c1, '#0D0D12', 0.28);
    const brightMid = mixHexColors(mixHexColors(c1, c2, 0.5), '#FFFFFF', 0.46);
    const mirrorCut = mixHexColors(mixHexColors(c1, c2, 0.52), '#0D0D12', 0.22);
    const brightEnd = mixHexColors(c2, '#FFFFFF', 0.26);
    return `linear-gradient(135deg, ${deep1} 0%, ${c1} 22%, ${brightMid} 47%, ${mirrorCut} 52%, ${c2} 78%, ${brightEnd} 100%)`;
  }

  if (mode === 'metallic') {
    const dark1 = mixHexColors(c1, '#0F0F14', 0.22);
    const sheen1 = mixHexColors(c1, '#FFFFFF', 0.22);
    const mid = mixHexColors(c1, c2, 0.5);
    const dark2 = mixHexColors(c2, '#0F0F14', 0.2);
    return `linear-gradient(125deg, ${dark1} 0%, ${c1} 24%, ${sheen1} 42%, ${mid} 58%, ${dark2} 78%, ${c2} 100%)`;
  }

  if (mode === 'chameleon') {
    const midMix = mixHexColors(c1, c2, 0.5);
    const prismA = shiftHueHex(midMix, 54);
    const prismB = shiftHueHex(midMix, -54);
    return `linear-gradient(135deg, ${c1} 0%, ${prismA} 36%, ${prismB} 68%, ${c2} 100%)`;
  }

  // matte (Матовый)
  const softMid = mixHexColors(c1, c2, 0.5);
  return `linear-gradient(135deg, ${c1} 0%, ${softMid} 50%, ${c2} 100%)`;
}

export function createDefaultGradientState() {
  return {
    enabled: false,
    color1: DEFAULT_GRADIENT_COLOR_1,
    color2: DEFAULT_GRADIENT_COLOR_2,
    finish: DEFAULT_GRADIENT_FINISH,
  };
}

export function normalizeGradientState(raw) {
  const defaults = createDefaultGradientState();
  if (!raw || typeof raw !== 'object') return defaults;
  return {
    enabled: Boolean(raw.enabled),
    color1: normalizeGradientColor(raw.color1, defaults.color1),
    color2: normalizeGradientColor(raw.color2, defaults.color2),
    finish: normalizeGradientFinish(raw.finish),
  };
}

export function applyGradientMode(nextState) {
  const state = normalizeGradientState(nextState);
  const meta1 = resolveGradientColorMeta(state.color1, DEFAULT_GRADIENT_COLOR_1);
  const meta2 = resolveGradientColorMeta(state.color2, DEFAULT_GRADIENT_COLOR_2);
  const contrastMode = getGradientContrast(meta1.hex, meta2.hex, state.finish);
  const contrastHex = contrastMode === 'dark' ? '#111114' : '#FFFFFF';
  const gradientCss = buildGradientCss(meta1.hex, meta2.hex, state.finish);

  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    root.setAttribute('data-gradient', state.enabled ? 'on' : 'off');
    root.setAttribute('data-gradient-finish', state.finish);
    root.setAttribute('data-gradient-contrast', contrastMode);

    if (state.enabled) {
      root.style.setProperty('--gradient-start', meta1.hex);
      root.style.setProperty('--gradient-end', meta2.hex);
      root.style.setProperty('--gradient-contrast', contrastHex);
      root.style.setProperty('--accent-gradient', gradientCss);
    } else {
      root.style.removeProperty('--gradient-start');
      root.style.removeProperty('--gradient-end');
      root.style.removeProperty('--gradient-contrast');
      root.style.removeProperty('--accent-gradient');
    }
  }

  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(GRADIENT_STORAGE_KEY, JSON.stringify(state));
    }
  } catch {
    // ignore storage restrictions
  }

  return state;
}

export function loadGradientState() {
  try {
    if (typeof localStorage === 'undefined') return createDefaultGradientState();
    const raw = localStorage.getItem(GRADIENT_STORAGE_KEY);
    if (!raw) return createDefaultGradientState();
    return normalizeGradientState(JSON.parse(raw));
  } catch {
    return createDefaultGradientState();
  }
}

export function restoreGradientMode() {
  return applyGradientMode(loadGradientState());
}
