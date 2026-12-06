import { openAvatarCropModal } from '../components/avatarCropModal.js';
import { t } from '../i18n/index.js';
import { el } from '../utils/dom.js';
import {
  blockUser,
  deleteDirectChat,
  deleteGroupChat,
  getChatsForAccount,
  isUserBlocked,
  leaveGroupChat,
  renameGroupChat,
  savePeopleState,
  unblockUser,
  updateGroupChatAvatar,
} from './peopleStore.js';
import {
  createAvatarBadge,
  createDotsMenuSvg,
  createMiniCameraSvg,
  createUsersIconSvg,
} from './peopleUiHelpers.js';
import { createProfileNickBtn } from './peopleUserCards.js';

export function appendChatThreadHeader({
  threadPane,
  activeChat,
  isDirect,
  isGroup,
  isGroupAdmin,
  isSelfGroupBanned,
  directPeer,
  peerBlocked,
  allMemberIds,
  people,
  activeAccountId,
  state,
  closeAllPopups,
  onOpenProfile,
  onCommitPeople,
  onRerender,
}) {
  const threadHead = el('div', 'people-chat-thread-head');
  const headLeft = el('div', 'people-chat-head-left');

  let avatarErrorEl = null;
  if (isGroup) {
    const avatarInput = el('input', 'visually-hidden');
    avatarInput.id = 'people-group-avatar-input';
    avatarInput.type = 'file';
    avatarInput.accept = 'image/png,image/jpeg,image/webp,image/gif,image/*';

    const avatarBtn = el('button', 'people-group-avatar-btn');
    avatarBtn.type = 'button';
    avatarBtn.id = 'people-group-avatar-btn';
    avatarBtn.title = t('people.groupAvatarTitle');
    avatarBtn.setAttribute('aria-label', t('people.groupAvatarTitle'));
    avatarBtn.appendChild(
      createAvatarBadge(activeChat.title, '#8B5CF6', '', activeChat.avatarUrl)
    );
    const camOverlay = el('span', 'people-group-avatar-overlay');
    camOverlay.appendChild(createMiniCameraSvg());
    avatarBtn.appendChild(camOverlay);

    avatarBtn.addEventListener('click', () => {
      avatarInput.click();
    });

    avatarInput.addEventListener('change', async () => {
      const file = avatarInput.files?.[0];
      avatarInput.value = '';
      if (!file) return;
      const isValidImageFile =
        /^image\/(png|jpeg|jpg|webp|gif|avif)$/i.test(file.type || '') ||
        /\.(gif|png|jpe?g|webp|avif)$/i.test(file.name || '');
      if (!isValidImageFile) {
        if (avatarErrorEl) {
          avatarErrorEl.textContent = t('people.groupAvatarError');
          avatarErrorEl.hidden = false;
        }
        return;
      }
      try {
        const croppedUrl = await openAvatarCropModal(file);
        if (!croppedUrl) return;
        const res = updateGroupChatAvatar(
          state.peopleState,
          activeChat.id,
          croppedUrl
        );
        if (!res.error) {
          state.peopleState = savePeopleState(res.state);
          onRerender();
        }
      } catch {
        if (avatarErrorEl) {
          avatarErrorEl.textContent = t('people.groupAvatarError');
          avatarErrorEl.hidden = false;
        }
      }
    });

    headLeft.appendChild(avatarInput);
    headLeft.appendChild(avatarBtn);
  } else if (directPeer) {
    headLeft.appendChild(
      createAvatarBadge(
        directPeer.nickname,
        directPeer.color,
        directPeer.status,
        directPeer.avatarUrl || ''
      )
    );
  }

  const headInfo = el('div', 'people-chat-thread-info');
  if (isGroup && isGroupAdmin && state.peopleGroupRenameOpen) {
    const renameForm = el('form', 'people-group-rename-form');
    renameForm.id = 'people-group-rename-form';
    renameForm.noValidate = true;

    const renameInput = el('input', 'input people-group-rename-input');
    renameInput.id = 'people-group-rename-input';
    renameInput.type = 'text';
    renameInput.maxLength = 48;
    renameInput.value = activeChat.title;
    renameInput.placeholder = t('people.groupRenamePlaceholder');
    renameInput.setAttribute('aria-label', t('people.groupRenamePlaceholder'));

    const saveBtn = el('button', 'btn btn-primary btn-sm', t('people.groupRenameSave'));
    saveBtn.type = 'submit';
    saveBtn.id = 'people-group-rename-save';

    const cancelBtn = el('button', 'btn btn-secondary btn-sm', t('profile.cancel'));
    cancelBtn.type = 'button';
    cancelBtn.id = 'people-group-rename-cancel';
    cancelBtn.addEventListener('click', () => {
      state.peopleGroupRenameOpen = false;
      onRerender();
    });

    renameForm.appendChild(renameInput);
    renameForm.appendChild(saveBtn);
    renameForm.appendChild(cancelBtn);

    const renameErr = el('span', 'people-group-rename-error', '');
    renameErr.id = 'people-group-rename-error';
    renameErr.hidden = true;
    renameForm.appendChild(renameErr);

    renameForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const res = renameGroupChat(
        state.peopleState,
        activeChat.id,
        renameInput.value,
        activeAccountId
      );
      if (res.error) {
        renameErr.textContent = t('people.groupErrTitle');
        renameErr.hidden = false;
        renameInput.focus();
        return;
      }
      state.peopleState = savePeopleState(res.state);
      state.peopleGroupRenameOpen = false;
      onRerender();
    });

    headInfo.appendChild(renameForm);
    queueMicrotask(() => {
      if (renameInput.isConnected) {
        renameInput.focus();
        renameInput.select();
      }
    });
  } else if (isDirect && directPeer) {
    const titleHeading = el('h2', 'people-chat-thread-title');
    titleHeading.appendChild(
      createProfileNickBtn(
        directPeer.id,
        directPeer.nickname,
        'people-chat-thread-title-link',
        onOpenProfile
      )
    );
    headInfo.appendChild(titleHeading);
  } else {
    headInfo.appendChild(el('h2', 'people-chat-thread-title', activeChat.title));
  }

  if (isGroup) {
    headInfo.appendChild(
      el(
        'span',
        'people-chat-thread-sub',
        t('people.groupMembersCount', { count: allMemberIds.length })
      )
    );
  } else if (directPeer) {
    headInfo.appendChild(
      el(
        'span',
        'people-chat-thread-sub',
        peerBlocked ? t('people.blockedNoticeShort') : directPeer.handle
      )
    );
  }
  headLeft.appendChild(headInfo);
  threadHead.appendChild(headLeft);

  const headActions = el('div', 'people-chat-head-actions');
  if (isGroup) {
    const membersBtn = el(
      'button',
      state.peopleChatMembersOpen
        ? 'btn btn-secondary btn-sm people-chat-members-btn is-active'
        : 'btn btn-secondary btn-sm people-chat-members-btn'
    );
    membersBtn.type = 'button';
    membersBtn.id = 'people-chat-members-btn';
    membersBtn.setAttribute(
      'aria-expanded',
      state.peopleChatMembersOpen ? 'true' : 'false'
    );
    membersBtn.appendChild(createUsersIconSvg());
    membersBtn.appendChild(el('span', '', t('people.membersBtn')));
    membersBtn.appendChild(
      el('span', 'people-members-count-pill tabular-nums', String(allMemberIds.length))
    );
    membersBtn.addEventListener('click', () => {
      closeAllPopups();
      state.peopleChatMembersOpen = !state.peopleChatMembersOpen;
      onRerender();
    });
    headActions.appendChild(membersBtn);
  }

  if (isDirect && directPeer) {
    const isPeerBlockedByMe = isUserBlocked(people, directPeer.id, activeAccountId);
    const dmMenuWrap = el('div', 'people-group-menu-wrap');
    const dmMenuBtn = el('button', 'people-group-menu-btn');
    dmMenuBtn.type = 'button';
    dmMenuBtn.id = 'people-dm-menu-btn';
    dmMenuBtn.setAttribute('aria-label', t('people.dmMenuAria'));
    dmMenuBtn.setAttribute('aria-haspopup', 'menu');
    dmMenuBtn.setAttribute('aria-expanded', 'false');
    dmMenuBtn.appendChild(createDotsMenuSvg());

    const dmMenuPanel = el('div', 'people-group-menu');
    dmMenuPanel.id = 'people-dm-menu';
    dmMenuPanel.dataset.peoplePopupMenu = 'dm-head';
    dmMenuPanel.setAttribute('role', 'menu');
    dmMenuPanel.hidden = true;

    const profileItem = el(
      'button',
      'people-group-menu-item',
      t('people.openProfileAction')
    );
    profileItem.type = 'button';
    profileItem.id = 'people-dm-action-profile';
    profileItem.setAttribute('role', 'menuitem');
    profileItem.addEventListener('click', () => {
      closeAllPopups();
      onOpenProfile(directPeer.id);
    });
    dmMenuPanel.appendChild(profileItem);

    const deleteChatItem = el(
      'button',
      'people-group-menu-item is-danger',
      t('people.deleteDirectChat')
    );
    deleteChatItem.type = 'button';
    deleteChatItem.id = 'people-dm-action-delete';
    deleteChatItem.setAttribute('role', 'menuitem');
    deleteChatItem.addEventListener('click', () => {
      closeAllPopups();
      const res = deleteDirectChat(
        state.peopleState,
        activeChat.id,
        activeAccountId
      );
      if (!res.error) {
        state.peopleActiveChatId = '';
        state.peopleReplyTo = null;
        onCommitPeople(res.state);
      }
    });
    dmMenuPanel.appendChild(deleteChatItem);

    if (isPeerBlockedByMe) {
      const unblockItem = el('button', 'people-group-menu-item', t('people.unblock'));
      unblockItem.type = 'button';
      unblockItem.id = 'people-dm-action-unblock';
      unblockItem.setAttribute('role', 'menuitem');
      unblockItem.addEventListener('click', () => {
        closeAllPopups();
        onCommitPeople(unblockUser(state.peopleState, directPeer.id, activeAccountId));
      });
      dmMenuPanel.appendChild(unblockItem);
    } else {
      const blockItem = el(
        'button',
        'people-group-menu-item is-danger',
        t('people.block')
      );
      blockItem.type = 'button';
      blockItem.id = 'people-dm-action-block';
      blockItem.setAttribute('role', 'menuitem');
      blockItem.addEventListener('click', () => {
        closeAllPopups();
        onCommitPeople(blockUser(state.peopleState, directPeer.id, activeAccountId));
      });
      dmMenuPanel.appendChild(blockItem);
    }

    dmMenuBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      const nextOpen = dmMenuPanel.hidden;
      closeAllPopups();
      if (nextOpen) {
        dmMenuPanel.hidden = false;
        dmMenuBtn.setAttribute('aria-expanded', 'true');
      }
    });

    dmMenuWrap.appendChild(dmMenuBtn);
    dmMenuWrap.appendChild(dmMenuPanel);
    headActions.appendChild(dmMenuWrap);
  }

  if (isGroup && !isSelfGroupBanned) {
    const menuWrap = el('div', 'people-group-menu-wrap');
    const menuBtn = el('button', 'people-group-menu-btn');
    menuBtn.type = 'button';
    menuBtn.id = 'people-group-menu-btn';
    menuBtn.setAttribute('aria-label', t('people.groupMenuAria'));
    menuBtn.setAttribute('aria-haspopup', 'menu');
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.appendChild(createDotsMenuSvg());

    const menuPanel = el('div', 'people-group-menu');
    menuPanel.id = 'people-group-menu';
    menuPanel.dataset.peoplePopupMenu = 'group-head';
    menuPanel.setAttribute('role', 'menu');
    menuPanel.hidden = true;

    if (isGroupAdmin) {
      const addMemberItem = el(
        'button',
        'people-group-menu-item',
        t('people.groupAddMemberMenu')
      );
      addMemberItem.type = 'button';
      addMemberItem.id = 'people-group-action-add-member';
      addMemberItem.setAttribute('role', 'menuitem');
      addMemberItem.addEventListener('click', () => {
        closeAllPopups();
        state.peopleChatMembersOpen = true;
        state.peopleGroupAddMemberOpen = true;
        onRerender();
      });
      menuPanel.appendChild(addMemberItem);

      const renameItem = el(
        'button',
        'people-group-menu-item',
        t('people.groupRename')
      );
      renameItem.type = 'button';
      renameItem.id = 'people-group-action-rename';
      renameItem.setAttribute('role', 'menuitem');
      renameItem.addEventListener('click', () => {
        closeAllPopups();
        state.peopleGroupRenameOpen = true;
        onRerender();
      });
      menuPanel.appendChild(renameItem);
    }

    const leaveItem = el('button', 'people-group-menu-item', t('people.groupLeave'));
    leaveItem.type = 'button';
    leaveItem.id = 'people-group-action-leave';
    leaveItem.setAttribute('role', 'menuitem');
    leaveItem.addEventListener('click', () => {
      closeAllPopups();
      const res = leaveGroupChat(state.peopleState, activeChat.id, activeAccountId);
      if (!res.error) {
        state.peopleState = savePeopleState(res.state);
        const nextVisible = getChatsForAccount(state.peopleState, activeAccountId);
        state.peopleActiveChatId = nextVisible[0]?.id || '';
        state.peopleChatMembersOpen = false;
        state.peopleGroupRenameOpen = false;
        state.peopleReplyTo = null;
        onRerender();
      }
    });
    menuPanel.appendChild(leaveItem);

    if (isGroupAdmin) {
      const deleteItem = el(
        'button',
        'people-group-menu-item is-danger',
        t('people.groupDelete')
      );
      deleteItem.type = 'button';
      deleteItem.id = 'people-group-action-delete';
      deleteItem.setAttribute('role', 'menuitem');
      deleteItem.addEventListener('click', () => {
        closeAllPopups();
        const res = deleteGroupChat(state.peopleState, activeChat.id, activeAccountId);
        if (!res.error) {
          state.peopleState = savePeopleState(res.state);
          const nextVisible = getChatsForAccount(state.peopleState, activeAccountId);
          state.peopleActiveChatId = nextVisible[0]?.id || '';
          state.peopleChatMembersOpen = false;
          state.peopleGroupRenameOpen = false;
          state.peopleReplyTo = null;
          onRerender();
        }
      });
      menuPanel.appendChild(deleteItem);
    }

    menuBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      const nextOpen = menuPanel.hidden;
      closeAllPopups();
      if (nextOpen) {
        menuPanel.hidden = false;
        menuBtn.setAttribute('aria-expanded', 'true');
      }
    });

    menuWrap.appendChild(menuBtn);
    menuWrap.appendChild(menuPanel);
    headActions.appendChild(menuWrap);
  }

  threadHead.appendChild(headActions);
  threadPane.appendChild(threadHead);

  if (isGroup) {
    avatarErrorEl = el('div', 'people-group-avatar-error', '');
    avatarErrorEl.hidden = true;
    threadPane.appendChild(avatarErrorEl);
  }
}
