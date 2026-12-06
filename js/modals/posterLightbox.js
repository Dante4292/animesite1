import { t } from '../i18n/index.js';
import { el } from '../utils/dom.js';

let activeBackdrop = null;
let previousFocus = null;
let previousOverflow = '';
let activeKeyHandler = null;

function createCloseSvg() {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', '20');
  svg.setAttribute('height', '20');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2.2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('aria-hidden', 'true');

  const l1 = document.createElementNS(ns, 'line');
  l1.setAttribute('x1', '6');
  l1.setAttribute('y1', '6');
  l1.setAttribute('x2', '18');
  l1.setAttribute('y2', '18');

  const l2 = document.createElementNS(ns, 'line');
  l2.setAttribute('x1', '18');
  l2.setAttribute('y1', '6');
  l2.setAttribute('x2', '6');
  l2.setAttribute('y2', '18');

  svg.append(l1, l2);
  return svg;
}

export function closePosterLightbox() {
  if (!activeBackdrop) return;

  activeBackdrop.remove();
  activeBackdrop = null;

  document.body.style.overflow = previousOverflow;
  previousOverflow = '';

  if (activeKeyHandler) {
    document.removeEventListener('keydown', activeKeyHandler);
    activeKeyHandler = null;
  }

  if (previousFocus && typeof previousFocus.focus === 'function') {
    previousFocus.focus();
  }
  previousFocus = null;
}

export function openPosterLightbox({ src, title } = {}) {
  if (!src) return;

  const displayTitle = title || t('lightbox.defaultTitle');

  closePosterLightbox();

  previousFocus = document.activeElement;
  previousOverflow = document.body.style.overflow;
  document.body.style.overflow = 'hidden';

  const backdrop = el('div', 'poster-lightbox-backdrop');
  backdrop.id = 'poster-lightbox-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', t('lightbox.viewAria', { title: displayTitle }));

  const topbar = el('div', 'poster-lightbox-topbar');
  const titleEl = el('div', 'poster-lightbox-title', displayTitle);

  const actions = el('div', 'poster-lightbox-actions');
  const zoomBtn = el('button', 'poster-lightbox-btn', t('lightbox.zoomIn'));
  zoomBtn.type = 'button';
  zoomBtn.id = 'poster-lightbox-zoom-btn';
  zoomBtn.setAttribute('aria-pressed', 'false');

  const closeBtn = el('button', 'poster-lightbox-close');
  closeBtn.type = 'button';
  closeBtn.id = 'poster-lightbox-close-btn';
  closeBtn.setAttribute('aria-label', t('lightbox.closeAria'));
  closeBtn.title = t('lightbox.closeTitle');
  closeBtn.appendChild(createCloseSvg());

  actions.append(zoomBtn, closeBtn);
  topbar.append(titleEl, actions);

  const viewport = el('div', 'poster-lightbox-viewport');
  const img = el('img', 'poster-lightbox-img');
  img.id = 'poster-lightbox-img';
  img.src = src;
  img.alt = displayTitle;
  img.draggable = false;

  let isZoomed = false;
  function syncZoomState() {
    viewport.classList.toggle('is-zoomed', isZoomed);
    img.classList.toggle('is-zoomed', isZoomed);
    zoomBtn.textContent = isZoomed ? t('lightbox.fitScreen') : t('lightbox.zoomIn');
    zoomBtn.setAttribute('aria-pressed', isZoomed ? 'true' : 'false');
    if (!isZoomed) {
      viewport.scrollTop = 0;
      viewport.scrollLeft = 0;
    }
  }

  zoomBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    isZoomed = !isZoomed;
    syncZoomState();
  });

  img.addEventListener('click', (event) => {
    event.stopPropagation();
    isZoomed = !isZoomed;
    syncZoomState();
  });

  closeBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    closePosterLightbox();
  });

  viewport.addEventListener('click', (event) => {
    if (event.target === viewport) {
      closePosterLightbox();
    }
  });

  backdrop.addEventListener('click', (event) => {
    if (event.target === backdrop) {
      closePosterLightbox();
    }
  });

  viewport.appendChild(img);
  backdrop.append(topbar, viewport);
  document.body.appendChild(backdrop);
  activeBackdrop = backdrop;

  activeKeyHandler = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closePosterLightbox();
    }
  };
  document.addEventListener('keydown', activeKeyHandler);

  closeBtn.focus();
}

if (typeof window !== 'undefined') {
  window.addEventListener('anime:close-lightbox', closePosterLightbox);
}
