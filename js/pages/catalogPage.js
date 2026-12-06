import {
  createCatalogFiltersSidebar,
  createDefaultFilterState,
  filterCatalogSlots,
} from '../filters/index.js';
import { t, translateSource } from '../i18n/index.js';
import { el } from '../utils/dom.js';

export function renderCatalogView({
  slots,
  state,
  createCard,
  onRerender,
  animateEntrance = false,
}) {
  const container = el(
    'div',
    animateEntrance ? 'catalog-view is-entering' : 'catalog-view'
  );
  const filteredSlots = filterCatalogSlots(slots, state.filters);

  const headerRow = el('div', 'catalog-header');
  const headerLeft = el('div', 'catalog-header-left');

  function appendMetaChip({ id, label, value, clearAria, onClear }) {
    const chip = el('div', 'catalog-studio-chip');
    chip.id = id;
    chip.appendChild(el('span', 'catalog-studio-chip-label', `${label}:`));
    chip.appendChild(el('span', '', value));
    const clearBtn = el('button', 'catalog-studio-clear', '×');
    clearBtn.type = 'button';
    clearBtn.id = `${id}-clear-btn`;
    clearBtn.setAttribute('aria-label', clearAria);
    clearBtn.addEventListener('click', onClear);
    chip.appendChild(clearBtn);
    headerLeft.appendChild(chip);
  }

  function clearHeaderSearchInput() {
    const searchInput = document.querySelector('#header-search-input');
    if (searchInput instanceof HTMLInputElement) {
      searchInput.value = '';
    }
  }

  if (state.filters.searchQuery) {
    appendMetaChip({
      id: 'catalog-search-chip',
      label: t('catalog.searchLabel'),
      value: state.filters.searchQuery,
      clearAria: t('catalog.clearFilterAria'),
      onClear: () => {
        state.filters = { ...state.filters, searchQuery: '' };
        clearHeaderSearchInput();
        onRerender();
      },
    });
  }

  if (state.filters.studio) {
    appendMetaChip({
      id: 'catalog-studio-chip',
      label: t('catalog.studioLabel'),
      value: state.filters.studio,
      clearAria: t('catalog.clearStudioAria'),
      onClear: () => {
        state.filters = { ...state.filters, studio: '' };
        onRerender();
      },
    });
  }

  if (state.filters.source) {
    appendMetaChip({
      id: 'catalog-source-chip',
      label: t('catalog.sourceLabel'),
      value: translateSource(state.filters.source),
      clearAria: t('catalog.clearFilterAria'),
      onClear: () => {
        state.filters = { ...state.filters, source: '' };
        onRerender();
      },
    });
  }

  if (state.filters.director) {
    appendMetaChip({
      id: 'catalog-director-chip',
      label: t('catalog.directorLabel'),
      value: state.filters.director,
      clearAria: t('catalog.clearFilterAria'),
      onClear: () => {
        state.filters = { ...state.filters, director: '' };
        onRerender();
      },
    });
  }

  if (headerLeft.childElementCount > 0) {
    headerRow.appendChild(headerLeft);
    container.appendChild(headerRow);
  }

  const layout = el('div', 'catalog-layout');

  const gridCol = el('div', 'catalog-main-col');
  if (filteredSlots.length === 0) {
    const emptyBox = el('div', 'empty-state-box');
    emptyBox.appendChild(el('p', '', t('catalog.empty')));
    const resetBtn = el('button', 'btn btn-secondary btn-sm', t('catalog.resetFilters'));
    resetBtn.type = 'button';
    resetBtn.style.marginTop = '14px';
    resetBtn.addEventListener('click', () => {
      state.filters = createDefaultFilterState();
      clearHeaderSearchInput();
      onRerender();
    });
    emptyBox.appendChild(resetBtn);
    gridCol.appendChild(emptyBox);
  } else {
    const grid = el('div', 'catalog-grid');
    const frag = document.createDocumentFragment();
    filteredSlots.forEach((slot, index) => {
      const card = createCard(slot, { priority: index < 10 });
      card.style.setProperty('--stagger-i', String(index));
      frag.appendChild(card);
    });
    grid.appendChild(frag);
    gridCol.appendChild(grid);
  }
  layout.appendChild(gridCol);

  const sidebar = createCatalogFiltersSidebar({
    slots,
    filters: state.filters,
    onFiltersChange: (nextFilters) => {
      state.filters = nextFilters;
      onRerender();
    },
    onResetFilters: () => {
      state.filters = createDefaultFilterState();
      clearHeaderSearchInput();
      onRerender();
    },
  });

  layout.appendChild(sidebar);
  container.appendChild(layout);
  return container;
}
