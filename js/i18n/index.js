import {
  GENRES_DICTIONARY,
  TAGS_DICTIONARY,
  TAG_CATEGORIES,
} from '../filters/taxonomy.js';
import { ANIME_EN_MAP } from './animeEn.js';
import { UI_STRINGS_EN } from './en.js';
import { UI_STRINGS_RU } from './ru.js';

export const LANG_STORAGE_KEY = 'anime_lang';
export const DEFAULT_LANGUAGE = 'ru';

let currentLanguage = DEFAULT_LANGUAGE;

const UI_STRINGS = {
  ru: UI_STRINGS_RU,
  en: UI_STRINGS_EN,
};

const GENRE_EN_MAP = Object.fromEntries(
  GENRES_DICTIONARY.map((entry) => [entry.name_ru, entry.name_en])
);

const TAG_EN_MAP = Object.fromEntries(
  TAGS_DICTIONARY.map((entry) => [entry.name_ru, entry.name_en])
);

const TAG_CATEGORY_MAP = Object.fromEntries(
  TAG_CATEGORIES.map((cat) => [cat.id, cat])
);

const TYPE_EN_MAP = {
  'TV Сериал': 'TV Series',
  Сериал: 'TV Series',
  OVA: 'OVA',
  ONA: 'ONA',
  Фильм: 'Movie',
  Спешл: 'Special',
};

const STATUS_EN_MAP = {
  Онгоинг: 'Ongoing',
  Анонс: 'Upcoming',
  Вышел: 'Released',
};

const SOURCE_EN_MAP = {
  Оригинал: 'Original',
  Манга: 'Manga',
  'Ёнкома (манга)': '4-koma Manga',
  Роман: 'Novel',
  Ранобэ: 'Light Novel',
  Игра: 'Video Game',
};

const FOLDER_EN_MAP = {
  completed: 'Completed',
  planned: 'Plan to Watch',
  watching: 'Watching',
  dropped: 'Dropped',
  favorites: 'Favorites',
};

const USER_STATUS_EN_MAP = {
  online: {
    label: 'Online',
    description: 'Your status is visible to other users',
  },
  invisible: {
    label: 'Invisible',
    description: 'You appear offline to other users',
  },
  custom: {
    label: 'Custom activity',
    description: 'Your custom activity replaces the Online status',
  },
};

const ACCENT_EN_MAP = {
  crimson: 'Crimson',
  aquamarine: 'Aquamarine',
  purple: 'Purple',
  orange: 'Orange',
  blue: 'Blue',
  yellow: 'Yellow',
  gray: 'Gray',
  white: 'White',
  olive: 'Olive',
  'soft-pink': 'Soft Pink',
};

const GRADIENT_FINISH_EN_MAP = {
  standard: 'Standard',
  chrome: 'Chrome',
  metallic: 'Metallic',
  chameleon: 'Chameleon',
  matte: 'Matte',
};

const SHAPE_EN_MAP = {
  rectangular: { label: 'Rectangular', hint: 'Crisp sharp corners' },
  oval: { label: 'Rounded', hint: 'Smooth pill & soft curves' },
};

const PRIVACY_OPTION_EN_MAP = {
  showProfile: 'Show profile to other users',
  allowProfileComments: 'Allow comments on profile',
  hideProfileComments: 'Hide comments from others',
  hideAllBookmarks: 'Hide bookmarks from others',
  hideWatchHistory: 'Hide watch history from other users',
  showOnlineStatus: 'Show online status on profile',
  showRegistrationDate: 'Show registration date and time',
  showLastActive: 'Show last active time (when Online)',
  notifyUpdates: 'Receive site update and changelog emails',
  notifyNews: 'Receive news and announcement emails',
};

export function normalizeLanguage(lang) {
  const clean = String(lang || '').trim().toLowerCase();
  return clean === 'en' ? 'en' : 'ru';
}

export function getLanguage() {
  return currentLanguage;
}

export function setLanguage(lang) {
  const normalized = normalizeLanguage(lang);
  currentLanguage = normalized;
  if (typeof document !== 'undefined') {
    document.documentElement.lang = normalized;
    document.title = t('doc.title', {}, normalized);
  }
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(LANG_STORAGE_KEY, normalized);
    }
  } catch {

  }
  return normalized;
}

export function toggleLanguage() {
  return setLanguage(currentLanguage === 'ru' ? 'en' : 'ru');
}

export function restoreLanguage() {
  try {
    const saved =
      typeof localStorage !== 'undefined'
        ? localStorage.getItem(LANG_STORAGE_KEY)
        : null;
    return setLanguage(saved || DEFAULT_LANGUAGE);
  } catch {
    return setLanguage(DEFAULT_LANGUAGE);
  }
}

export function t(key, params = {}, lang = currentLanguage) {
  const active = normalizeLanguage(lang);
  const dict = UI_STRINGS[active] || UI_STRINGS.ru;
  let template = dict[key] ?? UI_STRINGS.ru[key] ?? key;
  for (const [paramKey, paramVal] of Object.entries(params || {})) {
    template = template.replaceAll(`{${paramKey}}`, String(paramVal ?? ''));
  }
  return template;
}

export function isLatinSearchQuery(query) {
  const text = String(query || '').trim();
  if (!text) return false;
  return /[a-zA-Z]/.test(text) && !/[а-яА-ЯёЁ]/.test(text);
}

export function getSlotEnglishMeta(slot) {
  if (!slot) return null;
  return ANIME_EN_MAP[Number(slot.id)] || null;
}

export function getSlotTitle(slot, lang = currentLanguage) {
  if (!slot) return '';
  if (normalizeLanguage(lang) === 'en') {
    return (
      slot.titleEn ||
      getSlotEnglishMeta(slot)?.titleEn ||
      slot.originalTitle ||
      slot.title ||
      ''
    );
  }
  return slot.title || '';
}

export function getSearchResultTitle(slot, query, lang = currentLanguage) {
  if (!slot) return '';
  if (normalizeLanguage(lang) === 'en' || isLatinSearchQuery(query)) {
    return (
      slot.titleEn ||
      getSlotEnglishMeta(slot)?.titleEn ||
      slot.originalTitle ||
      slot.title ||
      ''
    );
  }
  return slot.title || '';
}

export function getSlotDirector(slot, lang = currentLanguage) {
  if (!slot) return '';
  if (normalizeLanguage(lang) === 'en') {
    return slot.directorEn || getSlotEnglishMeta(slot)?.directorEn || slot.director || '';
  }
  return slot.director || '';
}

export function getSlotDescription(slot, lang = currentLanguage) {
  if (!slot) return '';
  if (normalizeLanguage(lang) === 'en') {
    return (
      slot.descriptionEn ||
      getSlotEnglishMeta(slot)?.descriptionEn ||
      slot.description ||
      ''
    );
  }
  return slot.description || '';
}

export function translateGenre(genre, lang = currentLanguage) {
  if (normalizeLanguage(lang) === 'en') {
    return GENRE_EN_MAP[genre] || genre;
  }
  return genre;
}

export function translateTag(tag, lang = currentLanguage) {
  if (normalizeLanguage(lang) === 'en') {
    return TAG_EN_MAP[tag] || tag;
  }
  return tag;
}

export function translateTagCategory(categoryId, lang = currentLanguage) {
  const entry = TAG_CATEGORY_MAP[categoryId];
  if (!entry) return categoryId || '';
  return normalizeLanguage(lang) === 'en' ? entry.name_en : entry.name_ru;
}

export function translateGenresList(genres, lang = currentLanguage) {
  if (!Array.isArray(genres)) return [];
  return genres.map((g) => translateGenre(g, lang));
}

export function translateTagsList(tags, lang = currentLanguage) {
  if (!Array.isArray(tags)) return [];
  return tags.map((tag) => translateTag(tag, lang));
}

export function translateType(typeValue, lang = currentLanguage) {
  if (!typeValue) return '';
  if (normalizeLanguage(lang) === 'en') {
    return TYPE_EN_MAP[typeValue] || typeValue;
  }
  return typeValue;
}

export function translateStatus(statusValue, lang = currentLanguage) {
  if (!statusValue) return '';
  if (normalizeLanguage(lang) === 'en') {
    return STATUS_EN_MAP[statusValue] || statusValue;
  }
  return statusValue;
}

export function translateSource(sourceValue, lang = currentLanguage) {
  if (!sourceValue) return '';
  if (normalizeLanguage(lang) === 'en') {
    return SOURCE_EN_MAP[sourceValue] || sourceValue;
  }
  return sourceValue;
}

export function translateFolderLabel(folder, lang = currentLanguage) {
  if (!folder) return '';
  if (folder.isCustom) return folder.label;
  if (normalizeLanguage(lang) === 'en') {
    return FOLDER_EN_MAP[folder.key] || folder.label;
  }
  return folder.label;
}

export function translateUserStatus(statusMeta, lang = currentLanguage) {
  if (!statusMeta) return { key: 'online', label: '', description: '' };
  if (normalizeLanguage(lang) === 'en' && USER_STATUS_EN_MAP[statusMeta.key]) {
    return {
      key: statusMeta.key,
      ...USER_STATUS_EN_MAP[statusMeta.key],
    };
  }
  return statusMeta;
}

export function translateAccentLabel(keyOrHex, fallbackLabel, lang = currentLanguage) {
  if (normalizeLanguage(lang) === 'en') {
    return ACCENT_EN_MAP[keyOrHex] || fallbackLabel || keyOrHex;
  }
  return fallbackLabel || keyOrHex;
}

export function translateGradientFinish(mode, lang = currentLanguage) {
  if (!mode) return '';
  if (normalizeLanguage(lang) === 'en') {
    return GRADIENT_FINISH_EN_MAP[mode.key] || mode.label;
  }
  return mode.label;
}

export function translateShapeOption(option, lang = currentLanguage) {
  if (!option) return { key: '', label: '', hint: '' };
  if (normalizeLanguage(lang) === 'en' && SHAPE_EN_MAP[option.key]) {
    return {
      key: option.key,
      ...SHAPE_EN_MAP[option.key],
    };
  }
  return option;
}

export function translatePrivacyOption(option, lang = currentLanguage) {
  if (!option) return '';
  if (normalizeLanguage(lang) === 'en') {
    return PRIVACY_OPTION_EN_MAP[option.key] || option.label;
  }
  return option.label;
}

export function getDisplayNickname(profile, lang = currentLanguage) {
  const nick = String(profile?.nickname || '').trim();
  if (!nick || (!profile?.isAuthenticated && (nick === 'Гость' || nick === 'Guest'))) {
    return t('user.guest', {}, lang);
  }
  return nick;
}
