export const TYPES_LIST = ['TV Сериал', 'OVA', 'ONA', 'Фильм', 'Спешл'];

export const STATUSES_LIST = ['Онгоинг', 'Анонс', 'Вышел'];

export const AGE_RATINGS_LIST = ['G', 'PG', 'PG-13', 'R-17', 'R+'];

const AGE_RATING_ALIASES = {
  '0+': 'G',
  G: 'G',
  '6+': 'PG',
  PG: 'PG',
  '12+': 'PG-13',
  'PG-13': 'PG-13',
  '16+': 'R-17',
  'R-17': 'R-17',
  '18+': 'R+',
  'R+': 'R+',
};

function normalizeTypeKey(typeValue) {
  const clean = String(typeValue || '').trim();
  if (clean === 'Сериал' || clean === 'TV Сериал') return 'TV Сериал';
  return clean;
}

function normalizeAgeRatingKey(ageValue) {
  const clean = String(ageValue || '').trim();
  return AGE_RATING_ALIASES[clean] || clean;
}

export function normalizeSelectedMetaValues(value) {
  if (Array.isArray(value)) {
    return value.map((v) => String(v || '').trim()).filter(Boolean);
  }
  const clean = String(value || '').trim();
  return clean ? [clean] : [];
}

export function toggleMetaSelection(currentValue, option) {
  const list = normalizeSelectedMetaValues(currentValue);
  const clean = String(option || '').trim();
  if (!clean) return list;
  return list.includes(clean)
    ? list.filter((item) => item !== clean)
    : [...list, clean];
}

export function matchesMetaFilter(slot, filters) {
  const types = normalizeSelectedMetaValues(filters.type);
  if (types.length > 0) {
    const slotType = normalizeTypeKey(slot.type);
    const normalizedTypes = types.map(normalizeTypeKey);
    if (!normalizedTypes.includes(slotType)) {
      return false;
    }
  }
  const statuses = normalizeSelectedMetaValues(filters.status);
  if (statuses.length > 0 && !statuses.includes(slot.status)) {
    return false;
  }
  const ageRatings = normalizeSelectedMetaValues(filters.ageRating);
  if (ageRatings.length > 0) {
    const slotAge = normalizeAgeRatingKey(slot.ageRating);
    const normalizedAges = ageRatings.map(normalizeAgeRatingKey);
    if (!normalizedAges.includes(slotAge)) {
      return false;
    }
  }
  if (filters.studio && slot.studio !== filters.studio) {
    return false;
  }
  if (filters.source && slot.source !== filters.source) {
    return false;
  }
  if (filters.director && slot.director !== filters.director) {
    return false;
  }
  return true;
}
