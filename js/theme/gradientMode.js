/* UI-модуль настройки двухцветного градиента акцента в разделе «Настройки». */

import { ACCENT_OPTIONS } from './accents.js';
import {
  DEFAULT_GRADIENT_COLOR_1,
  DEFAULT_GRADIENT_COLOR_2,
  GRADIENT_FINISH_MODES,
  applyGradientMode,
  buildGradientCss,
  getGradientContrast,
  loadGradientState,
  normalizeHexColor,
  resolveGradientColorMeta,
} from './gradientEngine.js';

export * from './gradientEngine.js';

export function createGradientModeCard({ embedded = false, onGradientChange } = {}) {
  const card = document.createElement('section');
  card.className = embedded ? 'settings-unified-section' : 'settings-card';
  card.id = 'settings-gradient-card';

  let currentState = loadGradientState();

  const headerRow = document.createElement('div');
  headerRow.className = 'gradient-header-row';

  const heading = document.createElement('h2');
  heading.className = 'section-heading';
  heading.textContent = 'Градиент акцента';

  const toggleBtn = document.createElement('button');
  toggleBtn.type = 'button';
  toggleBtn.id = 'gradient-toggle-btn';
  toggleBtn.className = 'gradient-toggle-btn';

  headerRow.appendChild(heading);
  headerRow.appendChild(toggleBtn);
  card.appendChild(headerRow);

  const desc = document.createElement('p');
  desc.className = 'settings-card-desc';
  desc.textContent =
    'Выберите свой кастомный или готовый цвет в каждой линии и режим покрытия (хром, металлик, хамелеон, матовый) либо отключите градиент.';
  card.appendChild(desc);

  const pickerPanel = document.createElement('div');
  pickerPanel.className = 'gradient-picker-panel';
  pickerPanel.id = 'gradient-picker-panel';

  const previewBar = document.createElement('div');
  previewBar.className = 'gradient-preview-bar';
  const previewLeft = document.createElement('span');
  const previewRight = document.createElement('span');
  previewBar.appendChild(previewLeft);
  previewBar.appendChild(previewRight);
  pickerPanel.appendChild(previewBar);

  // Режимы градиента: Хром, Металлик, Хамелеон, Матовый
  const finishGroup = document.createElement('div');
  finishGroup.className = 'gradient-slot-group';

  const finishLabel = document.createElement('span');
  finishLabel.className = 'gradient-slot-title';
  finishLabel.textContent = 'Режим градиента';
  finishGroup.appendChild(finishLabel);

  const finishGrid = document.createElement('div');
  finishGrid.className = 'gradient-finish-grid';

  GRADIENT_FINISH_MODES.forEach((mode) => {
    const modeBtn = document.createElement('button');
    modeBtn.type = 'button';
    modeBtn.className = 'gradient-finish-btn';
    modeBtn.id = `gradient-finish-${mode.key}`;
    modeBtn.dataset.finishKey = mode.key;
    modeBtn.textContent = mode.label;

    modeBtn.addEventListener('click', () => {
      currentState = applyGradientMode({
        ...currentState,
        enabled: true,
        finish: mode.key,
      });
      syncUI();
      if (typeof onGradientChange === 'function') {
        onGradientChange(currentState);
      }
    });

    finishGrid.appendChild(modeBtn);
  });

  finishGroup.appendChild(finishGrid);
  pickerPanel.appendChild(finishGroup);

  function buildColorSlotRow(slotNum, titleText) {
    const group = document.createElement('div');
    group.className = 'gradient-slot-group';

    const labelRow = document.createElement('div');
    labelRow.className = 'gradient-slot-label-row';

    const titleSpan = document.createElement('span');
    titleSpan.className = 'gradient-slot-title';
    titleSpan.textContent = titleText;

    const selectedSpan = document.createElement('span');
    selectedSpan.className = 'gradient-slot-selected';

    labelRow.appendChild(titleSpan);
    labelRow.appendChild(selectedSpan);
    group.appendChild(labelRow);

    const swatchesRow = document.createElement('div');
    swatchesRow.className = 'gradient-swatches-row';

    // Кастомный выбор цвета через HEX-код + палитра в данной линии
    const customLabel = document.createElement('div');
    customLabel.className = 'gradient-custom-picker';
    customLabel.id = `gradient-custom-wrap-${slotNum}`;
    customLabel.title = `${titleText}: кастомный HEX-цвет`;

    const customInput = document.createElement('input');
    customInput.type = 'color';
    customInput.className = 'gradient-custom-input';
    customInput.id = `gradient-custom-input-${slotNum}`;
    customInput.setAttribute('aria-label', `${titleText}: выбрать свой цвет`);

    const customHexInput = document.createElement('input');
    customHexInput.type = 'text';
    customHexInput.className = 'gradient-hex-input';
    customHexInput.id = `gradient-hex-input-${slotNum}`;
    customHexInput.maxLength = 7;
    customHexInput.placeholder = slotNum === 1 ? '#E11D48' : '#2DD4BF';
    customHexInput.spellcheck = false;
    customHexInput.autocomplete = 'off';
    customHexInput.setAttribute('aria-label', `${titleText}: HEX-код цвета`);

    function applyLineColor(nextValue) {
      currentState = applyGradientMode({
        ...currentState,
        enabled: true,
        [slotNum === 1 ? 'color1' : 'color2']: nextValue,
      });
      syncUI();
      if (typeof onGradientChange === 'function') {
        onGradientChange(currentState);
      }
    }

    customInput.addEventListener('input', () => {
      const hex = normalizeHexColor(customInput.value);
      if (!hex) return;
      customHexInput.value = hex;
      applyLineColor(hex);
    });

    customHexInput.addEventListener('input', () => {
      const hex = normalizeHexColor(customHexInput.value);
      if (!hex) return;
      applyLineColor(hex);
    });

    customHexInput.addEventListener('blur', () => {
      const hex = normalizeHexColor(customHexInput.value);
      if (hex) {
        customHexInput.value = hex;
      } else {
        const meta = resolveGradientColorMeta(
          slotNum === 1 ? currentState.color1 : currentState.color2,
          slotNum === 1 ? DEFAULT_GRADIENT_COLOR_1 : DEFAULT_GRADIENT_COLOR_2
        );
        customHexInput.value = meta.hex;
      }
    });

    customLabel.appendChild(customInput);
    customLabel.appendChild(customHexInput);
    swatchesRow.appendChild(customLabel);

    ACCENT_OPTIONS.forEach((opt) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'gradient-swatch-btn';
      btn.dataset.slot = String(slotNum);
      btn.dataset.colorKey = opt.key;
      btn.style.setProperty('--swatch-color', opt.color);
      btn.title = opt.label;
      btn.setAttribute('aria-label', `${titleText}: ${opt.label}`);

      btn.addEventListener('click', () => {
        customHexInput.value = opt.color.toUpperCase();
        applyLineColor(opt.key);
      });

      swatchesRow.appendChild(btn);
    });

    group.appendChild(swatchesRow);
    return { group, selectedSpan, customLabel, customInput, customHexInput };
  }

  const slot1 = buildColorSlotRow(1, 'Линия 1 (цвет)');
  const slot2 = buildColorSlotRow(2, 'Линия 2 (иной цвет)');
  pickerPanel.appendChild(slot1.group);
  pickerPanel.appendChild(slot2.group);

  card.appendChild(pickerPanel);

  function syncUI() {
    const meta1 = resolveGradientColorMeta(currentState.color1, DEFAULT_GRADIENT_COLOR_1);
    const meta2 = resolveGradientColorMeta(currentState.color2, DEFAULT_GRADIENT_COLOR_2);
    const contrast = getGradientContrast(meta1.hex, meta2.hex, currentState.finish);
    const gradientCss = buildGradientCss(meta1.hex, meta2.hex, currentState.finish);

    toggleBtn.classList.toggle('is-enabled', currentState.enabled);
    toggleBtn.setAttribute('aria-pressed', currentState.enabled ? 'true' : 'false');
    toggleBtn.textContent = currentState.enabled ? 'Включён' : 'Отключён';

    pickerPanel.hidden = !currentState.enabled;

    previewBar.style.backgroundImage = gradientCss;
    previewBar.style.color = contrast === 'dark' ? '#111114' : '#FFFFFF';
    previewLeft.textContent = meta1.label;
    previewRight.textContent = meta2.label;

    slot1.selectedSpan.textContent = meta1.label;
    slot2.selectedSpan.textContent = meta2.label;
    slot1.customInput.value = meta1.hex;
    slot2.customInput.value = meta2.hex;
    if (document.activeElement !== slot1.customHexInput) {
      slot1.customHexInput.value = meta1.hex;
    }
    if (document.activeElement !== slot2.customHexInput) {
      slot2.customHexInput.value = meta2.hex;
    }
    slot1.customLabel.classList.toggle('is-selected', meta1.isCustom);
    slot2.customLabel.classList.toggle('is-selected', meta2.isCustom);

    card.querySelectorAll('.gradient-finish-btn').forEach((btn) => {
      const isModeActive = btn.dataset.finishKey === currentState.finish;
      btn.classList.toggle('is-active', isModeActive);
      btn.setAttribute('aria-pressed', isModeActive ? 'true' : 'false');
    });

    card.querySelectorAll('.gradient-swatch-btn').forEach((btn) => {
      const targetMeta = btn.dataset.slot === '1' ? meta1 : meta2;
      const isSelected = !targetMeta.isCustom && btn.dataset.colorKey === targetMeta.value;
      btn.classList.toggle('is-selected', isSelected);
      btn.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
    });
  }

  toggleBtn.addEventListener('click', () => {
    currentState = applyGradientMode({
      ...currentState,
      enabled: !currentState.enabled,
    });
    syncUI();
    if (typeof onGradientChange === 'function') {
      onGradientChange(currentState);
    }
  });

  syncUI();
  return card;
}
