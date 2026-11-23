/* Изолированный модуль окна «Вход и регистрация».
   Открывается при заходе на сайт (для гостя) и через меню пользователя «Гость».
   Поддерживает просмотр пароля, подтверждение пароля при регистрации и «Забыли пароль?». */

export const AUTH_TABS = [
  { key: 'login', label: 'Вход' },
  { key: 'register', label: 'Регистрация' },
];

export function normalizeAuthTab(tabKey) {
  return tabKey === 'register' ? 'register' : 'login';
}

export function validatePasswordResetEmail(email) {
  const cleanEmail = String(email || '').trim();
  if (!cleanEmail || !cleanEmail.includes('@') || !cleanEmail.includes('.')) {
    return { valid: false, error: 'Введите корректную электронную почту для восстановления.' };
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
  const cleanNick = String(nickname || '').trim();

  if (!cleanEmail || !cleanEmail.includes('@')) {
    return { valid: false, error: 'Введите корректную электронную почту.' };
  }
  if (cleanPassword.length < 4) {
    return { valid: false, error: 'Пароль должен содержать минимум 4 символа.' };
  }
  if (mode === 'register') {
    if (cleanNick.length < 2) {
      return { valid: false, error: 'Введите никнейм (от 2 символов).' };
    }
    if (String(confirmPassword ?? '') !== cleanPassword) {
      return { valid: false, error: 'Пароли не совпадают.' };
    }
  }
  const derivedNick =
    cleanNick || cleanEmail.split('@')[0].slice(0, 24) || 'Пользователь';
  return {
    valid: true,
    error: '',
    user: {
      nickname: derivedNick,
      email: cleanEmail,
    },
  };
}

function createEyeSvg(visible) {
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

function createPasswordField({ id, toggleId, labelText, placeholder }) {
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
  toggleBtn.setAttribute('aria-label', 'Показать пароль');
  toggleBtn.setAttribute('aria-pressed', 'false');
  toggleBtn.appendChild(createEyeSvg(false));

  toggleBtn.addEventListener('click', () => {
    const nextVisible = input.type === 'password';
    input.type = nextVisible ? 'text' : 'password';
    toggleBtn.setAttribute(
      'aria-label',
      nextVisible ? 'Скрыть пароль' : 'Показать пароль'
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

export function createAuthModalController({
  getCurrentUser,
  onLoginSuccess,
  onLogout,
}) {
  const backdrop = document.createElement('div');
  backdrop.id = 'auth-modal-backdrop';
  backdrop.className = 'auth-modal-backdrop';
  backdrop.hidden = true;
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-labelledby', 'auth-modal-title');

  const card = document.createElement('div');
  card.className = 'auth-modal-card';

  const header = document.createElement('div');
  header.className = 'auth-modal-header';

  const title = document.createElement('h2');
  title.id = 'auth-modal-title';
  title.className = 'auth-modal-title';
  title.textContent = 'Вход и регистрация';

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.id = 'auth-modal-close';
  closeBtn.className = 'modal-close-x';
  closeBtn.setAttribute('aria-label', 'Закрыть');
  closeBtn.textContent = '×';

  header.appendChild(title);
  header.appendChild(closeBtn);
  card.appendChild(header);

  const body = document.createElement('div');
  card.appendChild(body);
  backdrop.appendChild(card);

  let activeTab = 'login';
  let forgotView = false;
  let lastTypedEmail = '';

  function close() {
    backdrop.hidden = true;
  }

  function renderForgotPasswordView() {
    title.textContent = 'Восстановление пароля';

    const form = document.createElement('form');
    form.className = 'auth-form';
    form.noValidate = true;

    const hint = document.createElement('p');
    hint.className = 'auth-account-muted';
    hint.textContent =
      'Укажите электронную почту, привязанную к аккаунту — мы отправим ссылку для сброса пароля.';

    const emailField = document.createElement('div');
    emailField.className = 'auth-field';
    const emailLabel = document.createElement('label');
    emailLabel.className = 'auth-field-label';
    emailLabel.setAttribute('for', 'auth-reset-email-input');
    emailLabel.textContent = 'Электронная почта';
    const emailInput = document.createElement('input');
    emailInput.id = 'auth-reset-email-input';
    emailInput.className = 'input';
    emailInput.type = 'email';
    emailInput.placeholder = 'name@example.com';
    emailInput.value = lastTypedEmail;
    emailField.appendChild(emailLabel);
    emailField.appendChild(emailInput);

    const statusEl = document.createElement('p');
    statusEl.id = 'auth-reset-status';
    statusEl.className = 'auth-error-text';
    statusEl.hidden = true;

    const submitBtn = document.createElement('button');
    submitBtn.type = 'submit';
    submitBtn.id = 'auth-reset-submit-btn';
    submitBtn.className = 'btn btn-primary auth-submit-btn';
    submitBtn.textContent = 'Отправить ссылку';

    const backBtn = document.createElement('button');
    backBtn.type = 'button';
    backBtn.id = 'auth-forgot-back-btn';
    backBtn.className = 'btn btn-secondary auth-submit-btn';
    backBtn.textContent = '← Вернуться ко входу';
    backBtn.addEventListener('click', () => {
      forgotView = false;
      activeTab = 'login';
      renderBody();
    });

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const check = validatePasswordResetEmail(emailInput.value);
      if (!check.valid) {
        statusEl.className = 'auth-error-text';
        statusEl.textContent = check.error;
        statusEl.hidden = false;
        return;
      }
      lastTypedEmail = check.email;
      statusEl.className = 'auth-success-text';
      statusEl.textContent = `Инструкция по восстановлению отправлена на ${check.email}.`;
      statusEl.hidden = false;
    });

    form.appendChild(hint);
    form.appendChild(emailField);
    form.appendChild(statusEl);
    form.appendChild(submitBtn);
    form.appendChild(backBtn);
    body.appendChild(form);
  }

  function renderBody() {
    body.replaceChildren();
    const currentUser =
      typeof getCurrentUser === 'function' ? getCurrentUser() : null;

    if (currentUser && currentUser.isAuthenticated) {
      title.textContent = 'Аккаунт';
      const summary = document.createElement('div');
      summary.className = 'auth-account-summary';

      const line1 = document.createElement('p');
      line1.className = 'auth-account-line';
      line1.textContent = `Вы вошли как ${currentUser.nickname}`;

      const line2 = document.createElement('p');
      line2.className = 'auth-account-muted';
      line2.textContent = currentUser.email || 'Локальная сессия';

      const logoutBtn = document.createElement('button');
      logoutBtn.type = 'button';
      logoutBtn.id = 'auth-logout-btn';
      logoutBtn.className = 'btn btn-secondary';
      logoutBtn.textContent = 'Выйти из аккаунта';
      logoutBtn.addEventListener('click', () => {
        if (typeof onLogout === 'function') {
          onLogout();
        }
        renderBody();
      });

      summary.appendChild(line1);
      summary.appendChild(line2);
      summary.appendChild(logoutBtn);
      body.appendChild(summary);
      return;
    }

    if (forgotView) {
      renderForgotPasswordView();
      return;
    }

    title.textContent = 'Вход и регистрация';

    const tabsBar = document.createElement('div');
    tabsBar.className = 'auth-tabs-bar';
    tabsBar.setAttribute('role', 'tablist');

    AUTH_TABS.forEach((tab) => {
      const tabBtn = document.createElement('button');
      tabBtn.type = 'button';
      tabBtn.className = 'auth-tab-btn';
      tabBtn.id = `auth-tab-${tab.key}`;
      tabBtn.setAttribute('role', 'tab');
      const isSelected = activeTab === tab.key;
      tabBtn.setAttribute('aria-selected', isSelected ? 'true' : 'false');
      if (isSelected) tabBtn.classList.add('is-active');
      tabBtn.textContent = tab.label;
      tabBtn.addEventListener('click', () => {
        activeTab = tab.key;
        forgotView = false;
        renderBody();
      });
      tabsBar.appendChild(tabBtn);
    });

    const form = document.createElement('form');
    form.className = 'auth-form';
    form.noValidate = true;

    const nickField = document.createElement('div');
    nickField.className = 'auth-field';
    nickField.hidden = activeTab !== 'register';
    const nickLabel = document.createElement('label');
    nickLabel.className = 'auth-field-label';
    nickLabel.setAttribute('for', 'auth-nick-input');
    nickLabel.textContent = 'Никнейм';
    const nickInput = document.createElement('input');
    nickInput.id = 'auth-nick-input';
    nickInput.className = 'input';
    nickInput.type = 'text';
    nickInput.maxLength = 32;
    nickInput.placeholder = 'Ваш никнейм';
    nickField.appendChild(nickLabel);
    nickField.appendChild(nickInput);

    const emailField = document.createElement('div');
    emailField.className = 'auth-field';
    const emailLabel = document.createElement('label');
    emailLabel.className = 'auth-field-label';
    emailLabel.setAttribute('for', 'auth-email-input');
    emailLabel.textContent = 'Электронная почта';
    const emailInput = document.createElement('input');
    emailInput.id = 'auth-email-input';
    emailInput.className = 'input';
    emailInput.type = 'email';
    emailInput.placeholder = 'name@example.com';
    emailInput.value = lastTypedEmail;
    emailInput.addEventListener('input', () => {
      lastTypedEmail = emailInput.value;
    });
    emailField.appendChild(emailLabel);
    emailField.appendChild(emailInput);

    const passGroup = createPasswordField({
      id: 'auth-password-input',
      toggleId: 'auth-password-toggle',
      labelText: 'Пароль',
      placeholder: '••••••••',
    });

    const confirmGroup = createPasswordField({
      id: 'auth-password-confirm-input',
      toggleId: 'auth-password-confirm-toggle',
      labelText: 'Подтверждение пароля',
      placeholder: 'Повторите пароль',
    });
    confirmGroup.field.hidden = activeTab !== 'register';

    // Ссылка «Забыли пароль?» между полем пароля и кнопкой входа
    const forgotRow = document.createElement('div');
    forgotRow.className = 'auth-forgot-row';
    forgotRow.hidden = activeTab !== 'login';

    const forgotBtn = document.createElement('button');
    forgotBtn.type = 'button';
    forgotBtn.id = 'auth-forgot-btn';
    forgotBtn.className = 'auth-forgot-link';
    forgotBtn.textContent = 'Забыли пароль?';
    forgotBtn.addEventListener('click', () => {
      lastTypedEmail = emailInput.value.trim();
      forgotView = true;
      renderBody();
    });
    forgotRow.appendChild(forgotBtn);

    const errorEl = document.createElement('p');
    errorEl.className = 'auth-error-text';
    errorEl.id = 'auth-error-text';
    errorEl.hidden = true;

    const submitBtn = document.createElement('button');
    submitBtn.type = 'submit';
    submitBtn.id = 'auth-submit-btn';
    submitBtn.className = 'btn btn-primary auth-submit-btn';
    submitBtn.textContent =
      activeTab === 'register' ? 'Зарегистрироваться' : 'Войти';

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const result = validateAuthCredentials({
        mode: activeTab,
        nickname: nickInput.value,
        email: emailInput.value,
        password: passGroup.input.value,
        confirmPassword: confirmGroup.input.value,
      });
      if (!result.valid) {
        errorEl.textContent = result.error;
        errorEl.hidden = false;
        return;
      }
      errorEl.hidden = true;
      if (typeof onLoginSuccess === 'function') {
        onLoginSuccess(result.user);
      }
      close();
    });

    form.appendChild(nickField);
    form.appendChild(emailField);
    form.appendChild(passGroup.field);
    form.appendChild(confirmGroup.field);
    form.appendChild(forgotRow);
    form.appendChild(errorEl);
    form.appendChild(submitBtn);

    body.appendChild(tabsBar);
    body.appendChild(form);
  }

  function open(tabKey = 'login') {
    activeTab = normalizeAuthTab(tabKey);
    forgotView = false;
    renderBody();
    backdrop.hidden = false;
  }

  closeBtn.addEventListener('click', close);
  backdrop.addEventListener('click', (event) => {
    if (event.target === backdrop) {
      close();
    }
  });

  document.body.appendChild(backdrop);

  return {
    open,
    close,
    isOpen: () => !backdrop.hidden,
    element: backdrop,
  };
}
