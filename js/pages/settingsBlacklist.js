import { GENRES_LIST, getTagsGroupedByCategory } from '../filters/index.js';
import {
  t,
  translateGenre,
  translateTag,
  translateTagCategory,
} from '../i18n/index.js';
import {
  countBlacklistedItems,
  createDefaultBlacklistState,
  normalizeBlacklistState,
  saveBlacklistState,
  toggleBlacklistedGenre,
  toggleBlacklistedTag,
} from '../profile/blacklistStorage.js';
import { el } from '../utils/dom.js';

export function createBlacklistSettingsCard(
  state,
  { cardClass = 'settings-card', onChange = null } = {}
) {
  const card = el('section', cardClass);
  card.id = 'settings-blacklist-card';

  let genresSearchQuery = '';
  let tagsSearchQuery = '';

  function getBlacklist() {
    if (!state) return createDefaultBlacklistState();
    state.blacklist = normalizeBlacklistState(state.blacklist);
    return state.blacklist;
  }

  function commitBlacklist(next) {
    const saved = saveBlacklistState(next);
    if (state) {
      state.blacklist = saved;
    }
    syncBlacklistUI();
  }

  const genresGroup = el('div', 'blacklist-group blacklist-group--genres');
  const genresHead = el('div', 'blacklist-group-head');
  const genresTitleWrap = el('div', 'blacklist-group-title-wrap');
  const genresBadge = el('span', 'blacklist-group-badge', '◆');
  genresBadge.setAttribute('aria-hidden', 'true');
  const genresTitle = el('span', 'blacklist-group-title', t('filters.genres'));
  genresTitleWrap.appendChild(genresBadge);
  genresTitleWrap.appendChild(genresTitle);

  const genresActions = el('div', 'blacklist-group-actions');
  const genresCount = el('span', 'blacklist-group-count tabular-nums', '');
  const clearGenresBtn = el('button', 'btn btn-secondary btn-sm', t('profile.clear'));
  clearGenresBtn.type = 'button';
  clearGenresBtn.id = 'blacklist-clear-genres-btn';
  genresActions.appendChild(genresCount);
  genresActions.appendChild(clearGenresBtn);

  genresHead.appendChild(genresTitleWrap);
  genresHead.appendChild(genresActions);
  genresGroup.appendChild(genresHead);

  const genresSearchInput = el('input', 'input blacklist-search-input');
  genresSearchInput.type = 'search';
  genresSearchInput.id = 'blacklist-genres-search-input';
  genresSearchInput.placeholder = t('settings.blacklistGenresSearchPlaceholder');
  genresSearchInput.setAttribute(
    'aria-label',
    t('settings.blacklistGenresSearchPlaceholder')
  );
  genresGroup.appendChild(genresSearchInput);

  const genreChipsWrap = el('div', 'blacklist-chips-grid');
  genreChipsWrap.id = 'blacklist-genres-grid';
  genresGroup.appendChild(genreChipsWrap);

  const genresEmptyEl = el(
    'p',
    'blacklist-search-empty',
    t('settings.blacklistSearchEmpty')
  );
  genresEmptyEl.id = 'blacklist-genres-search-empty';
  genresEmptyEl.hidden = true;
  genresGroup.appendChild(genresEmptyEl);

  const tagsGroup = el('div', 'blacklist-group blacklist-group--tags');
  const tagsHead = el('div', 'blacklist-group-head');
  const tagsTitleWrap = el('div', 'blacklist-group-title-wrap');
  const tagsBadge = el('span', 'blacklist-group-badge', '#');
  tagsBadge.setAttribute('aria-hidden', 'true');
  const tagsTitle = el('span', 'blacklist-group-title', t('filters.tags'));
  tagsTitleWrap.appendChild(tagsBadge);
  tagsTitleWrap.appendChild(tagsTitle);

  const tagsActions = el('div', 'blacklist-group-actions');
  const tagsCount = el('span', 'blacklist-group-count tabular-nums', '');
  const clearTagsBtn = el('button', 'btn btn-secondary btn-sm', t('profile.clear'));
  clearTagsBtn.type = 'button';
  clearTagsBtn.id = 'blacklist-clear-tags-btn';
  tagsActions.appendChild(tagsCount);
  tagsActions.appendChild(clearTagsBtn);

  tagsHead.appendChild(tagsTitleWrap);
  tagsHead.appendChild(tagsActions);
  tagsGroup.appendChild(tagsHead);

  const tagsSearchInput = el('input', 'input blacklist-search-input');
  tagsSearchInput.type = 'search';
  tagsSearchInput.id = 'blacklist-tags-search-input';
  tagsSearchInput.placeholder = t('settings.blacklistTagsSearchPlaceholder');
  tagsSearchInput.setAttribute(
    'aria-label',
    t('settings.blacklistTagsSearchPlaceholder')
  );
  tagsGroup.appendChild(tagsSearchInput);

  const tagCategoriesWrap = el('div', 'blacklist-tag-categories');
  tagCategoriesWrap.id = 'blacklist-tags-grid';
  tagsGroup.appendChild(tagCategoriesWrap);

  const tagsEmptyEl = el(
    'p',
    'blacklist-search-empty',
    t('settings.blacklistSearchEmpty')
  );
  tagsEmptyEl.id = 'blacklist-tags-search-empty';
  tagsEmptyEl.hidden = true;
  tagsGroup.appendChild(tagsEmptyEl);

  function matchesSearch(query, rawRu, localizedLabel, rawEn = '') {
    const q = String(query || '').trim().toLowerCase();
    if (!q) return true;
    return (
      String(rawRu || '').toLowerCase().includes(q) ||
      String(localizedLabel || '').toLowerCase().includes(q) ||
      String(rawEn || '').toLowerCase().includes(q)
    );
  }

  function createBlacklistChip(item, isBlocked, displayLabel, kind, onToggle) {
    const chip = el('button', 'blacklist-chip-btn');
    chip.type = 'button';
    chip.dataset.blacklistKind = kind;
    chip.dataset.blacklistValue = item;
    chip.setAttribute('aria-pressed', isBlocked ? 'true' : 'false');
    if (isBlocked) {
      chip.classList.add('is-blacklisted');
    }
    chip.textContent = isBlocked
      ? `× ${displayLabel}`
      : kind === 'tag'
        ? `#${displayLabel}`
        : displayLabel;
    chip.addEventListener('click', () => {
      onToggle(item);
    });
    return chip;
  }

  function renderChips(
    wrapEl,
    allItems,
    blockedList,
    onToggle,
    kind,
    formatLabel,
    query
  ) {
    wrapEl.replaceChildren();
    let count = 0;
    allItems.forEach((item) => {
      const displayLabel = formatLabel(item);
      if (!matchesSearch(query, item, displayLabel)) return;
      const isBlocked = blockedList.includes(item);
      wrapEl.appendChild(
        createBlacklistChip(item, isBlocked, displayLabel, kind, onToggle)
      );
      count += 1;
    });
    return count;
  }

  function renderCategorizedTags(wrapEl, blockedList, onToggle, query) {
    wrapEl.replaceChildren();
    let totalRendered = 0;
    getTagsGroupedByCategory().forEach((group) => {
      const matchedTags = group.tags.filter((entry) =>
        matchesSearch(
          query,
          entry.name_ru,
          translateTag(entry.name_ru),
          entry.name_en
        )
      );
      if (matchedTags.length === 0) return;

      const subBlock = el('div', 'blacklist-subcat-block');
      subBlock.appendChild(
        el('div', 'blacklist-subcat-title', translateTagCategory(group.id))
      );
      const grid = el('div', 'blacklist-chips-grid');
      matchedTags.forEach((entry) => {
        const isBlocked = blockedList.includes(entry.name_ru);
        grid.appendChild(
          createBlacklistChip(
            entry.name_ru,
            isBlocked,
            translateTag(entry.name_ru),
            'tag',
            onToggle
          )
        );
        totalRendered += 1;
      });
      subBlock.appendChild(grid);
      wrapEl.appendChild(subBlock);
    });
    return totalRendered;
  }

  function syncBlacklistUI() {
    const bl = getBlacklist();
    const total = countBlacklistedItems(bl);

    clearGenresBtn.disabled = bl.genres.length === 0;
    clearTagsBtn.disabled = bl.tags.length === 0;

    genresCount.textContent =
      bl.genres.length > 0
        ? t('settings.blacklistInList', { count: bl.genres.length })
        : '';
    tagsCount.textContent =
      bl.tags.length > 0
        ? t('settings.blacklistInList', { count: bl.tags.length })
        : '';

    const genresRendered = renderChips(
      genreChipsWrap,
      GENRES_LIST,
      bl.genres,
      (genre) => commitBlacklist(toggleBlacklistedGenre(getBlacklist(), genre)),
      'genre',
      (item) => translateGenre(item),
      genresSearchQuery
    );
    genreChipsWrap.hidden = genresRendered === 0;
    genresEmptyEl.hidden = genresRendered > 0;

    const tagsRendered = renderCategorizedTags(
      tagCategoriesWrap,
      bl.tags,
      (tag) => commitBlacklist(toggleBlacklistedTag(getBlacklist(), tag)),
      tagsSearchQuery
    );
    tagCategoriesWrap.hidden = tagsRendered === 0;
    tagsEmptyEl.hidden = tagsRendered > 0;
    onChange?.(total);
  }

  genresSearchInput.addEventListener('input', () => {
    genresSearchQuery = genresSearchInput.value;
    syncBlacklistUI();
  });

  tagsSearchInput.addEventListener('input', () => {
    tagsSearchQuery = tagsSearchInput.value;
    syncBlacklistUI();
  });

  clearGenresBtn.addEventListener('click', () => {
    const current = getBlacklist();
    commitBlacklist({ ...current, genres: [] });
  });

  clearTagsBtn.addEventListener('click', () => {
    const current = getBlacklist();
    commitBlacklist({ ...current, tags: [] });
  });

  card.appendChild(genresGroup);
  card.appendChild(tagsGroup);

  syncBlacklistUI();
  card.refreshBlacklistUI = syncBlacklistUI;
  return card;
}
