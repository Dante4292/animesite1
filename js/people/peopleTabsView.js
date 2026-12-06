import { t } from '../i18n/index.js';
import { el } from '../utils/dom.js';
import { PRIMARY_ACCOUNT_ID } from './accountsStore.js';
import { isUserBlocked, searchPeople } from './peopleStore.js';
import { resolveDisplayUser } from './peopleUserCards.js';

export function createSearchTabPanel({
  state,
  slots,
  people,
  activeAccountId,
  myRelations,
  renderCard,
}) {
  const searchCard = el('section', 'people-panel');
  const searchRow = el('div', 'people-search-row');
  const searchInput = el('input', 'input people-search-input');
  searchInput.id = 'people-search-input';
  searchInput.type = 'search';
  searchInput.value = state.peopleSearchQuery || '';
  searchInput.placeholder = t('people.searchPlaceholder');
  searchInput.setAttribute('aria-label', t('people.searchPlaceholder'));
  searchRow.appendChild(searchInput);
  searchCard.appendChild(searchRow);

  const resultsList = el('div', 'people-users-list');
  resultsList.id = 'people-search-results';

  function renderSearchResults() {
    const q = String(state.peopleSearchQuery || '').trim().toLowerCase();
    const friendIdSet = new Set(myRelations.friendIds);
    const baseMatches = searchPeople(q, people, {
      excludeFriends: true,
      excludeUserId: activeAccountId,
      actorId: activeAccountId,
    });
    const matches = [];
    if (
      activeAccountId !== PRIMARY_ACCOUNT_ID &&
      !friendIdSet.has(PRIMARY_ACCOUNT_ID) &&
      !isUserBlocked(people, PRIMARY_ACCOUNT_ID, activeAccountId)
    ) {
      const primary = resolveDisplayUser(state, PRIMARY_ACCOUNT_ID, slots);
      if (
        primary &&
        (!q ||
          primary.nickname.toLowerCase().includes(q) ||
          primary.handle.toLowerCase().includes(q) ||
          primary.favoriteGenre.toLowerCase().includes(q))
      ) {
        matches.push(primary);
      }
    }
    baseMatches.forEach((u) => matches.push(u));

    resultsList.replaceChildren();
    if (matches.length === 0) {
      resultsList.appendChild(
        el('p', 'people-empty-text', q ? t('people.searchEmpty') : t('people.usersEmpty'))
      );
      return;
    }
    matches.forEach((user) => {
      resultsList.appendChild(renderCard(user, 'search'));
    });
  }

  searchInput.addEventListener('input', () => {
    state.peopleSearchQuery = searchInput.value;
    renderSearchResults();
  });

  renderSearchResults();
  searchCard.appendChild(resultsList);
  return searchCard;
}

export function createFriendsTabPanel({
  state,
  slots,
  activeAccountId,
  myRelations,
  renderCard,
}) {
  const friendsCard = el('section', 'people-panel');
  const list = el('div', 'people-users-list');
  list.id = 'people-friends-list';

  const friends = myRelations.friendIds
    .filter((id) => id !== activeAccountId)
    .map((id) => resolveDisplayUser(state, id, slots))
    .filter(Boolean);

  if (friends.length === 0) {
    friendsCard.appendChild(el('p', 'people-empty-text', t('people.friendsEmpty')));
  } else {
    friends.forEach((user) => list.appendChild(renderCard(user, 'friend')));
    friendsCard.appendChild(list);
  }
  return friendsCard;
}

export function createRequestsTabPanel({
  state,
  slots,
  activeAccountId,
  myRelations,
  renderCard,
}) {
  const reqPanel = el('section', 'people-panel people-panel--requests');
  const reqScroll = el('div', 'people-requests-scroll');
  reqScroll.appendChild(el('h2', 'section-heading', t('people.incomingHeading')));

  const incomingList = el('div', 'people-users-list people-users-list--inline');
  incomingList.id = 'people-incoming-list';

  const incomingUsers = myRelations.incomingRequestIds
    .filter((id) => id !== activeAccountId)
    .map((id) => resolveDisplayUser(state, id, slots))
    .filter(Boolean);

  if (incomingUsers.length === 0) {
    incomingList.appendChild(el('p', 'people-empty-text', t('people.incomingEmpty')));
  } else {
    incomingUsers.forEach((user) =>
      incomingList.appendChild(renderCard(user, 'request'))
    );
  }
  reqScroll.appendChild(incomingList);

  if (myRelations.outgoingRequestIds.length > 0) {
    const outHeading = el(
      'h2',
      'section-heading people-sub-heading',
      t('people.outgoingHeading')
    );
    reqScroll.appendChild(outHeading);
    const outList = el('div', 'people-users-list people-users-list--inline');
    outList.id = 'people-outgoing-list';
    myRelations.outgoingRequestIds
      .filter((id) => id !== activeAccountId)
      .map((id) => resolveDisplayUser(state, id, slots))
      .filter(Boolean)
      .forEach((user) => outList.appendChild(renderCard(user, 'search')));
    reqScroll.appendChild(outList);
  }

  reqPanel.appendChild(reqScroll);
  return reqPanel;
}

export function createBlockedTabPanel({ state, slots, myRelations, renderCard }) {
  const blockedPanel = el('section', 'people-panel');
  const list = el('div', 'people-users-list');
  list.id = 'people-blocked-list';

  const blockedUsers = myRelations.blockedIds
    .map((id) => resolveDisplayUser(state, id, slots))
    .filter(Boolean);

  if (blockedUsers.length === 0) {
    blockedPanel.appendChild(el('p', 'people-empty-text', t('people.blockedEmpty')));
  } else {
    blockedUsers.forEach((user) => list.appendChild(renderCard(user, 'blocked')));
    blockedPanel.appendChild(list);
  }
  return blockedPanel;
}
