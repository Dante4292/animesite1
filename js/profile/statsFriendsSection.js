import { getDisplayNickname, t } from '../i18n/index.js';
import { LOCAL_ACCOUNT_IDS } from '../people/accountsStore.js';
import { getAcceptedFriendsForStats } from '../people/peopleStore.js';
import {
  buildFriendsWatchComparison,
  computeAccountWatchSummary,
  computeUserWatchTime,
} from './statsEngine.js';
import { saveStatsCompareFriendIds } from '../storage.js';
import { el } from '../utils/dom.js';

export function createStatsFriendsSection({
  slots,
  state,
  onOpenUserProfile,
}) {
  const accountStatsMap = {};
  LOCAL_ACCOUNT_IDS.forEach((accId) => {
    const folders = state.accountSlotFolders?.[accId] || {};
    accountStatsMap[accId] = computeAccountWatchSummary(slots, folders);
  });

  const acceptedFriends = getAcceptedFriendsForStats(
    state.peopleState,
    state.activeAccountId,
    state.accounts,
    accountStatsMap
  );

  if (!Array.isArray(state.statsCompareFriendIds)) {
    state.statsCompareFriendIds = [];
  }

  const watchTime = computeUserWatchTime(slots, state.slotFolders);

  const friendsCard = el('section', 'stats-card stats-friends-card');
  friendsCard.id = 'stats-friends-card';

  const friendsHeader = el('div', 'stats-card-header');
  friendsHeader.appendChild(el('h2', 'section-heading', t('stats.friendsTitle')));

  const friendsPickerBtn = el(
    'button',
    'btn btn-secondary btn-sm',
    t('stats.friendsPickerBtn')
  );
  friendsPickerBtn.type = 'button';
  friendsPickerBtn.id = 'stats-friends-picker-btn';
  friendsPickerBtn.setAttribute('aria-haspopup', 'dialog');
  friendsPickerBtn.setAttribute(
    'aria-expanded',
    state.statsFriendsPickerOpen ? 'true' : 'false'
  );
  friendsPickerBtn.setAttribute('aria-controls', 'stats-friends-modal');

  const modalDialog = el('div', 'stats-friends-modal');
  modalDialog.id = 'stats-friends-modal';
  modalDialog.hidden = !state.statsFriendsPickerOpen;
  modalDialog.setAttribute('role', 'dialog');
  modalDialog.setAttribute('aria-modal', 'false');
  modalDialog.setAttribute('aria-label', t('stats.friendsPickerBtn'));

  const searchInput = el('input', 'input stats-friends-search-input');
  searchInput.type = 'search';
  searchInput.id = 'stats-friends-search-input';
  searchInput.placeholder = t('stats.friendsSearchPlaceholder');
  searchInput.setAttribute('aria-label', t('stats.friendsSearchPlaceholder'));
  searchInput.value = state.statsFriendsSearchQuery || '';
  modalDialog.appendChild(searchInput);

  const modalBody = el('div', 'stats-friends-modal-body');
  const friendsBodyWrap = el('div', 'stats-friends-body');
  friendsBodyWrap.id = 'stats-friends-body';

  function renderFriendsComparisonBody() {
    friendsBodyWrap.replaceChildren();
    const selectedSet = new Set(state.statsCompareFriendIds || []);
    const visibleFriends = acceptedFriends.filter((f) => selectedSet.has(f.id));

    if (visibleFriends.length === 0) {
      return;
    }

    const comparison = buildFriendsWatchComparison({
      userNickname: getDisplayNickname(state.profile),
      userHours: watchTime.totalHours,
      userTitlesCount: watchTime.watchedTitlesCount,
      friends: visibleFriends,
    });

    const kpiRow = el('div', 'stats-kpi-row');

    function createKpiItem(label, value, sub = '') {
      const item = el('div', 'stats-kpi-item');
      item.appendChild(el('span', 'stats-kpi-label', label));
      item.appendChild(el('span', 'stats-kpi-value tabular-nums', value));
      if (sub) {
        item.appendChild(el('span', 'stats-kpi-sub tabular-nums', sub));
      }
      return item;
    }

    kpiRow.appendChild(
      createKpiItem(
        t('stats.friendsYourTime'),
        t('stats.friendsHoursShort', { hours: watchTime.totalHours }),
        `${t('stats.friendsDaysShort', { days: watchTime.totalDays })} · ${t('stats.friendsTitlesShort', { count: watchTime.watchedTitlesCount })}`
      )
    );
    kpiRow.appendChild(
      createKpiItem(
        t('stats.friendsAvgTime'),
        t('stats.friendsHoursShort', { hours: comparison.friendsAvgHours }),
        t('stats.friendsDaysShort', {
          days: Math.round((comparison.friendsAvgHours / 24) * 10) / 10,
        })
      )
    );
    kpiRow.appendChild(
      createKpiItem(
        t('stats.friendsRank'),
        t('stats.friendsRankVal', {
          rank: comparison.userRank,
          total: comparison.totalParticipants,
        })
      )
    );
    friendsBodyWrap.appendChild(kpiRow);

    const compareList = el('div', 'stats-friends-list');
    compareList.id = 'stats-friends-list';

    comparison.entries.forEach((entry) => {
      const row = el(
        'div',
        entry.isSelf ? 'stats-friend-row is-self' : 'stats-friend-row'
      );
      row.dataset.friendId = entry.id;

      const head = el('div', 'stats-friend-head');
      const nameWrap = el('div', 'stats-friend-name-wrap');
      nameWrap.appendChild(
        el('span', 'stats-friend-rank tabular-nums', `#${entry.rank}`)
      );
      if (entry.isSelf) {
        nameWrap.appendChild(
          el('span', 'stats-friend-name', t('stats.friendsYouTag'))
        );
      } else if (typeof onOpenUserProfile === 'function') {
        const nickBtn = el(
          'button',
          'people-nick-link-btn stats-friend-name',
          entry.name
        );
        nickBtn.type = 'button';
        nickBtn.dataset.profileUserId = entry.id;
        nickBtn.addEventListener('click', () => onOpenUserProfile(entry.id));
        nameWrap.appendChild(nickBtn);
      } else {
        nameWrap.appendChild(el('span', 'stats-friend-name', entry.name));
      }

      const metricsWrap = el('div', 'stats-friend-metrics');
      metricsWrap.appendChild(
        el(
          'span',
          'stats-friend-hours tabular-nums',
          `${t('stats.friendsHoursShort', { hours: entry.hours })} · ${t('stats.friendsDaysShort', { days: entry.days })}`
        )
      );

      if (!entry.isSelf) {
        const removeBtn = el('button', 'stats-friend-remove-btn', '×');
        removeBtn.type = 'button';
        removeBtn.dataset.statsHideFriend = entry.id;
        removeBtn.title = t('stats.friendsRemoveTitle');
        removeBtn.setAttribute(
          'aria-label',
          t('stats.friendsRemoveAria', { name: entry.name })
        );
        removeBtn.addEventListener('click', () => {
          const nextIds = state.statsCompareFriendIds.filter(
            (id) => id !== entry.id
          );
          state.statsCompareFriendIds = saveStatsCompareFriendIds(
            nextIds,
            state.activeAccountId
          );
          renderFriendsComparisonBody();
          renderModalFriendsList(searchInput.value);
        });
        metricsWrap.appendChild(removeBtn);
      }

      head.appendChild(nameWrap);
      head.appendChild(metricsWrap);

      const track = el('div', 'stats-bar-track stats-bar-track--lg');
      const fill = el('div', 'stats-bar-fill');
      fill.style.width = `${entry.barPercent}%`;
      fill.style.backgroundColor = entry.color;
      track.appendChild(fill);

      row.appendChild(head);
      row.appendChild(track);
      compareList.appendChild(row);
    });

    friendsBodyWrap.appendChild(compareList);
  }

  function renderModalFriendsList(rawQuery) {
    modalBody.innerHTML = '';
    if (acceptedFriends.length === 0) {
      modalBody.appendChild(
        el('p', 'stats-friends-picker-empty', t('stats.friendsPickerEmpty'))
      );
      return;
    }

    const selectedSet = new Set(state.statsCompareFriendIds || []);
    const query = String(rawQuery || '').trim().toLowerCase();
    const filtered = query
      ? acceptedFriends.filter((friend) => {
          const name = String(friend.name || '').toLowerCase();
          const handle = String(friend.handle || '').toLowerCase();
          return name.includes(query) || handle.includes(query);
        })
      : acceptedFriends;

    if (filtered.length === 0) {
      modalBody.appendChild(
        el('p', 'stats-friends-picker-empty', t('stats.friendsSearchEmpty'))
      );
      return;
    }

    const pickerList = el('div', 'stats-friends-picker-list');
    pickerList.id = 'stats-friends-picker-list';

    filtered.forEach((friend) => {
      const isIncluded = selectedSet.has(friend.id);
      const row = el('div', 'stats-friends-picker-row');

      const avatar = el(
        'span',
        'stats-friends-picker-avatar',
        (friend.name || '?').slice(0, 1).toUpperCase()
      );
      avatar.style.backgroundColor = friend.color;

      const info = el('div', 'stats-friends-picker-info');
      info.appendChild(el('span', 'stats-friends-picker-name', friend.name));

      const toggleBtn = el(
        'button',
        isIncluded
          ? 'btn btn-secondary btn-sm stats-friends-picker-toggle is-included'
          : 'btn btn-primary btn-sm stats-friends-picker-toggle',
        isIncluded ? t('stats.friendsPickerAdded') : t('stats.friendsPickerAdd')
      );
      toggleBtn.type = 'button';
      toggleBtn.dataset.compareToggleFriend = friend.id;
      toggleBtn.addEventListener('click', (event) => {
        event.stopPropagation();
        const currentlyIncluded = (state.statsCompareFriendIds || []).includes(friend.id);
        const nextIds = currentlyIncluded
          ? state.statsCompareFriendIds.filter((id) => id !== friend.id)
          : [...state.statsCompareFriendIds, friend.id];
        state.statsCompareFriendIds = saveStatsCompareFriendIds(
          nextIds,
          state.activeAccountId
        );
        renderFriendsComparisonBody();
        renderModalFriendsList(searchInput.value);
      });

      row.appendChild(avatar);
      row.appendChild(info);
      row.appendChild(toggleBtn);
      pickerList.appendChild(row);
    });

    modalBody.appendChild(pickerList);
  }

  renderModalFriendsList(state.statsFriendsSearchQuery || '');

  searchInput.addEventListener('input', () => {
    state.statsFriendsSearchQuery = searchInput.value;
    renderModalFriendsList(searchInput.value);
  });

  modalDialog.appendChild(modalBody);
  friendsCard.classList.toggle('has-picker-open', Boolean(state.statsFriendsPickerOpen));

  function closeFriendsModal() {
    if (!state.statsFriendsPickerOpen) return;
    state.statsFriendsPickerOpen = false;
    modalDialog.hidden = true;
    friendsCard.classList.remove('has-picker-open');
    friendsPickerBtn.setAttribute('aria-expanded', 'false');
    friendsPickerBtn.focus({ preventScroll: true });
  }

  function openFriendsModal() {
    state.statsFriendsPickerOpen = true;
    modalDialog.hidden = false;
    friendsCard.classList.add('has-picker-open');
    friendsPickerBtn.setAttribute('aria-expanded', 'true');
    requestAnimationFrame(() => searchInput.focus({ preventScroll: true }));
  }

  friendsPickerBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    if (state.statsFriendsPickerOpen) closeFriendsModal();
    else openFriendsModal();
  });

  const handleOutsideClick = (event) => {
    if (!friendsCard.isConnected) {
      document.removeEventListener('click', handleOutsideClick);
      return;
    }
    if (
      state.statsFriendsPickerOpen &&
      !modalDialog.contains(event.target) &&
      !friendsPickerBtn.contains(event.target)
    ) {
      closeFriendsModal();
    }
  };
  document.addEventListener('click', handleOutsideClick);

  const handleEscape = (event) => {
    if (!friendsCard.isConnected) {
      document.removeEventListener('keydown', handleEscape);
      return;
    }
    if (event.key === 'Escape' && state.statsFriendsPickerOpen) {
      closeFriendsModal();
    }
  };
  document.addEventListener('keydown', handleEscape);

  friendsHeader.appendChild(friendsPickerBtn);
  friendsCard.appendChild(friendsHeader);

  renderFriendsComparisonBody();
  friendsCard.appendChild(friendsBodyWrap);
  friendsCard.appendChild(modalDialog);
  return friendsCard;
}
