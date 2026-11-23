/* Изолированный модуль страницы «Приватность аккаунта».
   Работает как полноценная вкладка (по аналогии с «Настройками») и готова к дальнейшему расширению. */

export const PRIVACY_STORAGE_KEY = 'aniframe_privacy_settings';

export const PRIVACY_GROUPS = [
  {
    id: 'profile',
    title: 'Видимость профиля и списков',
    description:
      'Управляйте тем, кто видит вашу страницу, подборки и форму комментариев.',
    options: [
      {
        key: 'showProfile',
        label: 'Показывать профиль другим пользователям',
        defaultValue: true,
      },
      {
        key: 'hideDropped',
        label: 'Скрыть список «Брошено» от посторонних',
        defaultValue: false,
      },
      {
        key: 'allowProfileComments',
        label: 'Разрешить комментарии в профиле',
        defaultValue: true,
      },
    ],
  },
  {
    id: 'activity',
    title: 'Активность и история',
    description:
      'Параметры отображения вашей активности на портале (раздел будет дополняться).',
    options: [
      {
        key: 'hideWatchHistory',
        label: 'Скрыть историю просмотра от других пользователей',
        defaultValue: false,
      },
      {
        key: 'showOnlineStatus',
        label: 'Показывать статус активности в профиле',
        defaultValue: true,
      },
    ],
  },
];

export const PRIVACY_OPTIONS = PRIVACY_GROUPS.flatMap((group) => group.options);

export function createDefaultPrivacyState() {
  const result = {};
  PRIVACY_OPTIONS.forEach((opt) => {
    result[opt.key] = opt.defaultValue;
  });
  return result;
}

export function normalizePrivacyState(raw) {
  const base = createDefaultPrivacyState();
  if (!raw || typeof raw !== 'object') return base;
  PRIVACY_OPTIONS.forEach((opt) => {
    if (typeof raw[opt.key] === 'boolean') {
      base[opt.key] = raw[opt.key];
    }
  });
  return base;
}

export function loadPrivacyState() {
  try {
    if (typeof localStorage === 'undefined') return createDefaultPrivacyState();
    const raw = localStorage.getItem(PRIVACY_STORAGE_KEY);
    if (!raw) return createDefaultPrivacyState();
    return normalizePrivacyState(JSON.parse(raw));
  } catch {
    return createDefaultPrivacyState();
  }
}

export function savePrivacyState(nextState) {
  const normalized = normalizePrivacyState(nextState);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(PRIVACY_STORAGE_KEY, JSON.stringify(normalized));
    }
  } catch {
    // ignore storage restrictions
  }
  return normalized;
}

export function renderPrivacyView() {
  const container = document.createElement('div');
  container.className = 'privacy-view';
  container.id = 'privacy-page-view';

  let privacyState = loadPrivacyState();

  const headerRow = document.createElement('div');
  headerRow.className = 'privacy-header-row';

  const heading = document.createElement('h1');
  heading.className = 'page-title';
  heading.textContent = 'Приватность аккаунта';

  const resetBtn = document.createElement('button');
  resetBtn.type = 'button';
  resetBtn.id = 'privacy-reset-btn';
  resetBtn.className = 'btn btn-secondary btn-sm';
  resetBtn.textContent = 'Сбросить по умолчанию';

  headerRow.appendChild(heading);
  headerRow.appendChild(resetBtn);
  container.appendChild(headerRow);

  const columns = document.createElement('div');
  columns.className = 'privacy-columns';

  const checkboxes = new Map();

  PRIVACY_GROUPS.forEach((group) => {
    const card = document.createElement('section');
    card.className = 'privacy-card';
    card.id = `privacy-card-${group.id}`;

    const cardTitle = document.createElement('h2');
    cardTitle.className = 'section-heading';
    cardTitle.textContent = group.title;
    card.appendChild(cardTitle);

    const cardDesc = document.createElement('p');
    cardDesc.className = 'privacy-card-desc';
    cardDesc.textContent = group.description;
    card.appendChild(cardDesc);

    const list = document.createElement('div');
    list.className = 'privacy-toggles-list';

    group.options.forEach((opt) => {
      const row = document.createElement('label');
      row.className = 'settings-toggle-row';

      const textSpan = document.createElement('span');
      textSpan.textContent = opt.label;

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.id = `privacy-toggle-${opt.key}`;
      checkbox.checked = Boolean(privacyState[opt.key]);
      checkbox.addEventListener('change', () => {
        privacyState = savePrivacyState({
          ...privacyState,
          [opt.key]: checkbox.checked,
        });
      });

      checkboxes.set(opt.key, checkbox);
      row.appendChild(textSpan);
      row.appendChild(checkbox);
      list.appendChild(row);
    });

    card.appendChild(list);

    if (group.id === 'activity') {
      const note = document.createElement('p');
      note.className = 'privacy-footer-note';
      note.textContent =
        'Настройки сохраняются автоматически. Новые параметры приватности будут добавлены в этот раздел позже.';
      card.appendChild(note);
    }

    columns.appendChild(card);
  });

  resetBtn.addEventListener('click', () => {
    privacyState = savePrivacyState(createDefaultPrivacyState());
    PRIVACY_OPTIONS.forEach((opt) => {
      const box = checkboxes.get(opt.key);
      if (box) {
        box.checked = Boolean(privacyState[opt.key]);
      }
    });
  });

  container.appendChild(columns);
  return container;
}
