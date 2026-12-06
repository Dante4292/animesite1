import {
  TAG_CATEGORIES,
  TAGS_DICTIONARY,
  getTagCategory,
  getTagsGroupedByCategory,
} from './taxonomy.js';

export {
  TAG_CATEGORIES,
  TAGS_DICTIONARY,
  getTagCategory,
  getTagsGroupedByCategory,
};

export const TAGS_LIST = TAGS_DICTIONARY.map((entry) => entry.name_ru);

export function getTagState(tag, filters) {
  const inc = Array.isArray(filters?.tagsInclude) ? filters.tagsInclude : [];
  const exc = Array.isArray(filters?.tagsExclude) ? filters.tagsExclude : [];
  if (inc.includes(tag)) return 'include';
  if (exc.includes(tag)) return 'exclude';
  return 'none';
}

export function cycleTagState(tag, filters) {
  const current = getTagState(tag, filters);
  const nextInclude = (filters?.tagsInclude || []).filter((t) => t !== tag);
  const nextExclude = (filters?.tagsExclude || []).filter((t) => t !== tag);

  if (current === 'none') {
    nextInclude.push(tag);
  } else if (current === 'include') {
    nextExclude.push(tag);
  }

  return {
    ...filters,
    tagsInclude: nextInclude,
    tagsExclude: nextExclude,
  };
}

export function matchesTagFilter(slot, tagsInclude = [], tagsExclude = []) {
  const slotTags = Array.isArray(slot?.tags) ? slot.tags : [];

  if (tagsInclude.length > 0) {
    if (slotTags.length === 0) return false;
    const hasAll = tagsInclude.every((t) => slotTags.includes(t));
    if (!hasAll) return false;
  }

  if (tagsExclude.length > 0 && slotTags.length > 0) {
    const hasAny = tagsExclude.some((t) => slotTags.includes(t));
    if (hasAny) return false;
  }

  return true;
}

export function filterTaxonomyItems(items, query) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return items;
  return items.filter((item) => item.toLowerCase().includes(q));
}

export function resolveTaxonomyMatch(query, items) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return null;

  const exact = items.find((item) => item.toLowerCase() === q);
  if (exact) return exact;

  const prefix = items.find((item) => item.toLowerCase().startsWith(q));
  if (prefix) return prefix;

  const partial = items.find((item) => item.toLowerCase().includes(q));
  return partial || null;
}
