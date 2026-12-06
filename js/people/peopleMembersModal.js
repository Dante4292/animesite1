import { t } from '../i18n/index.js';
import {
  addGroupMember,
  banGroupMember,
  blockUser,
  kickGroupMember,
  savePeopleState,
  unbanGroupMember,
} from './peopleStore.js';
import { createAvatarBadge, createDotsMenuSvg } from './peopleUiHelpers.js';
import {
  createProfileNickBtn,
  getAllDirectoryUsers,
  resolveDisplayUser,
} from './peopleUserCards.js';
import { el } from '../utils/dom.js';

export function createGroupMembersModal({
  activeChat,
  allMemberIds,
  isGroup,
  isGroupAdmin,
  activeAccountId,
  state,
  slots,
  onOpenProfile,
  onCommitPeople,
  onRerender,
  closeAllPopups,
}) {
  const totalMembersCount = allMemberIds.length;
  const membersBackdrop = el('div', 'people-members-modal-backdrop');
  membersBackdrop.id = 'people-members-modal-backdrop';
  membersBackdrop.addEventListener('click', (event) => {
    if (event.target === membersBackdrop) {
      closeAllPopups();
      state.peopleChatMembersOpen = false;
      state.peopleGroupAddMemberOpen = false;
      onRerender();
    }
  });

  const membersPanel = el('div', 'people-chat-members-panel people-members-modal');
  membersPanel.id = 'people-chat-members-panel';
  membersPanel.setAttribute('role', 'dialog');
  membersPanel.setAttribute('aria-modal', 'true');
  membersPanel.setAttribute('aria-labelledby', 'people-chat-members-title');
  membersPanel.addEventListener('scroll', closeAllPopups, { passive: true });

  const panelHead = el('div', 'people-chat-members-head');
  const membersTitleEl = el(
    'span',
    'people-chat-members-title',
    `${t('people.membersTitle')} (${totalMembersCount})`
  );
  membersTitleEl.id = 'people-chat-members-title';
  panelHead.appendChild(membersTitleEl);

  const panelHeadActions = el('div', 'people-chat-members-head-actions');

  const closeMembersBtn = el('button', 'people-chat-members-close', '×');
  closeMembersBtn.type = 'button';
  closeMembersBtn.id = 'people-chat-members-close';
  closeMembersBtn.setAttribute('aria-label', t('profile.cancel'));
  closeMembersBtn.addEventListener('click', () => {
    closeAllPopups();
    state.peopleChatMembersOpen = false;
    state.peopleGroupAddMemberOpen = false;
    onRerender();
  });
  panelHeadActions.appendChild(closeMembersBtn);
  panelHead.appendChild(panelHeadActions);
  membersPanel.appendChild(panelHead);

  if (isGroupAdmin && state.peopleGroupAddMemberOpen) {
    const addPanel = el('div', 'people-group-add-panel');
    addPanel.id = 'people-group-add-panel';

    const addHead = el('div', 'people-group-add-head');
    addHead.appendChild(
      el('div', 'people-group-add-title', t('people.groupAddMemberTitle'))
    );
    const addFilter = el('input', 'input people-group-add-filter');
    addFilter.id = 'people-group-add-filter';
    addFilter.type = 'search';
    addFilter.placeholder = t('people.quickFilterMembers');
    addFilter.setAttribute('aria-label', t('people.quickFilterMembers'));
    addHead.appendChild(addFilter);
    addPanel.appendChild(addHead);

    const bannedSet = new Set(activeChat.bannedIds || []);
    const memberSet = new Set(allMemberIds);
    const availableToAdd = getAllDirectoryUsers(state, activeAccountId, slots).filter(
      (u) => !memberSet.has(u.id) && !bannedSet.has(u.id)
    );

    const addGridWrap = el('div', 'people-group-add-grid-wrap');

    function renderAddCandidates(queryText = '') {
      addGridWrap.replaceChildren();
      const q = String(queryText || '').trim().toLowerCase();
      const filtered = availableToAdd.filter(
        (c) =>
          !q ||
          c.nickname.toLowerCase().includes(q) ||
          c.handle.toLowerCase().includes(q)
      );
      if (filtered.length === 0) {
        addGridWrap.appendChild(
          el('p', 'people-empty-text', t('people.groupAddMemberEmpty'))
        );
        return;
      }
      const addGrid = el('div', 'people-chat-members-grid');
      filtered.forEach((candidate) => {
        const row = el('div', 'people-chat-member-row people-group-add-row');
        row.appendChild(
          createAvatarBadge(
            candidate.nickname,
            candidate.color,
            candidate.status,
            candidate.avatarUrl || '',
            'people-avatar-sm'
          )
        );
        const meta = el('div', 'people-chat-member-meta');
        const nameRow = el('div', 'people-chat-member-name-row');
        nameRow.appendChild(
          createProfileNickBtn(
            candidate.id,
            candidate.nickname,
            'people-chat-member-nick',
            onOpenProfile
          )
        );
        meta.appendChild(nameRow);
        meta.appendChild(el('span', 'people-chat-member-handle', candidate.handle));
        row.appendChild(meta);

        const addBtn = el(
          'button',
          'btn btn-sm people-btn-accept people-member-action-btn',
          t('people.groupAddBtn')
        );
        addBtn.type = 'button';
        addBtn.dataset.action = 'add-member';
        addBtn.dataset.memberId = candidate.id;
        addBtn.setAttribute('aria-label', `${t('people.groupAddBtn')} ${candidate.nickname}`);
        addBtn.addEventListener('click', () => {
          const res = addGroupMember(
            state.peopleState,
            activeChat.id,
            candidate.id,
            activeAccountId
          );
          if (!res.error) {
            state.peopleState = savePeopleState(res.state);
            onRerender();
          }
        });
        row.appendChild(addBtn);
        addGrid.appendChild(row);
      });
      addGridWrap.appendChild(addGrid);
    }

    addFilter.addEventListener('input', () => {
      renderAddCandidates(addFilter.value);
    });
    renderAddCandidates('');
    addPanel.appendChild(addGridWrap);
    membersPanel.appendChild(addPanel);
  }

  const membersGrid = el('div', 'people-chat-members-grid');
  const orderedMemberIds = [
    ...allMemberIds.filter((id) => id === activeAccountId),
    ...allMemberIds.filter((id) => id !== activeAccountId),
  ];

  orderedMemberIds.forEach((uid) => {
    const member = resolveDisplayUser(state, uid, slots);
    if (!member) return;
    const isSelfMember = uid === activeAccountId;
    const row = el('div', 'people-chat-member-row');
    row.dataset.memberId = member.id;

    row.appendChild(
      createAvatarBadge(
        member.nickname,
        member.color,
        member.status,
        member.avatarUrl || '',
        'people-avatar-sm'
      )
    );

    const meta = el('div', 'people-chat-member-meta');
    const nameRow = el('div', 'people-chat-member-name-row');
    if (isSelfMember) {
      nameRow.appendChild(
        el(
          'span',
          'people-chat-member-nick',
          `${member.nickname} (${t('people.youLabel')})`
        )
      );
    } else {
      nameRow.appendChild(
        createProfileNickBtn(
          member.id,
          member.nickname,
          'people-chat-member-nick',
          onOpenProfile
        )
      );
    }
    if (isGroup && activeChat.adminId === member.id) {
      nameRow.appendChild(
        el('span', 'people-admin-badge', t('people.groupAdminBadge'))
      );
    }
    meta.appendChild(nameRow);
    meta.appendChild(el('span', 'people-chat-member-handle', member.handle));
    row.appendChild(meta);

    const canKick =
      !isSelfMember && isGroup && isGroupAdmin && member.id !== activeChat.adminId;
    const canBanGroup =
      !isSelfMember && isGroup && isGroupAdmin && member.id !== activeChat.adminId;
    const canBlockDirect = !isSelfMember && !canBanGroup;

    if (!isSelfMember) {
      const memberMenuWrap = el('div', 'people-member-menu-wrap');
      const dotsBtn = el('button', 'people-member-menu-btn');
      dotsBtn.type = 'button';
      dotsBtn.dataset.memberMenuBtn = member.id;
      dotsBtn.setAttribute(
        'aria-label',
        t('people.memberMenuAria', { name: member.nickname })
      );
      dotsBtn.setAttribute('aria-haspopup', 'menu');
      dotsBtn.setAttribute('aria-expanded', 'false');
      dotsBtn.appendChild(createDotsMenuSvg());

      const menuPopup = el('div', 'people-member-menu');
      menuPopup.dataset.memberMenu = member.id;
      menuPopup.dataset.peoplePopupMenu = 'member';
      menuPopup.setAttribute('role', 'menu');
      menuPopup.hidden = true;

      const profileItem = el(
        'button',
        'people-group-menu-item',
        t('people.openProfileAction')
      );
      profileItem.type = 'button';
      profileItem.dataset.action = 'profile';
      profileItem.dataset.memberId = member.id;
      profileItem.setAttribute('role', 'menuitem');
      profileItem.addEventListener('click', () => {
        closeAllPopups();
        state.peopleChatMembersOpen = false;
        onOpenProfile(member.id);
      });
      menuPopup.appendChild(profileItem);

      if (canKick) {
        const kickItem = el('button', 'people-group-menu-item', t('people.memberKick'));
        kickItem.type = 'button';
        kickItem.dataset.action = 'kick';
        kickItem.dataset.memberId = member.id;
        kickItem.setAttribute('role', 'menuitem');
        kickItem.addEventListener('click', () => {
          closeAllPopups();
          const res = kickGroupMember(
            state.peopleState,
            activeChat.id,
            member.id,
            activeAccountId
          );
          if (!res.error) {
            state.peopleState = savePeopleState(res.state);
            onRerender();
          }
        });
        menuPopup.appendChild(kickItem);
      }

      if (canBanGroup) {
        const banItem = el(
          'button',
          'people-group-menu-item is-danger',
          t('people.memberBlock')
        );
        banItem.type = 'button';
        banItem.dataset.action = 'ban';
        banItem.dataset.memberId = member.id;
        banItem.setAttribute('role', 'menuitem');
        banItem.addEventListener('click', () => {
          closeAllPopups();
          const res = banGroupMember(
            state.peopleState,
            activeChat.id,
            member.id,
            activeAccountId
          );
          if (!res.error) {
            state.peopleState = savePeopleState(res.state);
            onRerender();
          }
        });
        menuPopup.appendChild(banItem);
      } else if (canBlockDirect) {
        const blockItem = el(
          'button',
          'people-group-menu-item is-danger',
          t('people.memberBlock')
        );
        blockItem.type = 'button';
        blockItem.dataset.action = 'block';
        blockItem.dataset.memberId = member.id;
        blockItem.setAttribute('role', 'menuitem');
        blockItem.addEventListener('click', () => {
          closeAllPopups();
          onCommitPeople(blockUser(state.peopleState, member.id, activeAccountId));
        });
        menuPopup.appendChild(blockItem);
      }

      dotsBtn.addEventListener('click', (event) => {
        event.stopPropagation();
        const isCurrentlyOpen = !menuPopup.hidden;
        closeAllPopups();
        if (isCurrentlyOpen) return;

        menuPopup.hidden = false;
        const rect = dotsBtn.getBoundingClientRect();
        const menuW = 176;
        const menuH = menuPopup.offsetHeight || 116;
        const left = Math.max(
          8,
          Math.min(window.innerWidth - menuW - 8, rect.right - menuW)
        );
        const openUpward = rect.bottom + menuH + 10 > window.innerHeight;
        const top = openUpward
          ? Math.max(8, rect.top - menuH - 6)
          : rect.bottom + 6;
        menuPopup.style.left = `${Math.round(left)}px`;
        menuPopup.style.top = `${Math.round(top)}px`;
        dotsBtn.setAttribute('aria-expanded', 'true');
      });

      memberMenuWrap.appendChild(dotsBtn);
      memberMenuWrap.appendChild(menuPopup);
      row.appendChild(memberMenuWrap);
    }

    membersGrid.appendChild(row);
  });

  membersPanel.appendChild(membersGrid);

  const bannedList =
    isGroup && Array.isArray(activeChat.bannedIds)
      ? activeChat.bannedIds
          .map((id) => resolveDisplayUser(state, id, slots))
          .filter(Boolean)
      : [];

  if (bannedList.length > 0) {
    const bannedSection = el('div', 'people-banned-section');
    bannedSection.id = 'people-chat-banned-section';
    bannedSection.appendChild(
      el(
        'div',
        'people-banned-title',
        `${t('people.groupBannedTitle')} (${bannedList.length})`
      )
    );
    const bannedGrid = el('div', 'people-chat-members-grid');
    bannedList.forEach((bannedUser) => {
      const row = el('div', 'people-chat-member-row is-banned');
      row.appendChild(
        createAvatarBadge(
          bannedUser.nickname,
          bannedUser.color,
          '',
          bannedUser.avatarUrl || '',
          'people-avatar-sm'
        )
      );
      const meta = el('div', 'people-chat-member-meta');
      meta.appendChild(
        createProfileNickBtn(
          bannedUser.id,
          bannedUser.nickname,
          'people-chat-member-nick',
          onOpenProfile
        )
      );
      meta.appendChild(el('span', 'people-chat-member-handle', bannedUser.handle));
      row.appendChild(meta);

      if (isGroupAdmin) {
        const unbanBtn = el(
          'button',
          'btn btn-sm people-btn-accept people-unban-btn',
          t('people.groupUnban')
        );
        unbanBtn.type = 'button';
        unbanBtn.dataset.action = 'unban';
        unbanBtn.dataset.memberId = bannedUser.id;
        unbanBtn.setAttribute('aria-label', `${t('people.groupUnban')} ${bannedUser.nickname}`);
        unbanBtn.addEventListener('click', () => {
          const res = unbanGroupMember(
            state.peopleState,
            activeChat.id,
            bannedUser.id,
            activeAccountId
          );
          if (!res.error) {
            state.peopleState = savePeopleState(res.state);
            onRerender();
          }
        });
        row.appendChild(unbanBtn);
      }
      bannedGrid.appendChild(row);
    });
    bannedSection.appendChild(bannedGrid);
    membersPanel.appendChild(bannedSection);
  }

  membersBackdrop.appendChild(membersPanel);
  return membersBackdrop;
}
