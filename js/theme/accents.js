import { t, translateAccentLabel } from '../i18n/index.js';
import { getAccountStorageKey } from '../utils/accountScope.js';
import { createSavedTemplatesBlock } from './themeTemplates.js';

export const ACCENT_STORAGE_KEY = 'anime_accent';
export const DEFAULT_ACCENT = 'purple';

export const CORE_ACCENT_OPTIONS = [
  { key: 'crimson', label: 'Малиновый', color: '#E11D48' },
  { key: 'aquamarine', label: 'Аквамариновый', color: '#2DD4BF' },
  { key: 'purple', label: 'Фиолетовый', color: '#8B5CF6' },
];

export const EXTRA_ACCENT_OPTIONS = [
  { key: 'orange', label: 'Оранжевый', color: '#F97316' },
  { key: 'blue', label: 'Синий', color: '#3B82F6' },
  { key: 'yellow', label: 'Жёлтый', color: '#EAB308' },
  { key: 'gray', label: 'Серый', color: '#9CA3AF' },
  { key: 'white', label: 'Белый', color: '#F4F4F5' },
  { key: 'olive', label: 'Оливковый', color: '#84A93C' },
  { key: 'soft-pink', label: 'Нежно-розовый', color: '#F9A8D4' },
];

export const ACCENT_OPTIONS = [...CORE_ACCENT_OPTIONS, ...EXTRA_ACCENT_OPTIONS];

export function normalizeHexAccent(value) {
  const raw = String(value || '').trim();
  const withHash = raw.startsWith('#') ? raw : `#${raw}`;
  return /^#[0-9a-fA-F]{6}$/.test(withHash) ? withHash.toUpperCase() : '';
}

export function isCustomHexAccent(value) {
  return normalizeHexAccent(value) !== '';
}

export function isExtraAccent(key) {
  return EXTRA_ACCENT_OPTIONS.some((item) => item.key === key);
}

export function normalizeAccent(keyOrHex) {
  const found = ACCENT_OPTIONS.find((item) => item.key === keyOrHex);
  if (found) return found.key;
  const hex = normalizeHexAccent(keyOrHex);
  if (hex) return hex;
  return DEFAULT_ACCENT;
}

export function getAccentHex(keyOrHex) {
  const normalized = normalizeAccent(keyOrHex);
  const found = ACCENT_OPTIONS.find((item) => item.key === normalized);
  return found ? found.color.toUpperCase() : normalized;
}

function hexChannelToLinear(c) {
  const srgb = c / 255;
  return srgb <= 0.03928 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
}

export function getAccentContrastForHex(hex) {
  const clean = normalizeHexAccent(hex).replace('#', '');
  if (clean.length !== 6) return '#FFFFFF';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const lum =
    0.2126 * hexChannelToLinear(r) +
    0.7152 * hexChannelToLinear(g) +
    0.0722 * hexChannelToLinear(b);
  return lum > 0.42 ? '#111114' : '#FFFFFF';
}

export function computeHoverHex(hex) {
  const clean = normalizeHexAccent(hex).replace('#', '');
  if (clean.length !== 6) return '#7C3AED';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const darken = (v) => Math.max(0, Math.round(v * 0.85)).toString(16).padStart(2, '0');
  return `#${darken(r)}${darken(g)}${darken(b)}`.toUpperCase();
}

export function getActiveAccent() {
  if (typeof document === 'undefined') return DEFAULT_ACCENT;
  const attr = document.documentElement.getAttribute('data-accent');
  if (attr === 'custom') {
    return normalizeAccent(document.documentElement.dataset.accentHex || DEFAULT_ACCENT);
  }
  return normalizeAccent(attr);
}

export function applyAccent(accentKeyOrHex) {
  const normalized = normalizeAccent(accentKeyOrHex);
  const isCustom = isCustomHexAccent(normalized);

  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    if (isCustom) {
      const contrastHex = getAccentContrastForHex(normalized);
      const hoverHex = computeHoverHex(normalized);
      root.setAttribute('data-accent', 'custom');
      root.setAttribute('data-accent-contrast', contrastHex === '#111114' ? 'dark' : 'light');
      root.dataset.accentHex = normalized;
      root.style.setProperty('--accent', normalized);
      root.style.setProperty('--accent-hover', hoverHex);
      root.style.setProperty('--accent-contrast', contrastHex);
    } else {
      root.setAttribute('data-accent', normalized);
      root.removeAttribute('data-accent-contrast');
      delete root.dataset.accentHex;
      root.style.removeProperty('--accent');
      root.style.removeProperty('--accent-hover');
      root.style.removeProperty('--accent-contrast');
    }
  }

  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(getAccountStorageKey(ACCENT_STORAGE_KEY), normalized);
    }
  } catch {

  }
  return normalized;
}

export function restoreAccent() {
  try {
    const saved =
      typeof localStorage !== 'undefined'
        ? localStorage.getItem(getAccountStorageKey(ACCENT_STORAGE_KEY))
        : null;
    return applyAccent(saved || DEFAULT_ACCENT);
  } catch {
    return applyAccent(DEFAULT_ACCENT);
  }
}

export function createAccentPickerCard(optionsOrCallback) {
  const opts =
    typeof optionsOrCallback === 'function'
      ? { onAccentChange: optionsOrCallback }
      : optionsOrCallback || {};
  const { embedded = false, onAccentChange, onTemplateApply } = opts;

  const card = document.createElement('section');
  card.className = embedded ? 'settings-unified-section' : 'settings-card';
  card.id = 'settings-accent-card';
  card.setAttribute('aria-label', t('settings.accentHeading'));

  const cubesRow = document.createElement('div');
  cubesRow.className = 'accent-cubes-row';
  cubesRow.id = 'accent-cubes-row';

  let currentKey = getActiveAccent();

  const customCube = document.createElement('div');
  customCube.className = 'accent-custom-cube';
  customCube.id = 'accent-custom-row';
  customCube.setAttribute('role', 'group');
  customCube.setAttribute('aria-label', t('settings.customColorAria'));

  const customHexInput = document.createElement('input');
  customHexInput.type = 'text';
  customHexInput.id = 'accent-custom-hex-input';
  customHexInput.className = 'accent-hex-input';
  customHexInput.maxLength = 7;
  customHexInput.placeholder = '#8B5CF6';
  customHexInput.spellcheck = false;
  customHexInput.autocomplete = 'off';
  customHexInput.setAttribute('aria-label', t('settings.customHexAria'));

  customCube.appendChild(customHexInput);

  function syncAccentButtons() {
    const isCustom = isCustomHexAccent(currentKey);
    const activeHex = getAccentHex(currentKey);

    cubesRow.querySelectorAll('.accent-cube-btn').forEach((btn) => {
      const isMatch = btn.dataset.accentKey === currentKey;
      btn.classList.toggle('is-active', isMatch);
      btn.classList.toggle('is-expanded', isMatch);
      btn.setAttribute('aria-pressed', isMatch ? 'true' : 'false');
    });

    customCube.classList.toggle('is-active', isCustom);

    if (document.activeElement !== customHexInput) {
      customHexInput.value = isCustom ? activeHex : '';
    }
  }

  function applyCustomHexValue(rawValue) {
    const hex = normalizeHexAccent(rawValue);
    if (!hex) return false;
    currentKey = applyAccent(hex);
    syncAccentButtons();
    if (typeof onAccentChange === 'function') {
      onAccentChange(currentKey);
    }
    return true;
  }

  customHexInput.addEventListener('input', () => {
    const hex = normalizeHexAccent(customHexInput.value);
    if (hex) {
      applyCustomHexValue(hex);
    }
  });

  customHexInput.addEventListener('blur', () => {
    const hex = normalizeHexAccent(customHexInput.value);
    if (hex) {
      customHexInput.value = hex;
    } else if (isCustomHexAccent(currentKey)) {
      customHexInput.value = currentKey;
    } else {
      customHexInput.value = '';
    }
  });

  ACCENT_OPTIONS.forEach((option) => {
    const localizedLabel = translateAccentLabel(option.key, option.label);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'accent-cube-btn';
    btn.dataset.accentKey = option.key;
    btn.style.setProperty('--option-color', option.color);
    btn.style.setProperty('--option-contrast', getAccentContrastForHex(option.color));
    btn.title = localizedLabel;
    btn.setAttribute('aria-label', localizedLabel);

    const name = document.createElement('span');
    name.className = 'accent-cube-label';
    name.textContent = localizedLabel;

    btn.appendChild(name);

    btn.addEventListener('click', () => {
      currentKey = applyAccent(option.key);
      customHexInput.value = '';
      syncAccentButtons();
      if (typeof onAccentChange === 'function') {
        onAccentChange(currentKey);
      }
    });

    cubesRow.appendChild(btn);
  });

  cubesRow.appendChild(customCube);
  card.appendChild(cubesRow);

  const templatesBlock = createSavedTemplatesBlock({
    onApplyTemplate: (accentKeyOrHex, appliedGradient) => {
      currentKey = applyAccent(accentKeyOrHex);
      syncAccentButtons();
      if (typeof onAccentChange === 'function') {
        onAccentChange(currentKey);
      }
      if (typeof onTemplateApply === 'function') {
        onTemplateApply(currentKey, appliedGradient);
      }
    },
  });
  card.appendChild(templatesBlock);

  syncAccentButtons();

  card.refreshAccentUI = () => {
    currentKey = getActiveAccent();
    syncAccentButtons();
  };

  return card;
}
