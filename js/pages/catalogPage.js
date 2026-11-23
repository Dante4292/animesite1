/* Страница «Каталог аниме»: сетка постеров 4 в ряд и боковая панель фильтров. */

import {
  createCatalogFiltersSidebar,
  createDefaultFilterState,
  filterCatalogSlots,
} from '../filters/index.js';
import { el } from '../utils/dom.js';

export function renderCatalogView({ slots, state, createCard, onRerender }) {
  const container = el('div', 'catalog-view');
  const filteredSlots = filterCatalogSlots(slots, state.filters);

  const headerRow = el('div', 'catalog-header');
  headerRow.appendChild(el('h1', 'page-title', 'Каталог аниме'));
  headerRow.appendChild(
    el(
      'span',
      'catalog-count tabular-nums',
      `Показано: ${filteredSlots.length} из ${slots.length}`
    )
  );
  container.appendChild(headerRow);

  const layout = el('div', 'catalog-layout');

  const gridCol = el('div', 'catalog-main-col');
  if (filteredSlots.length === 0) {
    const emptyBox = el('div', 'empty-state-box');
    emptyBox.appendChild(
      el('p', '', 'По выбранным фильтрам подходящих слотов пока нет.')
    );
    const resetBtn = el('button', 'btn btn-secondary btn-sm', 'Сбросить фильтры');
    resetBtn.type = 'button';
    resetBtn.style.marginTop = '14px';
    resetBtn.addEventListener('click', () => {
      state.filters = createDefaultFilterState();
      state.genresDropdownOpen = false;
      onRerender();
    });
    emptyBox.appendChild(resetBtn);
    gridCol.appendChild(emptyBox);
  } else {
    const grid = el('div', 'catalog-grid');
    filteredSlots.forEach((slot) => {
      grid.appendChild(createCard(slot));
    });
    gridCol.appendChild(grid);
  }
  layout.appendChild(gridCol);

  const sidebar = createCatalogFiltersSidebar({
    filters: state.filters,
    genresDropdownOpen: state.genresDropdownOpen,
    onFiltersChange: (nextFilters) => {
      state.filters = nextFilters;
      onRerender();
    },
    onToggleGenresDropdown: (nextOpen) => {
      state.genresDropdownOpen = nextOpen;
      onRerender();
    },
    onResetFilters: () => {
      state.filters = createDefaultFilterState();
      state.genresDropdownOpen = false;
      onRerender();
    },
  });

  layout.appendChild(sidebar);
  container.appendChild(layout);
  return container;
}
