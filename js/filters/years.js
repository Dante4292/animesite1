export const YEAR_MIN = 1980;
export const YEAR_MAX = 2027;

export function getYearsList(min = YEAR_MIN, max = YEAR_MAX, descending = false) {
  const years = [];
  if (descending) {
    for (let y = max; y >= min; y -= 1) {
      years.push(y);
    }
    return years;
  }
  for (let y = min; y <= max; y += 1) {
    years.push(y);
  }
  return years;
}

export function toggleYearSelection(year, selectedYears = []) {
  const num = Number(year);
  if (!Number.isFinite(num)) return [...selectedYears];
  if (selectedYears.includes(num)) {
    return selectedYears.filter((y) => y !== num);
  }
  return [...selectedYears, num].sort((a, b) => b - a);
}

export function isYearFilterActive(selectedYearsOrFrom, yearTo) {
  if (Array.isArray(selectedYearsOrFrom)) {
    return selectedYearsOrFrom.length > 0;
  }
  if (typeof selectedYearsOrFrom === 'number' && typeof yearTo === 'number') {
    return selectedYearsOrFrom !== YEAR_MIN || yearTo !== YEAR_MAX;
  }
  return false;
}

export function matchesYearFilter(slot, selectedYearsOrFrom, yearTo) {
  if (Array.isArray(selectedYearsOrFrom)) {
    if (selectedYearsOrFrom.length === 0) return true;
    return typeof slot.year === 'number' && selectedYearsOrFrom.includes(slot.year);
  }

  if (!isYearFilterActive(selectedYearsOrFrom, yearTo)) {
    return true;
  }
  if (typeof slot.year !== 'number') {
    return false;
  }
  return slot.year >= selectedYearsOrFrom && slot.year <= yearTo;
}

export function filterYearsByQuery(years, query) {
  const q = String(query || '').trim();
  if (!q) return years;
  return years.filter((year) => String(year).includes(q));
}

export function resolveYearFromInput(query, availableYears = getYearsList(YEAR_MIN, YEAR_MAX, true)) {
  const digits = String(query || '').replace(/\D/g, '');
  if (!digits) return null;

  const exactNum = Number(digits);
  if (digits.length === 4 && exactNum >= YEAR_MIN && exactNum <= YEAR_MAX) {
    if (availableYears.includes(exactNum)) return exactNum;
    return null;
  }

  const startsWithMatch = availableYears.find((y) => String(y).startsWith(digits));
  if (startsWithMatch !== undefined) return startsWithMatch;

  const containsMatch = availableYears.find((y) => String(y).includes(digits));
  return containsMatch !== undefined ? containsMatch : null;
}

