/* Страница «Топ 100 аниме»: табличный список слотов с переходом на карточку тайтла. */

import { el, formatMetaValue } from '../utils/dom.js';

export function renderTop100View({ slots, slotRatings, onOpenAnime }) {
  const container = el('div', 'top100-view');

  const header = el('div', 'top100-header');
  header.appendChild(el('h1', 'page-title', 'Топ 100 аниме'));
  header.appendChild(
    el('span', 'top100-subtitle', 'Каркас рейтинга (слоты 1–30)')
  );
  container.appendChild(header);

  const list = el('div', 'top100-list');

  const headRow = el('div', 'top100-head-row');
  headRow.appendChild(el('span', '', '#'));
  headRow.appendChild(el('span', '', 'Обложка'));
  headRow.appendChild(el('span', '', 'Название'));
  headRow.appendChild(el('span', 'top100-hide-mobile', 'Тип'));
  headRow.appendChild(el('span', 'top100-hide-mobile', 'Год'));
  headRow.appendChild(el('span', '', 'Оценка'));
  list.appendChild(headRow);

  slots.forEach((slot, index) => {
    const rowBtn = el('button', 'top100-row');
    rowBtn.type = 'button';

    rowBtn.appendChild(el('span', 'top100-rank tabular-nums', `#${index + 1}`));

    const thumbBox = el('div', 'top100-thumb-box');
    const img = el('img', 'top100-thumb-img');
    img.src = slot.poster;
    img.alt = '';
    img.loading = 'lazy';
    img.addEventListener('error', () => {
      img.classList.add('is-missing');
    });
    thumbBox.appendChild(img);
    rowBtn.appendChild(thumbBox);

    rowBtn.appendChild(el('span', 'top100-title-cell', slot.title));
    rowBtn.appendChild(
      el('span', 'top100-cell-muted top100-hide-mobile', formatMetaValue(slot.type, '—'))
    );
    rowBtn.appendChild(
      el(
        'span',
        'top100-cell-muted top100-hide-mobile tabular-nums',
        formatMetaValue(slot.year, '—')
      )
    );
    const ratingVal = slotRatings[slot.id]
      ? `${slotRatings[slot.id]} / 5`
      : slot.rating || '—';
    rowBtn.appendChild(el('span', 'top100-score-cell tabular-nums', ratingVal));

    rowBtn.addEventListener('click', () => onOpenAnime(slot.id));
    list.appendChild(rowBtn);
  });

  container.appendChild(list);
  return container;
}
