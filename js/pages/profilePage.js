/* Страница «Моя страница (Профиль)»: данные пользователя, диаграмма папок,
   вкладки списков, а также независимые блоки «Мои комментарии» и «История просмотра». */

import { createProfileCommentsSection } from '../profile/commentsHistory.js';
import {
  clearWatchHistoryEntries,
  createProfileHistorySection,
  removeWatchHistoryEntry,
} from '../profile/watchHistory.js';
import { FOLDERS_META, computeFolderStats } from '../slotsData.js';
import { el, pluralizeTitles, renderAvatarBox } from '../utils/dom.js';

export function renderProfileView({
  slots,
  state,
  createCard,
  onNavigate,
  onRerender,
  onSyncHeader,
}) {
  const container = el('div', 'profile-view');
  const stats = computeFolderStats(state.slotFolders);

  const topGrid = el('div', 'profile-top-grid');

  // Карточка профиля
  const identityCard = el('section', 'profile-identity-card');
  const userRow = el('div', 'profile-user-row');

  const avatarPreview = el('div', 'profile-avatar-preview');
  renderAvatarBox(avatarPreview, state.profile.avatarUrl);
  userRow.appendChild(avatarPreview);

  const details = el('div', 'profile-user-details');
  details.appendChild(
    el('h1', 'profile-nick-display', state.profile.nickname || 'Гость')
  );
  details.appendChild(
    el(
      'p',
      'profile-total-count tabular-nums',
      `Добавлено тайтлов в списки: ${stats.total}`
    )
  );
  userRow.appendChild(details);
  identityCard.appendChild(userRow);

  const editForm = el('form', 'profile-edit-form');

  const nickField = el('div', 'profile-edit-field');
  const nickLabel = el('label', 'filter-label', 'Никнейм');
  nickLabel.setAttribute('for', 'profile-nick-input');
  const nickInput = el('input', 'input');
  nickInput.id = 'profile-nick-input';
  nickInput.type = 'text';
  nickInput.maxLength = 32;
  nickInput.value = state.profile.nickname;
  nickInput.placeholder = 'Введите никнейм';
  nickField.appendChild(nickLabel);
  nickField.appendChild(nickInput);

  const avatarField = el('div', 'profile-edit-field');
  const avatarLabel = el('label', 'filter-label', 'URL аватарки');
  avatarLabel.setAttribute('for', 'profile-avatar-input');
  const avatarInput = el('input', 'input');
  avatarInput.id = 'profile-avatar-input';
  avatarInput.type = 'url';
  avatarInput.value = state.profile.avatarUrl;
  avatarInput.placeholder = 'https://...';
  avatarField.appendChild(avatarLabel);
  avatarField.appendChild(avatarInput);

  const editActions = el('div', 'profile-edit-actions');
  const saveProfileBtn = el('button', 'btn btn-primary btn-sm', 'Сохранить профиль');
  saveProfileBtn.type = 'submit';

  const avatarFileLabel = el('label', 'btn btn-secondary btn-sm', 'Загрузить фото');
  const avatarFileInput = el('input', 'visually-hidden');
  avatarFileInput.type = 'file';
  avatarFileInput.accept = 'image/*';
  avatarFileInput.addEventListener('change', () => {
    const file = avatarFileInput.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.addEventListener('load', () => {
      if (typeof reader.result === 'string') {
        state.profile.avatarUrl = reader.result;
        onSyncHeader();
        onRerender();
      }
    });
    reader.readAsDataURL(file);
  });
  avatarFileLabel.appendChild(avatarFileInput);

  editActions.appendChild(saveProfileBtn);
  editActions.appendChild(avatarFileLabel);

  editForm.addEventListener('submit', (event) => {
    event.preventDefault();
    state.profile.nickname = nickInput.value.trim() || 'Гость';
    state.profile.avatarUrl = avatarInput.value.trim();
    onSyncHeader();
    onRerender();
  });

  editForm.appendChild(nickField);
  editForm.appendChild(avatarField);
  editForm.appendChild(editActions);
  identityCard.appendChild(editForm);
  topGrid.appendChild(identityCard);

  // Кольцевая диаграмма статистики
  const statsCard = el('section', 'profile-stats-card');
  statsCard.appendChild(el('h2', 'section-heading', 'Статистика списков'));

  const chartLayout = el('div', 'donut-chart-layout');
  const ring = el('div', 'donut-ring');
  ring.style.background = stats.gradient;

  const hole = el('div', 'donut-hole');
  hole.appendChild(el('span', 'donut-center-value tabular-nums', String(stats.total)));
  hole.appendChild(el('span', 'donut-center-label', pluralizeTitles(stats.total)));
  ring.appendChild(hole);
  chartLayout.appendChild(ring);

  const legend = el('div', 'donut-legend');
  stats.segments.forEach((seg) => {
    const row = el('div', 'donut-legend-row');
    const nameWrap = el('span', 'donut-legend-name');
    const swatch = el('span', 'donut-swatch');
    swatch.style.backgroundColor = seg.color;
    nameWrap.appendChild(swatch);
    nameWrap.appendChild(el('span', '', seg.label));
    row.appendChild(nameWrap);
    row.appendChild(
      el('span', 'donut-legend-val tabular-nums', `${seg.count} (${seg.percent}%)`)
    );
    legend.appendChild(row);
  });
  chartLayout.appendChild(legend);
  statsCard.appendChild(chartLayout);
  topGrid.appendChild(statsCard);
  container.appendChild(topGrid);

  // Вкладки папок
  const listsSection = el('section', 'profile-lists-section');
  const tabsBar = el('div', 'profile-tabs-bar');
  tabsBar.setAttribute('role', 'tablist');

  FOLDERS_META.forEach((folder) => {
    const seg = stats.segments.find((s) => s.key === folder.key);
    const count = seg ? seg.count : 0;
    const tabBtn = el(
      'button',
      'profile-tab-btn',
      `${folder.label} (${count})`
    );
    tabBtn.type = 'button';
    tabBtn.setAttribute('role', 'tab');
    const isActive = state.activeProfileTab === folder.key;
    tabBtn.setAttribute('aria-selected', isActive ? 'true' : 'false');
    if (isActive) tabBtn.classList.add('is-active');

    tabBtn.addEventListener('click', () => {
      state.activeProfileTab = folder.key;
      onRerender();
    });
    tabsBar.appendChild(tabBtn);
  });
  listsSection.appendChild(tabsBar);

  const folderSlots = slots.filter(
    (slot) => state.slotFolders[slot.id] === state.activeProfileTab
  );

  if (folderSlots.length === 0) {
    listsSection.appendChild(
      el(
        'div',
        'empty-state-box',
        'В этой папке пока пусто. Откройте любой тайтл и выберите нужную папку.'
      )
    );
  } else {
    const folderGrid = el('div', 'profile-folder-grid');
    folderSlots.forEach((slot) => {
      folderGrid.appendChild(createCard(slot));
    });
    listsSection.appendChild(folderGrid);
  }
  container.appendChild(listsSection);

  // Отдельный блок: Переход по своим комментариям
  container.appendChild(
    createProfileCommentsSection({
      slotComments: state.slotComments,
      slots,
      onOpenComment: (slotId, commentId) => {
        onNavigate('anime', { animeId: slotId, targetCommentId: commentId });
      },
    })
  );

  // Отдельный блок: История просмотра
  container.appendChild(
    createProfileHistorySection({
      history: state.watchHistory,
      onOpenAnime: (slotId) => onNavigate('anime', { animeId: slotId }),
      onRemoveEntry: (slotId) => {
        state.watchHistory = removeWatchHistoryEntry(state.watchHistory, slotId);
        onRerender();
      },
      onClearHistory: () => {
        state.watchHistory = clearWatchHistoryEntries();
        onRerender();
      },
    })
  );

  return container;
}
