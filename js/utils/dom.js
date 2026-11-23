/* Общие вспомогательные функции для работы с DOM и форматированием данных. */

export const GUEST_AVATAR_ICON_PATH = 'assets/icons/guest-avatar.png';

export function el(tag, className = '', text = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null && text !== '') {
    node.textContent = String(text);
  }
  return node;
}

export function getSlotById(slots, id) {
  return slots.find((item) => item.id === Number(id)) || slots[0];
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

export function pluralizeTitles(count) {
  const mod100 = count % 100;
  const mod10 = count % 10;
  if (mod100 >= 11 && mod100 <= 14) return 'тайтлов';
  if (mod10 === 1) return 'тайтл';
  if (mod10 >= 2 && mod10 <= 4) return 'тайтла';
  return 'тайтлов';
}

export function renderAvatarBox(boxEl, avatarUrl) {
  if (!boxEl) return;
  if (avatarUrl) {
    boxEl.classList.remove('is-guest-avatar');
    boxEl.style.backgroundImage = `url("${avatarUrl}")`;
    boxEl.replaceChildren();
  } else {
    boxEl.classList.add('is-guest-avatar');
    boxEl.style.backgroundImage = '';
    const guestImg = el('img', 'guest-avatar-img');
    guestImg.src = GUEST_AVATAR_ICON_PATH;
    guestImg.alt = '';
    guestImg.setAttribute('aria-hidden', 'true');
    guestImg.draggable = false;
    boxEl.replaceChildren(guestImg);
  }
}
