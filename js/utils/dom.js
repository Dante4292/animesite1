import { applyAvatarCropToImage } from '../profile/avatarCropStore.js';
import { sanitizeAvatarUrl } from '../profile/avatarUrl.js';

export const GUEST_AVATAR_ICON_PATH = 'assets/icons/guest-avatar.png';

export function el(tag, className = '', text = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null && text !== '') {
    node.textContent = String(text);
  }
  return node;
}

const slotIndexCache = new WeakMap();

export function getSlotById(slots, id) {
  if (!Array.isArray(slots) || slots.length === 0) return undefined;
  let map = slotIndexCache.get(slots);
  if (!map) {
    map = new Map(slots.map((item) => [Number(item.id), item]));
    slotIndexCache.set(slots, map);
  }
  return map.get(Number(id)) || slots[0];
}

export function formatMetaValue(value, fallback = 'Не указано') {
  if (Array.isArray(value)) {
    return value.length > 0 ? value.join(', ') : fallback;
  }
  if (value === null || value === undefined || value === '') {
    return fallback;
  }
  return String(value);
}

function renderGuestAvatarFallback(boxEl) {
  boxEl.classList.remove('has-cropped-avatar');
  boxEl.classList.add('is-guest-avatar');
  boxEl.style.backgroundImage = '';
  const guestImg = el('img', 'guest-avatar-img');
  guestImg.src = GUEST_AVATAR_ICON_PATH;
  guestImg.alt = '';
  guestImg.setAttribute('aria-hidden', 'true');
  guestImg.draggable = false;
  boxEl.replaceChildren(guestImg);
}

export function renderAvatarBox(boxEl, avatarUrl) {
  if (!boxEl) return;
  const safeUrl = sanitizeAvatarUrl(avatarUrl);
  if (safeUrl) {
    boxEl.classList.remove('is-guest-avatar');
    boxEl.style.backgroundImage = '';
    const mediaImg = el('img', 'avatar-media-img');
    mediaImg.src = safeUrl;
    mediaImg.alt = '';
    mediaImg.setAttribute('aria-hidden', 'true');
    mediaImg.draggable = false;
    mediaImg.decoding = 'async';
    mediaImg.referrerPolicy = 'no-referrer';
    applyAvatarCropToImage(boxEl, mediaImg, safeUrl);
    mediaImg.addEventListener('error', () => {
      renderGuestAvatarFallback(boxEl);
    });
    boxEl.replaceChildren(mediaImg);
  } else {
    renderGuestAvatarFallback(boxEl);
  }
}

export function inspectPlayerUrl(rawUrl) {
  const url = String(rawUrl || '').trim();
  if (!url) {
    return { kind: 'empty', normalizedUrl: '' };
  }

  if (/^blob:/i.test(url)) {
    let hostLabel = 'другого сайта';
    try {
      const inner = url.replace(/^blob:/i, '');
      const parsed = new URL(inner);
      if (parsed.host) hostLabel = parsed.host;
    } catch {

    }
    return {
      kind: 'blob',
      normalizedUrl: url,
      reason: `Ссылка начинается с blob: — это временный локальный поток внутри вкладки ${hostLabel}. Браузеры блокируют загрузку чужих blob-ссылок на других сайтах. Для встраивания плеера нужна обычная embed-ссылка вида https://...`,
    };
  }

  const normalized = url.startsWith('//') ? `https:${url}` : url;

  if (!/^https?:\/\//i.test(normalized)) {
    return {
      kind: 'invalid',
      normalizedUrl: '',
      reason: 'Поддерживаются ссылки формата https://... или //...',
    };
  }

  if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(normalized)) {
    return { kind: 'video', normalizedUrl: normalized };
  }

  return { kind: 'iframe', normalizedUrl: normalized };
}

