/* Модуль шапки сайта: навигация, поиск с подсказками, уведомления и меню пользователя. */

import { SLOTS_DATA, pickRandomSlotId, searchSlots } from './slotsData.js';
import { el, renderAvatarBox } from './utils/dom.js';

export function getHeaderDom() {
  return {
    brandBtn: document.querySelector('#brand-logo-btn'),
    navAnimeBtn: document.querySelector('#nav-anime-btn'),
    navTop100Btn: document.querySelector('#nav-top100-btn'),
    navRandomBtn: document.querySelector('#nav-random-btn'),
    addAnimeStubBtn: document.querySelector('#add-anime-stub-btn'),
    searchWrap: document.querySelector('#header-search-wrap'),
    searchInput: document.querySelector('#header-search-input'),
    searchSuggestions: document.querySelector('#search-suggestions'),
    notifMenuWrap: document.querySelector('#notif-menu-wrap'),
    notifMenuTrigger: document.querySelector('#notif-menu-trigger'),
    notifDropdown: document.querySelector('#notif-dropdown'),
    userMenuWrap: document.querySelector('#user-menu-wrap'),
    userMenuTrigger: document.querySelector('#user-menu-trigger'),
    userDropdown: document.querySelector('#user-dropdown'),
    headerUserAvatar: document.querySelector('#header-user-avatar'),
    headerUserNick: document.querySelector('#header-user-nick'),
    menuAuthBtn: document.querySelector('#menu-auth-btn'),
    menuProfileBtn: document.querySelector('#menu-profile-btn'),
    menuPrivacyBtn: document.querySelector('#menu-privacy-btn'),
    menuSettingsBtn: document.querySelector('#menu-settings-btn'),
    menuLogoutBtn: document.querySelector('#menu-logout-btn'),
    stubModalBackdrop: document.querySelector('#stub-modal-backdrop'),
    stubModalClose: document.querySelector('#stub-modal-close'),
    stubModalOk: document.querySelector('#stub-modal-ok'),
  };
}

export function createHeaderController({
  dom,
  state,
  authModal,
  onNavigate,
  onLogout,
  onHidePopover,
}) {
  function syncHeaderUI() {
    const navButtons = [dom.navAnimeBtn, dom.navTop100Btn];
    navButtons.forEach((btn) => btn?.classList.remove('is-active'));

    if (state.route === 'catalog') {
      dom.navAnimeBtn?.classList.add('is-active');
    } else if (state.route === 'top100') {
      dom.navTop100Btn?.classList.add('is-active');
    }

    if (dom.headerUserNick) {
      dom.headerUserNick.textContent = state.profile.nickname || 'Гость';
    }
    renderAvatarBox(dom.headerUserAvatar, state.profile.avatarUrl);
  }

  function openStubModal() {
    if (!dom.stubModalBackdrop) return;
    dom.stubModalBackdrop.hidden = false;
    dom.stubModalClose?.focus();
  }

  function closeStubModal() {
    if (!dom.stubModalBackdrop) return;
    dom.stubModalBackdrop.hidden = true;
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

    const matches = searchSlots(SLOTS_DATA, trimmed).slice(0, 8);
    dom.searchSuggestions.replaceChildren();

    if (matches.length === 0) {
      dom.searchSuggestions.appendChild(
        el('div', 'search-suggestion-empty', 'Совпадений не найдено')
      );
    } else {
      matches.forEach((slot) => {
        const itemBtn = el('button', 'search-suggestion-item');
        itemBtn.type = 'button';
        itemBtn.setAttribute('role', 'option');
        itemBtn.appendChild(el('span', '', slot.title));
        itemBtn.appendChild(el('span', 'muted-text tabular-nums', `#${slot.id}`));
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
    dom.navTop100Btn?.addEventListener('click', () => onNavigate('top100'));

    dom.navRandomBtn?.addEventListener('click', () => {
      const randomId = pickRandomSlotId(SLOTS_DATA);
      onNavigate('anime', { animeId: randomId });
    });

    dom.addAnimeStubBtn?.addEventListener('click', openStubModal);
    dom.stubModalClose?.addEventListener('click', closeStubModal);
    dom.stubModalOk?.addEventListener('click', closeStubModal);
    dom.stubModalBackdrop?.addEventListener('click', (event) => {
      if (event.target === dom.stubModalBackdrop) {
        closeStubModal();
      }
    });

    dom.searchInput?.addEventListener('input', () => {
      renderSearchSuggestions(dom.searchInput.value);
    });

    dom.searchInput?.addEventListener('focus', () => {
      if (dom.searchInput.value.trim()) {
        renderSearchSuggestions(dom.searchInput.value);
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

    dom.menuAuthBtn?.addEventListener('click', () => {
      closeUserDropdown();
      authModal.open('login');
    });
    dom.menuProfileBtn?.addEventListener('click', () => onNavigate('profile'));
    dom.menuPrivacyBtn?.addEventListener('click', () => onNavigate('privacy'));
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
        closeStubModal();
        authModal.close();
        onHidePopover();
      }
    });

    window.addEventListener('scroll', onHidePopover, { passive: true });
  }

  return { syncHeaderUI, closeAllPopups, bindEvents };
}
