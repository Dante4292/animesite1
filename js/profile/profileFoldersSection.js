import { t, translateFolderLabel } from '../i18n/index.js';
import { saveSlotFolders } from '../storage.js';
import { el } from '../utils/dom.js';
import { attachInertialHorizontalScroll } from '../utils/inertialScroll.js';
import {
  CUSTOM_FOLDER_COLOR_PRESETS,
  DEFAULT_CUSTOM_FOLDER_COLOR,
  MAX_CUSTOM_FOLDER_NAME,
  addCustomFolder,
  removeCustomFolder,
  saveCustomFolders,
} from './customFolders.js';
import {
  isFolderHidden,
  loadPrivacyState,
  removeHiddenFolderKey,
  savePrivacyState,
} from './privacyStorage.js';
import { createChevronSvg, createHiddenLockSvg } from './profileIcons.js';

export function createProfileFoldersSection({
  slots,
  state,
  allFolders,
  privacyState,
  createCard,
  onRerender,
}) {
  const isListsCollapsed = Boolean(state.profileListsCollapsed);
  const listsSection = el(
    'section',
    isListsCollapsed
      ? 'profile-lists-section is-collapsed'
      : 'profile-lists-section'
  );
  listsSection.id = 'profile-lists-section';

  const listsHeader = el('div', 'profile-lists-header');
  listsHeader.id = 'profile-lists-header';

  const tabsBar = el('div', 'profile-tabs-bar');
  tabsBar.id = 'profile-tabs-bar';
  tabsBar.setAttribute('role', 'tablist');
  tabsBar.setAttribute('aria-label', t('profile.foldersAria'));

  attachInertialHorizontalScroll(tabsBar, {
    wheelMultiplier: 0.25,
    friction: 0.91,
    maxVelocity: 80,
  });

  let activeTabNode = null;

  allFolders.forEach((folder) => {
    const displayLabel = translateFolderLabel(folder);
    const isActive = state.activeProfileTab === folder.key;
    const isHiddenFromGuests =
      Boolean(privacyState?.hideAllBookmarks) ||
      isFolderHidden(privacyState, folder.key);

    const tabBtn = el(
      'button',
      folder.isCustom ? 'profile-tab-btn profile-tab-btn--custom' : 'profile-tab-btn'
    );
    tabBtn.type = 'button';
    tabBtn.setAttribute('role', 'tab');
    tabBtn.setAttribute('aria-selected', isActive ? 'true' : 'false');
    if (isActive) tabBtn.classList.add('is-active');
    if (folder.color) {
      tabBtn.style.setProperty('--folder-color', folder.color);
    }

    if (isHiddenFromGuests) {
      tabBtn.title = t('profile.folderHiddenTitle');
      tabBtn.appendChild(createHiddenLockSvg());
    }
    tabBtn.appendChild(el('span', '', displayLabel));

    tabBtn.addEventListener('click', () => {
      state.activeProfileTab = folder.key;
      state.profileListsCollapsed = false;
      onRerender();
    });

    if (folder.isCustom) {
      const tabWrap = el(
        'div',
        isActive ? 'profile-tab-group is-active' : 'profile-tab-group'
      );
      tabWrap.dataset.folderKey = folder.key;
      tabWrap.style.setProperty('--folder-color', folder.color || DEFAULT_CUSTOM_FOLDER_COLOR);
      if (isActive) activeTabNode = tabWrap;

      const delBtn = el('button', 'profile-tab-delete-btn', '×');
      delBtn.type = 'button';
      const delTitle = t('profile.deleteFolderTitle', { label: displayLabel });
      delBtn.title = delTitle;
      delBtn.setAttribute('aria-label', delTitle);
      delBtn.addEventListener('click', (event) => {
        event.stopPropagation();
        state.customFolders = saveCustomFolders(
          removeCustomFolder(state.customFolders, folder.key)
        );
        savePrivacyState(
          removeHiddenFolderKey(
            loadPrivacyState(state.activeAccountId),
            folder.key
          ),
          state.activeAccountId
        );
        Object.keys(state.slotFolders || {}).forEach((slotId) => {
          if (state.slotFolders[slotId] === folder.key) {
            delete state.slotFolders[slotId];
          }
        });
        const saved = saveSlotFolders(state.slotFolders, state.activeAccountId);
        state.slotFolders = saved;
        if (state.accountSlotFolders) {
          state.accountSlotFolders[state.activeAccountId] = saved;
        }
        if (state.activeProfileTab === folder.key) {
          state.activeProfileTab = 'watching';
        }
        onRerender();
      });

      tabWrap.appendChild(tabBtn);
      tabWrap.appendChild(delBtn);
      tabsBar.appendChild(tabWrap);
    } else {
      if (isActive) activeTabNode = tabBtn;
      tabsBar.appendChild(tabBtn);
    }
  });

  if (state.scrollToActiveFolderTab && activeTabNode) {
    state.scrollToActiveFolderTab = false;
    requestAnimationFrame(() => {
      activeTabNode?.scrollIntoView({
        behavior: 'smooth',
        inline: 'nearest',
        block: 'nearest',
      });
    });
  }

  const listsActions = el('div', 'profile-lists-actions');

  const addFolderBtn = el(
    'button',
    'btn btn-secondary btn-sm profile-add-folder-btn',
    t('profile.addFolder')
  );
  addFolderBtn.type = 'button';
  addFolderBtn.id = 'profile-add-folder-btn';
  addFolderBtn.setAttribute(
    'aria-expanded',
    state.folderCreateOpen ? 'true' : 'false'
  );
  addFolderBtn.setAttribute('aria-controls', 'profile-folder-create-form');

  const collapseListsBtn = el(
    'button',
    'btn btn-secondary btn-sm profile-collapse-btn'
  );
  collapseListsBtn.type = 'button';
  collapseListsBtn.id = 'profile-lists-collapse-btn';
  collapseListsBtn.setAttribute(
    'aria-expanded',
    isListsCollapsed ? 'false' : 'true'
  );
  collapseListsBtn.setAttribute('aria-controls', 'profile-lists-body');
  if (isListsCollapsed) collapseListsBtn.classList.add('is-collapsed');

  const collapseLabel = el(
    'span',
    '',
    isListsCollapsed ? t('profile.expand') : t('profile.collapse')
  );
  collapseListsBtn.appendChild(collapseLabel);
  collapseListsBtn.appendChild(createChevronSvg('profile-collapse-chevron'));

  listsActions.appendChild(addFolderBtn);
  listsActions.appendChild(collapseListsBtn);

  listsHeader.appendChild(tabsBar);
  listsHeader.appendChild(listsActions);
  listsSection.appendChild(listsHeader);

  const createForm = el('form', 'profile-folder-create-form');
  createForm.id = 'profile-folder-create-form';
  createForm.hidden = !state.folderCreateOpen;

  const createInput = el('input', 'input profile-folder-create-input');
  createInput.type = 'text';
  createInput.id = 'profile-folder-name-input';
  createInput.maxLength = MAX_CUSTOM_FOLDER_NAME;
  createInput.placeholder = t('profile.newFolderPlaceholder');
  createInput.setAttribute('aria-label', t('profile.newFolderAria'));

  const colorPickerWrap = el('div', 'profile-folder-color-picker');
  const colorLabel = el('label', 'profile-folder-color-trigger');
  colorLabel.title = t('profile.folderColorAria');
  const colorInput = el('input', 'profile-folder-color-input');
  colorInput.id = 'profile-folder-color-input';
  colorInput.type = 'color';
  colorInput.value = DEFAULT_CUSTOM_FOLDER_COLOR;
  colorInput.setAttribute('aria-label', t('profile.folderColorAria'));
  const colorHexSpan = el(
    'span',
    'profile-folder-color-hex tabular-nums',
    DEFAULT_CUSTOM_FOLDER_COLOR
  );
  colorHexSpan.id = 'profile-folder-color-hex';

  colorLabel.appendChild(el('span', 'profile-folder-color-text', t('profile.folderColorLabel')));
  colorLabel.appendChild(colorInput);
  colorLabel.appendChild(colorHexSpan);

  const presetsWrap = el('div', 'profile-folder-color-presets');
  CUSTOM_FOLDER_COLOR_PRESETS.forEach((hex) => {
    const swatchBtn = el('button', 'profile-folder-color-swatch');
    swatchBtn.type = 'button';
    swatchBtn.style.backgroundColor = hex;
    swatchBtn.title = hex;
    swatchBtn.setAttribute('aria-label', `${t('profile.folderColorLabel')} ${hex}`);
    swatchBtn.addEventListener('click', () => {
      colorInput.value = hex;
      colorHexSpan.textContent = hex;
    });
    presetsWrap.appendChild(swatchBtn);
  });

  colorInput.addEventListener('input', () => {
    colorHexSpan.textContent = colorInput.value.toUpperCase();
  });

  colorPickerWrap.appendChild(colorLabel);
  colorPickerWrap.appendChild(presetsWrap);

  const createActions = el('div', 'profile-folder-create-actions');
  const createSubmitBtn = el('button', 'btn btn-primary btn-sm', t('profile.create'));
  createSubmitBtn.type = 'submit';
  createSubmitBtn.id = 'profile-folder-submit-btn';

  const createCancelBtn = el('button', 'btn btn-secondary btn-sm', t('profile.cancel'));
  createCancelBtn.type = 'button';

  createActions.appendChild(createSubmitBtn);
  createActions.appendChild(createCancelBtn);

  const createError = el('span', 'profile-folder-create-error', '');
  createError.id = 'profile-folder-create-error';
  createError.hidden = true;

  createForm.appendChild(createInput);
  createForm.appendChild(colorPickerWrap);
  createForm.appendChild(createActions);
  createForm.appendChild(createError);

  addFolderBtn.addEventListener('click', () => {
    state.folderCreateOpen = !state.folderCreateOpen;
    createForm.hidden = !state.folderCreateOpen;
    addFolderBtn.setAttribute(
      'aria-expanded',
      state.folderCreateOpen ? 'true' : 'false'
    );
    createError.hidden = true;
    createError.textContent = '';
    if (state.folderCreateOpen) {
      createInput.focus();
    }
  });

  createCancelBtn.addEventListener('click', () => {
    state.folderCreateOpen = false;
    createForm.hidden = true;
    addFolderBtn.setAttribute('aria-expanded', 'false');
    createInput.value = '';
    createError.hidden = true;
    createError.textContent = '';
  });

  createForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const res = addCustomFolder(
      state.customFolders,
      createInput.value,
      Date.now(),
      colorInput.value
    );
    if (res.error) {
      const translatedErr =
        res.error === 'Введите название закладки.'
          ? t('profile.folderErrEmpty')
          : res.error === 'Закладка с таким названием уже существует.'
            ? t('profile.folderErrDuplicate')
            : res.error;
      createError.textContent = translatedErr;
      createError.hidden = false;
      createInput.focus();
      return;
    }
    state.customFolders = saveCustomFolders(res.folders);
    if (res.created) {
      state.activeProfileTab = res.created.key;
      state.profileListsCollapsed = false;
      state.scrollToActiveFolderTab = true;
    }
    state.folderCreateOpen = false;
    onRerender();
  });

  listsSection.appendChild(createForm);

  const listsBody = el('div', 'profile-lists-body');
  listsBody.id = 'profile-lists-body';
  listsBody.hidden = isListsCollapsed;

  const folderSlots = slots.filter(
    (slot) => state.slotFolders[slot.id] === state.activeProfileTab
  );

  if (folderSlots.length === 0) {
    listsBody.appendChild(el('div', 'empty-state-box', t('profile.folderEmpty')));
  } else {
    const folderGrid = el('div', 'profile-folder-grid');
    folderSlots.forEach((slot) => {
      folderGrid.appendChild(createCard(slot));
    });
    listsBody.appendChild(folderGrid);
  }

  collapseListsBtn.addEventListener('click', () => {
    state.profileListsCollapsed = !state.profileListsCollapsed;
    const collapsed = Boolean(state.profileListsCollapsed);
    listsBody.hidden = collapsed;
    listsSection.classList.toggle('is-collapsed', collapsed);
    collapseListsBtn.classList.toggle('is-collapsed', collapsed);
    collapseListsBtn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
    collapseLabel.textContent = collapsed ? t('profile.expand') : t('profile.collapse');
  });

  listsSection.appendChild(listsBody);
  return listsSection;
}
