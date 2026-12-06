import {
  createInitialAppState,
  hydrateAppState,
  initIdlePresenceWatcher,
} from './appState.js';
import { createPosterCard } from './components/posterCard.js';
import { createPosterPopoverController } from './components/posterPopover.js';
import { createDefaultFilterState } from './filters/filterEngine.js';
import { createHeaderController, getHeaderDom } from './header.js';
import {
  createAuthModalController,
  isAuthModalSuppressed,
} from './modals/authModal.js';
import { renderHomeView } from './pages/homePage.js';
import {
  PRIMARY_ACCOUNT_ID,
  saveAccountsData,
  updateAccountProfile,
} from './people/accountsStore.js';
import { filterOutBlacklistedSlots } from './profile/blacklistStorage.js';
import { touchLastActiveAt } from './profile/userActivity.js';
import {
  recordWatchHistoryEntry,
  saveWatchHistory,
} from './profile/watchHistory.js';
import { SLOTS_DATA } from './slotsData.js';
import {
  applyCustomBackground,
  clearSavedNickname,
  saveNicknameToStorage,
} from './storage.js';
import { getSlotById } from './utils/dom.js';
import {
  createRouteSnapshot,
  popRouteHistory,
  pushRouteHistory,
} from './utils/navigationHistory.js';
import { initAutoHideScrollbar, setPlayerActive } from './utils/scrollbar.js';

const state = createInitialAppState();

const PAGE_LOADERS = {
  catalog: () => import('./pages/catalogPage.js').then((m) => m.renderCatalogView),
  anime: () => import('./pages/animePage.js').then((m) => m.renderAnimeDetailView),
  profile: () => import('./pages/profilePage.js').then((m) => m.renderProfileView),
  people: () => import('./pages/peoplePage.js').then((m) => m.renderPeopleView),
  'user-profile': () =>
    import('./pages/userProfilePage.js').then((m) => m.renderUserProfileView),
  stats: () => import('./pages/statsPage.js').then((m) => m.renderStatsView),
  settings: () => import('./pages/settingsPage.js').then((m) => m.renderSettingsView),
};

const pageRendererCache = new Map([['home', renderHomeView]]);
const pageLoaderPromises = new Map();
let renderSeq = 0;

function loadRouteRenderer(route) {
  if (pageRendererCache.has(route)) {
    return Promise.resolve(pageRendererCache.get(route));
  }
  const loader = PAGE_LOADERS[route];
  if (!loader) return Promise.resolve(null);
  if (!pageLoaderPromises.has(route)) {
    pageLoaderPromises.set(
      route,
      loader().then((renderer) => {
        pageRendererCache.set(route, renderer);
        return renderer;
      })
    );
  }
  return pageLoaderPromises.get(route);
}

function prefetchRoute(route) {
  if (!route || pageRendererCache.has(route) || !PAGE_LOADERS[route]) return;
  loadRouteRenderer(route).catch(() => {});
}

let cachedBlacklistRef = null;
let cachedVisibleSlots = SLOTS_DATA;

function getVisibleSlots() {
  if (cachedBlacklistRef === state.blacklist) {
    return cachedVisibleSlots;
  }
  cachedBlacklistRef = state.blacklist;
  cachedVisibleSlots = filterOutBlacklistedSlots(SLOTS_DATA, state.blacklist);
  return cachedVisibleSlots;
}

const appEl = document.querySelector('#app');
const headerDom = getHeaderDom();

const popover = createPosterPopoverController(
  document.querySelector('#poster-popover'),
  () => state.slotRatings
);

function createCard(slot, options = {}) {
  return createPosterCard(slot, {
    onOpenAnime: (animeId) => navigateTo('anime', { animeId }),
    onHoverShow: popover.show,
    onHoverHide: popover.hide,
    priority: Boolean(options?.priority),
  });
}

function logoutAccount() {
  state.profile.nickname = 'Гость';
  state.profile.email = '';
  state.profile.isAuthenticated = false;
  if ((state.activeAccountId || PRIMARY_ACCOUNT_ID) === PRIMARY_ACCOUNT_ID) {
    clearSavedNickname();
  }
  if (Array.isArray(state.accounts)) {
    state.accounts = saveAccountsData(
      updateAccountProfile(state.accounts, state.activeAccountId, {
        nickname: 'Гость',
      })
    );
  }
  header.syncHeaderUI();
  if (
    state.route === 'profile' ||
    state.route === 'stats' ||
    state.route === 'people' ||
    state.route === 'anime'
  ) {
    renderCurrentView();
  }
}

function openUserProfile(userId) {
  if (!userId) return;
  if (userId === state.activeAccountId) {
    navigateTo('profile');
    return;
  }
  state.viewedUserId = String(userId);
  navigateTo('user-profile', { userId: state.viewedUserId });
}

const authModal = createAuthModalController({
  getCurrentUser: () => state.profile,
  onLoginSuccess: (user) => {
    state.profile.nickname = user.nickname;
    state.profile.email = user.email;
    state.profile.isAuthenticated = true;
    if (state.activeAccountId === PRIMARY_ACCOUNT_ID) {
      saveNicknameToStorage(user.nickname);
    }
    state.accounts = saveAccountsData(
      updateAccountProfile(state.accounts, state.activeAccountId, {
        nickname: user.nickname,
      })
    );
    header.syncHeaderUI();
    if (state.route === 'profile' || state.route === 'stats' || state.route === 'people') {
      renderCurrentView();
    }
  },
  onLogout: logoutAccount,
});

function handleLanguageChange() {
  popover.hide();
  header.syncHeaderUI();
  renderCurrentView({ animate: false });
  if (authModal.isOpen()) {
    authModal.refresh();
  }
}

function handleHeaderSearchSubmit(query) {
  const cleanQuery = String(query || '').trim();
  if (!cleanQuery) {
    if (state.route === 'catalog' && state.filters.searchQuery) {
      state.filters = { ...state.filters, searchQuery: '' };
      renderCurrentView({ animate: false });
    }
    return;
  }
  state.filters = {
    ...createDefaultFilterState(),
    searchQuery: cleanQuery,
  };
  navigateTo('catalog');
}

const header = createHeaderController({
  dom: headerDom,
  state,
  authModal,
  getSlots: getVisibleSlots,
  onNavigate: navigateTo,
  onPrefetchRoute: prefetchRoute,
  onLogout: logoutAccount,
  onHidePopover: popover.hide,
  onLanguageChange: handleLanguageChange,
  onSearchSubmit: handleHeaderSearchSubmit,
});

function navigateTo(route, options = {}) {
  state.isIdle = false;
  state.lastActiveAt = touchLastActiveAt();
  const currentScrollY = typeof window !== 'undefined' ? window.scrollY : 0;
  const prevSnapshot = createRouteSnapshot(state, currentScrollY);
  const nextAnimeId = options.animeId
    ? Number(options.animeId)
    : state.selectedAnimeId;

  if (!options.skipHistory) {
    const nextSnapshot =
      route === 'anime' ? { route: 'anime', animeId: nextAnimeId } : { route };
    state.routeHistory = pushRouteHistory(
      state.routeHistory,
      prevSnapshot,
      nextSnapshot
    );
  }

  if (options.animeId) {
    state.selectedAnimeId = Number(options.animeId);
    state.watchOrderExpanded = false;
  }

  if (route === 'anime') {
    state.targetCommentId = options.targetCommentId
      ? String(options.targetCommentId)
      : '';
    const openedSlot = getSlotById(SLOTS_DATA, state.selectedAnimeId);
    state.watchHistory = saveWatchHistory(
      recordWatchHistoryEntry(state.watchHistory, openedSlot),
      state.activeAccountId
    );
  } else {
    state.targetCommentId = '';
  }

  if (route === 'user-profile' && options.userId) {
    state.viewedUserId = String(options.userId);
  }

  if (route === 'settings') {
    state.route = 'settings';
    state.settingsSection = options.section ? String(options.section) : '';
  } else {
    state.route = route;
    state.settingsSection = '';
  }

  const restoreScrollY =
    typeof options.restoreScrollY === 'number' &&
    Number.isFinite(options.restoreScrollY)
      ? Math.max(0, Math.round(options.restoreScrollY))
      : null;

  const afterMount = () => {
    popover.hide();
    if (state.route === 'settings' && options.section) return;

    if (route === 'anime' && state.targetCommentId) {
      const targetEl = appEl?.querySelector(
        `[data-comment-id="${CSS.escape(state.targetCommentId)}"]`
      );
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
    }

    if (restoreScrollY !== null) {
      window.scrollTo({ top: restoreScrollY, behavior: 'auto' });
      window.requestAnimationFrame(() => {
        window.scrollTo({ top: restoreScrollY, behavior: 'auto' });
      });
      return;
    }

    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  setPlayerActive(false);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('anime:close-lightbox'));
  }
  popover.hide();
  header.closeAllPopups();
  renderCurrentView({ animate: true, onMounted: afterMount });
}

function navigateBack() {
  const { target, nextHistory } = popRouteHistory(state.routeHistory, 'home');
  state.routeHistory = nextHistory;
  navigateTo(target.route, {
    animeId: target.animeId,
    skipHistory: true,
    restoreScrollY: typeof target.scrollY === 'number' ? target.scrollY : 0,
  });
}

function buildRouteView(route, renderer, animate) {
  const visibleSlots = getVisibleSlots();
  switch (route) {
    case 'catalog':
      return renderer({
        slots: visibleSlots,
        state,
        createCard,
        onRerender: () => renderCurrentView(),
        animateEntrance: animate,
      });
    case 'anime':
      return renderer({
        slot: getSlotById(SLOTS_DATA, state.selectedAnimeId),
        state,
        onNavigate: navigateTo,
        onOpenUserProfile: openUserProfile,
        onBack: navigateBack,
        onRerender: () => renderCurrentView(),
        animateEntrance: animate,
      });
    case 'profile':
      return renderer({
        slots: SLOTS_DATA,
        state,
        createCard,
        onNavigate: navigateTo,
        onRerender: () => renderCurrentView(),
        onSyncHeader: header.syncHeaderUI,
      });
    case 'people':
      return renderer({
        slots: SLOTS_DATA,
        state,
        onRerender: () => renderCurrentView(),
        onOpenUserProfile: openUserProfile,
      });
    case 'user-profile':
      return renderer({
        slots: SLOTS_DATA,
        state,
        userId: state.viewedUserId,
        createCard,
        onBack: navigateBack,
        onNavigate: navigateTo,
        onRerender: () => renderCurrentView(),
      });
    case 'stats':
      return renderer({
        slots: SLOTS_DATA,
        state,
        onNavigate: navigateTo,
        onOpenUserProfile: openUserProfile,
        onRerender: () => renderCurrentView(),
      });
    case 'settings': {
      const view = renderer({
        customBgUrl: state.customBgUrl,
        onApplyCustomBg: (url) => {
          state.customBgUrl = applyCustomBackground(url);
        },
        state,
        onNavigate: navigateTo,
        onRerender: () => renderCurrentView(),
        onSyncHeader: header.syncHeaderUI,
        initialSection: state.settingsSection,
      });
      state.settingsSection = '';
      return view;
    }
    case 'home':
    default:
      return renderer({
        slots: visibleSlots,
        createCard,
        onHidePopover: popover.hide,
        animateEntrance: animate,
      });
  }
}

function mountView(route, viewEl, animate, onMounted) {
  const hasCustomEntrance = ['home', 'catalog', 'anime'].includes(route);
  if (animate && !hasCustomEntrance && viewEl) {
    viewEl.classList.add('view-enter');
  }
  appEl.replaceChildren(viewEl);
  if (typeof onMounted === 'function') {
    onMounted();
  }
}

function renderCurrentView({ animate = false, onMounted } = {}) {
  if (!appEl) return;
  const route = PAGE_LOADERS[state.route] ? state.route : 'home';
  const seq = ++renderSeq;
  document.documentElement.dataset.route = state.route;
  header.syncHeaderUI();

  const cachedRenderer = pageRendererCache.get(route);
  if (cachedRenderer) {
    const viewEl = buildRouteView(route, cachedRenderer, animate);
    mountView(route, viewEl, animate, onMounted);
    return;
  }

  loadRouteRenderer(route).then((renderer) => {
    if (!renderer || seq !== renderSeq || state.route !== route) return;
    const viewEl = buildRouteView(route, renderer, animate);
    mountView(route, viewEl, animate, onMounted);
  });
}

function notifyPresenceChanged() {
  header.syncHeaderUI();
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('anime:presence-change'));
  }
}

function scheduleIdlePrefetch() {
  if (typeof window === 'undefined') return;
  const run = () => {
    prefetchRoute('catalog');
    prefetchRoute('anime');
  };
  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(run, { timeout: 2000 });
  } else {
    window.setTimeout(run, 1200);
  }
}

function initApp() {
  hydrateAppState(state);
  initAutoHideScrollbar();
  header.bindEvents();
  initIdlePresenceWatcher(state, notifyPresenceChanged);
  renderCurrentView({ animate: true });
  scheduleIdlePrefetch();
  if (!state.profile.isAuthenticated && !isAuthModalSuppressed()) {
    authModal.open('login');
  }
}

initApp();
