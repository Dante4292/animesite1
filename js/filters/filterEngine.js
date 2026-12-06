import { YEAR_MAX, YEAR_MIN, getYearsList, isYearFilterActive, matchesYearFilter } from './years.js';
import { matchesGenreFilter } from './genres.js';
import { matchesTagFilter } from './tags.js';
import { matchesMetaFilter, normalizeSelectedMetaValues } from './metaOptions.js';

export function createDefaultFilterState() {
  return {
    selectedYears: [],
    yearFrom: YEAR_MIN,
    yearTo: YEAR_MAX,
    yearQuery: '',
    genresInclude: [],
    genresExclude: [],
    genreQuery: '',
    tagsInclude: [],
    tagsExclude: [],
    tagQuery: '',
    type: [],
    status: [],
    ageRating: [],
    studio: '',
    source: '',
    director: '',
    searchQuery: '',
  };
}

export function hasNonYearFilters(filters) {
  return (
    (filters.genresInclude?.length || 0) > 0 ||
    (filters.genresExclude?.length || 0) > 0 ||
    (filters.tagsInclude?.length || 0) > 0 ||
    (filters.tagsExclude?.length || 0) > 0 ||
    normalizeSelectedMetaValues(filters.type).length > 0 ||
    normalizeSelectedMetaValues(filters.status).length > 0 ||
    normalizeSelectedMetaValues(filters.ageRating).length > 0 ||
    Boolean(filters.studio) ||
    Boolean(filters.source) ||
    Boolean(filters.director) ||
    Boolean(String(filters.searchQuery || '').trim())
  );
}

export function hasActiveFilters(filters) {
  const hasYears =
    isYearFilterActive(filters.selectedYears) ||
    isYearFilterActive(filters.yearFrom, filters.yearTo);
  return hasYears || hasNonYearFilters(filters);
}

function matchesSearchQuery(slot, query) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return true;
  const byTitle = String(slot.title || '').toLowerCase().includes(q);
  const byTitleEn = String(slot.titleEn || '').toLowerCase().includes(q);
  const byOriginalTitle = String(slot.originalTitle || '')
    .toLowerCase()
    .includes(q);
  const byId = String(slot.id) === q || `#${slot.id}` === q;
  return byTitle || byTitleEn || byOriginalTitle || byId;
}

export function matchesNonYearFilters(slot, filters) {
  if (!matchesSearchQuery(slot, filters.searchQuery)) {
    return false;
  }
  if (!matchesGenreFilter(slot, filters.genresInclude, filters.genresExclude)) {
    return false;
  }
  if (!matchesTagFilter(slot, filters.tagsInclude, filters.tagsExclude)) {
    return false;
  }
  if (!matchesMetaFilter(slot, filters)) {
    return false;
  }
  return true;
}

export function filterCatalogSlots(slots, filters) {
  if (!hasActiveFilters(filters)) {
    return slots;
  }

  const useCheckboxYears = (filters.selectedYears?.length || 0) > 0;
  return slots.filter((slot) => {
    if (useCheckboxYears) {
      if (!matchesYearFilter(slot, filters.selectedYears)) {
        return false;
      }
    } else if (!matchesYearFilter(slot, filters.yearFrom, filters.yearTo)) {
      return false;
    }
    return matchesNonYearFilters(slot, filters);
  });
}

export function computeYearFilterSummary(slots, filters) {
  const nonYearMatched = hasNonYearFilters(filters)
    ? slots.filter((slot) => matchesNonYearFilters(slot, filters))
    : slots;

  const counts = {};
  let hasAnyDatedSlot = false;
  const allYears = getYearsList(YEAR_MIN, YEAR_MAX, true);
  allYears.forEach((y) => {
    counts[y] = 0;
  });

  slots.forEach((slot) => {
    if (typeof slot.year === 'number') {
      hasAnyDatedSlot = true;
    }
  });

  nonYearMatched.forEach((slot) => {
    if (typeof slot.year === 'number' && Object.prototype.hasOwnProperty.call(counts, slot.year)) {
      counts[slot.year] += 1;
    }
  });

  const selected = Array.isArray(filters.selectedYears) ? filters.selectedYears : [];
  const shouldPruneZero = hasAnyDatedSlot && hasNonYearFilters(filters);
  const visibleYears = shouldPruneZero
    ? allYears.filter((y) => counts[y] > 0 || selected.includes(y))
    : allYears;

  return {
    counts,
    visibleYears,
    hasAnyDatedSlot,
  };
}
