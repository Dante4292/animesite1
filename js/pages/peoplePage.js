import { getDisplayNickname, t } from '../i18n/index.js';
import { PRIMARY_ACCOUNT_ID } from '../people/accountsStore.js';
import { appendChatThreadHeader } from '../people/peopleChatHeader.js';
import { createChatsSidebar } from '../people/peopleChatSidebar.js';
import { createGroupMembersModal } from '../people/peopleMembersModal.js';
import { appendMessagesAndComposer } from '../people/peopleMessagesView.js';
import {
  getAccountRelations,
  getChatAllMemberIds,
  getChatsForAccount,
  getDirectChatPeerId,
  isEitherBlocked,
  isUserFriend,
  openOrCreateDirectChat,
  savePeopleState,
} from '../people/peopleStore.js';
import {
  createBlockedTabPanel,
  createFriendsTabPanel,
  createRequestsTabPanel,
  createSearchTabPanel,
} from '../people/peopleTabsView.js';
import { createUserCard, resolveDisplayUser } from '../people/peopleUserCards.js';
import { el } from '../utils/dom.js';

export function renderPeopleView({
  slots = [],
  state,
  onRerender,
  onOpenUserProfile,
}) {
  const container = el('div', 'people-page-view');
  container.id = 'people-page';

  const people = state.peopleState;
  const activeTab = state.peopleTab || 'search';
  const activeAccountId = state.activeAccountId || PRIMARY_ACCOUNT_ID;
  const myRelations = getAccountRelations(people, activeAccountId);
  const selfUser = resolveDisplayUser(state, activeAccountId, slots);
  const myNickname = selfUser?.nickname || getDisplayNickname(state.profile);
  const myAvatarUrl = selfUser?.avatarUrl || state.profile.avatarUrl || '';
  const myColor = selfUser?.color || '#8B5CF6';
  const visibleChats = getChatsForAccount(people, activeAccountId);

  function commitPeople(nextPeopleState) {
    state.peopleState = savePeopleState(nextPeopleState);
    onRerender();
  }

  function handleOpenProfile(userId) {
    state.peopleChatMembersOpen = false;
    state.peopleGroupAddMemberOpen = false;
    if (typeof onOpenUserProfile === 'function') {
      onOpenUserProfile(userId);
    }
  }

  function closeAllPopups() {
    container
      .querySelectorAll('[data-people-popup-menu]:not([hidden])')
      .forEach((menu) => {
        menu.hidden = true;
      });
    container
      .querySelectorAll('[aria-haspopup="menu"][aria-expanded="true"]')
      .forEach((btn) => {
        btn.setAttribute('aria-expanded', 'false');
      });
  }

  if (typeof document !== 'undefined') {
    const onDocumentClick = (event) => {
      if (!container.isConnected) {
        document.removeEventListener('click', onDocumentClick);
        return;
      }
      const target = event.target;
      if (
        target instanceof Element &&
        target.closest('[data-people-popup-menu], [aria-haspopup="menu"]')
      ) {
        return;
      }
      closeAllPopups();
    };

    const onDocumentKeydown = (event) => {
      if (!container.isConnected) {
        document.removeEventListener('keydown', onDocumentKeydown);
        return;
      }
      if (event.key !== 'Escape') return;
      const openMenus = container.querySelectorAll(
        '[data-people-popup-menu]:not([hidden])'
      );
      if (openMenus.length > 0) {
        event.preventDefault();
        const activeTrigger = container.querySelector(
          '[aria-haspopup="menu"][aria-expanded="true"]'
        );
        closeAllPopups();
        if (activeTrigger instanceof HTMLElement) {
          activeTrigger.focus();
        }
        return;
      }
      if (state.peopleChatMembersOpen) {
        event.preventDefault();
        state.peopleChatMembersOpen = false;
        state.peopleGroupAddMemberOpen = false;
        onRerender();
      }
    };

    document.addEventListener('click', onDocumentClick);
    document.addEventListener('keydown', onDocumentKeydown);
  }

  const tabsBar = el('div', 'people-tabs-bar');
  tabsBar.setAttribute('role', 'tablist');
  tabsBar.id = 'people-tabs-bar';

  const tabDefs = [
    { key: 'search', label: t('people.tabSearch'), count: null },
    { key: 'friends', label: t('people.tabFriends'), count: myRelations.friendIds.length },
    {
      key: 'requests',
      label: t('people.tabRequests'),
      count: myRelations.incomingRequestIds.length,
      highlight: myRelations.incomingRequestIds.length > 0,
    },
    { key: 'chats', label: t('people.tabChats'), count: visibleChats.length },
    { key: 'blocked', label: t('people.tabBlocked'), count: myRelations.blockedIds.length },
  ];

  tabDefs.forEach((tab) => {
    const btn = el(
      'button',
      activeTab === tab.key ? 'people-tab-btn is-active' : 'people-tab-btn'
    );
    btn.type = 'button';
    btn.id = `people-tab-${tab.key}`;
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', activeTab === tab.key ? 'true' : 'false');
    btn.appendChild(el('span', '', tab.label));
    if (tab.count !== null) {
      btn.appendChild(
        el(
          'span',
          tab.highlight
            ? 'people-tab-count is-alert tabular-nums'
            : 'people-tab-count tabular-nums',
          String(tab.count)
        )
      );
    }
    btn.addEventListener('click', () => {
      state.peopleTab = tab.key;
      state.peopleGroupCreateOpen = false;
      state.peopleChatMembersOpen = false;
      state.peopleGroupRenameOpen = false;
      state.peopleGroupAddMemberOpen = false;
      state.peopleReplyTo = null;
      onRerender();
    });
    tabsBar.appendChild(btn);
  });
  container.appendChild(tabsBar);

  function openDirectChatWith(userId) {
    const res = openOrCreateDirectChat(
      state.peopleState,
      userId,
      Date.now(),
      activeAccountId
    );
    if (res.error || !res.chat) return;
    state.peopleState = savePeopleState(res.state);
    state.peopleActiveChatId = res.chat.id;
    state.peopleTab = 'chats';
    state.peopleGroupCreateOpen = false;
    state.peopleChatMembersOpen = false;
    state.peopleGroupRenameOpen = false;
    state.peopleGroupAddMemberOpen = false;
    state.peopleReplyTo = null;
    onRerender();
  }

  function renderCard(user, mode = 'search') {
    return createUserCard({
      user,
      mode,
      state,
      slots,
      people,
      activeAccountId,
      onOpenProfile: handleOpenProfile,
      onOpenDirectChat: openDirectChatWith,
      onCommitPeople: commitPeople,
    });
  }

  if (activeTab === 'search') {
    container.appendChild(
      createSearchTabPanel({
        state,
        slots,
        people,
        activeAccountId,
        myRelations,
        renderCard,
      })
    );
  }

  if (activeTab === 'friends') {
    container.appendChild(
      createFriendsTabPanel({
        state,
        slots,
        activeAccountId,
        myRelations,
        renderCard,
      })
    );
  }

  if (activeTab === 'requests') {
    container.appendChild(
      createRequestsTabPanel({
        state,
        slots,
        activeAccountId,
        myRelations,
        renderCard,
      })
    );
  }

  if (activeTab === 'chats') {
    const chatShell = el('section', 'people-chats-shell');
    chatShell.id = 'people-chats-shell';

    const sidebar = createChatsSidebar({
      state,
      slots,
      people,
      activeAccountId,
      chats: visibleChats,
      closeAllPopups,
      onRerender,
    });
    chatShell.appendChild(sidebar);

    const activeChat =
      visibleChats.find((c) => c.id === state.peopleActiveChatId) ||
      visibleChats[0] ||
      null;
    if (activeChat && state.peopleActiveChatId !== activeChat.id) {
      state.peopleActiveChatId = activeChat.id;
    }

    const threadPane = el('div', 'people-chat-thread');
    threadPane.id = 'people-chat-thread';

    if (!activeChat) {
      const emptyWrap = el('div', 'people-chat-empty-pane');
      threadPane.appendChild(emptyWrap);
    } else {
      const isDirect = activeChat.type === 'direct';
      const isGroup = activeChat.type === 'group';
      const isGroupAdmin = isGroup && activeChat.adminId === activeAccountId;
      const isSelfGroupBanned =
        isGroup &&
        Array.isArray(activeChat.bannedIds) &&
        activeChat.bannedIds.includes(activeAccountId);
      const directPeerId = isDirect
        ? getDirectChatPeerId(activeChat, activeAccountId)
        : '';
      const directPeer = directPeerId
        ? resolveDisplayUser(state, directPeerId, slots)
        : null;
      const peerBlocked = Boolean(
        directPeer && isEitherBlocked(people, activeAccountId, directPeer.id)
      );
      const peerNotFriend = Boolean(
        isDirect &&
          directPeer &&
          !peerBlocked &&
          !isUserFriend(people, directPeer.id, activeAccountId)
      );
      const allMemberIds = getChatAllMemberIds(activeChat);

      appendChatThreadHeader({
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
        onOpenProfile: handleOpenProfile,
        onCommitPeople: commitPeople,
        onRerender,
      });

      if (isGroup && state.peopleChatMembersOpen) {
        container.appendChild(
          createGroupMembersModal({
            activeChat,
            allMemberIds,
            isGroup,
            isGroupAdmin,
            activeAccountId,
            state,
            slots,
            onOpenProfile: handleOpenProfile,
            onCommitPeople: commitPeople,
            onRerender,
            closeAllPopups,
          })
        );
      }

      appendMessagesAndComposer({
        threadPane,
        sidebarEl: sidebar,
        activeChat,
        isGroup,
        peerBlocked,
        peerNotFriend,
        isSelfGroupBanned,
        activeAccountId,
        myNickname,
        myColor,
        myAvatarUrl,
        state,
        slots,
        onOpenProfile: handleOpenProfile,
        onRerender,
      });
    }

    chatShell.appendChild(threadPane);
    container.appendChild(chatShell);
  }

  if (activeTab === 'blocked') {
    container.appendChild(
      createBlockedTabPanel({
        state,
        slots,
        myRelations,
        renderCard,
      })
    );
  }

  return container;
}
