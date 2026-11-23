/* Настройки фильтра по годам выхода.
   Изменяйте YEAR_MIN и YEAR_MAX здесь, чтобы расширить диапазон. */

export const YEAR_MIN = 1980;
export const YEAR_MAX = 2026;

export function getYearsList(min = YEAR_MIN, max = YEAR_MAX) {
  const years = [];
  for (let y = min; y <= max; y += 1) {
    years.push(y);
  }
  return years;
}

export function isYearFilterActive(yearFrom, yearTo) {
  return yearFrom !== YEAR_MIN || yearTo !== YEAR_MAX;
}

export function matchesYearFilter(slot, yearFrom, yearTo) {
  if (!isYearFilterActive(yearFrom, yearTo)) {
    return true;
  }
  if (typeof slot.year !== 'number') {
    return false;
  }
  return slot.year >= yearFrom && slot.year <= yearTo;
}
