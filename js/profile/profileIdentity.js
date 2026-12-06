import { getDisplayNickname, getLanguage, t } from '../i18n/index.js';
import { el, renderAvatarBox } from '../utils/dom.js';
import { createProfileStatusBar } from './profileStatusBar.js';
import {
  ensureRegisteredAt,
  formatCompactLastActive,
  formatCompactRegistrationDate,
  formatProfileTimestamp,
  shouldShowLastActive,
  shouldShowRegistrationDate,
  touchLastActiveAt,
} from './userActivity.js';
import {
  CUSTOM_USER_STATUS,
  DEFAULT_USER_STATUS,
  saveUserStatus,
} from './userStatus.js';

export function createProfileIdentitySection({
  state,
  privacyState,
  onRerender,
  onSyncHeader,
}) {
  const hasCustomActivity = Boolean(state.customActivity);
  const activeStatusKey =
    state.userStatus === CUSTOM_USER_STATUS && !hasCustomActivity
      ? DEFAULT_USER_STATUS
      : state.userStatus;
  if (activeStatusKey !== state.userStatus) {
    state.userStatus = saveUserStatus(activeStatusKey);
  }

  const activeLang = getLanguage();
  const registeredAt = state.registeredAt || ensureRegisteredAt();
  const lastActiveAt = state.lastActiveAt || touchLastActiveAt();
  state.registeredAt = registeredAt;
  state.lastActiveAt = lastActiveAt;

  const identityCard = el('section', 'profile-identity-card');
  const userRow = el('div', 'profile-user-row');

  const avatarWrap = el('div', 'profile-avatar-wrap');
  const avatarStatic = el('div', 'profile-avatar-static');
  avatarStatic.id = 'profile-avatar-static';

  const avatarPreview = el('span', 'profile-avatar-preview');
  renderAvatarBox(avatarPreview, state.profile.avatarUrl);
  avatarStatic.appendChild(avatarPreview);

  const avatarStatusDot = el('span', 'profile-avatar-status-dot');
  avatarStatusDot.id = 'profile-avatar-status-dot';
  avatarStatusDot.setAttribute('aria-hidden', 'true');

  avatarWrap.appendChild(avatarStatic);
  avatarWrap.appendChild(avatarStatusDot);
  userRow.appendChild(avatarWrap);

  const details = el('div', 'profile-user-details');
  const nickHeadingRow = el('div', 'profile-nick-heading-row');
  nickHeadingRow.appendChild(
    el('h1', 'profile-nick-display', getDisplayNickname(state.profile))
  );
  details.appendChild(nickHeadingRow);

  const metaStrip = el('div', 'profile-meta-strip');
  metaStrip.id = 'profile-meta-strip';

  const regItem = el('span', 'profile-meta-item');
  regItem.id = 'profile-registered-at';
  regItem.title = formatProfileTimestamp(registeredAt, activeLang);
  regItem.appendChild(document.createTextNode(`${t('profile.registeredAt')} `));
  regItem.appendChild(
    el(
      'span',
      'profile-meta-value tabular-nums',
      formatCompactRegistrationDate(registeredAt, activeLang)
    )
  );

  const lastActiveItem = el('span', 'profile-meta-item');
  lastActiveItem.id = 'profile-last-active-at';
  lastActiveItem.title = formatProfileTimestamp(lastActiveAt, activeLang);
  lastActiveItem.appendChild(
    document.createTextNode(`${t('profile.lastActiveAt')}: `)
  );
  const lastActiveVal = el(
    'span',
    'profile-meta-value tabular-nums',
    formatCompactLastActive(lastActiveAt, activeLang)
  );
  lastActiveItem.appendChild(lastActiveVal);

  function syncActivityMetaVisibility() {
    const showReg = shouldShowRegistrationDate({ privacyState });
    const showLast = shouldShowLastActive({
      userStatus: state.userStatus,
      privacyState,
    });
    regItem.hidden = !showReg;
    lastActiveItem.hidden = !showLast;
    if (showLast && state.lastActiveAt) {
      lastActiveVal.textContent = formatCompactLastActive(
        state.lastActiveAt,
        activeLang
      );
      lastActiveItem.title = formatProfileTimestamp(
        state.lastActiveAt,
        activeLang
      );
    }
    metaStrip.hidden = !showReg && !showLast;
  }

  metaStrip.appendChild(regItem);
  metaStrip.appendChild(lastActiveItem);
  syncActivityMetaVisibility();

  const { statusSwitcher, customActivityPanel } = createProfileStatusBar({
    state,
    avatarStatusDot,
    onSyncMeta: syncActivityMetaVisibility,
    onSyncHeader,
    onRerender,
  });

  details.appendChild(statusSwitcher);
  details.appendChild(metaStrip);
  userRow.appendChild(details);
  identityCard.appendChild(userRow);
  identityCard.appendChild(customActivityPanel);

  return identityCard;
}
