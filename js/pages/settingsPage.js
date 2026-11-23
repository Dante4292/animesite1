/* Страница «Настройки»: объединённый блок оформления слева (акцент, форма, градиент)
   и блок фона сайта справа. */

import { createAccentPickerCard } from '../theme/accents.js';
import { createGradientModeCard } from '../theme/gradientMode.js';
import { createShapeModeCard } from '../theme/shapeMode.js';
import { el } from '../utils/dom.js';

export function renderSettingsView({ customBgUrl, onApplyCustomBg }) {
  const container = el('div', 'settings-view');
  container.appendChild(el('h1', 'page-title', 'Настройки'));

  const columns = el('div', 'settings-columns');
  const leftCol = el('div', 'settings-col-stack');
  const rightCol = el('div', 'settings-col-stack');

  // Левая колонка: единый блок «Цветовой акцент» + «Форма интерфейса» + «Градиент акцента»
  const unifiedCard = el('div', 'settings-unified-card');
  unifiedCard.id = 'settings-appearance-unified';
  unifiedCard.appendChild(createAccentPickerCard({ embedded: true }));
  unifiedCard.appendChild(createShapeModeCard({ embedded: true }));
  unifiedCard.appendChild(createGradientModeCard({ embedded: true }));
  leftCol.appendChild(unifiedCard);

  // Правая колонка: Фон сайта
  const bgCard = el('section', 'settings-card');
  bgCard.id = 'settings-bg-card';
  bgCard.appendChild(el('h2', 'section-heading', 'Фон сайта (временный блок)'));
  bgCard.appendChild(
    el(
      'p',
      'settings-card-desc',
      'Управляет изолированным слоем custom-bg.css. Подложка автоматически затемняется или осветляется, чтобы текст оставался читаемым.'
    )
  );

  const bgControls = el('div', 'bg-controls-stack');
  const urlRow = el('div', 'bg-url-row');
  const bgUrlInput = el('input', 'input');
  bgUrlInput.type = 'url';
  bgUrlInput.placeholder = 'Вставьте URL изображения фона...';
  bgUrlInput.value = customBgUrl.startsWith('data:') ? '' : customBgUrl;

  const applyUrlBtn = el('button', 'btn btn-primary', 'Применить');
  applyUrlBtn.type = 'button';
  applyUrlBtn.addEventListener('click', () => {
    const val = bgUrlInput.value.trim();
    if (val) {
      onApplyCustomBg(val);
    }
  });
  urlRow.appendChild(bgUrlInput);
  urlRow.appendChild(applyUrlBtn);
  bgControls.appendChild(urlRow);

  const bgActions = el('div', 'bg-actions-row');
  const fileLabel = el('label', 'bg-file-label', 'Выбрать файл фона');
  const fileInput = el('input', 'visually-hidden');
  fileInput.type = 'file';
  fileInput.accept = 'image/*';
  fileInput.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.addEventListener('load', () => {
      if (typeof reader.result === 'string') {
        onApplyCustomBg(reader.result);
      }
    });
    reader.readAsDataURL(file);
  });
  fileLabel.appendChild(fileInput);

  const clearBgBtn = el('button', 'btn btn-secondary', 'Убрать фон');
  clearBgBtn.type = 'button';
  clearBgBtn.addEventListener('click', () => {
    bgUrlInput.value = '';
    onApplyCustomBg('');
  });

  bgActions.appendChild(fileLabel);
  bgActions.appendChild(clearBgBtn);
  bgControls.appendChild(bgActions);
  bgCard.appendChild(bgControls);
  rightCol.appendChild(bgCard);

  columns.appendChild(leftCol);
  columns.appendChild(rightCol);
  container.appendChild(columns);
  return container;
}
