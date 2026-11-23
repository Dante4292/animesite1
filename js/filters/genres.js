/* Список жанров и логика включения/исключения.
   Добавляйте или редактируйте жанры в массиве GENRES_LIST. */

export const GENRES_LIST = [
  'Экшен',
  'Приключения',
  'Комедия',
  'Драма',
  'Фэнтези',
  'Фантастика',
  'Романтика',
  'Повседневность',
  'Психология',
  'Триллер',
  'Детектив',
  'Спорт',
  'Музыка',
  'Меха',
  'Сверхъестественное',
];

export function getGenreState(genre, filters) {
  if (filters.genresInclude.includes(genre)) return 'include';
  if (filters.genresExclude.includes(genre)) return 'exclude';
  return 'none';
}

export function cycleGenreState(genre, filters) {
  const current = getGenreState(genre, filters);
  const nextInclude = filters.genresInclude.filter((g) => g !== genre);
  const nextExclude = filters.genresExclude.filter((g) => g !== genre);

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
  const slotGenres = Array.isArray(slot.genres) ? slot.genres : [];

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
