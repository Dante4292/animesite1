/* Главный модуль фильтров каталога: объединяет года, жанры и метаданные,
   а также строит боковую панель фильтров. */

import { YEAR_MAX, YEAR_MIN, getYearsList, isYearFilterActive, matchesYearFilter } from './years.js';
import {
  GENRES_LIST,
  cycleGenreState,
  getGenreState,
  matchesGenreFilter,
} from './genres.js';
import {
  AGE_RATINGS_LIST,
  STATUSES_LIST,
  TYPES_LIST,
  matchesMetaFilter,
} from './metaOptions.js';

export { YEAR_MIN, YEAR_MAX, GENRES_LIST, TYPES_LIST, STATUSES_LIST, AGE_RATINGS_LIST };
export { cycleGenreState, getGenreState };

export function createDefaultFilterState() {
  return {
    yearFrom: YEAR_MIN,
    yearTo: YEAR_MAX,
    genresInclude: [],
    genresExclude: [],
    type: '',
    status: '',
    ageRating: '',
    studio: '',
  };
}

export function hasActiveFilters(filters) {
  return (
    isYearFilterActive(filters.yearFrom, filters.yearTo) ||
    filters.genresInclude.length > 0 ||
    filters.genresExclude.length > 0 ||
    Boolean(filters.type) ||
    Boolean(filters.status) ||
    Boolean(filters.ageRating) ||
    Boolean(filters.studio)
  );
}

export function filterCatalogSlots(slots, filters) {
  if (!hasActiveFilters(filters)) {
    return slots;
  }

  return slots.filter((slot) => {
    if (!matchesYearFilter(slot, filters.yearFrom, filters.yearTo)) {
      return false;
    }
    if (!matchesGenreFilter(slot, filters.genresInclude, filters.genresExclude)) {
      return false;
    }
    if (!matchesMetaFilter(slot, filters)) {
      return false;
    }
    return true;
  });
}

function el(tag, className = '', text = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null && text !== '') {
    node.textContent = String(text);
  }
  return node;
}

export function createCatalogFiltersSidebar({
  filters,
  genresDropdownOpen,
  onFiltersChange,
  onToggleGenresDropdown,
  onResetFilters,
}) {
  const sidebar = el('aside', 'catalog-filters');
  sidebar.setAttribute('aria-label', 'Фильтры каталога');
  sidebar.appendChild(el('h2', 'filters-heading', 'Фильтры'));

  if (filters.studio) {
    const studioGroup = el('div', 'filter-group');
    studioGroup.appendChild(el('span', 'filter-label', 'Выбранная студия'));
    const clearStudioBtn = el(
      'button',
      'btn btn-secondary btn-sm',
      `${filters.studio} ×`
    );
    clearStudioBtn.type = 'button';
    clearStudioBtn.addEventListener('click', () => {
      onFiltersChange({ ...filters, studio: '' });
    });
    studioGroup.appendChild(clearStudioBtn);
    sidebar.appendChild(studioGroup);
  }

  // 1. Год выхода
  const yearGroup = el('div', 'filter-group');
  yearGroup.appendChild(
    el('span', 'filter-label', `Год выхода (${YEAR_MIN}–${YEAR_MAX})`)
  );
  const yearRow = el('div', 'year-range-row');

  const yearFromSelect = el('select', 'select tabular-nums');
  yearFromSelect.setAttribute('aria-label', 'Год выхода от');
  const yearToSelect = el('select', 'select tabular-nums');
  yearToSelect.setAttribute('aria-label', 'Год выхода до');

  getYearsList().forEach((y) => {
    const optFrom = el('option', '', `От ${y}`);
    optFrom.value = String(y);
    if (y === filters.yearFrom) optFrom.selected = true;
    yearFromSelect.appendChild(optFrom);

    const optTo = el('option', '', `До ${y}`);
    optTo.value = String(y);
    if (y === filters.yearTo) optTo.selected = true;
    yearToSelect.appendChild(optTo);
  });

  yearFromSelect.addEventListener('change', () => {
    const val = Number(yearFromSelect.value);
    const nextTo = val > filters.yearTo ? val : filters.yearTo;
    onFiltersChange({ ...filters, yearFrom: val, yearTo: nextTo });
  });

  yearToSelect.addEventListener('change', () => {
    const val = Number(yearToSelect.value);
    const nextFrom = val < filters.yearFrom ? val : filters.yearFrom;
    onFiltersChange({ ...filters, yearFrom: nextFrom, yearTo: val });
  });

  yearRow.appendChild(yearFromSelect);
  yearRow.appendChild(yearToSelect);
  yearGroup.appendChild(yearRow);
  sidebar.appendChild(yearGroup);

  // 2. Жанры (3 состояния: тёмный квадрат -> акцентная галочка -> красный минус)
  const genresGroup = el('div', 'filter-group');
  genresGroup.appendChild(el('span', 'filter-label', 'Жанры'));
  const genresWrap = el('div', 'genres-dropdown-wrap');

  const incCount = filters.genresInclude.length;
  const excCount = filters.genresExclude.length;
  let genresBtnLabel = 'Жанры';
  if (incCount > 0 || excCount > 0) {
    const parts = [];
    if (incCount > 0) parts.push(`+${incCount}`);
    if (excCount > 0) parts.push(`−${excCount}`);
    genresBtnLabel = `Жанры (${parts.join(' / ')})`;
  }

  const genresToggleBtn = el('button', 'btn btn-secondary genres-toggle-btn');
  genresToggleBtn.type = 'button';
  genresToggleBtn.setAttribute(
    'aria-expanded',
    genresDropdownOpen ? 'true' : 'false'
  );
  genresToggleBtn.appendChild(el('span', '', genresBtnLabel));
  genresToggleBtn.appendChild(
    el('span', 'muted-text', genresDropdownOpen ? '▲' : '▼')
  );

  const genresPanel = el('div', 'genres-dropdown-panel');
  genresPanel.hidden = !genresDropdownOpen;

  genresPanel.appendChild(
    el(
      'div',
      'genres-hint',
      '1 нажатие — выбрать, 2 — исключить (−), 3 — сбросить'
    )
  );

  GENRES_LIST.forEach((genre) => {
    const state = getGenreState(genre, filters);
    const rowBtn = el('button', 'genre-tri-btn');
    rowBtn.type = 'button';
    rowBtn.dataset.genre = genre;
    rowBtn.dataset.genreState = state;
    if (state === 'include') rowBtn.classList.add('is-include');
    if (state === 'exclude') rowBtn.classList.add('is-exclude');

    const stateDesc =
      state === 'include'
        ? 'выбран'
        : state === 'exclude'
          ? 'исключён'
          : 'не выбран';
    rowBtn.setAttribute('aria-label', `${genre}: ${stateDesc}`);

    const leftWrap = el('span', 'genre-tri-left');
    const square = el('span', 'dark-square-box');
    square.setAttribute('aria-hidden', 'true');
    leftWrap.appendChild(square);
    leftWrap.appendChild(el('span', 'genre-name-text', genre));
    rowBtn.appendChild(leftWrap);

    if (state === 'include') {
      rowBtn.appendChild(el('span', 'genre-state-tag', '+'));
    } else if (state === 'exclude') {
      rowBtn.appendChild(el('span', 'genre-state-tag', '−'));
    }

    rowBtn.addEventListener('click', () => {
      onFiltersChange(cycleGenreState(genre, filters));
    });

    genresPanel.appendChild(rowBtn);
  });

  genresToggleBtn.addEventListener('click', () => {
    const nextOpen = !genresDropdownOpen;
    onToggleGenresDropdown(nextOpen);
  });

  genresWrap.appendChild(genresToggleBtn);
  genresWrap.appendChild(genresPanel);
  genresGroup.appendChild(genresWrap);
  sidebar.appendChild(genresGroup);

  // 3. Тип / Статус / Возраст
  function createChipFilterGroup(title, optionsList, filterKey) {
    const group = el('div', 'filter-group');
    group.appendChild(el('span', 'filter-label', title));
    const list = el('div', 'filter-options-list');

    optionsList.forEach((option) => {
      const btn = el('button', 'filter-chip-btn', option);
      btn.type = 'button';
      if (filters[filterKey] === option) {
        btn.classList.add('is-selected');
      }
      btn.addEventListener('click', () => {
        onFiltersChange({
          ...filters,
          [filterKey]: filters[filterKey] === option ? '' : option,
        });
      });
      list.appendChild(btn);
    });

    group.appendChild(list);
    return group;
  }

  sidebar.appendChild(createChipFilterGroup('Тип', TYPES_LIST, 'type'));
  sidebar.appendChild(createChipFilterGroup('Статус', STATUSES_LIST, 'status'));
  sidebar.appendChild(
    createChipFilterGroup('Возрастное ограничение', AGE_RATINGS_LIST, 'ageRating')
  );

  const footer = el('div', 'filters-footer');
  const resetAllBtn = el(
    'button',
    'btn btn-secondary filters-reset-btn',
    'Сбросить фильтры'
  );
  resetAllBtn.type = 'button';
  resetAllBtn.disabled = !hasActiveFilters(filters);
  resetAllBtn.addEventListener('click', onResetFilters);
  footer.appendChild(resetAllBtn);
  sidebar.appendChild(footer);

  return sidebar;
}
