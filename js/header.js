import {
  getDisplayNickname,
  getLanguage,
  getSearchResultTitle,
  isLatinSearchQuery,
  t,
  toggleLanguage,
  translateType,
  translateUserStatus,
} from './i18n/index.js';
import { resolveEffectivePresence } from './profile/userActivity.js';
import { getUserStatusMeta } from './profile/userStatus.js';
import { SLOTS_DATA, pickRandomSlotId, searchSlots } from './slotsData.js';
import { el, renderAvatarBox } from './utils/dom.js';

export function getHeaderDom() {
  return {
    brandBtn: document.querySelector('#brand-logo-btn'),
    mainNav: document.querySelector('#main-nav'),
    navAnimeBtn: document.querySelector('#nav-anime-btn'),
    navCatalogLabel: document.querySelector('#nav-catalog-label'),
    navRandomBtn: document.querySelector('#nav-random-btn'),
    navRandomLabel: document.querySelector('#nav-random-label'),
    langToggleBtn: document.querySelector('#lang-toggle-btn'),
    langToggleCode: document.querySelector('#lang-toggle-code'),
    searchWrap: document.querySelector('#header-search-wrap'),
    searchLabel: document.querySelector('#header-search-label'),
    searchInput: document.querySelector('#header-search-input'),
    searchSuggestions: document.querySelector('#search-suggestions'),
    notifMenuWrap: document.querySelector('#notif-menu-wrap'),
    notifMenuTrigger: document.querySelector('#notif-menu-trigger'),
    notifDropdown: document.querySelector('#notif-dropdown'),
    notifDropdownTitle: document.querySelector('#notif-dropdown-title'),
    notifDropdownEmpty: document.querySelector('#notif-dropdown-empty'),
    userMenuWrap: document.querySelector('#user-menu-wrap'),
    userMenuTrigger: document.querySelector('#user-menu-trigger'),
    userDropdown: document.querySelector('#user-dropdown'),
    headerUserAvatar: document.querySelector('#header-user-avatar'),
    headerUserStatusDot: document.querySelector('#header-user-status-dot'),
    headerUserNick: document.querySelector('#header-user-nick'),
    menuAuthBtn: document.querySelector('#menu-auth-btn'),
    menuProfileBtn: document.querySelector('#menu-profile-btn'),
    menuPeopleBtn: document.querySelector('#menu-people-btn'),
    menuStatsBtn: document.querySelector('#menu-stats-btn'),
    menuSettingsBtn: document.querySelector('#menu-settings-btn'),
    menuLogoutBtn: document.querySelector('#menu-logout-btn'),
  };
}

export function createHeaderController({
  dom,
  state,
  authModal,
  getSlots = () => SLOTS_DATA,
  onNavigate,
  onPrefetchRoute,
  onLogout,
  onHidePopover,
  onLanguageChange,
  onSearchSubmit,
}) {
  function syncHeaderUI() {
    const lang = getLanguage();
    const navButtons = [dom.navAnimeBtn];
    navButtons.forEach((btn) => btn?.classList.remove('is-active'));

    if (state.route === 'catalog') {
      dom.navAnimeBtn?.classList.add('is-active');
    }

    if (dom.mainNav) dom.mainNav.setAttribute('aria-label', t('nav.aria', {}, lang));
    if (dom.navCatalogLabel) dom.navCatalogLabel.textContent = t('nav.catalog', {}, lang);
    if (dom.navRandomLabel) dom.navRandomLabel.textContent = t('nav.random', {}, lang);

    if (dom.langToggleBtn) {
      const isSettingsRoute = state.route === 'settings';
      dom.langToggleBtn.hidden = isSettingsRoute;
      dom.langToggleBtn.setAttribute('aria-label', t('lang.toggleLabel', {}, lang));
      dom.langToggleBtn.title = t('lang.toggleLabel', {}, lang);
      dom.langToggleBtn.dataset.lang = lang;
    }
    if (dom.langToggleCode) {
      dom.langToggleCode.textContent = t('lang.short', {}, lang);
    }

    if (dom.searchLabel) dom.searchLabel.textContent = t('search.label', {}, lang);
    if (dom.searchInput) dom.searchInput.placeholder = t('search.placeholder', {}, lang);
    if (dom.searchSuggestions) {
      dom.searchSuggestions.setAttribute('aria-label', t('search.aria', {}, lang));
    }

    if (dom.notifMenuTrigger) {
      const notifAria = t('notif.aria', {}, lang);
      dom.notifMenuTrigger.setAttribute('aria-label', notifAria);
      dom.notifMenuTrigger.title = notifAria;
    }
    if (dom.notifDropdown) {
      dom.notifDropdown.setAttribute('aria-label', t('notif.aria', {}, lang));
    }
    if (dom.notifDropdownTitle) dom.notifDropdownTitle.textContent = t('notif.title', {}, lang);
    if (dom.notifDropdownEmpty) dom.notifDropdownEmpty.textContent = t('notif.empty', {}, lang);

    if (dom.menuAuthBtn) dom.menuAuthBtn.textContent = t('menu.auth', {}, lang);
    if (dom.menuProfileBtn) dom.menuProfileBtn.textContent = t('menu.profile', {}, lang);
    if (dom.menuPeopleBtn) dom.menuPeopleBtn.textContent = t('menu.people', {}, lang);
    if (dom.menuStatsBtn) dom.menuStatsBtn.textContent = t('menu.stats', {}, lang);
    if (dom.menuSettingsBtn) dom.menuSettingsBtn.textContent = t('menu.settings', {}, lang);
    if (dom.menuLogoutBtn) dom.menuLogoutBtn.textContent = t('menu.logout', {}, lang);

    if (dom.headerUserNick) {
      dom.headerUserNick.textContent = getDisplayNickname(state.profile, lang);
    }
    renderAvatarBox(dom.headerUserAvatar, state.profile.avatarUrl);

    if (dom.headerUserStatusDot) {
      const presence = resolveEffectivePresence({
        userStatus: state.userStatus,
        customActivity: state.customActivity,
        customActivityColor: state.customActivityColor,
        isIdle: Boolean(state.isIdle),
      });
      dom.headerUserStatusDot.dataset.status = presence.dotStatus;
      if (presence.isIdle) {
        const idleText = t('profile.statusIdle', {}, lang);
        dom.headerUserStatusDot.title = presence.isCustom
          ? `${state.customActivity} · ${idleText}`
          : idleText;
        dom.headerUserStatusDot.style.removeProperty('--custom-activity-color');
      } else if (presence.isCustom) {
        dom.headerUserStatusDot.title = state.customActivity;
        if (presence.color) {
          dom.headerUserStatusDot.style.setProperty(
            '--custom-activity-color',
            presence.color
          );
        } else {
          dom.headerUserStatusDot.style.removeProperty('--custom-activity-color');
        }
      } else {
        const statusMeta = translateUserStatus(
          getUserStatusMeta(presence.status),
          lang
        );
        dom.headerUserStatusDot.title = statusMeta.label;
        dom.headerUserStatusDot.style.removeProperty('--custom-activity-color');
      }
    }

    if (dom.searchInput && dom.searchInput.value.trim() && !dom.searchSuggestions?.hidden) {
      renderSearchSuggestions(dom.searchInput.value);
    }
  }

  function toggleNotifDropdown(forceOpen) {
    if (!dom.notifDropdown || !dom.notifMenuTrigger) return;
    const shouldOpen =
      typeof forceOpen === 'boolean' ? forceOpen : dom.notifDropdown.hidden;
    if (shouldOpen) {
      closeUserDropdown();
      closeSearchSuggestions();
    }
    dom.notifDropdown.hidden = !shouldOpen;
    dom.notifMenuTrigger.setAttribute('aria-expanded', shouldOpen ? 'true' : 'false');
  }

  function closeNotifDropdown() {
    toggleNotifDropdown(false);
  }

  function toggleUserDropdown(forceOpen) {
    if (!dom.userDropdown || !dom.userMenuTrigger) return;
    const shouldOpen =
      typeof forceOpen === 'boolean' ? forceOpen : dom.userDropdown.hidden;
    if (shouldOpen) {
      closeNotifDropdown();
      closeSearchSuggestions();
    }
    dom.userDropdown.hidden = !shouldOpen;
    dom.userMenuTrigger.setAttribute('aria-expanded', shouldOpen ? 'true' : 'false');
  }

  function closeUserDropdown() {
    toggleUserDropdown(false);
  }

  function closeSearchSuggestions() {
    if (!dom.searchSuggestions) return;
    dom.searchSuggestions.hidden = true;
    dom.searchSuggestions.replaceChildren();
  }

  function closeAllPopups() {
    closeUserDropdown();
    closeNotifDropdown();
    closeSearchSuggestions();
  }

  function renderSearchSuggestions(query) {
    if (!dom.searchSuggestions) return;
    const trimmed = String(query || '').trim();
    if (!trimmed) {
      closeSearchSuggestions();
      return;
    }

    const lang = getLanguage();
    const displayLang = isLatinSearchQuery(trimmed) ? 'en' : lang;
    const activeSlots = getSlots();
    const matches = searchSlots(activeSlots, trimmed).slice(0, 8);
    dom.searchSuggestions.replaceChildren();

    if (matches.length === 0) {
      dom.searchSuggestions.appendChild(
        el('div', 'search-suggestion-empty', t('search.empty', {}, lang))
      );
    } else {
      matches.forEach((slot) => {
        const itemBtn = el('button', 'search-suggestion-item');
        itemBtn.type = 'button';
        itemBtn.setAttribute('role', 'option');

        const thumb = el('span', 'search-suggestion-thumb');
        const posterImg = el('img', 'search-suggestion-poster');
        posterImg.src = slot.poster;
        posterImg.alt = '';
        posterImg.setAttribute('aria-hidden', 'true');
        posterImg.loading = 'lazy';
        posterImg.draggable = false;
        posterImg.addEventListener('error', () => {
          posterImg.classList.add('is-missing');
        });
        thumb.appendChild(posterImg);

        const body = el('span', 'search-suggestion-body');
        const displayTitle = getSearchResultTitle(slot, trimmed, lang);
        body.appendChild(el('span', 'search-suggestion-title', displayTitle));

        const metaParts = [
          translateType(slot.type, displayLang),
          slot.year,
        ].filter(Boolean);
        if (metaParts.length > 0) {
          body.appendChild(
            el('span', 'search-suggestion-meta tabular-nums', metaParts.join(' · '))
          );
        }

        itemBtn.appendChild(thumb);
        itemBtn.appendChild(body);
        itemBtn.addEventListener('click', () => {
          if (dom.searchInput) dom.searchInput.value = '';
          onNavigate('anime', { animeId: slot.id });
        });
        dom.searchSuggestions.appendChild(itemBtn);
      });
    }

    dom.searchSuggestions.hidden = false;
  }

  function bindEvents() {
    dom.brandBtn?.addEventListener('click', () => onNavigate('home'));
    dom.navAnimeBtn?.addEventListener('click', () => onNavigate('catalog'));

    dom.navRandomBtn?.addEventListener('click', () => {
      const visible = getSlots();
      const pool = visible.length > 0 ? visible : SLOTS_DATA;
      const excludeId = state.route === 'anime' ? state.selectedAnimeId : null;
      const randomId = pickRandomSlotId(pool, Math.random, excludeId);
      onNavigate('anime', { animeId: randomId });
    });

    dom.langToggleBtn?.addEventListener('click', () => {
      const nextLang = toggleLanguage();
      if (typeof onLanguageChange === 'function') {
        onLanguageChange(nextLang);
      } else {
        syncHeaderUI();
      }
    });

    dom.searchInput?.addEventListener('input', () => {
      const rawVal = dom.searchInput.value;
      renderSearchSuggestions(rawVal);
      if (!rawVal.trim() && state.route === 'catalog' && state.filters?.searchQuery) {
        onSearchSubmit?.('');
      }
    });

    dom.searchInput?.addEventListener('focus', () => {
      if (dom.searchInput.value.trim()) {
        renderSearchSuggestions(dom.searchInput.value);
      }
    });

    dom.searchInput?.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter') return;
      event.preventDefault();
      const query = dom.searchInput.value.trim();
      closeSearchSuggestions();
      dom.searchInput.blur();
      if (typeof onSearchSubmit === 'function') {
        onSearchSubmit(query);
      }
    });

    dom.notifMenuTrigger?.addEventListener('click', (event) => {
      event.stopPropagation();
      toggleNotifDropdown();
    });

    dom.userMenuTrigger?.addEventListener('click', (event) => {
      event.stopPropagation();
      toggleUserDropdown();
    });

    const prefetchPairs = [
      [dom.navAnimeBtn, 'catalog'],
      [dom.navRandomBtn, 'anime'],
      [dom.menuProfileBtn, 'profile'],
      [dom.menuPeopleBtn, 'people'],
      [dom.menuStatsBtn, 'stats'],
      [dom.menuSettingsBtn, 'settings'],
    ];
    prefetchPairs.forEach(([btn, route]) => {
      if (!btn || typeof onPrefetchRoute !== 'function') return;
      const warm = () => onPrefetchRoute(route);
      btn.addEventListener('pointerenter', warm, { passive: true, once: true });
      btn.addEventListener('focus', warm, { passive: true, once: true });
    });

    dom.menuAuthBtn?.addEventListener('click', () => {
      closeUserDropdown();
      authModal.open('login');
    });
    dom.menuProfileBtn?.addEventListener('click', () => onNavigate('profile'));
    dom.menuPeopleBtn?.addEventListener('click', () => onNavigate('people'));
    dom.menuStatsBtn?.addEventListener('click', () => onNavigate('stats'));
    dom.menuSettingsBtn?.addEventListener('click', () => onNavigate('settings'));
    dom.menuLogoutBtn?.addEventListener('click', () => {
      closeUserDropdown();
      onLogout();
    });

    document.addEventListener('click', (event) => {
      const target = event.target;
      if (!(target instanceof Node)) return;

      if (dom.notifMenuWrap && !dom.notifMenuWrap.contains(target)) {
        closeNotifDropdown();
      }
      if (dom.userMenuWrap && !dom.userMenuWrap.contains(target)) {
        closeUserDropdown();
      }
      if (dom.searchWrap && !dom.searchWrap.contains(target)) {
        closeSearchSuggestions();
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        closeAllPopups();
        authModal.close();
        onHidePopover();
      }
    });

    window.addEventListener('scroll', onHidePopover, { passive: true });
  }

  return { syncHeaderUI, closeAllPopups, bindEvents };
}
