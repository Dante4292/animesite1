import {
  t,
  translateAccentLabel,
  translateGradientFinish,
} from '../i18n/index.js';
import { ACCENT_OPTIONS, getAccentContrastForHex } from './accents.js';
import {
  DEFAULT_GRADIENT_COLOR_1,
  DEFAULT_GRADIENT_COLOR_2,
  GRADIENT_FINISH_MODES,
  applyGradientMode,
  buildGradientCss,
  loadGradientState,
  normalizeHexColor,
  resolveGradientColorMeta,
} from './gradientEngine.js';
import { createGradientTemplatesBlock } from './gradientTemplates.js';

export * from './gradientEngine.js';

export function createGradientModeCard({ embedded = false, onGradientChange } = {}) {
  const card = document.createElement('section');
  card.className = embedded ? 'settings-unified-section' : 'settings-card';
  card.id = 'settings-gradient-card';
  card.setAttribute('aria-label', t('settings.gradientHeading'));

  let currentState = loadGradientState();

  const headerRow = document.createElement('div');
  headerRow.className = 'gradient-header-row';

  const previewBar = document.createElement('div');
  previewBar.className = 'gradient-preview-bar';
  previewBar.setAttribute('aria-hidden', 'true');

  const headerActions = document.createElement('div');
  headerActions.className = 'gradient-header-actions';

  const toggleBtn = document.createElement('button');
  toggleBtn.type = 'button';
  toggleBtn.id = 'gradient-toggle-btn';
  toggleBtn.className = 'gradient-toggle-btn';

  headerActions.appendChild(toggleBtn);
  headerRow.appendChild(previewBar);
  headerRow.appendChild(headerActions);
  card.appendChild(headerRow);

  const pickerPanel = document.createElement('div');
  pickerPanel.className = 'gradient-picker-panel';
  pickerPanel.id = 'gradient-picker-panel';

  const finishGrid = document.createElement('div');
  finishGrid.className = 'gradient-finish-grid';
  finishGrid.setAttribute('role', 'group');
  finishGrid.setAttribute('aria-label', t('settings.gradientModeLabel'));

  GRADIENT_FINISH_MODES.forEach((mode) => {
    const modeBtn = document.createElement('button');
    modeBtn.type = 'button';
    modeBtn.className = 'gradient-finish-btn';
    modeBtn.id = `gradient-finish-${mode.key}`;
    modeBtn.dataset.finishKey = mode.key;
    modeBtn.textContent = translateGradientFinish(mode);

    modeBtn.addEventListener('click', () => {
      currentState = applyGradientMode({
        ...currentState,
        finish: mode.key,
      });
      syncUI();
      if (typeof onGradientChange === 'function') {
        onGradientChange(currentState);
      }
    });

    finishGrid.appendChild(modeBtn);
  });

  pickerPanel.appendChild(finishGrid);

  function buildColorSlotRow(slotNum, titleText) {
    const group = document.createElement('div');
    group.className = 'gradient-slot-group';

    const swatchesRow = document.createElement('div');
    swatchesRow.className = 'gradient-swatches-row';

    function applyLineColor(nextValue) {
      currentState = applyGradientMode({
        ...currentState,
        [slotNum === 1 ? 'color1' : 'color2']: nextValue,
      });
      syncUI();
      if (typeof onGradientChange === 'function') {
        onGradientChange(currentState);
      }
    }

    const customLabel = document.createElement('div');
    customLabel.className = 'gradient-custom-picker';
    customLabel.id = `gradient-custom-wrap-${slotNum}`;
    customLabel.title = t('settings.gradientCustomTitle', { title: titleText });

    const customHexInput = document.createElement('input');
    customHexInput.type = 'text';
    customHexInput.className = 'gradient-hex-input';
    customHexInput.id = `gradient-hex-input-${slotNum}`;
    customHexInput.maxLength = 7;
    customHexInput.placeholder = slotNum === 1 ? '#E11D48' : '#2DD4BF';
    customHexInput.spellcheck = false;
    customHexInput.autocomplete = 'off';
    customHexInput.setAttribute(
      'aria-label',
      t('settings.gradientHexAria', { title: titleText })
    );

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
        customHexInput.value = meta.isCustom ? meta.hex : '';
      }
    });

    customLabel.appendChild(customHexInput);

    ACCENT_OPTIONS.forEach((opt) => {
      const localizedOptLabel = translateAccentLabel(opt.key, opt.label);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'gradient-swatch-btn';
      btn.dataset.slot = String(slotNum);
      btn.dataset.colorKey = opt.key;
      btn.style.setProperty('--swatch-color', opt.color);
      btn.style.setProperty('--swatch-contrast', getAccentContrastForHex(opt.color));
      btn.title = localizedOptLabel;
      btn.setAttribute('aria-label', `${titleText}: ${localizedOptLabel}`);

      const labelEl = document.createElement('span');
      labelEl.className = 'gradient-swatch-label';
      labelEl.textContent = localizedOptLabel;
      btn.appendChild(labelEl);

      btn.addEventListener('click', () => {
        customHexInput.value = '';
        applyLineColor(opt.key);
      });

      swatchesRow.appendChild(btn);
    });

    swatchesRow.appendChild(customLabel);
    group.appendChild(swatchesRow);
    return { group, customLabel, customHexInput };
  }

  const slot1 = buildColorSlotRow(1, t('settings.gradientLine1'));
  const slot2 = buildColorSlotRow(2, t('settings.gradientLine2'));
  pickerPanel.appendChild(slot1.group);
  pickerPanel.appendChild(slot2.group);

  const gradTemplatesBlock = createGradientTemplatesBlock({
    getCurrentGradientState: () => currentState,
    onApplyTemplate: (nextGradState) => {
      currentState = applyGradientMode(nextGradState);
      syncUI();
      if (typeof onGradientChange === 'function') {
        onGradientChange(currentState);
      }
    },
  });
  pickerPanel.appendChild(gradTemplatesBlock);

  card.appendChild(pickerPanel);

  function syncUI() {
    const meta1 = resolveGradientColorMeta(currentState.color1, DEFAULT_GRADIENT_COLOR_1);
    const meta2 = resolveGradientColorMeta(currentState.color2, DEFAULT_GRADIENT_COLOR_2);
    const gradientCss = buildGradientCss(meta1.hex, meta2.hex, currentState.finish);

    toggleBtn.classList.toggle('is-enabled', currentState.enabled);
    toggleBtn.setAttribute('aria-pressed', currentState.enabled ? 'true' : 'false');
    toggleBtn.textContent = currentState.enabled
      ? t('settings.gradientDisable')
      : t('settings.gradientEnable');

    pickerPanel.hidden = false;

    previewBar.style.backgroundImage = gradientCss;

    if (document.activeElement !== slot1.customHexInput) {
      slot1.customHexInput.value = meta1.isCustom ? meta1.hex : '';
    }
    if (document.activeElement !== slot2.customHexInput) {
      slot2.customHexInput.value = meta2.isCustom ? meta2.hex : '';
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
      btn.classList.toggle('is-expanded', isSelected);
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
  card.refreshGradientUI = () => {
    currentState = loadGradientState();
    syncUI();
  };
  return card;
}
