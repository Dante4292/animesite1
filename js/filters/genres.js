import { GENRES_DICTIONARY } from './taxonomy.js';

export { GENRES_DICTIONARY };

export const GENRES_LIST = GENRES_DICTIONARY.map((entry) => entry.name_ru).sort(
  (a, b) => a.localeCompare(b, 'ru')
);

export function getGenreState(genre, filters) {
  const inc = Array.isArray(filters?.genresInclude) ? filters.genresInclude : [];
  const exc = Array.isArray(filters?.genresExclude) ? filters.genresExclude : [];
  if (inc.includes(genre)) return 'include';
  if (exc.includes(genre)) return 'exclude';
  return 'none';
}

export function cycleGenreState(genre, filters) {
  const current = getGenreState(genre, filters);
  const nextInclude = (filters?.genresInclude || []).filter((g) => g !== genre);
  const nextExclude = (filters?.genresExclude || []).filter((g) => g !== genre);

  if (current === 'none') {
    nextInclude.push(genre);
  } else if (current === 'include') {
    nextExclude.push(genre);
  }

  return {
    ...filters,
    genresInclude: nextInclude,
    genresExclude: nextExclude,
  };
}

export function matchesGenreFilter(slot, genresInclude = [], genresExclude = []) {
  const slotGenres = Array.isArray(slot?.genres) ? slot.genres : [];

  if (genresInclude.length > 0) {
    if (slotGenres.length === 0) return false;
    const hasAllIncluded = genresInclude.every((g) => slotGenres.includes(g));
    if (!hasAllIncluded) return false;
  }

  if (genresExclude.length > 0 && slotGenres.length > 0) {
    const hasAnyExcluded = genresExclude.some((g) => slotGenres.includes(g));
    if (hasAnyExcluded) return false;
  }

  return true;
}
