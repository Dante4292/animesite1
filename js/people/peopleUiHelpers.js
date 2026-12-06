import { applyAvatarCropToImage } from '../profile/avatarCropStore.js';
import { el } from '../utils/dom.js';

export function createAvatarBadge(
  name,
  color,
  status = '',
  avatarUrl = '',
  extraClass = ''
) {
  const cls = ['people-avatar-badge'];
  if (avatarUrl) cls.push('has-image');
  if (extraClass) cls.push(extraClass);
  const wrap = el('span', cls.join(' '));
  wrap.style.setProperty('--avatar-tint', color || '#6366F1');
  if (avatarUrl) {
    const frame = el('span', 'avatar-crop-frame');
    const img = document.createElement('img');
    img.className = 'people-avatar-img';
    img.src = avatarUrl;
    img.alt = '';
    img.draggable = false;
    applyAvatarCropToImage(frame, img, avatarUrl);
    frame.appendChild(img);
    wrap.appendChild(frame);
  } else {
    const initial = String(name || '?').trim().charAt(0).toUpperCase() || '?';
    wrap.appendChild(el('span', 'people-avatar-letter', initial));
  }
  if (status) {
    const dot = el('span', `people-presence-dot is-${status}`);
    dot.setAttribute('aria-hidden', 'true');
    wrap.appendChild(dot);
  }
  return wrap;
}

export function createUsersIconSvg() {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('people-icon-svg');

  const p1 = document.createElementNS(ns, 'path');
  p1.setAttribute('d', 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2');
  const c1 = document.createElementNS(ns, 'circle');
  c1.setAttribute('cx', '9');
  c1.setAttribute('cy', '7');
  c1.setAttribute('r', '4');
  const p2 = document.createElementNS(ns, 'path');
  p2.setAttribute('d', 'M23 21v-2a4 4 0 0 0-3-3.87');
  const p3 = document.createElementNS(ns, 'path');
  p3.setAttribute('d', 'M16 3.13a4 4 0 0 1 0 7.75');

  svg.appendChild(p1);
  svg.appendChild(c1);
  svg.appendChild(p2);
  svg.appendChild(p3);
  return svg;
}

export function createDotsMenuSvg() {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'currentColor');
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('people-icon-svg');
  [5, 12, 19].forEach((cy) => {
    const dot = document.createElementNS(ns, 'circle');
    dot.setAttribute('cx', '12');
    dot.setAttribute('cy', String(cy));
    dot.setAttribute('r', '2');
    svg.appendChild(dot);
  });
  return svg;
}

export function createMiniCameraSvg() {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('people-camera-svg');

  const path = document.createElementNS(ns, 'path');
  path.setAttribute(
    'd',
    'M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z'
  );
  const circle = document.createElementNS(ns, 'circle');
  circle.setAttribute('cx', '12');
  circle.setAttribute('cy', '13');
  circle.setAttribute('r', '4');

  svg.appendChild(path);
  svg.appendChild(circle);
  return svg;
}

export function createReplyIconSvg() {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('people-reply-svg');

  const p1 = document.createElementNS(ns, 'polyline');
  p1.setAttribute('points', '9 17 4 12 9 7');
  const p2 = document.createElementNS(ns, 'path');
  p2.setAttribute('d', 'M20 18v-2a4 4 0 0 0-4-4H4');

  svg.appendChild(p1);
  svg.appendChild(p2);
  return svg;
}
