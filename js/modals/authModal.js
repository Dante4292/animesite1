import { t } from '../i18n/index.js';
import {
  AUTH_SUPPRESS_STORAGE_KEY,
  AUTH_TABS,
  createPasswordField,
  isAuthModalSuppressed,
  normalizeAuthTab,
  setAuthModalSuppressed,
  validateAuthCredentials,
  validatePasswordResetEmail,
} from './authHelpers.js';

export {
  AUTH_SUPPRESS_STORAGE_KEY,
  AUTH_TABS,
  isAuthModalSuppressed,
  normalizeAuthTab,
  setAuthModalSuppressed,
  validateAuthCredentials,
  validatePasswordResetEmail,
};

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
  title.textContent = t('auth.title');

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.id = 'auth-modal-close';
  closeBtn.className = 'modal-close-x';
  closeBtn.setAttribute('aria-label', t('auth.close'));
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
    title.textContent = t('auth.forgotTitle');

    const form = document.createElement('form');
    form.className = 'auth-form';
    form.noValidate = true;

    const hint = document.createElement('p');
    hint.className = 'auth-account-muted';
    hint.textContent = t('auth.forgotHint');

    const emailField = document.createElement('div');
    emailField.className = 'auth-field';
    const emailLabel = document.createElement('label');
    emailLabel.className = 'auth-field-label';
    emailLabel.setAttribute('for', 'auth-reset-email-input');
    emailLabel.textContent = t('auth.email');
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
    submitBtn.textContent = t('auth.sendLink');

    const backBtn = document.createElement('button');
    backBtn.type = 'button';
    backBtn.id = 'auth-forgot-back-btn';
    backBtn.className = 'btn btn-secondary auth-submit-btn';
    backBtn.textContent = t('auth.backToLogin');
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
      statusEl.textContent = t('auth.resetSent', { email: check.email });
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
    closeBtn.setAttribute('aria-label', t('auth.close'));
    body.replaceChildren();
    const currentUser =
      typeof getCurrentUser === 'function' ? getCurrentUser() : null;

    if (currentUser && currentUser.isAuthenticated) {
      title.textContent = t('auth.accountTitle');
      const summary = document.createElement('div');
      summary.className = 'auth-account-summary';

      const line1 = document.createElement('p');
      line1.className = 'auth-account-line';
      line1.textContent = t('auth.loggedInAs', { nickname: currentUser.nickname });

      const line2 = document.createElement('p');
      line2.className = 'auth-account-muted';
      line2.textContent = currentUser.email || t('auth.localSession');

      const logoutBtn = document.createElement('button');
      logoutBtn.type = 'button';
      logoutBtn.id = 'auth-logout-btn';
      logoutBtn.className = 'btn btn-secondary';
      logoutBtn.textContent = t('auth.logoutBtn');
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

    title.textContent = t('auth.title');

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
      tabBtn.textContent =
        tab.key === 'register' ? t('auth.tabRegister') : t('auth.tabLogin');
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
    nickLabel.textContent = t('profile.nicknameLabel');
    const nickInput = document.createElement('input');
    nickInput.id = 'auth-nick-input';
    nickInput.className = 'input';
    nickInput.type = 'text';
    nickInput.maxLength = 30;
    nickInput.placeholder = t('auth.nickPlaceholder');
    nickField.appendChild(nickLabel);
    nickField.appendChild(nickInput);

    const emailField = document.createElement('div');
    emailField.className = 'auth-field';
    const emailLabel = document.createElement('label');
    emailLabel.className = 'auth-field-label';
    emailLabel.setAttribute('for', 'auth-email-input');
    emailLabel.textContent = t('auth.email');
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
      labelText: t('auth.password'),
      placeholder: '••••••••',
    });

    const confirmGroup = createPasswordField({
      id: 'auth-password-confirm-input',
      toggleId: 'auth-password-confirm-toggle',
      labelText: t('auth.confirmPassword'),
      placeholder: t('auth.repeatPassword'),
    });
    confirmGroup.field.hidden = activeTab !== 'register';

    const optionsRow = document.createElement('div');
    optionsRow.className = 'auth-options-row';

    const suppressLabel = document.createElement('label');
    suppressLabel.className = 'auth-suppress-label';
    const suppressCheckbox = document.createElement('input');
    suppressCheckbox.type = 'checkbox';
    suppressCheckbox.id = 'auth-suppress-checkbox';
    suppressCheckbox.checked = isAuthModalSuppressed();
    suppressCheckbox.addEventListener('change', () => {
      setAuthModalSuppressed(suppressCheckbox.checked);
    });
    const suppressText = document.createElement('span');
    suppressText.textContent = t('auth.suppressAuto');
    suppressLabel.appendChild(suppressCheckbox);
    suppressLabel.appendChild(suppressText);

    const forgotBtn = document.createElement('button');
    forgotBtn.type = 'button';
    forgotBtn.id = 'auth-forgot-btn';
    forgotBtn.className = 'auth-forgot-link';
    forgotBtn.textContent = t('auth.forgotLink');
    forgotBtn.hidden = activeTab !== 'login';
    forgotBtn.addEventListener('click', () => {
      lastTypedEmail = emailInput.value.trim();
      forgotView = true;
      renderBody();
    });

    optionsRow.appendChild(suppressLabel);
    optionsRow.appendChild(forgotBtn);

    const errorEl = document.createElement('p');
    errorEl.className = 'auth-error-text';
    errorEl.id = 'auth-error-text';
    errorEl.hidden = true;

    const submitBtn = document.createElement('button');
    submitBtn.type = 'submit';
    submitBtn.id = 'auth-submit-btn';
    submitBtn.className = 'btn btn-primary auth-submit-btn';
    submitBtn.textContent =
      activeTab === 'register' ? t('auth.submitRegister') : t('auth.submitLogin');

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
        onLoginSuccess({ ...result.user, mode: activeTab });
      }
      close();
    });

    form.appendChild(nickField);
    form.appendChild(emailField);
    form.appendChild(passGroup.field);
    form.appendChild(confirmGroup.field);
    form.appendChild(optionsRow);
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

  function refresh() {
    if (!backdrop.hidden) {
      renderBody();
    }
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
    refresh,
    isOpen: () => !backdrop.hidden,
    element: backdrop,
  };
}
