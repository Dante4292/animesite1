import { resolveCanonicalTaxonomyTerm } from '../filters/taxonomy.js';
import {
  getAccountStorageKey,
  getCurrentStorageAccountId,
  readJsonStorage,
  removeStorageKey,
  writeJsonStorage,
} from '../storage.js';

export const BLACKLIST_STORAGE_KEY = 'anime_taxonomy_blacklist';

export function createDefaultBlacklistState() {
  return {
    genres: [],
    tags: [],
  };
}

function appendUnique(target, seen, value) {
  const clean = String(value || '').trim();
  if (!clean || seen.has(clean)) return;
  seen.add(clean);
  target.push(clean);
}

export function normalizeBlacklistState(raw) {
  if (!raw || typeof raw !== 'object') {
    return createDefaultBlacklistState();
  }

  const out = createDefaultBlacklistState();
  const seen = {
    genres: new Set(),
    tags: new Set(),
  };

  const ingest = (list, fallbackBucket) => {
    if (!Array.isArray(list)) return;
    for (const item of list) {
      const clean = String(item || '').trim();
      if (!clean) continue;
      const resolved = resolveCanonicalTaxonomyTerm(clean);
      if (resolved) {
        appendUnique(out[resolved.bucket], seen[resolved.bucket], resolved.value);
      } else {
        appendUnique(out[fallbackBucket], seen[fallbackBucket], clean);
      }
    }
  };

  ingest(raw.genres, 'genres');
  ingest(raw.tags, 'tags');

  return out;
}

export function toggleBlacklistedItem(blacklist, bucket, itemName) {
  const normalized = normalizeBlacklistState(blacklist);
  if (bucket !== 'genres' && bucket !== 'tags') {
    return normalized;
  }
  const clean = String(itemName || '').trim();
  if (!clean) return normalized;

  const list = normalized[bucket];
  const exists = list.includes(clean);
  return {
    ...normalized,
    [bucket]: exists ? list.filter((x) => x !== clean) : [...list, clean],
  };
}

export function toggleBlacklistedGenre(blacklist, genre) {
  return toggleBlacklistedItem(blacklist, 'genres', genre);
}

export function toggleBlacklistedTag(blacklist, tag) {
  return toggleBlacklistedItem(blacklist, 'tags', tag);
}

export function countBlacklistedItems(blacklist) {
  const normalized = normalizeBlacklistState(blacklist);
  return normalized.genres.length + normalized.tags.length;
}

export function isSlotBlacklisted(slot, blacklist) {
  if (!slot || typeof slot !== 'object') return false;
  const normalized = normalizeBlacklistState(blacklist);
  if (normalized.genres.length === 0 && normalized.tags.length === 0) {
    return false;
  }

  const slotGenres = Array.isArray(slot.genres) ? slot.genres : [];
  if (
    normalized.genres.length > 0 &&
    slotGenres.some((g) => normalized.genres.includes(g))
  ) {
    return true;
  }

  const slotTags = Array.isArray(slot.tags) ? slot.tags : [];
  if (
    normalized.tags.length > 0 &&
    slotTags.some((t) => normalized.tags.includes(t))
  ) {
    return true;
  }

  return false;
}

export function filterOutBlacklistedSlots(slots, blacklist) {
  if (!Array.isArray(slots)) return [];
  const normalized = normalizeBlacklistState(blacklist);
  if (normalized.genres.length === 0 && normalized.tags.length === 0) {
    return slots;
  }
  return slots.filter((slot) => !isSlotBlacklisted(slot, normalized));
}

export function loadBlacklistState(accountId = getCurrentStorageAccountId()) {
  const parsed = readJsonStorage(
    getAccountStorageKey(BLACKLIST_STORAGE_KEY, accountId),
    null
  );
  return parsed ? normalizeBlacklistState(parsed) : createDefaultBlacklistState();
}

export function saveBlacklistState(
  nextState,
  accountId = getCurrentStorageAccountId()
) {
  const normalized = normalizeBlacklistState(nextState);
  writeJsonStorage(
    getAccountStorageKey(BLACKLIST_STORAGE_KEY, accountId),
    normalized
  );
  return normalized;
}

export function clearBlacklistState(accountId = getCurrentStorageAccountId()) {
  removeStorageKey(getAccountStorageKey(BLACKLIST_STORAGE_KEY, accountId));
  return createDefaultBlacklistState();
}
