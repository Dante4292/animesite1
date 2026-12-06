import { t, translateUserStatus } from '../i18n/index.js';
import { el } from '../utils/dom.js';
import {
  DEFAULT_CUSTOM_ACTIVITY_COLOR,
  IDLE_STATUS_COLOR,
  MAX_CUSTOM_ACTIVITY_LENGTH,
  clearCustomActivity,
  clearCustomActivityColor,
  resolveEffectivePresence,
  saveCustomActivity,
  saveCustomActivityColor,
  touchLastActiveAt,
} from './userActivity.js';
import {
  CUSTOM_USER_STATUS,
  DEFAULT_USER_STATUS,
  USER_STATUS_OPTIONS,
  getUserStatusMeta,
  saveUserStatus,
} from './userStatus.js';

export function createProfileStatusBar({
  state,
  avatarStatusDot,
  onSyncMeta,
  onSyncHeader,
  onRerender,
}) {
  const hasCustomActivity = Boolean(state.customActivity);
  const currentStatusMeta = translateUserStatus(
    getUserStatusMeta(state.userStatus)
  );
  const effectiveActivityColor =
    state.customActivityColor || DEFAULT_CUSTOM_ACTIVITY_COLOR;

  function syncAvatarStatusDot() {
    const presence = resolveEffectivePresence({
      userStatus: state.userStatus,
      customActivity: state.customActivity,
      customActivityColor: state.customActivityColor,
      isIdle: Boolean(state.isIdle),
    });
    avatarStatusDot.dataset.status = presence.dotStatus;
    if (presence.isIdle) {
      const idleLabel = t('profile.statusIdle');
      avatarStatusDot.title = presence.isCustom
        ? `${state.customActivity} · ${idleLabel}`
        : idleLabel;
      avatarStatusDot.style.removeProperty('--custom-activity-color');
    } else if (presence.isCustom) {
      avatarStatusDot.title = state.customActivity;
      if (presence.color) {
        avatarStatusDot.style.setProperty(
          '--custom-activity-color',
          presence.color
        );
      } else {
        avatarStatusDot.style.removeProperty('--custom-activity-color');
      }
    } else {
      const meta = translateUserStatus(getUserStatusMeta(presence.status));
      avatarStatusDot.title = meta.label;
      avatarStatusDot.style.removeProperty('--custom-activity-color');
    }
  }
  syncAvatarStatusDot();

  const statusSwitcher = el('div', 'profile-status-switcher');
  statusSwitcher.id = 'profile-status-switcher';
  statusSwitcher.setAttribute('role', 'group');
  statusSwitcher.setAttribute('aria-label', t('profile.statusAria'));

  const isCustomStatusActive =
    hasCustomActivity && state.userStatus === CUSTOM_USER_STATUS;
  const isCustomActivityOpen = Boolean(state.customActivityExpanded);

  const statusButtons = [];
  const customActivityBtn = el(
    'button',
    isCustomStatusActive
      ? 'profile-status-btn profile-activity-btn is-active'
      : 'profile-status-btn profile-activity-btn'
  );
  customActivityBtn.type = 'button';
  customActivityBtn.id = 'profile-custom-activity-btn';
  customActivityBtn.setAttribute(
    'aria-pressed',
    isCustomStatusActive ? 'true' : 'false'
  );
  customActivityBtn.setAttribute(
    'aria-expanded',
    isCustomActivityOpen ? 'true' : 'false'
  );
  customActivityBtn.setAttribute(
    'aria-controls',
    'profile-custom-activity-panel'
  );
  customActivityBtn.title = hasCustomActivity
    ? t('profile.customActivityEditTitle')
    : t('profile.customActivityTitle');
  if (state.customActivityColor) {
    customActivityBtn.style.setProperty(
      '--custom-activity-color',
      state.customActivityColor
    );
  }

  if (hasCustomActivity) {
    const activityDot = el('span', 'profile-activity-dot');
    activityDot.setAttribute('aria-hidden', 'true');
    customActivityBtn.appendChild(activityDot);
  }
  const customActivityBtnText = el(
    'span',
    'profile-activity-btn-text',
    hasCustomActivity ? state.customActivity : t('profile.customActivityAdd')
  );
  customActivityBtn.appendChild(customActivityBtnText);

  const customActivityPanel = el('div', 'profile-activity-panel');
  customActivityPanel.id = 'profile-custom-activity-panel';
  customActivityPanel.hidden = !isCustomActivityOpen;

  function syncStatusButtonsVisual() {
    const presence = resolveEffectivePresence({
      userStatus: state.userStatus,
      customActivity: state.customActivity,
      customActivityColor: state.customActivityColor,
      isIdle: Boolean(state.isIdle),
    });
    const customActive = presence.isCustom;
    const idleLabel = t('profile.statusIdle');

    statusButtons.forEach((otherBtn) => {
      const optKey = otherBtn.dataset.statusOption;
      const active = !customActive && optKey === state.userStatus;
      const btnIsIdle = active && optKey === 'online' && presence.isIdle;
      otherBtn.classList.toggle('is-active', active);
      otherBtn.classList.toggle('is-idle', btnIsIdle);
      otherBtn.setAttribute('aria-pressed', active ? 'true' : 'false');

      const dotEl = otherBtn.querySelector('.profile-status-dot');
      const labelEl = otherBtn.querySelector('.profile-status-label');
      if (dotEl) {
        dotEl.dataset.status = btnIsIdle ? 'idle' : optKey;
      }
      if (labelEl) {
        const baseMeta = translateUserStatus(getUserStatusMeta(optKey));
        labelEl.textContent = btnIsIdle ? idleLabel : baseMeta.label;
      }
    });

    const customIsIdle = customActive && presence.isIdle;
    customActivityBtn.classList.toggle('is-active', customActive);
    customActivityBtn.classList.toggle('is-idle', customIsIdle);
    customActivityBtn.setAttribute(
      'aria-pressed',
      customActive ? 'true' : 'false'
    );
    if (customIsIdle) {
      customActivityBtn.style.setProperty(
        '--custom-activity-color',
        IDLE_STATUS_COLOR
      );
      customActivityBtnText.textContent = `${state.customActivity} · ${idleLabel}`;
    } else {
      if (state.customActivityColor) {
        customActivityBtn.style.setProperty(
          '--custom-activity-color',
          state.customActivityColor
        );
      } else {
        customActivityBtn.style.removeProperty('--custom-activity-color');
      }
      customActivityBtnText.textContent = state.customActivity
        ? state.customActivity
        : t('profile.customActivityAdd');
    }
  }

  USER_STATUS_OPTIONS.forEach((rawOpt) => {
    const opt = translateUserStatus(rawOpt);
    const isSelected = !isCustomStatusActive && currentStatusMeta.key === opt.key;
    const btn = el(
      'button',
      isSelected ? 'profile-status-btn is-active' : 'profile-status-btn'
    );
    btn.type = 'button';
    btn.id = `profile-status-btn-${opt.key}`;
    btn.dataset.statusOption = opt.key;
    btn.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
    btn.title = opt.description;

    const dot = el('span', 'profile-status-dot');
    dot.dataset.status = opt.key;
    dot.setAttribute('aria-hidden', 'true');

    btn.appendChild(dot);
    btn.appendChild(el('span', 'profile-status-label', opt.label));

    btn.addEventListener('click', () => {
      state.isIdle = false;
      state.userStatus = saveUserStatus(opt.key);
      if (state.userStatus === 'online') {
        state.lastActiveAt = touchLastActiveAt();
      }
      if (state.customActivityExpanded) {
        state.customActivityExpanded = false;
        customActivityPanel.hidden = true;
        customActivityBtn.setAttribute('aria-expanded', 'false');
      }
      syncAvatarStatusDot();
      syncStatusButtonsVisual();
      onSyncMeta();
      onSyncHeader();
    });

    statusButtons.push(btn);
    statusSwitcher.appendChild(btn);
  });

  statusSwitcher.appendChild(customActivityBtn);
  syncStatusButtonsVisual();

  if (typeof window !== 'undefined') {
    const handlePresenceChange = () => {
      if (!statusSwitcher.isConnected) {
        window.removeEventListener(
          'anime:presence-change',
          handlePresenceChange
        );
        return;
      }
      syncAvatarStatusDot();
      syncStatusButtonsVisual();
      onSyncMeta();
    };
    window.addEventListener('anime:presence-change', handlePresenceChange);
  }

  const customActivityForm = el('form', 'profile-activity-form');
  customActivityForm.noValidate = true;

  const customActivityInput = el('input', 'input profile-activity-input');
  customActivityInput.id = 'profile-custom-activity-input';
  customActivityInput.type = 'text';
  customActivityInput.maxLength = MAX_CUSTOM_ACTIVITY_LENGTH;
  customActivityInput.value = state.customActivity || '';
  customActivityInput.placeholder = t('profile.customActivityPlaceholder');
  customActivityInput.setAttribute('aria-label', t('profile.customActivityAria'));

  const colorPickerLabel = el('label', 'profile-activity-color-picker');
  colorPickerLabel.title = t('profile.customActivityColorAria');
  const customActivityColorInput = el('input', 'profile-activity-color-input');
  customActivityColorInput.id = 'profile-custom-activity-color';
  customActivityColorInput.type = 'color';
  customActivityColorInput.value = effectiveActivityColor;
  customActivityColorInput.setAttribute(
    'aria-label',
    t('profile.customActivityColorAria')
  );
  const colorHexSpan = el(
    'span',
    'profile-activity-color-hex tabular-nums',
    effectiveActivityColor
  );
  colorHexSpan.id = 'profile-custom-activity-color-hex';

  customActivityColorInput.addEventListener('input', () => {
    const picked = customActivityColorInput.value.toUpperCase();
    colorHexSpan.textContent = picked;
    if (!state.isIdle) {
      customActivityBtn.style.setProperty('--custom-activity-color', picked);
      if (state.userStatus === CUSTOM_USER_STATUS && state.customActivity) {
        avatarStatusDot.style.setProperty('--custom-activity-color', picked);
      }
    }
  });

  colorPickerLabel.appendChild(
    el('span', 'profile-activity-color-text', t('profile.customActivityColorLabel'))
  );
  colorPickerLabel.appendChild(customActivityColorInput);
  colorPickerLabel.appendChild(colorHexSpan);

  const customActivitySaveBtn = el(
    'button',
    'btn btn-primary btn-sm',
    t('profile.customActivitySave')
  );
  customActivitySaveBtn.type = 'submit';
  customActivitySaveBtn.id = 'profile-custom-activity-save-btn';

  customActivityForm.appendChild(customActivityInput);
  customActivityForm.appendChild(colorPickerLabel);
  customActivityForm.appendChild(customActivitySaveBtn);

  if (hasCustomActivity) {
    const customActivityClearBtn = el(
      'button',
      'btn btn-secondary btn-sm',
      t('profile.customActivityClear')
    );
    customActivityClearBtn.type = 'button';
    customActivityClearBtn.id = 'profile-custom-activity-clear-btn';
    customActivityClearBtn.addEventListener('click', () => {
      state.isIdle = false;
      state.customActivity = clearCustomActivity();
      state.customActivityColor = clearCustomActivityColor();
      if (state.userStatus === CUSTOM_USER_STATUS) {
        state.userStatus = saveUserStatus(DEFAULT_USER_STATUS);
      }
      state.customActivityExpanded = false;
      onSyncHeader();
      onRerender();
    });
    customActivityForm.appendChild(customActivityClearBtn);
  }

  customActivityForm.addEventListener('submit', (event) => {
    event.preventDefault();
    state.isIdle = false;
    const savedText = saveCustomActivity(customActivityInput.value);
    state.customActivity = savedText;
    if (savedText) {
      state.customActivityColor = saveCustomActivityColor(
        customActivityColorInput.value
      );
      state.userStatus = saveUserStatus(CUSTOM_USER_STATUS);
      state.lastActiveAt = touchLastActiveAt();
    } else {
      state.customActivityColor = clearCustomActivityColor();
      if (state.userStatus === CUSTOM_USER_STATUS) {
        state.userStatus = saveUserStatus(DEFAULT_USER_STATUS);
      }
    }
    state.customActivityExpanded = false;
    onSyncHeader();
    onRerender();
  });

  customActivityInput.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      state.customActivityExpanded = false;
      customActivityPanel.hidden = true;
      customActivityBtn.setAttribute('aria-expanded', 'false');
      syncAvatarStatusDot();
      syncStatusButtonsVisual();
      customActivityBtn.focus();
    }
  });

  customActivityBtn.addEventListener('click', () => {
    state.isIdle = false;
    if (state.customActivity && state.userStatus !== CUSTOM_USER_STATUS) {
      state.userStatus = saveUserStatus(CUSTOM_USER_STATUS);
      state.lastActiveAt = touchLastActiveAt();
      syncAvatarStatusDot();
      syncStatusButtonsVisual();
      onSyncMeta();
      onSyncHeader();
      return;
    }

    state.customActivityExpanded = !state.customActivityExpanded;
    const expanded = Boolean(state.customActivityExpanded);
    customActivityPanel.hidden = !expanded;
    customActivityBtn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
    if (expanded) {
      customActivityInput.value = state.customActivity || '';
      const currentColor =
        state.customActivityColor || DEFAULT_CUSTOM_ACTIVITY_COLOR;
      customActivityColorInput.value = currentColor;
      colorHexSpan.textContent = currentColor;
      customActivityInput.focus();
    }
  });

  customActivityPanel.appendChild(customActivityForm);

  return {
    statusSwitcher,
    customActivityPanel,
  };
}
