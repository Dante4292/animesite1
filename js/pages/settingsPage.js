import { t } from '../i18n/index.js';
import { clearBlacklistState } from '../profile/blacklistStorage.js';
import {
  DEFAULT_ACCENT,
  applyAccent,
  createAccentPickerCard,
} from '../theme/accents.js';
import { extractDominantColorFromImageUrl } from '../theme/autoAccent.js';
import {
  DEFAULT_GRADIENT_COLOR_1,
  DEFAULT_GRADIENT_COLOR_2,
  DEFAULT_GRADIENT_FINISH,
  applyGradientMode,
  createGradientModeCard,
} from '../theme/gradientMode.js';
import {
  DEFAULT_SHAPE_MODE,
  applyShapeMode,
  createShapeModeCard,
} from '../theme/shapeMode.js';
import { el } from '../utils/dom.js';
import {
  DEFAULT_BG_MAX_DIM,
  compressImageFile,
} from '../utils/imageCompress.js';
import {
  createSidebarActionBlock,
  performAccountDeletion,
} from './privacyDangerModal.js';
import { createPrivacySettingsSection } from './privacyPage.js';
import { createSettingsAccountCard } from './settingsAccountCard.js';
import { createBlacklistSettingsCard } from './settingsBlacklist.js';
import { createSettingsTabIcon } from './settingsIcons.js';

export const SETTINGS_AREAS = [
  { key: 'account', label: 'Настройки профиля', selector: '#settings-account-card', group: 'visual' },
  { key: 'shape', label: 'Вид интерфейса', selector: '#settings-shape-card', group: 'visual' },
  { key: 'accent', label: 'Цветовой акцент', selector: '#settings-accent-card', group: 'visual' },
  { key: 'gradient', label: 'Градиент', selector: '#settings-gradient-card', group: 'visual' },
  { key: 'background', label: 'Фон сайта', selector: '#settings-bg-card', group: 'visual' },
  { key: 'privacy', label: 'Конфиденциальность', selector: '#settings-privacy-section', group: 'privacy' },
  { key: 'subscriptions', label: 'Рассылка', selector: '#privacy-card-subscriptions', group: 'privacy' },
  { key: 'blacklist', label: 'Чёрный список', selector: '#settings-blacklist-card', group: 'blacklist' },
];

export const SITE_SWITCH_LINKS = [
  { route: 'home', label: '← На главную' },
];

const VALID_TABS = new Set(['visual', 'privacy', 'blacklist']);

function jumpToSettingsTarget(container, targetKey) {
  if (!container) return;
  const entry = SETTINGS_AREAS.find((item) => item.key === targetKey);
  if (!entry) return;
  const targetEl = container.querySelector(entry.selector);
  if (!targetEl) return;

  container.dataset.activeArea = entry.key;
  container.querySelectorAll('.is-jump-highlighted').forEach((node) => {
    node.classList.remove('is-jump-highlighted');
  });

  targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
  targetEl.classList.add('is-jump-highlighted');
  window.setTimeout(() => {
    targetEl.classList.remove('is-jump-highlighted');
  }, 1300);
}

export function renderSettingsView({
  customBgUrl,
  onApplyCustomBg,
  state,
  onNavigate,
  onRerender,
  onSyncHeader,
  initialSection = '',
}) {
  const container = el('div', 'settings-view');
  container.id = 'settings-unified-page';

  const targetArea = SETTINGS_AREAS.find((item) => item.key === initialSection);
  const startKey = targetArea ? targetArea.key : SETTINGS_AREAS[0].key;
  container.dataset.activeArea = startKey;

  let activeTab = 'visual';
  if (targetArea?.group && VALID_TABS.has(targetArea.group)) {
    activeTab = targetArea.group;
  } else if (state && VALID_TABS.has(state.settingsActiveTab)) {
    activeTab = state.settingsActiveTab;
  }
  if (state) {
    state.settingsActiveTab = activeTab;
  }

  const stickyHeader = el('div', 'settings-sticky-header');
  stickyHeader.id = 'settings-sticky-header';

  const barLeft = el('div', 'settings-bar-left');
  const homeLink = SITE_SWITCH_LINKS[0];
  const backBtn = el('button', 'settings-site-btn is-back', t('settings.backHome'));
  backBtn.type = 'button';
  backBtn.id = `settings-goto-${homeLink.route}`;
  backBtn.addEventListener('click', () => {
    onNavigate?.(homeLink.route);
  });
  barLeft.appendChild(backBtn);
  stickyHeader.appendChild(barLeft);

  stickyHeader.appendChild(el('h1', 'settings-bar-title', t('settings.title')));

  const barRight = el('div', 'settings-bar-right');
  const profileBtn = el(
    'button',
    'settings-site-btn is-profile-link',
    t('settings.toProfile')
  );
  profileBtn.type = 'button';
  profileBtn.id = 'settings-goto-profile';
  profileBtn.addEventListener('click', () => {
    onNavigate?.('profile');
  });
  barRight.appendChild(profileBtn);
  stickyHeader.appendChild(barRight);
  container.appendChild(stickyHeader);

  const workspace = el('div', 'settings-workspace');
  workspace.id = 'settings-workspace';

  const contentPane = el('div', 'settings-content-pane');
  contentPane.id = 'settings-content-pane';

  const visualPane = el('div', 'settings-pane-card');
  visualPane.id = 'settings-visual-panel';
  visualPane.setAttribute('role', 'tabpanel');
  visualPane.setAttribute('aria-labelledby', 'settings-tab-visual');

  let accountCard = createSettingsAccountCard({ state, onSyncHeader, onRerender });
  function rebuildAccountCard() {
    const nextCard = createSettingsAccountCard({ state, onSyncHeader, onRerender });
    accountCard.replaceWith(nextCard);
    accountCard = nextCard;
  }

  let activeBgUrl = customBgUrl || '';
  let accentCard = null;
  let gradientCard = null;

  accentCard = createAccentPickerCard({
    embedded: true,
    onTemplateApply: () => {
      gradientCard?.refreshGradientUI?.();
    },
  });
  const shapeCard = createShapeModeCard({ embedded: true });
  gradientCard = createGradientModeCard({ embedded: true });

  const bgCard = el('section', 'settings-unified-section');
  bgCard.id = 'settings-bg-card';
  bgCard.setAttribute('aria-label', t('settings.bgHeading'));

  const bgControls = el('div', 'bg-controls-stack');
  const urlRow = el('div', 'bg-url-row');
  const bgUrlInput = el('input', 'input');
  bgUrlInput.type = 'url';
  bgUrlInput.placeholder = t('settings.bgPlaceholder');
  bgUrlInput.value = activeBgUrl.startsWith('data:') ? '' : activeBgUrl;

  const autoAccentHint = el('p', 'bg-auto-accent-hint', '');
  autoAccentHint.id = 'auto-bg-accent-hint';
  autoAccentHint.hidden = true;

  async function syncAutoAccentFromBg(bgUrl) {
    autoAccentHint.hidden = true;
    autoAccentHint.textContent = '';
    if (!bgUrl) return;

    const result = await extractDominantColorFromImageUrl(bgUrl);
    if (!container.isConnected) return;

    if (result.hex) {
      applyAccent(result.hex);
      accentCard?.refreshAccentUI?.();
    } else if (result.reason === 'cors') {
      autoAccentHint.textContent = t('settings.bgCorsHint');
      autoAccentHint.hidden = false;
    } else {
      autoAccentHint.textContent = t('settings.bgReadErr');
      autoAccentHint.hidden = false;
    }
  }

  function applyBackground(nextUrl) {
    activeBgUrl = nextUrl;
    onApplyCustomBg(nextUrl);
    autoAccentHint.hidden = true;
    autoAccentHint.textContent = '';
  }

  const applyUrlBtn = el('button', 'btn btn-primary', t('settings.bgApply'));
  applyUrlBtn.type = 'button';
  applyUrlBtn.addEventListener('click', () => {
    const val = bgUrlInput.value.trim();
    if (val) applyBackground(val);
  });
  urlRow.appendChild(bgUrlInput);
  urlRow.appendChild(applyUrlBtn);
  bgControls.appendChild(urlRow);

  const bgActions = el('div', 'bg-actions-row');
  const fileLabel = el('label', 'bg-file-label', t('settings.bgFile'));
  const fileInput = el('input', 'visually-hidden');
  fileInput.type = 'file';
  fileInput.accept = 'image/*';
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, {
        maxDimension: DEFAULT_BG_MAX_DIM,
        quality: 0.8,
        preserveGif: true,
      });
      if (compressed.dataUrl) {
        applyBackground(compressed.dataUrl);
      }
    } catch {

    }
  });
  fileLabel.appendChild(fileInput);

  const clearBgBtn = el('button', 'btn btn-secondary', t('settings.bgClear'));
  clearBgBtn.type = 'button';
  clearBgBtn.addEventListener('click', () => {
    bgUrlInput.value = '';
    applyBackground('');
  });

  const autoAccentBtn = el(
    'button',
    'btn btn-secondary bg-auto-accent-btn',
    t('settings.bgAutoAccent')
  );
  autoAccentBtn.type = 'button';
  autoAccentBtn.id = 'auto-bg-accent-btn';
  autoAccentBtn.addEventListener('click', () => {
    if (activeBgUrl) {
      void syncAutoAccentFromBg(activeBgUrl);
    } else {
      autoAccentHint.textContent = t('settings.bgNeedImage');
      autoAccentHint.hidden = false;
    }
  });

  bgActions.appendChild(fileLabel);
  bgActions.appendChild(clearBgBtn);
  bgActions.appendChild(autoAccentBtn);
  bgControls.appendChild(bgActions);
  bgControls.appendChild(autoAccentHint);
  bgCard.appendChild(bgControls);

  visualPane.appendChild(accountCard);
  visualPane.appendChild(shapeCard);
  visualPane.appendChild(accentCard);
  visualPane.appendChild(gradientCard);
  visualPane.appendChild(bgCard);

  const privacyPane = el('div', 'settings-pane-card');
  privacyPane.id = 'settings-privacy-panel';
  privacyPane.setAttribute('role', 'tabpanel');
  privacyPane.setAttribute('aria-labelledby', 'settings-tab-privacy');
  const privacySection = createPrivacySettingsSection({ state });
  privacyPane.appendChild(privacySection);

  const blacklistPane = el('div', 'settings-pane-card');
  blacklistPane.id = 'settings-blacklist-panel';
  blacklistPane.setAttribute('role', 'tabpanel');
  blacklistPane.setAttribute('aria-labelledby', 'settings-tab-blacklist');
  const blacklistCard = createBlacklistSettingsCard(state, {
    cardClass: 'settings-unified-section privacy-feed-block privacy-blacklist-card',
  });
  blacklistPane.appendChild(blacklistCard);

  const panes = {
    visual: visualPane,
    privacy: privacyPane,
    blacklist: blacklistPane,
  };

  Object.values(panes).forEach((pane) => contentPane.appendChild(pane));

  const sidebar = el('aside', 'settings-sidebar');
  sidebar.id = 'settings-sidebar';

  const navList = el('div', 'settings-sidebar-nav');
  navList.setAttribute('role', 'tablist');
  navList.setAttribute('aria-orientation', 'vertical');
  navList.setAttribute('aria-label', t('settings.title'));

  const tabSpecs = [
    { key: 'visual', label: t('settings.customSection'), panelId: 'settings-visual-panel' },
    { key: 'privacy', label: t('settings.privacyHeading'), panelId: 'settings-privacy-panel' },
    { key: 'blacklist', label: t('settings.blacklistHeading'), panelId: 'settings-blacklist-panel' },
  ];

  const tabButtons = new Map();
  const confirmClosers = [];

  function closeAllActionConfirms(exceptClose = null) {
    confirmClosers.forEach((closeFn) => {
      if (closeFn !== exceptClose) closeFn();
    });
  }

  function setActiveTab(nextTab) {
    if (!VALID_TABS.has(nextTab)) return;
    closeAllActionConfirms();
    activeTab = nextTab;
    if (state) {
      state.settingsActiveTab = activeTab;
    }

    Object.entries(panes).forEach(([key, pane]) => {
      pane.hidden = key !== activeTab;
    });

    tabButtons.forEach((btn, key) => {
      const isCurrent = key === activeTab;
      btn.classList.toggle('is-active', isCurrent);
      btn.setAttribute('aria-selected', isCurrent ? 'true' : 'false');
    });

    if (activeTab === 'blacklist') {
      blacklistCard.refreshBlacklistUI?.();
    }
  }

  tabSpecs.forEach((spec) => {
    const btn = el('button', 'settings-sidebar-btn');
    btn.type = 'button';
    btn.id = `settings-tab-${spec.key}`;
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-controls', spec.panelId);
    btn.appendChild(createSettingsTabIcon(spec.key));
    btn.appendChild(el('span', 'settings-sidebar-label', spec.label));
    btn.addEventListener('click', () => {
      setActiveTab(spec.key);
    });
    tabButtons.set(spec.key, btn);
    navList.appendChild(btn);
  });

  sidebar.appendChild(navList);

  sidebar.appendChild(
    createSidebarActionBlock({
      boxId: 'settings-reset-box',
      triggerId: 'settings-reset-all-btn',
      confirmRowId: 'settings-reset-confirm-row',
      confirmYesId: 'settings-reset-confirm-yes',
      confirmNoId: 'settings-reset-confirm-no',
      iconEl: createSettingsTabIcon('reset'),
      label: t('settings.privacyReset'),
      confirmClosers,
      closeAllActionConfirms,
      onConfirm: () => {
        applyAccent(DEFAULT_ACCENT);
        applyShapeMode(DEFAULT_SHAPE_MODE);
        applyGradientMode({
          enabled: false,
          color1: DEFAULT_GRADIENT_COLOR_1,
          color2: DEFAULT_GRADIENT_COLOR_2,
          finish: DEFAULT_GRADIENT_FINISH,
        });
        onApplyCustomBg('');
        privacySection.resetPrivacyControls?.();
        if (state) {
          state.blacklist = clearBlacklistState();
        } else {
          clearBlacklistState();
        }
        onSyncHeader?.();
        onRerender?.();
      },
    })
  );

  sidebar.appendChild(
    createSidebarActionBlock({
      boxId: 'settings-delete-account-box',
      triggerId: 'settings-delete-account-btn',
      confirmRowId: 'settings-delete-account-confirm-row',
      confirmYesId: 'settings-delete-account-confirm-yes',
      confirmNoId: 'settings-delete-account-confirm-no',
      iconEl: createSettingsTabIcon('danger'),
      label: t('settings.dangerAccountBtn'),
      isDanger: true,
      confirmClosers,
      closeAllActionConfirms,
      onConfirm: () => {
        performAccountDeletion({
          state,
          onSyncHeader,
          onAccountDeleted: () => {
            rebuildAccountCard();
            onRerender?.();
          },
          onResetPrivacyAfterDelete: () => {
            privacySection.resetPrivacyControls?.();
          },
          onRefreshBlacklist: () => {
            blacklistCard.refreshBlacklistUI?.();
          },
        });
      },
    })
  );

  workspace.appendChild(contentPane);
  workspace.appendChild(sidebar);
  container.appendChild(workspace);

  setActiveTab(activeTab);

  if (initialSection) {
    requestAnimationFrame(() => {
      jumpToSettingsTarget(container, initialSection);
    });
  }

  return container;
}
