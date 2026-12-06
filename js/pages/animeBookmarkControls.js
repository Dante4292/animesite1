import { t, translateFolderLabel } from '../i18n/index.js';
import {
  CUSTOM_FOLDER_COLOR_PRESETS,
  DEFAULT_CUSTOM_FOLDER_COLOR,
  addCustomFolder,
  getAllFolders,
  saveCustomFolders,
} from '../profile/customFolders.js';
import { createChevronSvg } from '../profile/profileIcons.js';
import { saveSlotFolders } from '../storage.js';
import { el } from '../utils/dom.js';

export function createAnimeBookmarkControls({ slot, state }) {
  const folderGroup = el('div', 'anime-control-group');

  const dropdownWrap = el('div', 'bookmark-dropdown');
  dropdownWrap.id = 'anime-folder-dropdown';

  const triggerWrap = el('div', 'bookmark-dropdown-trigger-wrap');

  const triggerBtn = el('button', 'bookmark-dropdown-trigger');
  triggerBtn.type = 'button';
  triggerBtn.id = 'anime-folder-trigger';
  triggerBtn.setAttribute('aria-haspopup', 'listbox');
  triggerBtn.setAttribute('aria-expanded', 'false');
  triggerBtn.setAttribute('aria-label', t('anime.addToFolder'));

  const triggerText = el('span', 'bookmark-dropdown-trigger-text', '');
  const triggerChevron = createChevronSvg('bookmark-dropdown-chevron');
  triggerBtn.appendChild(triggerText);
  triggerBtn.appendChild(triggerChevron);

  const clearBookmarkBtn = el('button', 'bookmark-dropdown-clear-btn', '×');
  clearBookmarkBtn.type = 'button';
  clearBookmarkBtn.id = 'anime-folder-clear-btn';
  clearBookmarkBtn.setAttribute('aria-label', t('anime.removeFromFolder'));
  clearBookmarkBtn.title = t('anime.removeFromFolder');
  clearBookmarkBtn.hidden = true;
  clearBookmarkBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    delete state.slotFolders[slot.id];
    const saved = saveSlotFolders(state.slotFolders, state.activeAccountId);
    state.slotFolders = saved;
    if (state.accountSlotFolders) {
      state.accountSlotFolders[state.activeAccountId] = saved;
    }
    syncBookmarkUI();
    closeMenu();
  });

  triggerWrap.appendChild(triggerBtn);
  triggerWrap.appendChild(clearBookmarkBtn);

  const menuPanel = el('div', 'bookmark-dropdown-menu');
  menuPanel.id = 'anime-folder-menu';
  menuPanel.setAttribute('role', 'listbox');
  menuPanel.setAttribute('aria-label', t('anime.addToFolder'));
  menuPanel.hidden = true;

  let isMenuOpen = false;
  let isCreateFormOpen = false;
  let selectedNewColor = DEFAULT_CUSTOM_FOLDER_COLOR;

  function closeMenu() {
    if (!isMenuOpen) return;
    isMenuOpen = false;
    isCreateFormOpen = false;
    menuPanel.hidden = true;
    dropdownWrap.classList.remove('is-open');
    triggerBtn.setAttribute('aria-expanded', 'false');
  }

  function syncBookmarkUI() {
    const allFolders = getAllFolders(state.customFolders);
    const defaultFolders = allFolders.filter((f) => !f.isCustom);
    const customFolders = allFolders.filter((f) => f.isCustom);
    const activeKey = state.slotFolders[slot.id] || '';
    const activeFolder = allFolders.find((f) => f.key === activeKey) || null;

    if (activeFolder) {
      triggerWrap.classList.add('has-selection');
      triggerWrap.style.setProperty('--bookmark-color', activeFolder.color);
      triggerBtn.classList.add('has-selection');
      triggerBtn.style.setProperty('--bookmark-color', activeFolder.color);
      triggerText.textContent = translateFolderLabel(activeFolder);
      triggerChevron.setAttribute('hidden', '');
      clearBookmarkBtn.hidden = false;
    } else {
      triggerWrap.classList.remove('has-selection');
      triggerWrap.style.removeProperty('--bookmark-color');
      triggerBtn.classList.remove('has-selection');
      triggerBtn.style.removeProperty('--bookmark-color');
      triggerText.textContent = t('anime.notInList');
      triggerChevron.removeAttribute('hidden');
      clearBookmarkBtn.hidden = true;
    }

    menuPanel.replaceChildren();

    function appendOptions(list) {
      list.forEach((folder) => {
        const isSelected = folder.key === activeKey;
        const optBtn = el(
          'button',
          isSelected
            ? 'bookmark-menu-option is-selected'
            : 'bookmark-menu-option'
        );
        optBtn.type = 'button';
        optBtn.setAttribute('role', 'option');
        optBtn.setAttribute('aria-selected', isSelected ? 'true' : 'false');
        optBtn.dataset.folderKey = folder.key;
        optBtn.style.setProperty('--bookmark-color', folder.color);

        optBtn.appendChild(
          el('span', 'bookmark-menu-option-label', translateFolderLabel(folder))
        );
        if (isSelected) {
          optBtn.appendChild(el('span', 'bookmark-menu-check', '✓'));
        }

        optBtn.addEventListener('click', () => {
          state.slotFolders[slot.id] = folder.key;
          const saved = saveSlotFolders(state.slotFolders, state.activeAccountId);
          state.slotFolders = saved;
          if (state.accountSlotFolders) {
            state.accountSlotFolders[state.activeAccountId] = saved;
          }
          syncBookmarkUI();
          closeMenu();
        });
        menuPanel.appendChild(optBtn);
      });
    }

    appendOptions(defaultFolders);

    if (customFolders.length > 0) {
      const divider = el('div', 'bookmark-menu-divider');
      divider.setAttribute('role', 'separator');
      menuPanel.appendChild(divider);
      appendOptions(customFolders);
    }

    const addDivider = el('div', 'bookmark-menu-divider');
    addDivider.setAttribute('role', 'separator');
    menuPanel.appendChild(addDivider);

    if (!isCreateFormOpen) {
      const addToggleBtn = el(
        'button',
        'bookmark-menu-add-btn',
        t('anime.addBookmarkBtn')
      );
      addToggleBtn.type = 'button';
      addToggleBtn.id = 'anime-add-bookmark-toggle-btn';
      addToggleBtn.addEventListener('click', (event) => {
        event.stopPropagation();
        isCreateFormOpen = true;
        syncBookmarkUI();
        const inputEl = menuPanel.querySelector('#anime-new-bookmark-name');
        if (inputEl instanceof HTMLInputElement) inputEl.focus();
      });
      menuPanel.appendChild(addToggleBtn);
    } else {
      const createForm = el('form', 'bookmark-menu-create-form');
      createForm.id = 'anime-add-bookmark-form';
      createForm.noValidate = true;
      createForm.addEventListener('click', (event) => event.stopPropagation());

      const nameInput = el('input', 'input bookmark-menu-create-input');
      nameInput.id = 'anime-new-bookmark-name';
      nameInput.type = 'text';
      nameInput.maxLength = 28;
      nameInput.placeholder = t('anime.newBookmarkPlaceholder');
      nameInput.setAttribute('aria-label', t('anime.newBookmarkPlaceholder'));
      createForm.appendChild(nameInput);

      const colorRow = el('div', 'bookmark-menu-color-row');
      const nativeColor = el('input', 'bookmark-menu-color-native');
      nativeColor.id = 'anime-new-bookmark-color';
      nativeColor.type = 'color';
      nativeColor.value = selectedNewColor;
      nativeColor.setAttribute('aria-label', t('profile.folderColorLabel'));

      const swatchBtns = [];
      function syncSwatches() {
        nativeColor.value = selectedNewColor;
        swatchBtns.forEach((btn) => {
          btn.classList.toggle(
            'is-active',
            btn.dataset.color?.toUpperCase() === selectedNewColor.toUpperCase()
          );
        });
      }

      CUSTOM_FOLDER_COLOR_PRESETS.slice(0, 6).forEach((hex) => {
        const sw = el('button', 'bookmark-menu-swatch');
        sw.type = 'button';
        sw.dataset.color = hex;
        sw.style.backgroundColor = hex;
        sw.setAttribute('aria-label', hex);
        sw.addEventListener('click', () => {
          selectedNewColor = hex;
          syncSwatches();
        });
        swatchBtns.push(sw);
        colorRow.appendChild(sw);
      });

      nativeColor.addEventListener('input', () => {
        selectedNewColor = nativeColor.value.toUpperCase();
        syncSwatches();
      });
      colorRow.appendChild(nativeColor);
      syncSwatches();
      createForm.appendChild(colorRow);

      const errEl = el('div', 'bookmark-menu-create-error', '');
      errEl.id = 'anime-new-bookmark-error';
      errEl.hidden = true;
      createForm.appendChild(errEl);

      const formBtns = el('div', 'bookmark-menu-create-actions');
      const createBtn = el(
        'button',
        'btn btn-primary btn-sm',
        t('anime.newBookmarkCreate')
      );
      createBtn.type = 'submit';
      createBtn.id = 'anime-new-bookmark-submit';

      const cancelBtn = el('button', 'btn btn-secondary btn-sm', t('profile.cancel'));
      cancelBtn.type = 'button';
      cancelBtn.addEventListener('click', () => {
        isCreateFormOpen = false;
        syncBookmarkUI();
      });

      formBtns.appendChild(createBtn);
      formBtns.appendChild(cancelBtn);
      createForm.appendChild(formBtns);

      createForm.addEventListener('submit', (event) => {
        event.preventDefault();
        const res = addCustomFolder(
          state.customFolders,
          nameInput.value,
          Date.now(),
          selectedNewColor
        );
        if (res.error || !res.created) {
          const translatedErr =
            res.error === 'Введите название закладки.'
              ? t('profile.folderErrEmpty')
              : res.error === 'Закладка с таким названием уже существует.'
                ? t('profile.folderErrDuplicate')
                : res.error || t('anime.newBookmarkPlaceholder');
          errEl.textContent = translatedErr;
          errEl.hidden = false;
          nameInput.focus();
          return;
        }
        state.customFolders = saveCustomFolders(res.folders);
        state.slotFolders[slot.id] = res.created.key;
        const saved = saveSlotFolders(state.slotFolders, state.activeAccountId);
        state.slotFolders = saved;
        if (state.accountSlotFolders) {
          state.accountSlotFolders[state.activeAccountId] = saved;
        }
        isCreateFormOpen = false;
        syncBookmarkUI();
        closeMenu();
      });

      menuPanel.appendChild(createForm);
    }
  }

  syncBookmarkUI();

  triggerBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    isMenuOpen = !isMenuOpen;
    if (!isMenuOpen) {
      isCreateFormOpen = false;
    }
    menuPanel.hidden = !isMenuOpen;
    dropdownWrap.classList.toggle('is-open', isMenuOpen);
    triggerBtn.setAttribute('aria-expanded', isMenuOpen ? 'true' : 'false');
    if (isMenuOpen) {
      syncBookmarkUI();
    }
  });

  if (typeof document !== 'undefined') {
    const handleOutsideClick = (event) => {
      if (!dropdownWrap.isConnected) {
        document.removeEventListener('click', handleOutsideClick);
        return;
      }
      if (isMenuOpen && !dropdownWrap.contains(event.target)) {
        closeMenu();
      }
    };
    const handleEsc = (event) => {
      if (!dropdownWrap.isConnected) {
        document.removeEventListener('keydown', handleEsc);
        return;
      }
      if (isMenuOpen && event.key === 'Escape') {
        closeMenu();
        triggerBtn.focus();
      }
    };
    document.addEventListener('click', handleOutsideClick);
    document.addEventListener('keydown', handleEsc);
  }

  dropdownWrap.appendChild(triggerWrap);
  dropdownWrap.appendChild(menuPanel);
  folderGroup.appendChild(dropdownWrap);
  return folderGroup;
}
