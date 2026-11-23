/* Изолированный модуль настройки формы интерфейса (прямоугольное / овальное). */

export const SHAPE_STORAGE_KEY = 'aniframe_shape_mode';
export const DEFAULT_SHAPE_MODE = 'rectangular';

export const SHAPE_MODE_OPTIONS = [
  {
    key: 'rectangular',
    label: 'Прямоугольное',
    hint: 'Чёткие прямые углы',
  },
  {
    key: 'oval',
    label: 'Овальное',
    hint: 'Плавные округлые формы',
  },
];

export function normalizeShapeMode(key) {
  const found = SHAPE_MODE_OPTIONS.find((item) => item.key === key);
  return found ? found.key : DEFAULT_SHAPE_MODE;
}

export function getActiveShapeMode() {
  if (typeof document === 'undefined') return DEFAULT_SHAPE_MODE;
  return normalizeShapeMode(document.documentElement.getAttribute('data-shape'));
}

export function applyShapeMode(shapeKey) {
  const normalized = normalizeShapeMode(shapeKey);
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-shape', normalized);
  }
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(SHAPE_STORAGE_KEY, normalized);
    }
  } catch {
    // ignore storage quota/privacy restrictions
  }
  return normalized;
}

export function restoreShapeMode() {
  try {
    const saved =
      typeof localStorage !== 'undefined'
        ? localStorage.getItem(SHAPE_STORAGE_KEY)
        : null;
    return applyShapeMode(saved || DEFAULT_SHAPE_MODE);
  } catch {
    return applyShapeMode(DEFAULT_SHAPE_MODE);
  }
}

export function createShapeModeCard(optionsOrCallback) {
  const opts =
    typeof optionsOrCallback === 'function'
      ? { onShapeChange: optionsOrCallback }
      : optionsOrCallback || {};
  const { embedded = false, onShapeChange } = opts;

  const card = document.createElement('section');
  card.className = embedded ? 'settings-unified-section' : 'settings-card';
  card.id = 'settings-shape-card';

  const heading = document.createElement('h2');
  heading.className = 'section-heading';
  heading.textContent = 'Форма интерфейса';
  card.appendChild(heading);

  const desc = document.createElement('p');
  desc.className = 'settings-card-desc';
  desc.textContent =
    'Выберите геометрию кнопок, карточек, постеров и полей: строгое прямоугольное или мягкое овальное оформление.';
  card.appendChild(desc);

  const grid = document.createElement('div');
  grid.className = 'shape-options-grid';

  let currentShape = getActiveShapeMode();

  function syncShapeButtons() {
    card.querySelectorAll('[data-shape-key]').forEach((btn) => {
      const active = btn.dataset.shapeKey === currentShape;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  SHAPE_MODE_OPTIONS.forEach((opt) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'shape-option-btn';
    btn.dataset.shapeKey = opt.key;
    btn.id = `shape-option-${opt.key}`;

    const glyph = document.createElement('span');
    glyph.className = `shape-preview-glyph shape-preview-glyph--${opt.key}`;
    glyph.setAttribute('aria-hidden', 'true');

    const textWrap = document.createElement('span');
    textWrap.className = 'shape-option-text';

    const name = document.createElement('span');
    name.className = 'shape-option-name';
    name.textContent = opt.label;

    const hint = document.createElement('span');
    hint.className = 'shape-option-hint';
    hint.textContent = opt.hint;

    textWrap.appendChild(name);
    textWrap.appendChild(hint);

    btn.appendChild(glyph);
    btn.appendChild(textWrap);

    btn.addEventListener('click', () => {
      currentShape = applyShapeMode(opt.key);
      syncShapeButtons();
      if (typeof onShapeChange === 'function') {
        onShapeChange(currentShape);
      }
    });

    grid.appendChild(btn);
  });

  card.appendChild(grid);
  syncShapeButtons();
  return card;
}
