/* Опции фильтров: Тип, Статус, Возрастное ограничение.
   Добавляйте новые значения прямо в эти списки. */

export const TYPES_LIST = ['Сериал', 'OVA', 'ONA', 'Фильм', 'Спешл'];

export const STATUSES_LIST = ['Онгоинг', 'Анонс', 'Вышел'];

export const AGE_RATINGS_LIST = ['G', 'PG', 'PG-13', 'R-17', 'R+'];

export function matchesMetaFilter(slot, filters) {
  if (filters.type && slot.type !== filters.type) {
    return false;
  }
  if (filters.status && slot.status !== filters.status) {
    return false;
  }
  if (filters.ageRating && slot.ageRating !== filters.ageRating) {
    return false;
  }
  if (filters.studio && slot.studio !== filters.studio) {
    return false;
  }
  return true;
}
