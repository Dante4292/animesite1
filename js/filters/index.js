import {
  t,
  translateGenre,
  translateStatus,
  translateTag,
  translateTagCategory,
  translateType,
} from '../i18n/index.js';
import {
  YEAR_MAX,
  YEAR_MIN,
  filterYearsByQuery,
  resolveYearFromInput,
  toggleYearSelection,
} from './years.js';
import {
  GENRES_DICTIONARY,
  TAGS_DICTIONARY,
  TAG_CATEGORIES,
  TAXONOMY_DICTIONARY,
  getTagCategory,
  getTagsGroupedByCategory,
  validateTaxonomyIntegrity,
} from './taxonomy.js';
import {
  GENRES_LIST,
  cycleGenreState,
  getGenreState,
} from './genres.js';
import {
  TAGS_LIST,
  cycleTagState,
  filterTaxonomyItems,
  getTagState,
  resolveTaxonomyMatch,
} from './tags.js';
import {
  AGE_RATINGS_LIST,
  STATUSES_LIST,
  TYPES_LIST,
  normalizeSelectedMetaValues,
  toggleMetaSelection,
} from './metaOptions.js';
import {
  computeYearFilterSummary,
  createDefaultFilterState,
  filterCatalogSlots,
  hasActiveFilters,
  hasNonYearFilters,
  matchesNonYearFilters,
} from './filterEngine.js';
import { el } from '../utils/dom.js';
import { createTaxonomySearchGroup } from './taxonomyDropdown.js';
import { attachSuggestPopover } from './suggestPopover.js';

export {
  YEAR_MIN,
  YEAR_MAX,
  TAXONOMY_DICTIONARY,
  TAG_CATEGORIES,
  GENRES_DICTIONARY,
  TAGS_DICTIONARY,
  GENRES_LIST,
  TAGS_LIST,
  TYPES_LIST,
  STATUSES_LIST,
  AGE_RATINGS_LIST,
  getTagCategory,
  getTagsGroupedByCategory,
  validateTaxonomyIntegrity,
  cycleGenreState,
  getGenreState,
  cycleTagState,
  getTagState,
  toggleYearSelection,
  toggleMetaSelection,
  filterTaxonomyItems,
  filterYearsByQuery,
  resolveYearFromInput,
  resolveTaxonomyMatch,
  createDefaultFilterState,
  hasNonYearFilters,
  hasActiveFilters,
  matchesNonYearFilters,
  filterCatalogSlots,
  computeYearFilterSummary,
};

function createYearSearchGroup({ slots, filters, onFiltersChange }) {
  const yearSummary = computeYearFilterSummary(slots, filters);
  const selectedYears = Array.isArray(filters.selectedYears)
    ? filters.selectedYears
    : [];

  const yearGroup = el('div', 'filter-group');

  const yearSearchInput = el('input', 'input genres-search-input');
  yearSearchInput.type = 'search';
  yearSearchInput.id = 'filter-year-search';
  yearSearchInput.placeholder = t('filters.yearPlaceholder');
  yearSearchInput.value = filters.yearQuery || '';
  yearSearchInput.setAttribute('aria-label', t('filters.year'));

  const feedbackEl = el('div', 'filter-search-feedback');
  feedbackEl.id = 'filter-year-feedback';
  feedbackEl.hidden = true;

  yearSearchInput.addEventListener('input', () => {
    filters.yearQuery = yearSearchInput.value;
  });

  const applyMatchedYear = (matchedYear) => {
    const nextSelected = toggleYearSelection(matchedYear, selectedYears);
    onFiltersChange({
      ...filters,
      selectedYears: nextSelected,
      yearQuery: '',
    });
  };

  const { wrap: yearWrap } = attachSuggestPopover({
    input: yearSearchInput,
    activeSection: 'year',
    getItems: (q) => {
      const matchedYears = filterYearsByQuery(yearSummary.visibleYears, q);
      return matchedYears.map((yr) => {
        const isSelected = selectedYears.includes(yr);
        return {
          value: yr,
          label: String(yr),
          state: isSelected ? 'include' : 'none',
        };
      });
    },
    onSelectItem: (yr) => {
      feedbackEl.hidden = true;
      applyMatchedYear(Number(yr));
    },
    onFeedbackHide: () => {
      feedbackEl.hidden = true;
    },
    onResolveFallback: (q) => {
      const matchedYear = resolveYearFromInput(q, yearSummary.visibleYears);
      if (matchedYear === null) {
        feedbackEl.textContent = yearSummary.hasAnyDatedSlot
          ? t('filters.yearNotFound')
          : t('filters.yearRange', { min: YEAR_MIN, max: YEAR_MAX });
        feedbackEl.hidden = false;
        return null;
      }
      if (selectedYears.includes(matchedYear)) {
        return null;
      }
      return matchedYear;
    },
  });

  yearGroup.appendChild(yearWrap);
  yearGroup.appendChild(feedbackEl);

  if (selectedYears.length > 0) {
    const selectedChips = el('div', 'years-selected-chips');
    selectedChips.id = 'years-selected-chips';
    selectedYears.forEach((yr) => {
      const chip = el('button', 'year-selected-chip tabular-nums');
      chip.type = 'button';
      chip.dataset.selectedYear = String(yr);
      chip.textContent = `${yr} ×`;
      chip.setAttribute('aria-label', t('filters.removeYearAria', { year: yr }));
      chip.addEventListener('click', () => {
        onFiltersChange({
          ...filters,
          selectedYears: toggleYearSelection(yr, selectedYears),
          yearQuery: yearSearchInput.value,
        });
      });
      selectedChips.appendChild(chip);
    });
    yearGroup.appendChild(selectedChips);
  }

  return yearGroup;
}

export function createCatalogFiltersSidebar({
  slots = [],
  filters,
  onFiltersChange,
  onResetFilters,
}) {
  const sidebar = el('aside', 'catalog-filters');
  sidebar.setAttribute('aria-label', t('filters.aria'));

  sidebar.appendChild(createYearSearchGroup({ slots, filters, onFiltersChange }));

  sidebar.appendChild(
    createTaxonomySearchGroup({
      sectionKey: 'genre',
      title: t('filters.genres'),
      inputId: 'filter-genre-search',
      chipsId: 'genres-selected-chips',
      feedbackId: 'filter-genre-feedback',
      placeholder: t('filters.genresPlaceholder'),
      items: GENRES_LIST,
      formatItem: (item) => translateGenre(item),
      includeList: filters.genresInclude,
      excludeList: filters.genresExclude,
      query: filters.genreQuery,
      onQueryChange: (q) => {
        filters.genreQuery = q;
      },
      onApplyItem: (item) => {
        const next = cycleGenreState(item, filters);
        onFiltersChange({ ...next, genreQuery: '' });
      },
      onCycleChip: (item) => {
        const next = cycleGenreState(item, filters);
        onFiltersChange({ ...next, genreQuery: '' });
      },
      onRemoveChip: (item) => {
        onFiltersChange({
          ...filters,
          genresInclude: (filters.genresInclude || []).filter((g) => g !== item),
          genresExclude: (filters.genresExclude || []).filter((g) => g !== item),
        });
      },
    })
  );

  sidebar.appendChild(
    createTaxonomySearchGroup({
      sectionKey: 'tag',
      title: t('filters.tags'),
      inputId: 'filter-tag-search',
      chipsId: 'tags-selected-chips',
      feedbackId: 'filter-tag-feedback',
      placeholder: t('filters.tagsPlaceholder'),
      items: TAGS_LIST,
      formatItem: (item) => translateTag(item),
      getItemGroup: (item) => translateTagCategory(getTagCategory(item)),
      includeList: filters.tagsInclude,
      excludeList: filters.tagsExclude,
      query: filters.tagQuery,
      onQueryChange: (q) => {
        filters.tagQuery = q;
      },
      onApplyItem: (item) => {
        const next = cycleTagState(item, filters);
        onFiltersChange({ ...next, tagQuery: '' });
      },
      onCycleChip: (item) => {
        const next = cycleTagState(item, filters);
        onFiltersChange({ ...next, tagQuery: '' });
      },
      onRemoveChip: (item) => {
        onFiltersChange({
          ...filters,
          tagsInclude: (filters.tagsInclude || []).filter((tItem) => tItem !== item),
          tagsExclude: (filters.tagsExclude || []).filter((tItem) => tItem !== item),
        });
      },
    })
  );

  function createChipFilterGroup(
    title,
    optionsList,
    filterKey,
    { separated = false, formatOption = (v) => v } = {}
  ) {
    const group = el('div', 'filter-group');
    const selectedValues = normalizeSelectedMetaValues(filters[filterKey]);

    const list = el('div', 'filter-options-list');
    list.setAttribute('role', 'group');
    list.setAttribute('aria-label', title);

    optionsList.forEach((option) => {
      const isSelected = selectedValues.includes(option);
      const btn = el('button', 'filter-chip-btn', formatOption(option));
      btn.type = 'button';
      btn.dataset.filterKey = filterKey;
      btn.dataset.filterOption = option;
      btn.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
      if (isSelected) {
        btn.classList.add('is-selected');
      }
      btn.addEventListener('click', () => {
        onFiltersChange({
          ...filters,
          [filterKey]: toggleMetaSelection(filters[filterKey], option),
        });
      });
      list.appendChild(btn);
    });

    group.appendChild(list);
    return group;
  }

  sidebar.appendChild(
    createChipFilterGroup(t('filters.type'), TYPES_LIST, 'type', {
      separated: true,
      formatOption: (opt) => translateType(opt),
    })
  );
  sidebar.appendChild(
    createChipFilterGroup(t('filters.status'), STATUSES_LIST, 'status', {
      formatOption: (opt) => translateStatus(opt),
    })
  );
  sidebar.appendChild(
    createChipFilterGroup(t('filters.ageRating'), AGE_RATINGS_LIST, 'ageRating')
  );

  const footer = el('div', 'filters-footer');
  const resetBtn = el(
    'button',
    'btn btn-secondary filters-reset-btn',
    t('filters.resetAll')
  );
  resetBtn.type = 'button';
  resetBtn.id = 'filters-reset-all-btn';
  resetBtn.disabled = !hasActiveFilters(filters);
  resetBtn.addEventListener('click', () => {
    onResetFilters?.();
  });
  footer.appendChild(resetBtn);
  sidebar.appendChild(footer);

  return sidebar;
}
