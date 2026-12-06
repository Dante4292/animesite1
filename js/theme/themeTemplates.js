import { t } from '../i18n/index.js';
import { ACCENT_OPTIONS, getAccentHex, getActiveAccent, normalizeAccent } from './accents.js';
import {
  DEFAULT_GRADIENT_COLOR_1,
  DEFAULT_GRADIENT_COLOR_2,
  applyGradientMode,
  buildGradientCss,
  loadGradientState,
  normalizeGradientState,
  resolveGradientColorMeta,
} from './gradientEngine.js';
import { createPresetListWidget, createPresetStorage } from './presetStore.js';

export const THEME_TEMPLATES_STORAGE_KEY = 'anime_theme_templates';
export const MAX_THEME_TEMPLATES = 3;

export function getAccentDisplayLabel(accentKeyOrHex) {
  const normalized = normalizeAccent(accentKeyOrHex);
  const found = ACCENT_OPTIONS.find((item) => item.key === normalized);
  return found ? found.label : normalized;
}

export function createThemeTemplate({ name, accent, gradient, id } = {}) {
  const cleanAccent = normalizeAccent(accent);
  const cleanGradient = normalizeGradientState(gradient);
  const trimmedName = String(name || '').trim().slice(0, 32);
  const fallbackName = cleanGradient.enabled
    ? `${getAccentDisplayLabel(cleanAccent)} + градиент`
    : getAccentDisplayLabel(cleanAccent);

  return {
    id:
      typeof id === 'string' && id.trim()
        ? id.trim()
        : `tpl_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    name: trimmedName || fallbackName,
    accent: cleanAccent,
    gradient: cleanGradient,
  };
}

const themeStore = createPresetStorage({
  storageKey: THEME_TEMPLATES_STORAGE_KEY,
  maxItems: MAX_THEME_TEMPLATES,
  createItem: createThemeTemplate,
});

export const normalizeThemeTemplates = themeStore.normalizeList;
export const loadThemeTemplates = themeStore.loadList;
export const saveThemeTemplate = themeStore.saveEntry;
export const deleteThemeTemplate = themeStore.deleteEntry;

export function getTemplatePreviewCss(template) {
  const grad = normalizeGradientState(template?.gradient);
  if (!grad.enabled) return '';
  const m1 = resolveGradientColorMeta(grad.color1, DEFAULT_GRADIENT_COLOR_1);
  const m2 = resolveGradientColorMeta(grad.color2, DEFAULT_GRADIENT_COLOR_2);
  return buildGradientCss(m1.hex, m2.hex, grad.finish);
}

export function createSavedTemplatesBlock({ onApplyTemplate } = {}) {
  return createPresetListWidget({
    blockClass: 'theme-templates-block',
    blockId: 'theme-templates-block',
    inputId: 'theme-template-name-input',
    inputPlaceholder: t('settings.themeTemplatePlaceholder'),
    inputAriaLabel: t('settings.themeTemplateAria'),
    saveBtnId: 'save-theme-template-btn',
    listId: 'theme-templates-list',
    maxItems: MAX_THEME_TEMPLATES,
    datasetKey: 'templateId',
    applyTitlePrefix: t('settings.applyTemplate'),
    deleteAriaPrefix: t('settings.deleteTemplate'),
    loadItems: loadThemeTemplates,
    onSaveItem: (name, list) =>
      saveThemeTemplate(
        {
          name,
          accent: getActiveAccent(),
          gradient: loadGradientState(),
        },
        list
      ),
    onDeleteItem: deleteThemeTemplate,
    onApplyItem: (tpl) => {
      const appliedGradient = applyGradientMode(tpl.gradient);
      if (typeof onApplyTemplate === 'function') {
        onApplyTemplate(tpl.accent, appliedGradient);
      }
    },
    paintSwatch: (swatch, tpl) => {
      const gradCss = getTemplatePreviewCss(tpl);
      if (gradCss) {
        swatch.style.backgroundImage = gradCss;
      } else {
        swatch.style.backgroundColor = getAccentHex(tpl.accent);
      }
    },
  });
}
