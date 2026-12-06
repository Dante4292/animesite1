import { t } from '../i18n/index.js';
import { el as createDom } from '../utils/dom.js';
import { attachSuggestPopover } from './suggestPopover.js';

function filterTranslatedItems(items, query, formatItem, getItemGroup) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return items;
  return items.filter((item) => {
    const raw = String(item).toLowerCase();
    const localized = String(formatItem(item)).toLowerCase();
    const groupLabel = getItemGroup
      ? String(getItemGroup(item) || '').toLowerCase()
      : '';
    return raw.includes(q) || localized.includes(q) || groupLabel.includes(q);
  });
}

function resolveTranslatedMatch(query, items, formatItem) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return null;

  const exact = items.find(
    (item) =>
      String(item).toLowerCase() === q ||
      String(formatItem(item)).toLowerCase() === q
  );
  if (exact) return exact;

  const prefix = items.find(
    (item) =>
      String(item).toLowerCase().startsWith(q) ||
      String(formatItem(item)).toLowerCase().startsWith(q)
  );
  if (prefix) return prefix;

  const partial = items.find(
    (item) =>
      String(item).toLowerCase().includes(q) ||
      String(formatItem(item)).toLowerCase().includes(q)
  );
  return partial || null;
}

export function createTaxonomySearchGroup({
  sectionKey = 'genre',
  title,
  inputId,
  chipsId,
  feedbackId,
  placeholder,
  items,
  formatItem = (v) => v,
  getItemGroup = null,
  includeList = [],
  excludeList = [],
  query = '',
  onQueryChange,
  onApplyItem,
  onCycleChip,
  onRemoveChip,
}) {
  const group = createDom('div', 'filter-group');
  const totalCount = includeList.length + excludeList.length;

  const searchInput = createDom('input', 'input genres-search-input');
  searchInput.type = 'search';
  searchInput.id = inputId;
  searchInput.placeholder = placeholder;
  searchInput.value = query || '';
  searchInput.setAttribute('aria-label', title);

  const feedbackEl = createDom('div', 'filter-search-feedback');
  feedbackEl.id = feedbackId;
  feedbackEl.hidden = true;

  searchInput.addEventListener('input', () => {
    onQueryChange(searchInput.value);
  });

  const { wrap } = attachSuggestPopover({
    input: searchInput,
    activeSection: sectionKey,
    getItems: (q) => {
      const matchedList = filterTranslatedItems(items, q, formatItem, getItemGroup);
      return matchedList.map((item) => {
        const isInc = includeList.includes(item);
        const isExc = excludeList.includes(item);
        const state = isInc ? 'include' : isExc ? 'exclude' : 'none';
        const meta = isInc ? '+' : isExc ? '−' : '';
        const groupLabel =
          typeof getItemGroup === 'function' ? getItemGroup(item) : '';
        return { value: item, label: formatItem(item), meta, state, groupLabel };
      });
    },
    onSelectItem: (item) => {
      feedbackEl.hidden = true;
      onApplyItem(item);
    },
    onFeedbackHide: () => {
      feedbackEl.hidden = true;
    },
    onResolveFallback: (q) => {
      const matched = resolveTranslatedMatch(q, items, formatItem);
      if (!matched) {
        feedbackEl.textContent = t('filters.nothingFound', { title });
        feedbackEl.hidden = false;
        return null;
      }
      return matched;
    },
  });

  group.appendChild(wrap);
  group.appendChild(feedbackEl);

  if (totalCount > 0) {
    const chipsWrap = createDom('div', 'years-selected-chips');
    chipsWrap.id = chipsId;

    const entries = [
      ...includeList.map((item) => ({ item, state: 'include' })),
      ...excludeList.map((item) => ({ item, state: 'exclude' })),
    ];

    entries.forEach(({ item, state }) => {
      const displayLabel = formatItem(item);
      const chip = createDom(
        'div',
        `taxonomy-chip ${state === 'exclude' ? 'is-exclude' : 'is-include'}`
      );
      chip.dataset.taxonomyChip = item;
      chip.dataset.chipState = state;

      const toggleBtn = createDom(
        'button',
        'taxonomy-chip-btn',
        `${state === 'exclude' ? '−' : '+'} ${displayLabel}`
      );
      toggleBtn.type = 'button';
      toggleBtn.title = t('filters.chipCycleTitle');
      toggleBtn.addEventListener('click', () => onCycleChip(item));

      const removeBtn = createDom('button', 'taxonomy-chip-del', '×');
      removeBtn.type = 'button';
      removeBtn.setAttribute('aria-label', t('filters.chipRemoveAria', { item: displayLabel }));
      removeBtn.addEventListener('click', () => onRemoveChip(item));

      chip.appendChild(toggleBtn);
      chip.appendChild(removeBtn);
      chipsWrap.appendChild(chip);
    });

    group.appendChild(chipsWrap);
  }

  return group;
}
