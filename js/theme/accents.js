/* Изолированный модуль выбора цветового акцента (только тёмная тема).
   Поддерживает 3 основных акцента, 7 дополнительных и 1 кастомный HEX-акцент. */

export const ACCENT_STORAGE_KEY = 'aniframe_accent';
export const DEFAULT_ACCENT = 'purple';
export const COLOR_PICKER_ICON_PATH = 'assets/icons/color-picker.png';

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
      localStorage.setItem(ACCENT_STORAGE_KEY, normalized);
    }
  } catch {
    // ignore storage quota/privacy restrictions
  }
  return normalized;
}

export function restoreAccent() {
  try {
    const saved =
      typeof localStorage !== 'undefined'
        ? localStorage.getItem(ACCENT_STORAGE_KEY)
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
  const { embedded = false, onAccentChange } = opts;

  const card = document.createElement('section');
  card.className = embedded ? 'settings-unified-section' : 'settings-card';
  card.id = 'settings-accent-card';

  const heading = document.createElement('h2');
  heading.className = 'section-heading';
  heading.textContent = 'Цветовой акцент';
  card.appendChild(heading);

  const desc = document.createElement('p');
  desc.className = 'settings-card-desc';
  desc.textContent =
    'Выберите готовый цвет или задайте один свой оттенок через HEX-код для активных кнопок и обводок.';
  card.appendChild(desc);

  const coreGrid = document.createElement('div');
  coreGrid.className = 'accent-options-grid accent-options-grid--core';

  const extraPanel = document.createElement('div');
  extraPanel.className = 'accent-extra-panel';

  const extraTitle = document.createElement('span');
  extraTitle.className = 'accent-extra-title';
  extraTitle.textContent = 'Дополнительные цвета';
  extraPanel.appendChild(extraTitle);

  const extraGrid = document.createElement('div');
  extraGrid.className = 'accent-options-grid accent-options-grid--extra';
  extraPanel.appendChild(extraGrid);

  let currentKey = getActiveAccent();
  let extraOpen = isExtraAccent(currentKey);
  extraPanel.hidden = !extraOpen;

  // Кнопка выбора цвета (на месте оранжевого)
  const moreBtn = document.createElement('button');
  moreBtn.type = 'button';
  moreBtn.className = 'accent-option-btn accent-more-btn';
  moreBtn.id = 'accent-more-toggle-btn';

  const moreLeft = document.createElement('span');
  moreLeft.className = 'accent-more-left';

  const moreIcon = document.createElement('img');
  moreIcon.className = 'accent-more-icon';
  moreIcon.src = COLOR_PICKER_ICON_PATH;
  moreIcon.alt = '';
  moreIcon.setAttribute('aria-hidden', 'true');
  moreIcon.draggable = false;

  const moreDot = document.createElement('span');
  moreDot.className = 'accent-color-dot';
  moreDot.setAttribute('aria-hidden', 'true');
  moreDot.hidden = true;

  const moreLabel = document.createElement('span');
  moreLabel.className = 'accent-option-name';
  moreLeft.appendChild(moreIcon);
  moreLeft.appendChild(moreDot);
  moreLeft.appendChild(moreLabel);

  const moreArrow = document.createElement('span');
  moreArrow.className = 'accent-more-arrow';
  moreArrow.setAttribute('aria-hidden', 'true');

  moreBtn.appendChild(moreLeft);
  moreBtn.appendChild(moreArrow);

  // Один кастомный цвет (через HEX-код + палитра)
  const customRow = document.createElement('div');
  customRow.className = 'accent-custom-row';
  customRow.id = 'accent-custom-row';

  const customLabel = document.createElement('label');
  customLabel.className = 'accent-custom-title';
  customLabel.setAttribute('for', 'accent-custom-hex-input');
  customLabel.textContent = 'Свой цвет (HEX)';

  const customControls = document.createElement('div');
  customControls.className = 'accent-custom-controls';

  const customColorInput = document.createElement('input');
  customColorInput.type = 'color';
  customColorInput.id = 'accent-custom-color-input';
  customColorInput.className = 'accent-custom-color-input';
  customColorInput.setAttribute('aria-label', 'Выбрать свой цвет акцента');

  const customHexInput = document.createElement('input');
  customHexInput.type = 'text';
  customHexInput.id = 'accent-custom-hex-input';
  customHexInput.className = 'input accent-hex-input';
  customHexInput.maxLength = 7;
  customHexInput.placeholder = '#8B5CF6';
  customHexInput.spellcheck = false;
  customHexInput.autocomplete = 'off';

  customControls.appendChild(customColorInput);
  customControls.appendChild(customHexInput);
  customRow.appendChild(customLabel);
  customRow.appendChild(customControls);

  function syncAccentButtons() {
    const isCustom = isCustomHexAccent(currentKey);
    const activeExtra = EXTRA_ACCENT_OPTIONS.find((o) => o.key === currentKey);
    const activeHex = getAccentHex(currentKey);

    card.querySelectorAll('[data-accent-key]').forEach((elBtn) => {
      const match = elBtn.dataset.accentKey === currentKey;
      elBtn.classList.toggle('is-active', match);
      elBtn.setAttribute('aria-pressed', match ? 'true' : 'false');
    });

    if (activeExtra) {
      moreBtn.classList.add('is-active');
      moreDot.hidden = false;
      moreDot.style.background = activeExtra.color;
      moreLabel.textContent = activeExtra.label;
    } else {
      moreBtn.classList.remove('is-active');
      moreDot.hidden = true;
      moreDot.style.background = '';
      moreLabel.textContent = 'Выбор цвета';
    }

    customRow.classList.toggle('is-active', isCustom);
    customColorInput.value = activeHex;
    if (document.activeElement !== customHexInput) {
      customHexInput.value = activeHex;
    }

    extraPanel.hidden = !extraOpen;
    moreBtn.setAttribute('aria-expanded', extraOpen ? 'true' : 'false');
    moreArrow.textContent = extraOpen ? '▲' : '▼';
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

  customColorInput.addEventListener('input', () => {
    const hex = normalizeHexAccent(customColorInput.value);
    if (!hex) return;
    customHexInput.value = hex;
    applyCustomHexValue(hex);
  });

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
    } else {
      customHexInput.value = getAccentHex(currentKey);
    }
  });

  function createColorButton(option) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'accent-option-btn';
    btn.dataset.accentKey = option.key;
    btn.style.setProperty('--option-color', option.color);

    const dot = document.createElement('span');
    dot.className = 'accent-color-dot';
    dot.setAttribute('aria-hidden', 'true');

    const name = document.createElement('span');
    name.className = 'accent-option-name';
    name.textContent = option.label;

    btn.appendChild(dot);
    btn.appendChild(name);

    btn.addEventListener('click', () => {
      currentKey = applyAccent(option.key);
      customHexInput.value = getAccentHex(currentKey);
      syncAccentButtons();
      if (typeof onAccentChange === 'function') {
        onAccentChange(currentKey);
      }
    });

    return btn;
  }

  CORE_ACCENT_OPTIONS.forEach((opt) => {
    coreGrid.appendChild(createColorButton(opt));
  });
  coreGrid.appendChild(moreBtn);

  EXTRA_ACCENT_OPTIONS.forEach((opt) => {
    extraGrid.appendChild(createColorButton(opt));
  });

  moreBtn.addEventListener('click', () => {
    extraOpen = !extraOpen;
    syncAccentButtons();
  });

  card.appendChild(coreGrid);
  card.appendChild(customRow);
  card.appendChild(extraPanel);
  syncAccentButtons();
  return card;
}
