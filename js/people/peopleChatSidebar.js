import { t } from '../i18n/index.js';
import { el } from '../utils/dom.js';
import {
  createGroupChat,
  getDirectChatPeerId,
  isEitherBlocked,
  savePeopleState,
} from './peopleStore.js';
import { createAvatarBadge } from './peopleUiHelpers.js';
import { getAllDirectoryUsers, resolveDisplayUser } from './peopleUserCards.js';

export function createChatsSidebar({
  state,
  slots,
  people,
  activeAccountId,
  chats,
  closeAllPopups,
  onRerender,
}) {
  const sidebar = el('aside', 'people-chats-sidebar');
  const sidebarHeader = el('div', 'people-chats-sidebar-head');
  sidebarHeader.appendChild(
    el('span', 'people-chats-sidebar-title', t('people.chatsHeading'))
  );

  const createGroupBtn = el(
    'button',
    'btn btn-secondary btn-sm',
    t('people.newGroupBtn')
  );
  createGroupBtn.type = 'button';
  createGroupBtn.id = 'people-new-group-btn';
  createGroupBtn.addEventListener('click', () => {
    state.peopleGroupCreateOpen = !state.peopleGroupCreateOpen;
    onRerender();
  });
  sidebarHeader.appendChild(createGroupBtn);
  sidebar.appendChild(sidebarHeader);

  if (state.peopleGroupCreateOpen) {
    const groupForm = el('form', 'people-group-form');
    groupForm.id = 'people-group-form';
    groupForm.noValidate = true;

    const titleInput = el('input', 'input');
    titleInput.id = 'people-group-title-input';
    titleInput.type = 'text';
    titleInput.maxLength = 48;
    titleInput.placeholder = t('people.groupTitlePlaceholder');
    titleInput.setAttribute('aria-label', t('people.groupTitlePlaceholder'));
    groupForm.appendChild(titleInput);

    groupForm.appendChild(
      el('span', 'people-group-members-label', t('people.groupSelectMembers'))
    );

    const memberFilterInput = el('input', 'input people-group-filter-input');
    memberFilterInput.id = 'people-group-members-filter';
    memberFilterInput.type = 'search';
    memberFilterInput.placeholder = t('people.quickFilterMembers');
    memberFilterInput.setAttribute('aria-label', t('people.quickFilterMembers'));
    groupForm.appendChild(memberFilterInput);

    const membersBox = el('div', 'people-group-members-list');
    const eligibleUsers = getAllDirectoryUsers(state, activeAccountId, slots).filter(
      (u) => !isEitherBlocked(people, activeAccountId, u.id)
    );
    const selectedIds = new Set();

    function renderGroupMemberOptions() {
      const q = memberFilterInput.value.trim().toLowerCase();
      membersBox.replaceChildren();
      const filtered = eligibleUsers.filter(
        (u) =>
          !q ||
          u.nickname.toLowerCase().includes(q) ||
          u.handle.toLowerCase().includes(q)
      );
      if (filtered.length === 0) {
        membersBox.appendChild(
          el('p', 'people-empty-text', q ? t('people.searchEmpty') : t('people.usersEmpty'))
        );
        return;
      }
      filtered.forEach((user) => {
        const lbl = el('label', 'people-group-member-option');
        const cb = el('input', 'people-group-member-cb');
        cb.type = 'checkbox';
        cb.value = user.id;
        cb.checked = selectedIds.has(user.id);
        cb.addEventListener('change', () => {
          if (cb.checked) selectedIds.add(user.id);
          else selectedIds.delete(user.id);
        });
        lbl.appendChild(cb);
        lbl.appendChild(el('span', 'people-group-member-opt-name', user.nickname));
        membersBox.appendChild(lbl);
      });
    }

    memberFilterInput.addEventListener('input', renderGroupMemberOptions);
    renderGroupMemberOptions();
    groupForm.appendChild(membersBox);

    const errEl = el('span', 'people-group-error', '');
    errEl.id = 'people-group-error';
    errEl.hidden = true;
    groupForm.appendChild(errEl);

    const formBtns = el('div', 'people-group-form-actions');
    const submitBtn = el('button', 'btn btn-primary btn-sm', t('profile.create'));
    submitBtn.type = 'submit';
    submitBtn.id = 'people-group-submit-btn';
    const cancelBtn = el('button', 'btn btn-secondary btn-sm', t('profile.cancel'));
    cancelBtn.type = 'button';
    cancelBtn.addEventListener('click', () => {
      state.peopleGroupCreateOpen = false;
      onRerender();
    });
    formBtns.appendChild(submitBtn);
    formBtns.appendChild(cancelBtn);
    groupForm.appendChild(formBtns);

    groupForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const res = createGroupChat(state.peopleState, {
        title: titleInput.value,
        participantIds: Array.from(selectedIds),
        adminId: activeAccountId,
        ownerId: activeAccountId,
      });
      if (res.error) {
        errEl.textContent =
          res.error === 'emptyTitle'
            ? t('people.groupErrTitle')
            : t('people.groupErrMembers');
        errEl.hidden = false;
        return;
      }
      state.peopleState = savePeopleState(res.state);
      state.peopleActiveChatId = res.chat.id;
      state.peopleGroupCreateOpen = false;
      onRerender();
    });

    sidebar.appendChild(groupForm);
  }

  const chatsList = el('div', 'people-chats-list');
  chatsList.id = 'people-chats-list';
  chatsList.addEventListener('scroll', closeAllPopups, { passive: true });

  if (chats.length === 0) {
    chatsList.appendChild(el('p', 'people-empty-text', t('people.chatsEmpty')));
  } else {
    chats.forEach((chat) => {
      const isActive = state.peopleActiveChatId === chat.id;
      const peerId =
        chat.type === 'direct' ? getDirectChatPeerId(chat, activeAccountId) : '';
      const peer = peerId ? resolveDisplayUser(state, peerId, slots) : null;
      const displayTitle =
        chat.type === 'group' ? chat.title : peer?.nickname || chat.title;
      const lastMsg = chat.messages[chat.messages.length - 1];

      const itemBtn = el(
        'button',
        isActive ? 'people-chat-item is-active' : 'people-chat-item'
      );
      itemBtn.type = 'button';
      itemBtn.dataset.chatId = chat.id;

      itemBtn.appendChild(
        createAvatarBadge(
          displayTitle,
          chat.type === 'group' ? '#8B5CF6' : peer?.color || '#6366F1',
          peer ? peer.status : '',
          chat.type === 'group' ? chat.avatarUrl : peer?.avatarUrl || ''
        )
      );

      const body = el('span', 'people-chat-item-body');
      const head = el('span', 'people-chat-item-head');
      head.appendChild(el('span', 'people-chat-item-title', displayTitle));
      if (chat.type === 'group') {
        head.appendChild(el('span', 'people-chat-group-tag', t('people.groupTag')));
      }
      body.appendChild(head);
      body.appendChild(
        el(
          'span',
          'people-chat-item-preview',
          lastMsg ? `${lastMsg.senderName}: ${lastMsg.text}` : t('people.noMessagesYet')
        )
      );
      itemBtn.appendChild(body);

      itemBtn.addEventListener('click', () => {
        state.peopleActiveChatId = chat.id;
        state.peopleGroupCreateOpen = false;
        state.peopleChatMembersOpen = false;
        state.peopleGroupRenameOpen = false;
        state.peopleGroupAddMemberOpen = false;
        state.peopleReplyTo = null;
        onRerender();
      });

      chatsList.appendChild(itemBtn);
    });
  }
  sidebar.appendChild(chatsList);
  return sidebar;
}
