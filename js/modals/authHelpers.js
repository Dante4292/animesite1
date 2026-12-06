import { t } from '../i18n/index.js';

export const AUTH_SUPPRESS_STORAGE_KEY = 'anime_hide_auth_modal';

export const AUTH_TABS = [
  { key: 'login', label: 'Вход' },
  { key: 'register', label: 'Регистрация' },
];

export function isAuthModalSuppressed() {
  try {
    if (typeof localStorage === 'undefined') return false;
    return localStorage.getItem(AUTH_SUPPRESS_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function setAuthModalSuppressed(hidden) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(AUTH_SUPPRESS_STORAGE_KEY, hidden ? '1' : '0');
    }
  } catch {

  }
  return Boolean(hidden);
}

export function normalizeAuthTab(tabKey) {
  return tabKey === 'register' ? 'register' : 'login';
}

export function validatePasswordResetEmail(email) {
  const cleanEmail = String(email || '').trim();
  if (!cleanEmail || !cleanEmail.includes('@') || !cleanEmail.includes('.')) {
    return {
      valid: false,
      error: t('auth.errResetEmail'),
    };
  }
  return { valid: true, error: '', email: cleanEmail };
}

export function validateAuthCredentials({
  mode,
  nickname,
  email,
  password,
  confirmPassword = '',
}) {
  const cleanEmail = String(email || '').trim();
  const cleanPassword = String(password || '');
  const cleanNick = String(nickname || '').trim().slice(0, 30);

  if (!cleanEmail || !cleanEmail.includes('@')) {
    return { valid: false, error: t('auth.errEmail') };
  }
  if (cleanPassword.length < 4) {
    return { valid: false, error: t('auth.errPasswordLen') };
  }
  if (mode === 'register') {
    if (cleanNick.length < 2) {
      return { valid: false, error: t('auth.errNickLen') };
    }
    if (String(confirmPassword ?? '') !== cleanPassword) {
      return { valid: false, error: t('auth.errPasswordMismatch') };
    }
  }
  const derivedNick =
    cleanNick || cleanEmail.split('@')[0].slice(0, 24) || t('user.defaultUser');
  return {
    valid: true,
    error: '',
    user: {
      nickname: derivedNick,
      email: cleanEmail,
    },
  };
}

export function createEyeSvg(visible) {
  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', '18');
  svg.setAttribute('height', '18');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');

  if (visible) {
    const p1 = document.createElementNS(svgNS, 'path');
    p1.setAttribute(
      'd',
      'M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94'
    );
    const p2 = document.createElementNS(svgNS, 'path');
    p2.setAttribute(
      'd',
      'M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19'
    );
    const line = document.createElementNS(svgNS, 'line');
    line.setAttribute('x1', '1');
    line.setAttribute('y1', '1');
    line.setAttribute('x2', '23');
    line.setAttribute('y2', '23');
    svg.appendChild(p1);
    svg.appendChild(p2);
    svg.appendChild(line);
  } else {
    const path = document.createElementNS(svgNS, 'path');
    path.setAttribute('d', 'M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z');
    const circle = document.createElementNS(svgNS, 'circle');
    circle.setAttribute('cx', '12');
    circle.setAttribute('cy', '12');
    circle.setAttribute('r', '3');
    svg.appendChild(path);
    svg.appendChild(circle);
  }
  return svg;
}

export function createPasswordField({ id, toggleId, labelText, placeholder }) {
  const field = document.createElement('div');
  field.className = 'auth-field';

  const label = document.createElement('label');
  label.className = 'auth-field-label';
  label.setAttribute('for', id);
  label.textContent = labelText;

  const wrap = document.createElement('div');
  wrap.className = 'auth-password-wrap';

  const input = document.createElement('input');
  input.id = id;
  input.className = 'input auth-password-input';
  input.type = 'password';
  input.placeholder = placeholder;

  const toggleBtn = document.createElement('button');
  toggleBtn.type = 'button';
  toggleBtn.id = toggleId;
  toggleBtn.className = 'auth-pass-toggle-btn';
  toggleBtn.setAttribute('aria-label', t('auth.showPassword'));
  toggleBtn.setAttribute('aria-pressed', 'false');
  toggleBtn.appendChild(createEyeSvg(false));

  toggleBtn.addEventListener('click', () => {
    const nextVisible = input.type === 'password';
    input.type = nextVisible ? 'text' : 'password';
    toggleBtn.setAttribute(
      'aria-label',
      nextVisible ? t('auth.hidePassword') : t('auth.showPassword')
    );
    toggleBtn.setAttribute('aria-pressed', nextVisible ? 'true' : 'false');
    toggleBtn.replaceChildren(createEyeSvg(nextVisible));
  });

  wrap.appendChild(input);
  wrap.appendChild(toggleBtn);
  field.appendChild(label);
  field.appendChild(wrap);

  return { field, input, toggleBtn };
}
