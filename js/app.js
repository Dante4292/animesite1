/* Главная точка входа AniMe: состояние приложения, роутер экранов и связка модулей. */

import { createPosterCard } from './components/posterCard.js';
import { createPosterPopoverController } from './components/posterPopover.js';
import { createDefaultFilterState } from './filters/index.js';
import { createHeaderController, getHeaderDom } from './header.js';
import { createAuthModalController } from './modals/authModal.js';
import { renderAnimeDetailView } from './pages/animePage.js';
import { renderCatalogView } from './pages/catalogPage.js';
import { renderHomeView } from './pages/homePage.js';
import { renderPrivacyView } from './pages/privacyPage.js';
import { renderProfileView } from './pages/profilePage.js';
import { renderSettingsView } from './pages/settingsPage.js';
import { renderTop100View } from './pages/top100Page.js';
import { recordWatchHistoryEntry } from './profile/watchHistory.js';
import { SLOTS_DATA } from './slotsData.js';
import { applyCustomBackground, restorePreferences } from './storage.js';
import { getSlotById } from './utils/dom.js';

const state = {
  route: 'home',
  selectedAnimeId: 1,
  targetCommentId: '',
  commentSeq: 0,
  customBgUrl: '',
  filters: createDefaultFilterState(),
  genresDropdownOpen: false,
  watchOrderExpanded: false,
  activeProfileTab: 'completed',
  profile: {
    nickname: 'Гость',
    email: '',
    isAuthenticated: false,
    avatarUrl: '',
  },
  // Профиль при запуске полностью пустой (пользователь сам добавляет тайтлы, историю и комментарии)
  slotFolders: {},
  slotRatings: {},
  slotComments: {},
  watchHistory: [],
};

const appEl = document.querySelector('#app');
const headerDom = getHeaderDom();

const popover = createPosterPopoverController(
  document.querySelector('#poster-popover'),
  () => state.slotRatings
);

function createCard(slot) {
  return createPosterCard(slot, {
    onOpenAnime: (animeId) => navigateTo('anime', { animeId }),
    onHoverShow: popover.show,
    onHoverHide: popover.hide,
  });
}

function logoutAccount() {
  state.profile.nickname = 'Гость';
  state.profile.email = '';
  state.profile.isAuthenticated = false;
  header.syncHeaderUI();
  if (state.route === 'profile' || state.route === 'privacy') {
    renderCurrentView();
  }
}

const authModal = createAuthModalController({
  getCurrentUser: () => state.profile,
  onLoginSuccess: (user) => {
    state.profile.nickname = user.nickname;
    state.profile.email = user.email;
    state.profile.isAuthenticated = true;
    header.syncHeaderUI();
    if (state.route === 'profile') {
      renderCurrentView();
    }
  },
  onLogout: logoutAccount,
});

const header = createHeaderController({
  dom: headerDom,
  state,
  authModal,
  onNavigate: navigateTo,
  onLogout: logoutAccount,
  onHidePopover: popover.hide,
});

function navigateTo(route, options = {}) {
  if (options.animeId) {
    state.selectedAnimeId = Number(options.animeId);
    state.watchOrderExpanded = false;
  }

  if (route === 'anime') {
    state.targetCommentId = options.targetCommentId
      ? String(options.targetCommentId)
      : '';
    const openedSlot = getSlotById(SLOTS_DATA, state.selectedAnimeId);
    state.watchHistory = recordWatchHistoryEntry(state.watchHistory, openedSlot);
  } else {
    state.targetCommentId = '';
  }

  state.route = route;
  popover.hide();
  header.closeAllPopups();
  renderCurrentView();

  if (route === 'anime' && state.targetCommentId) {
    const targetEl = appEl?.querySelector(
      `[data-comment-id="${CSS.escape(state.targetCommentId)}"]`
    );
    if (targetEl) {
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
  }
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function renderCurrentView() {
  if (!appEl) return;
  header.syncHeaderUI();

  let viewEl;
  switch (state.route) {
    case 'catalog':
      viewEl = renderCatalogView({
        slots: SLOTS_DATA,
        state,
        createCard,
        onRerender: renderCurrentView,
      });
      break;
    case 'top100':
      viewEl = renderTop100View({
        slots: SLOTS_DATA,
        slotRatings: state.slotRatings,
        onOpenAnime: (animeId) => navigateTo('anime', { animeId }),
      });
      break;
    case 'anime':
      viewEl = renderAnimeDetailView({
        slot: getSlotById(SLOTS_DATA, state.selectedAnimeId),
        state,
        onNavigate: navigateTo,
        onRerender: renderCurrentView,
      });
      break;
    case 'profile':
      viewEl = renderProfileView({
        slots: SLOTS_DATA,
        state,
        createCard,
        onNavigate: navigateTo,
        onRerender: renderCurrentView,
        onSyncHeader: header.syncHeaderUI,
      });
      break;
    case 'privacy':
      viewEl = renderPrivacyView();
      break;
    case 'settings':
      viewEl = renderSettingsView({
        customBgUrl: state.customBgUrl,
        onApplyCustomBg: (url) => {
          state.customBgUrl = applyCustomBackground(url);
        },
      });
      break;
    case 'home':
    default:
      viewEl = renderHomeView({
        slots: SLOTS_DATA,
        createCard,
        onHidePopover: popover.hide,
      });
      break;
  }

  appEl.replaceChildren(viewEl);
}

function initApp() {
  state.customBgUrl = restorePreferences();
  header.bindEvents();
  renderCurrentView();
  if (!state.profile.isAuthenticated) {
    authModal.open('login');
  }
}

initApp();
