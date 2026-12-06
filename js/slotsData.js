import { ANIME_CATALOG_PART_1 } from './data/animeCatalogPart1.js';
import { ANIME_CATALOG_PART_2 } from './data/animeCatalogPart2.js';
import { ANIME_CATALOG_PART_3 } from './data/animeCatalogPart3.js';
import { ANIME_CATALOG_PART_4 } from './data/animeCatalogPart4.js';
import { ANIME_CATALOG_PART_5 } from './data/animeCatalogPart5.js';
import { ANIME_EN_MAP } from './i18n/animeEn.js';

export const FOLDERS_META = [
  { key: 'watching', label: 'Смотрю', color: '#10B981' },
  { key: 'planned', label: 'В планах', color: '#3B82F6' },
  { key: 'completed', label: 'Просмотрено', color: '#EAB308' },
  { key: 'dropped', label: 'Брошено', color: '#EF4444' },
  { key: 'favorites', label: 'Любимые', color: '#EC4899' },
];

const RAW_ANIME_DATABASE = [
  ...ANIME_CATALOG_PART_1,
  ...ANIME_CATALOG_PART_2,
  ...ANIME_CATALOG_PART_3,
  ...ANIME_CATALOG_PART_4,
  ...ANIME_CATALOG_PART_5,
];

export const WATCH_ORDER_GROUPS = [
  [13, 33],
  [15, 14],
  [38, 21],
  [35, 36],
  [43, 37],
  [40, 41],
  [47, 53],
  [52, 51],
  [54, 50],
  [62, 58, 78, 66, 61, 49],
  [75, 69, 70, 91, 65, 67, 68, 74, 73, 72, 71],
  [83, 80, 84, 87, 85, 82, 86],
  [90, 92, 89, 93],
];

const WATCH_ORDER_BY_ID = new Map();
for (const group of WATCH_ORDER_GROUPS) {
  for (const id of group) {
    WATCH_ORDER_BY_ID.set(id, [...group]);
  }
}

export const ANIME_TAGS_MAP = {
  1: ['Исторический', 'Мафия', 'Антигерой', 'Месть', 'Нуар', 'Трагедия'],
  2: ['Школа', 'Взросление', 'Иясикэй'],
  3: ['Киберпанк', 'Постапокалипсис', 'Антиутопия', 'Суперсилы', 'Мрачная атмосфера'],
  4: ['Школа', 'Духи и призраки', 'Амнезия'],
  5: ['Духи и призраки', 'Сказка', 'Проклятие', 'Трагедия'],
  6: ['Магия', 'Ведьмы', 'Взросление', 'Сказка', 'Иясикэй', 'Авиация'],
  7: ['Исторический', 'Школа', 'Интеллектуальные игры', 'Взросление'],
  8: ['Меха', 'Постапокалипсис', 'Космос', 'Взросление'],
  9: ['Школа', 'Путешествия во времени', 'Взросление'],
  10: ['Магия', 'Взросление', 'Мифология'],
  11: ['Исторический', 'Демоны', 'Самураи', 'Духи и призраки', 'Проклятие', 'Месть'],
  12: ['Работа', 'Пародия', 'Гарем'],
  13: ['Школа', 'Духи и призраки', 'Проклятие', 'Игры на выживание', 'Мрачная атмосфера'],
  14: ['Киберпанк', 'Антиутопия', 'Киборги', 'Наёмники', 'Мрачная атмосфера'],
  15: ['Киберпанк', 'Антиутопия', 'Киборги', 'Наёмники', 'Антигерой', 'Трагедия'],
  16: ['Космос', 'Наёмники', 'Мафия', 'Нуар'],
  17: ['Школа', 'Работа', 'Боевые искусства'],
  18: ['Деревня', 'Духи и призраки', 'Сказка', 'Иясикэй'],
  19: ['Интеллектуальные игры', 'Полиция', 'Нуар', 'Мрачная атмосфера'],
  20: ['Взросление', 'Любовный треугольник', 'Работа'],
  21: ['Подземелье', 'Магия', 'Монстры', 'Эльфы'],
  22: ['Исторический', 'Духи и призраки', 'Военное', 'Проклятие', 'Мифология'],
  23: ['Магия', 'Взросление', 'Мифология'],
  24: ['Школа', 'Путешествия во времени', 'Обмен телами', 'Взросление'],
  25: ['Антигерой', 'Интеллектуальные игры', 'Полиция', 'Сильный ГГ'],
  26: ['Постапокалипсис', 'Наёмники', 'Сильный ГГ'],
  27: ['Исекай', 'Магия', 'Духи и призраки', 'Сказка', 'Ведьмы'],
  28: ['Школа', 'Взросление', 'Трагедия'],
  29: ['Киберпанк', 'Виртуальный мир', 'Антиутопия', 'Мрачная атмосфера'],
  30: ['Военное', 'Работа', 'Взросление', 'Трагедия'],
  31: ['Университет', 'Взросление', 'Иясикэй'],
  32: ['Университет', 'Амнезия', 'Любовный треугольник', 'Взросление'],
  33: ['Школа', 'Духи и призраки', 'Проклятие', 'Трагедия', 'Мрачная атмосфера'],
  34: ['Демоны', 'Монстры', 'Месть', 'Мрачная атмосфера'],
  35: ['Исторический', 'Алхимия и медицина', 'Интеллектуальные игры'],
  36: ['Исторический', 'Алхимия и медицина', 'Интеллектуальные игры'],
  37: ['Игры на выживание', 'Интеллектуальные игры', 'Духи и призраки', 'Амнезия'],
  38: ['Подземелье', 'Магия', 'Монстры', 'Эльфы'],
  39: ['Исторический', 'Авиация', 'Военное', 'Проклятие', 'Сказка'],
  40: ['Магия', 'Эльфы', 'Демоны', 'Сильный ГГ', 'Иясикэй'],
  41: ['Магия', 'Эльфы', 'Демоны', 'Сильный ГГ', 'Иясикэй'],
  42: ['Магия', 'Сказка', 'Иясикэй'],
  43: ['Игры на выживание', 'Интеллектуальные игры', 'Духи и призраки', 'Амнезия'],
  44: ['Военное', 'Взросление', 'Сказка', 'Трагедия'],
  45: ['Магия', 'Военное', 'Стимпанк', 'Проклятие', 'Ведьмы', 'Сказка'],
  46: ['Айдолы', 'Работа', 'Мрачная атмосфера'],
  47: ['Наёмники', 'Мафия', 'Антигерой', 'Нуар'],
  48: ['Киберпанк', 'Постапокалипсис', 'Антиутопия', 'Амнезия', 'Мрачная атмосфера'],
  49: ['Исторический', 'Мифология', 'Сказка'],
  50: ['Школа', 'Взросление', 'Любовный треугольник'],
  51: ['Вампиры', 'Постапокалипсис', 'Наёмники', 'Монстры', 'Мрачная атмосфера'],
  52: ['Вампиры', 'Постапокалипсис', 'Монстры', 'Мрачная атмосфера'],
  53: ['Наёмники', 'Мафия', 'Антигерой', 'Месть', 'Нуар'],
  54: ['Школа', 'Взросление', 'Любовный треугольник'],
  55: ['Виртуальный мир', 'Полиция', 'Работа'],
  56: ['Школа', 'Взросление', 'Иясикэй'],
  57: ['Школа', 'Взросление', 'Иясикэй'],
  58: ['Исторический', 'Мифология', 'Иясикэй'],
  59: ['Исторический', 'Военное', 'Трагедия'],
  60: ['Школа', 'Магия', 'Ведьмы', 'Сильный ГГ'],
  61: ['Исторический', 'Мифология', 'Сказка'],
  62: ['Исторический', 'Мифология', 'Сказка'],
  63: ['Деревня', 'Взросление', 'Сказка'],
  64: ['Постапокалипсис', 'Монстры', 'Игры на выживание', 'Мрачная атмосфера'],
  65: ['Военное', 'Монстры', 'Постапокалипсис', 'Мрачная атмосфера'],
  66: ['Исторический', 'Мифология', 'Иясикэй'],
  67: ['Военное', 'Монстры', 'Постапокалипсис', 'Интеллектуальные игры', 'Мрачная атмосфера'],
  68: ['Военное', 'Монстры', 'Постапокалипсис', 'Игры на выживание', 'Трагедия', 'Мрачная атмосфера'],
  69: ['Военное', 'Монстры', 'Постапокалипсис', 'Игры на выживание'],
  70: ['Военное', 'Монстры', 'Постапокалипсис', 'Трагедия', 'Мрачная атмосфера'],
  71: ['Военное', 'Монстры', 'Постапокалипсис', 'Антигерой', 'Трагедия', 'Мрачная атмосфера'],
  72: ['Военное', 'Монстры', 'Постапокалипсис', 'Антигерой', 'Трагедия', 'Мрачная атмосфера'],
  73: ['Военное', 'Монстры', 'Постапокалипсис', 'Антигерой', 'Трагедия', 'Мрачная атмосфера'],
  74: ['Военное', 'Монстры', 'Постапокалипсис', 'Антигерой', 'Месть', 'Мрачная атмосфера'],
  75: ['Военное', 'Монстры', 'Постапокалипсис', 'Игры на выживание', 'Месть', 'Трагедия', 'Мрачная атмосфера'],
  76: ['Магия', 'Ведьмы', 'Монстры', 'Работа'],
  77: ['Путешествия во времени', 'Школа', 'Мрачная атмосфера', 'Трагедия'],
  78: ['Исторический', 'Мифология', 'Сказка'],
  79: ['Демоны', 'Наёмники', 'Сильный ГГ', 'Мрачная атмосфера'],
  80: ['Исторический', 'Демоны', 'Месть', 'Мрачная атмосфера'],
  81: ['Киберпанк', 'Киборги', 'Антиутопия', 'Мафия', 'Трагедия', 'Мрачная атмосфера'],
  82: ['Исторический', 'Школа', 'Демоны', 'Интеллектуальные игры'],
  83: ['Исторический', 'Демоны', 'Месть', 'Антигерой', 'Мрачная атмосфера'],
  84: ['Исторический', 'Демоны', 'Трагедия', 'Мрачная атмосфера'],
  85: ['Исторический', 'Демоны', 'Монстры', 'Игры на выживание', 'Мрачная атмосфера'],
  86: ['Исторический', 'Демоны', 'Ведьмы', 'Деревня', 'Проклятие', 'Мрачная атмосфера'],
  87: ['Исторический', 'Демоны', 'Интеллектуальные игры', 'Мрачная атмосфера'],
  88: ['Школа', 'Взросление', 'Трагедия'],
  89: ['Духи и призраки', 'Проклятие', 'Месть', 'Школа', 'Мрачная атмосфера'],
  90: ['Духи и призраки', 'Проклятие', 'Месть', 'Трагедия', 'Мрачная атмосфера'],
  91: ['Военное', 'Монстры', 'Постапокалипсис', 'Игры на выживание', 'Мрачная атмосфера'],
  92: ['Духи и призраки', 'Проклятие', 'Месть', 'Трагедия', 'Мрачная атмосфера'],
  93: ['Духи и призраки', 'Проклятие', 'Месть', 'Амнезия', 'Мрачная атмосфера'],
  94: ['Магия', 'Демоны', 'Эльфы', 'Сильный ГГ', 'Взросление'],
};

export const SLOTS_DATA = RAW_ANIME_DATABASE.map((item) => {
  const en = ANIME_EN_MAP[item.id] || {};
  return {
    rating: '',
    tags: ANIME_TAGS_MAP[item.id] || [],
    watchOrder: WATCH_ORDER_BY_ID.get(item.id) || [],
    framesCount: 4,
    trailerUrl: '',
    shikimoriUrl: '',
    malUrl: '',
    titleEn: en.titleEn || item.originalTitle || item.title,
    directorEn: en.directorEn || item.director,
    descriptionEn: en.descriptionEn || item.description,
    ...item,
  };
});

export const SLOT_BY_ID = new Map(SLOTS_DATA.map((slot) => [slot.id, slot]));

const SLOT_SEARCH_INDEX = new WeakMap();

function getSlotSearchEntry(slot) {
  let entry = SLOT_SEARCH_INDEX.get(slot);
  if (!entry) {
    entry = {
      title: String(slot.title || '').toLowerCase(),
      titleEn: String(slot.titleEn || '').toLowerCase(),
      originalTitle: String(slot.originalTitle || '').toLowerCase(),
      idStr: String(slot.id),
      hashId: `#${slot.id}`,
    };
    SLOT_SEARCH_INDEX.set(slot, entry);
  }
  return entry;
}

export function getWatchOrderSlots(slots, slotId) {
  const list = Array.isArray(slots) ? slots : [];
  const lookup =
    list === SLOTS_DATA ? SLOT_BY_ID : new Map(list.map((s) => [Number(s.id), s]));
  const target = lookup.get(Number(slotId));
  const ids = Array.isArray(target?.watchOrder) ? target.watchOrder : [];
  if (ids.length < 2) return [];
  const out = [];
  for (const id of ids) {
    const found = lookup.get(Number(id));
    if (found) out.push(found);
  }
  return out;
}

export function searchSlots(slots, query) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return [];
  return slots.filter((slot) => {
    const idx = getSlotSearchEntry(slot);
    return (
      idx.title.includes(q) ||
      idx.titleEn.includes(q) ||
      idx.originalTitle.includes(q) ||
      idx.idStr === q ||
      idx.hashId === q
    );
  });
}

/**
 * @param {Array<{ id: number }>} slots
 * @param {() => number} [rng=Math.random]
 * @param {number | null} [excludeId=null]
 */
export function pickRandomSlotId(slots, rng = Math.random, excludeId = null) {
  if (!slots || slots.length === 0) return 1;
  const pool =
    excludeId != null && slots.length > 1
      ? slots.filter((s) => s.id !== Number(excludeId))
      : slots;
  const list = pool.length > 0 ? pool : slots;
  const index = Math.floor(rng() * list.length);
  const clamped = Math.max(0, Math.min(list.length - 1, index));
  return list[clamped].id;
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
