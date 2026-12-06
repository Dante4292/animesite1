import {
  t,
  translateFolderLabel,
  translatePrivacyOption,
} from '../i18n/index.js';
import { getAllFolders } from '../profile/customFolders.js';
import {
  createChevronSvg,
  createHiddenLockSvg,
} from '../profile/profileIcons.js';
import {
  PRIVACY_GROUPS,
  PRIVACY_OPTIONS,
  PRIVACY_STORAGE_KEY,
  createDefaultPrivacyState,
  isFolderHidden,
  loadPrivacyState,
  normalizePrivacyState,
  savePrivacyState,
  toggleHiddenFolder,
} from '../profile/privacyStorage.js';
import { el } from '../utils/dom.js';

export {
  PRIVACY_GROUPS,
  PRIVACY_OPTIONS,
  PRIVACY_STORAGE_KEY,
  createDefaultPrivacyState,
  isFolderHidden,
  loadPrivacyState,
  normalizePrivacyState,
  savePrivacyState,
  toggleHiddenFolder,
};

export function createPrivacySettingsSection({ state } = {}) {
  const section = el('section', 'privacy-embedded-section');
  section.id = 'settings-privacy-section';

  const accountId = state?.activeAccountId || '__self__';
  let privacyState = loadPrivacyState(accountId);

  const feedStack = el('div', 'privacy-feed-stack');
  const checkboxes = new Map();
  let isBookmarksDropdownOpen = false;
  let bookmarksDropdownTrigger = null;
  let foldersBlockEl = null;
  let renderHiddenFoldersChips = () => {};

  function syncFoldersDropdown() {
    if (foldersBlockEl) {
      foldersBlockEl.hidden = !isBookmarksDropdownOpen;
    }
    if (bookmarksDropdownTrigger) {
      bookmarksDropdownTrigger.setAttribute(
        'aria-expanded',
        isBookmarksDropdownOpen ? 'true' : 'false'
      );
      bookmarksDropdownTrigger.classList.toggle('is-open', isBookmarksDropdownOpen);
    }
  }

  PRIVACY_GROUPS.forEach((group) => {
    if (group.id === 'activity') return;

    const card = el('section', 'settings-unified-section privacy-feed-block');
    card.id = `privacy-card-${group.id}`;

    const list = el('div', 'privacy-toggles-list');
    group.options.forEach((opt) => {
      if (opt.key === 'hideAllBookmarks') {
        const dropdown = el('div', 'privacy-bookmarks-dropdown');

        const trigger = el('button', 'privacy-dropdown-trigger');
        trigger.type = 'button';
        trigger.id = 'privacy-toggle-hideAllBookmarks';
        trigger.setAttribute('aria-expanded', 'false');
        trigger.setAttribute('aria-controls', 'privacy-hidden-folders-block');
        trigger.appendChild(el('span', '', translatePrivacyOption(opt)));
        trigger.appendChild(createChevronSvg('privacy-dropdown-chevron'));

        const foldersBlock = el('div', 'privacy-hidden-folders-block');
        foldersBlock.id = 'privacy-hidden-folders-block';
        foldersBlock.hidden = true;

        const chipsWrap = el('div', 'privacy-folder-chips');
        chipsWrap.id = 'privacy-folder-chips';
        foldersBlock.appendChild(chipsWrap);

        bookmarksDropdownTrigger = trigger;
        foldersBlockEl = foldersBlock;

        renderHiddenFoldersChips = () => {
          const folders = getAllFolders(state?.customFolders);
          chipsWrap.replaceChildren();

          folders.forEach((folder) => {
            const hidden = isFolderHidden(privacyState, folder.key);
            const folderLabel = translateFolderLabel(folder);
            const chip = el(
              'button',
              hidden ? 'privacy-folder-chip is-hidden' : 'privacy-folder-chip'
            );
            chip.type = 'button';
            chip.id = `privacy-hide-folder-${folder.key}`;
            chip.dataset.folderKey = folder.key;
            chip.setAttribute('aria-pressed', hidden ? 'true' : 'false');
            chip.title = hidden
              ? t('settings.folderChipHiddenTitle', { label: folderLabel })
              : t('settings.folderChipVisibleTitle', { label: folderLabel });

            if (hidden) {
              chip.appendChild(createHiddenLockSvg('privacy-folder-lock-icon'));
            }
            chip.appendChild(el('span', 'privacy-folder-chip-label', folderLabel));
            chip.appendChild(
              el(
                'span',
                'privacy-folder-chip-state',
                hidden ? t('settings.folderStateHidden') : t('settings.folderStateVisible')
              )
            );

            chip.addEventListener('click', () => {
              privacyState = savePrivacyState(
                toggleHiddenFolder(privacyState, folder.key),
                accountId
              );
              renderHiddenFoldersChips();
            });

            chipsWrap.appendChild(chip);
          });
        };

        trigger.addEventListener('click', () => {
          isBookmarksDropdownOpen = !isBookmarksDropdownOpen;
          syncFoldersDropdown();
        });

        renderHiddenFoldersChips();
        syncFoldersDropdown();

        dropdown.appendChild(trigger);
        dropdown.appendChild(foldersBlock);
        list.appendChild(dropdown);
        return;
      }

      const row = el('label', 'settings-toggle-row');
      row.appendChild(el('span', '', translatePrivacyOption(opt)));

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.id = `privacy-toggle-${opt.key}`;
      checkbox.checked = Boolean(privacyState[opt.key]);
      checkbox.addEventListener('change', () => {
        privacyState = savePrivacyState(
          {
            ...privacyState,
            [opt.key]: checkbox.checked,
          },
          accountId
        );
      });

      checkboxes.set(opt.key, checkbox);
      row.appendChild(checkbox);
      list.appendChild(row);
    });

    card.appendChild(list);
    feedStack.appendChild(card);
  });

  function resetPrivacyControls() {
    privacyState = savePrivacyState(createDefaultPrivacyState(), accountId);
    PRIVACY_OPTIONS.forEach((opt) => {
      const box = checkboxes.get(opt.key);
      if (box) {
        box.checked = Boolean(privacyState[opt.key]);
      }
    });
    isBookmarksDropdownOpen = false;
    renderHiddenFoldersChips();
    syncFoldersDropdown();
  }

  section.appendChild(feedStack);
  section.resetPrivacyControls = resetPrivacyControls;
  return section;
}
