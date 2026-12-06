import { t } from '../i18n/index.js';
import {
  DEFAULT_GRADIENT_COLOR_1,
  DEFAULT_GRADIENT_COLOR_2,
  buildGradientCss,
  normalizeGradientColor,
  normalizeGradientFinish,
  resolveGradientColorMeta,
} from './gradientEngine.js';
import { createPresetListWidget, createPresetStorage } from './presetStore.js';

export const GRADIENT_TEMPLATES_STORAGE_KEY = 'anime_gradient_templates';
export const MAX_GRADIENT_TEMPLATES = 3;

export function createGradientTemplate({ name, color1, color2, finish, id } = {}) {
  const c1 = normalizeGradientColor(color1, DEFAULT_GRADIENT_COLOR_1);
  const c2 = normalizeGradientColor(color2, DEFAULT_GRADIENT_COLOR_2);
  const cleanFinish = normalizeGradientFinish(finish);
  const meta1 = resolveGradientColorMeta(c1, DEFAULT_GRADIENT_COLOR_1);
  const meta2 = resolveGradientColorMeta(c2, DEFAULT_GRADIENT_COLOR_2);
  const trimmedName = String(name || '').trim().slice(0, 32);

  return {
    id:
      typeof id === 'string' && id.trim()
        ? id.trim()
        : `gtpl_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    name: trimmedName || `${meta1.label} → ${meta2.label}`,
    color1: c1,
    color2: c2,
    finish: cleanFinish,
  };
}

const gradientStore = createPresetStorage({
  storageKey: GRADIENT_TEMPLATES_STORAGE_KEY,
  maxItems: MAX_GRADIENT_TEMPLATES,
  createItem: createGradientTemplate,
});

export const normalizeGradientTemplates = gradientStore.normalizeList;
export const loadGradientTemplates = gradientStore.loadList;
export const saveGradientTemplate = gradientStore.saveEntry;
export const deleteGradientTemplate = gradientStore.deleteEntry;

export function getGradientTemplateCss(tpl) {
  const meta1 = resolveGradientColorMeta(tpl?.color1, DEFAULT_GRADIENT_COLOR_1);
  const meta2 = resolveGradientColorMeta(tpl?.color2, DEFAULT_GRADIENT_COLOR_2);
  return buildGradientCss(meta1.hex, meta2.hex, tpl?.finish);
}

export function createGradientTemplatesBlock({ getCurrentGradientState, onApplyTemplate } = {}) {
  return createPresetListWidget({
    blockClass: 'gradient-templates-block',
    blockId: 'gradient-templates-block',
    inputId: 'gradient-template-name-input',
    inputPlaceholder: t('settings.gradTemplatePlaceholder'),
    inputAriaLabel: t('settings.gradTemplateAria'),
    saveBtnId: 'save-gradient-template-btn',
    listId: 'gradient-templates-list',
    maxItems: MAX_GRADIENT_TEMPLATES,
    chipExtraClass: 'gradient-template-chip',
    datasetKey: 'gradientTemplateId',
    applyTitlePrefix: t('settings.applyGradTemplate'),
    deleteAriaPrefix: t('settings.deleteGradTemplate'),
    loadItems: loadGradientTemplates,
    onSaveItem: (name, list) => {
      const current =
        typeof getCurrentGradientState === 'function' ? getCurrentGradientState() : {};
      return saveGradientTemplate(
        {
          name,
          color1: current.color1,
          color2: current.color2,
          finish: current.finish,
        },
        list
      );
    },
    onDeleteItem: deleteGradientTemplate,
    onApplyItem: (tpl) => {
      if (typeof onApplyTemplate === 'function') {
        onApplyTemplate({
          enabled: true,
          color1: tpl.color1,
          color2: tpl.color2,
          finish: tpl.finish,
        });
      }
    },
    paintSwatch: (swatch, tpl) => {
      swatch.style.backgroundImage = getGradientTemplateCss(tpl);
    },
  });
}
