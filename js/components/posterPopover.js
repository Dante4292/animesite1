import {
  getSlotDescription,
  getSlotTitle,
  t,
  translateGenresList,
  translateStatus,
  translateType,
} from '../i18n/index.js';
import { el, formatMetaValue } from '../utils/dom.js';

function buildPopoverContent(slot, slotRatings) {
  const fragment = document.createDocumentFragment();
  fragment.appendChild(el('div', 'popover-title', getSlotTitle(slot)));

  const metaRow = el('div', 'popover-meta-row');
  const score = slotRatings[slot.id]
    ? `${slotRatings[slot.id]} / 5`
    : slot.rating || '— / 10';
  metaRow.appendChild(
    el('span', 'popover-score tabular-nums', t('popover.score', { score }))
  );
  metaRow.appendChild(
    el('span', '', formatMetaValue(translateType(slot.type), t('popover.typeEmpty')))
  );
  metaRow.appendChild(
    el('span', 'tabular-nums', formatMetaValue(slot.year, t('popover.yearEmpty')))
  );
  fragment.appendChild(metaRow);

  const infoList = el('div', 'popover-info-list');
  const rows = [
    [t('popover.status'), formatMetaValue(translateStatus(slot.status), '—')],
    [t('popover.age'), formatMetaValue(slot.ageRating, '—')],
    [t('popover.genres'), formatMetaValue(translateGenresList(slot.genres), '—')],
  ];
  rows.forEach(([label, value]) => {
    const row = el('div', 'popover-info-item');
    row.appendChild(el('span', 'popover-info-label', label));
    row.appendChild(el('span', 'popover-info-val', value));
    infoList.appendChild(row);
  });
  fragment.appendChild(infoList);

  fragment.appendChild(
    el('p', 'popover-desc', getSlotDescription(slot) || t('popover.descEmpty'))
  );
  return fragment;
}

export function createPosterPopoverController(popoverEl, getSlotRatings) {
  function show(cardEl, slot) {
    if (!popoverEl || !cardEl || !cardEl.isConnected) return;
    popoverEl.replaceChildren(buildPopoverContent(slot, getSlotRatings()));
    popoverEl.classList.add('is-visible');
    popoverEl.setAttribute('aria-hidden', 'false');

    const cardRect = cardEl.getBoundingClientRect();
    const popWidth = 268;
    const popHeight = popoverEl.offsetHeight || 200;
    const gap = 12;

    let left = cardRect.right + gap;
    if (left + popWidth > window.innerWidth - 12) {
      left = cardRect.left - popWidth - gap;
    }
    if (left < 12) {
      left = Math.max(12, window.innerWidth - popWidth - 12);
    }

    let top = cardRect.top;
    if (top + popHeight > window.innerHeight - 12) {
      top = Math.max(12, window.innerHeight - popHeight - 12);
    }
    if (top < 12) {
      top = 12;
    }

    popoverEl.style.left = `${Math.round(left)}px`;
    popoverEl.style.top = `${Math.round(top)}px`;
  }

  function hide() {
    if (!popoverEl) return;
    popoverEl.classList.remove('is-visible');
    popoverEl.setAttribute('aria-hidden', 'true');
  }

  return { show, hide };
}
