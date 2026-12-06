import { getSlotTitle } from '../i18n/index.js';
import { el } from '../utils/dom.js';

export function createPosterCard(
  slot,
  { onOpenAnime, onHoverShow, onHoverHide, priority = false }
) {
  const displayTitle = getSlotTitle(slot);
  const card = el('article', 'poster-card');
  card.dataset.slotId = String(slot.id);

  const trigger = el('button', 'poster-trigger');
  trigger.type = 'button';
  trigger.setAttribute('aria-label', displayTitle);

  const posterBox = el('div', 'poster-box');
  const img = el('img', 'poster-img');
  img.src = slot.poster;
  img.alt = displayTitle;
  img.width = 200;
  img.height = 300;
  img.loading = priority ? 'eager' : 'lazy';
  img.decoding = 'async';
  if (priority) {
    img.fetchPriority = 'high';
  }
  img.draggable = false;
  img.addEventListener('error', () => {
    img.classList.add('is-missing');
  });

  const titleOverlay = el('div', 'poster-title-overlay');
  titleOverlay.appendChild(el('span', 'poster-title', displayTitle));

  posterBox.appendChild(img);
  posterBox.appendChild(titleOverlay);
  trigger.appendChild(posterBox);
  card.appendChild(trigger);

  trigger.addEventListener('click', () => {
    onOpenAnime(slot.id);
  });

  card.addEventListener('mouseenter', () => onHoverShow?.(posterBox, slot));
  card.addEventListener('mouseleave', () => onHoverHide?.());
  trigger.addEventListener('focus', () => onHoverShow?.(posterBox, slot));
  trigger.addEventListener('blur', () => onHoverHide?.());

  return card;
}
