import { openAvatarCropModal } from '../components/avatarCropModal.js';
import { getDisplayNickname, t } from '../i18n/index.js';
import {
  PRIMARY_ACCOUNT_ID,
  saveAccountsData,
  updateAccountProfile,
} from '../people/accountsStore.js';
import {
  sanitizeAvatarUrl,
  saveAvatarToStorage,
  syncAvatarUrlToLocation,
} from '../profile/avatarUrl.js';
import { createProfileEditForm } from '../profile/profileEditForm.js';
import { createCameraSvg } from '../profile/profileIcons.js';
import { el, renderAvatarBox } from '../utils/dom.js';

export function createSettingsAccountCard({ state, onSyncHeader, onRerender }) {
  const section = el('section', 'settings-unified-section settings-account-section');
  section.id = 'settings-account-card';

  const avatarFileInput = el('input', 'visually-hidden');
  avatarFileInput.id = 'profile-avatar-file-input';
  avatarFileInput.type = 'file';
  avatarFileInput.accept = 'image/gif,image/png,image/jpeg,image/webp,image/*';

  const avatarErrorEl = el('div', 'profile-avatar-error', '');
  avatarErrorEl.id = 'profile-avatar-error';
  avatarErrorEl.hidden = true;

  const { editForm, clearAvatarInput } = createProfileEditForm({
    state,
    avatarErrorEl,
    onSyncHeader,
    onRerender,
  });

  avatarFileInput.addEventListener('change', async () => {
    const file = avatarFileInput.files?.[0];
    avatarFileInput.value = '';
    if (!file) return;
    const isValidImageFile =
      /^image\/(gif|png|jpeg|jpg|webp|avif)$/i.test(file.type || '') ||
      /\.(gif|png|jpe?g|webp|avif)$/i.test(file.name || '');
    if (!isValidImageFile) {
      avatarErrorEl.textContent = t('profile.avatarFileInvalid');
      avatarErrorEl.hidden = false;
      return;
    }
    try {
      const croppedUrl = await openAvatarCropModal(file);
      if (!croppedUrl) return;
      const safeDataUrl = sanitizeAvatarUrl(croppedUrl);
      if (!safeDataUrl) {
        avatarErrorEl.textContent = t('profile.avatarFileInvalid');
        avatarErrorEl.hidden = false;
        return;
      }
      avatarErrorEl.hidden = true;
      state.profile.avatarUrl = safeDataUrl;
      if ((state.activeAccountId || PRIMARY_ACCOUNT_ID) === PRIMARY_ACCOUNT_ID) {
        saveAvatarToStorage(safeDataUrl);
      }
      if (Array.isArray(state.accounts)) {
        state.accounts = saveAccountsData(
          updateAccountProfile(state.accounts, state.activeAccountId, {
            avatarUrl: safeDataUrl,
          })
        );
      }
      syncAvatarUrlToLocation('');
      clearAvatarInput();
      onSyncHeader?.();
      onRerender?.();
    } catch {
      avatarErrorEl.textContent = t('profile.avatarFileInvalid');
      avatarErrorEl.hidden = false;
    }
  });

  const userRow = el('div', 'settings-account-user-row');
  const avatarWrap = el('div', 'profile-avatar-wrap');
  const avatarPickerBtn = el('button', 'profile-avatar-picker');
  avatarPickerBtn.type = 'button';
  avatarPickerBtn.id = 'profile-avatar-picker-btn';
  avatarPickerBtn.setAttribute('aria-label', t('profile.chooseAvatarAria'));
  avatarPickerBtn.title = t('profile.chooseAvatarTitle');

  const avatarPreview = el('span', 'profile-avatar-preview');
  renderAvatarBox(avatarPreview, state.profile.avatarUrl);
  avatarPickerBtn.appendChild(avatarPreview);

  const avatarOverlay = el('span', 'profile-avatar-overlay');
  avatarOverlay.setAttribute('aria-hidden', 'true');
  avatarOverlay.appendChild(createCameraSvg());
  avatarOverlay.appendChild(
    el('span', 'profile-avatar-overlay-text', t('profile.avatarOverlay'))
  );
  avatarPickerBtn.appendChild(avatarOverlay);

  avatarPickerBtn.addEventListener('click', () => {
    avatarFileInput.click();
  });

  avatarWrap.appendChild(avatarPickerBtn);

  const summary = el('div', 'settings-account-summary');
  summary.appendChild(
    el('span', 'settings-account-nick-label', t('profile.nicknameLabel'))
  );
  summary.appendChild(
    el('div', 'settings-account-nick', getDisplayNickname(state.profile))
  );

  userRow.appendChild(avatarWrap);
  userRow.appendChild(summary);
  userRow.appendChild(avatarFileInput);

  section.appendChild(userRow);
  section.appendChild(editForm);

  return section;
}
