/* Переиспользуемая карточка постера (без какого-либо текста поверх обложки). */

import { el } from '../utils/dom.js';

export function createPosterCard(slot, { onOpenAnime, onHoverShow, onHoverHide }) {
  const card = el('article', 'poster-card');
  card.dataset.slotId = String(slot.id);

  const trigger = el('button', 'poster-trigger');
  trigger.type = 'button';
  trigger.setAttribute('aria-label', slot.title);

  const posterBox = el('div', 'poster-box');
  const img = el('img', 'poster-img');
  img.src = slot.poster;
  img.alt = slot.title;
  img.loading = 'lazy';
  img.draggable = false;
  img.addEventListener('error', () => {
    img.classList.add('is-missing');
  });

  posterBox.appendChild(img);
  trigger.appendChild(posterBox);
  card.appendChild(trigger);

  const titleEl = el('div', 'poster-title', slot.title);
  card.appendChild(titleEl);

  trigger.addEventListener('click', () => {
    onOpenAnime(slot.id);
  });

  card.addEventListener('mouseenter', () => onHoverShow?.(posterBox, slot));
  card.addEventListener('mouseleave', () => onHoverHide?.());
  trigger.addEventListener('focus', () => onHoverShow?.(posterBox, slot));
  trigger.addEventListener('blur', () => onHoverHide?.());

  return card;
}
