/* Базовый шаблон 30 пустых слотов и хелперы профиля/поиска.
   Настройки фильтров (года, жанры, типы, статусы) находятся в папке js/filters/. */

export const FOLDERS_META = [
  { key: 'completed', label: 'Просмотрено', color: '#8B5CF6' },
  { key: 'planned', label: 'В планах', color: '#3B82F6' },
  { key: 'watching', label: 'Смотрю', color: '#10B981' },
  { key: 'dropped', label: 'Брошено', color: '#EF4444' },
  { key: 'favorites', label: 'Любимые', color: '#F59E0B' },
];

export function createInitialSlots(count = 30) {
  return Array.from({ length: count }, (_, idx) => {
    const id = idx + 1;
    return {
      id,
      poster: `assets/posters/${id}.jpg`,
      title: `Тайтл #${id}`,
      rating: '',
      status: '',
      type: '',
      year: null,
      ageRating: '',
      genres: [],
      source: '',
      studio: '',
      director: '',
      episodes: '',
      description: '',
      watchOrder: [],
      framesCount: 4,
      trailerUrl: '',
      shikimoriUrl: '',
      malUrl: '',
    };
  });
}

export const SLOTS_DATA = createInitialSlots(30);

export function searchSlots(slots, query) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return [];
  return slots.filter((slot) => {
    const byTitle = slot.title.toLowerCase().includes(q);
    const byId = String(slot.id) === q || `#${slot.id}` === q;
    return byTitle || byId;
  });
}

export function pickRandomSlotId(slots, rng = Math.random) {
  if (!slots || slots.length === 0) return 1;
  const index = Math.floor(rng() * slots.length);
  const clamped = Math.max(0, Math.min(slots.length - 1, index));
  return slots[clamped].id;
}

export function computeFolderStats(slotFolders) {
  const counts = {};
  for (const folder of FOLDERS_META) {
    counts[folder.key] = 0;
  }

  let total = 0;
  for (const folderKey of Object.values(slotFolders || {})) {
    if (folderKey && Object.prototype.hasOwnProperty.call(counts, folderKey)) {
      counts[folderKey] += 1;
      total += 1;
    }
  }

  let cumulativePercent = 0;
  const stops = [];
  const segments = FOLDERS_META.map((folder) => {
    const count = counts[folder.key];
    const percent = total > 0 ? Math.round((count / total) * 100) : 0;
    const exactShare = total > 0 ? (count / total) * 100 : 0;
    const start = cumulativePercent;
    const end = cumulativePercent + exactShare;
    cumulativePercent = end;

    if (count > 0) {
      stops.push(`${folder.color} ${start.toFixed(2)}% ${end.toFixed(2)}%`);
    }

    return {
      key: folder.key,
      label: folder.label,
      color: folder.color,
      count,
      percent,
    };
  });

  const gradient =
    total > 0 && stops.length > 0
      ? `conic-gradient(${stops.join(', ')})`
      : 'conic-gradient(var(--border-color) 0% 100%)';

  return {
    total,
    segments,
    gradient,
  };
}
