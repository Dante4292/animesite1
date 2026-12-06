import { t } from '../i18n/index.js';
import { el } from '../utils/dom.js';
import {
  DEFAULT_ACCOUNTS,
  PRIMARY_ACCOUNT_ID,
  saveAccountsData,
  updateAccountProfile,
} from '../people/accountsStore.js';
import { clearSavedAvatar } from '../profile/avatarUrl.js';
import { clearBlacklistState } from '../profile/blacklistStorage.js';
import { clearCustomFolders } from '../profile/customFolders.js';
import { clearNicknameHistory } from '../profile/nicknameHistory.js';
import {
  clearCustomActivity,
  clearCustomActivityColor,
  ensureRegisteredAt,
  resetLastActiveAt,
  resetRegisteredAt,
  touchLastActiveAt,
} from '../profile/userActivity.js';
import { clearUserStatus } from '../profile/userStatus.js';
import { clearWatchHistoryEntries } from '../profile/watchHistory.js';
import {
  applyCustomBackground,
  clearSavedNickname,
  clearSlotFolders,
  clearSlotRatings,
  saveStatsCompareFriendIds,
} from '../storage.js';
import { DEFAULT_ACCENT, applyAccent } from '../theme/accents.js';
import {
  applyGradientMode,
  createDefaultGradientState,
} from '../theme/gradientEngine.js';
import { DEFAULT_SHAPE_MODE, applyShapeMode } from '../theme/shapeMode.js';

export function createSidebarActionBlock({
  boxId,
  triggerId,
  confirmRowId,
  confirmYesId,
  confirmNoId,
  iconEl,
  label,
  isDanger = false,
  confirmClosers = [],
  closeAllActionConfirms,
  onConfirm,
}) {
  const box = el(
    'div',
    isDanger ? 'settings-action-block is-danger' : 'settings-action-block'
  );
  box.id = boxId;

  const triggerBtn = el('button', 'settings-action-trigger');
  triggerBtn.type = 'button';
  triggerBtn.id = triggerId;
  triggerBtn.setAttribute('aria-expanded', 'false');
  if (iconEl) triggerBtn.appendChild(iconEl);
  triggerBtn.appendChild(el('span', 'settings-sidebar-label', label));

  const confirmRow = el('div', 'settings-action-confirm-row');
  confirmRow.id = confirmRowId;
  confirmRow.hidden = true;

  const confirmYesBtn = el(
    'button',
    'settings-reset-confirm-btn',
    t('settings.confirm')
  );
  confirmYesBtn.type = 'button';
  confirmYesBtn.id = confirmYesId;

  const confirmNoBtn = el(
    'button',
    'settings-reset-cancel-btn',
    t('profile.cancel')
  );
  confirmNoBtn.type = 'button';
  confirmNoBtn.id = confirmNoId;

  confirmRow.appendChild(confirmYesBtn);
  confirmRow.appendChild(confirmNoBtn);

  const closeThis = () => {
    confirmRow.hidden = true;
    box.classList.remove('is-confirm-open');
    triggerBtn.setAttribute('aria-expanded', 'false');
  };
  confirmClosers.push(closeThis);

  triggerBtn.addEventListener('click', () => {
    const nextOpen = confirmRow.hidden;
    closeAllActionConfirms?.(closeThis);
    confirmRow.hidden = !nextOpen;
    box.classList.toggle('is-confirm-open', nextOpen);
    triggerBtn.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
  });

  confirmNoBtn.addEventListener('click', closeThis);
  confirmYesBtn.addEventListener('click', () => {
    closeThis();
    onConfirm?.();
  });

  box.appendChild(triggerBtn);
  box.appendChild(confirmRow);
  return box;
}

export function performAccountDeletion({
  state,
  onSyncHeader,
  onAccountDeleted,
  onResetPrivacyAfterDelete,
  onRefreshBlacklist,
} = {}) {
  const activeId = state?.activeAccountId || PRIMARY_ACCOUNT_ID;
  const defaultAccount =
    DEFAULT_ACCOUNTS.find((acc) => acc.id === activeId) || DEFAULT_ACCOUNTS[0];
  const defaultNickname = defaultAccount?.nickname || 'Гость';

  if (activeId === PRIMARY_ACCOUNT_ID) {
    clearSavedAvatar();
    clearSavedNickname();
  }
  clearSlotFolders(activeId);
  clearSlotRatings(activeId);
  applyAccent(DEFAULT_ACCENT);
  applyShapeMode(DEFAULT_SHAPE_MODE);
  applyGradientMode(createDefaultGradientState());
  const clearedBg = applyCustomBackground('', activeId);

  if (state) {
    state.customBgUrl = clearedBg;
    state.slotFolders = {};
    if (state.accountSlotFolders) {
      state.accountSlotFolders[activeId] = {};
    }
    state.slotRatings = {};
    state.watchHistory = clearWatchHistoryEntries(activeId);
    state.nicknameHistory = clearNicknameHistory(activeId);
    state.peopleActiveChatId = '';
    state.blacklist = clearBlacklistState(activeId);
    state.customFolders = clearCustomFolders(activeId);
    state.userStatus = clearUserStatus(activeId);
    state.customActivity = clearCustomActivity(activeId);
    state.customActivityColor = clearCustomActivityColor(activeId);
    state.customActivityExpanded = false;
    resetRegisteredAt(activeId);
    resetLastActiveAt(activeId);
    state.registeredAt = ensureRegisteredAt(Date.now(), activeId);
    state.lastActiveAt = touchLastActiveAt(Date.now(), activeId);
    state.activeProfileTab = 'watching';
    state.targetCommentId = '';
    state.profile = {
      nickname: defaultNickname,
      email: '',
      isAuthenticated: false,
      avatarUrl: '',
    };
    if (Array.isArray(state.accounts)) {
      state.accounts = saveAccountsData(
        updateAccountProfile(state.accounts, activeId, {
          nickname: defaultNickname,
          avatarUrl: '',
        })
      );
    }
    state.statsCompareFriendIds = saveStatsCompareFriendIds([], activeId);
  }

  onResetPrivacyAfterDelete?.();
  onRefreshBlacklist?.();
  onSyncHeader?.();
  onAccountDeleted?.();
}
