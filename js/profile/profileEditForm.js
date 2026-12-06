import { getDisplayNickname, t } from '../i18n/index.js';
import {
  PRIMARY_ACCOUNT_ID,
  saveAccountsData,
  updateAccountProfile,
} from '../people/accountsStore.js';
import { openAvatarCropModal } from '../components/avatarCropModal.js';
import { MAX_NICKNAME_LENGTH, saveNicknameToStorage } from '../storage.js';
import { el } from '../utils/dom.js';
import {
  clearSavedAvatar,
  isExternalHttpUrl,
  sanitizeAvatarUrl,
  saveAvatarToStorage,
  syncAvatarUrlToLocation,
} from './avatarUrl.js';
import {
  recordNicknameChange,
  saveNicknameHistory,
} from './nicknameHistory.js';

export function createProfileEditForm({
  state,
  avatarErrorEl,
  onSyncHeader,
  onRerender,
}) {
  const editForm = el('form', 'profile-edit-form');
  editForm.noValidate = true;

  const nickField = el('div', 'profile-edit-field');
  const nickLabel = el('label', 'filter-label', t('profile.nicknameLabel'));
  nickLabel.setAttribute('for', 'profile-nick-input');
  const nickInput = el('input', 'input');
  nickInput.id = 'profile-nick-input';
  nickInput.type = 'text';
  nickInput.maxLength = MAX_NICKNAME_LENGTH;
  nickInput.value = getDisplayNickname(state.profile);
  nickInput.placeholder = t('profile.nicknamePlaceholder');
  nickField.appendChild(nickLabel);
  nickField.appendChild(nickInput);

  const avatarField = el('div', 'profile-edit-field');
  const avatarLabel = el('label', 'filter-label', t('profile.avatarUrlLabel'));
  avatarLabel.setAttribute('for', 'profile-avatar-input');
  const avatarInput = el('input', 'input');
  avatarInput.id = 'profile-avatar-input';
  avatarInput.type = 'url';
  avatarInput.value = '';
  avatarInput.placeholder = t('profile.avatarUrlPlaceholder');
  avatarField.appendChild(avatarLabel);
  avatarField.appendChild(avatarInput);

  const editActions = el('div', 'profile-edit-actions');
  const saveProfileBtn = el(
    'button',
    'btn btn-primary btn-sm',
    t('profile.saveProfile')
  );
  saveProfileBtn.type = 'submit';
  saveProfileBtn.id = 'profile-save-btn';
  editActions.appendChild(saveProfileBtn);

  if (state.profile.avatarUrl) {
    const removeAvatarBtn = el(
      'button',
      'btn btn-secondary btn-sm',
      t('profile.removeAvatar')
    );
    removeAvatarBtn.type = 'button';
    removeAvatarBtn.id = 'profile-remove-avatar-btn';
    removeAvatarBtn.addEventListener('click', () => {
      if ((state.activeAccountId || PRIMARY_ACCOUNT_ID) === PRIMARY_ACCOUNT_ID) {
        state.profile.avatarUrl = clearSavedAvatar();
      } else {
        state.profile.avatarUrl = '';
      }
      if (Array.isArray(state.accounts)) {
        state.accounts = saveAccountsData(
          updateAccountProfile(state.accounts, state.activeAccountId, {
            avatarUrl: '',
          })
        );
      }
      avatarInput.value = '';
      onSyncHeader();
      onRerender();
    });
    editActions.appendChild(removeAvatarBtn);
  }

  editForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const typedUrl = avatarInput.value.trim();

    if (typedUrl) {
      if (!isExternalHttpUrl(typedUrl)) {
        avatarErrorEl.textContent = t('profile.avatarUrlInvalid');
        avatarErrorEl.hidden = false;
        avatarInput.focus();
        return;
      }
      const safeExternal = sanitizeAvatarUrl(typedUrl);
      let finalAvatar = safeExternal;
      let shouldSyncQuery = true;

      try {
        const cropped = await openAvatarCropModal(safeExternal);
        if (cropped === null) {
          return;
        }
        const safeCropped = sanitizeAvatarUrl(cropped);
        if (safeCropped) {
          finalAvatar = safeCropped;
          shouldSyncQuery = isExternalHttpUrl(safeCropped);
        }
      } catch {

      }

      avatarErrorEl.hidden = true;
      state.profile.avatarUrl =
        (state.activeAccountId || PRIMARY_ACCOUNT_ID) === PRIMARY_ACCOUNT_ID
          ? saveAvatarToStorage(finalAvatar)
          : finalAvatar;
      syncAvatarUrlToLocation(shouldSyncQuery ? finalAvatar : '');
      avatarInput.value = '';
    } else {
      avatarErrorEl.hidden = true;
    }

    const prevNick = getDisplayNickname(state.profile);
    const nextNick =
      nickInput.value.trim().slice(0, MAX_NICKNAME_LENGTH) || t('user.guest');

    if (prevNick !== nextNick) {
      state.nicknameHistory = saveNicknameHistory(
        recordNicknameChange(state.nicknameHistory, prevNick, nextNick)
      );
      state.profile.nickname =
        (state.activeAccountId || PRIMARY_ACCOUNT_ID) === PRIMARY_ACCOUNT_ID
          ? saveNicknameToStorage(nextNick)
          : nextNick;
    }

    if (Array.isArray(state.accounts)) {
      state.accounts = saveAccountsData(
        updateAccountProfile(state.accounts, state.activeAccountId, {
          nickname: state.profile.nickname,
          avatarUrl: state.profile.avatarUrl,
        })
      );
    }

    onSyncHeader();
    onRerender();
  });

  editForm.appendChild(nickField);
  editForm.appendChild(avatarField);
  editForm.appendChild(avatarErrorEl);
  editForm.appendChild(editActions);

  return {
    editForm,
    clearAvatarInput: () => {
      avatarInput.value = '';
    },
  };
}
