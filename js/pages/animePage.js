/* Страница детального просмотра тайтла: обложка, папки, рейтинг, характеристики,
   порядок просмотра, кадры, трейлер 16:9 и комментарии с якорями. */

import { createDefaultFilterState } from '../filters/index.js';
import { el, formatMetaValue } from '../utils/dom.js';

const FOLDER_ORDER = [
  { key: 'watching', label: 'Смотрю' },
  { key: 'planned', label: 'В планах' },
  { key: 'completed', label: 'Просмотрено' },
  { key: 'dropped', label: 'Брошено' },
  { key: 'favorites', label: 'Любимые' },
];

export function renderAnimeDetailView({ slot, state, onNavigate, onRerender }) {
  const container = el('div', 'anime-page-view');

  const backRow = el('div', 'anime-back-row');
  const backBtn = el('button', 'btn btn-secondary btn-sm', '← К каталогу');
  backBtn.type = 'button';
  backBtn.addEventListener('click', () => onNavigate('catalog'));
  backRow.appendChild(backBtn);
  backRow.appendChild(el('span', 'muted-text tabular-nums', `Слот #${slot.id}`));
  container.appendChild(backRow);

  const heroGrid = el('div', 'anime-hero-grid');

  // Левая колонка: постер, выбор папки, рейтинг 1–5 и внешние ссылки
  const leftCol = el('aside', 'anime-left-col');
  const coverBox = el('div', 'anime-cover-box');
  const coverImg = el('img', 'anime-cover-img');
  coverImg.src = slot.poster;
  coverImg.alt = slot.title;
  coverImg.addEventListener('error', () => coverImg.classList.add('is-missing'));
  coverBox.appendChild(coverImg);
  leftCol.appendChild(coverBox);

  const folderGroup = el('div', 'anime-control-group');
  const folderLabel = el('label', 'anime-control-label', 'Добавить в папку');
  folderLabel.setAttribute('for', 'anime-folder-select');
  folderGroup.appendChild(folderLabel);

  const folderSelect = el('select', 'select');
  folderSelect.id = 'anime-folder-select';
  const noneOption = el('option', '', '— Не в списке —');
  noneOption.value = '';
  folderSelect.appendChild(noneOption);

  const currentFolder = state.slotFolders[slot.id] || '';
  FOLDER_ORDER.forEach((f) => {
    const opt = el('option', '', f.label);
    opt.value = f.key;
    if (currentFolder === f.key) opt.selected = true;
    folderSelect.appendChild(opt);
  });

  folderSelect.addEventListener('change', () => {
    const val = folderSelect.value;
    if (val) {
      state.slotFolders[slot.id] = val;
    } else {
      delete state.slotFolders[slot.id];
    }
  });
  folderGroup.appendChild(folderSelect);
  leftCol.appendChild(folderGroup);

  const ratingGroup = el('div', 'anime-control-group');
  ratingGroup.appendChild(el('span', 'anime-control-label', 'Оценка'));
  const ratingRow = el('div', 'star-rating-row');
  const starsList = el('div', 'stars-list');
  const currentRating = state.slotRatings[slot.id] || 0;

  for (let star = 1; star <= 5; star += 1) {
    const starBtn = el('button', 'star-btn', '★');
    starBtn.type = 'button';
    starBtn.setAttribute('aria-label', `Оценить на ${star} из 5`);
    if (star <= currentRating) starBtn.classList.add('is-active');
    starBtn.addEventListener('click', () => {
      state.slotRatings[slot.id] =
        state.slotRatings[slot.id] === star ? 0 : star;
      onRerender();
    });
    starsList.appendChild(starBtn);
  }

  ratingRow.appendChild(starsList);
  ratingRow.appendChild(
    el(
      'span',
      'star-value-text tabular-nums',
      currentRating > 0 ? `${currentRating} / 5` : '—'
    )
  );
  ratingGroup.appendChild(ratingRow);
  leftCol.appendChild(ratingGroup);

  const linksRow = el('div', 'external-links-row');
  const shikiLink = el('a', 'external-link-btn', 'Shikimori.io');
  shikiLink.href = slot.shikimoriUrl || 'https://shikimori.one';
  shikiLink.target = '_blank';
  shikiLink.rel = 'noopener noreferrer';

  const malLink = el('a', 'external-link-btn', 'MyAnimeList');
  malLink.href = slot.malUrl || 'https://myanimelist.net';
  malLink.target = '_blank';
  malLink.rel = 'noopener noreferrer';

  linksRow.appendChild(shikiLink);
  linksRow.appendChild(malLink);
  leftCol.appendChild(linksRow);
  heroGrid.appendChild(leftCol);

  // Правая колонка: заголовок, таблица характеристик и описание
  const rightCol = el('div', 'anime-right-col');
  rightCol.appendChild(el('h1', 'page-title', slot.title));

  const metaTable = el('div', 'anime-meta-table');
  const metaFields = [
    ['Статус', formatMetaValue(slot.status)],
    ['Тип', formatMetaValue(slot.type)],
    ['Год выхода', formatMetaValue(slot.year)],
    ['Возрастной рейтинг', formatMetaValue(slot.ageRating)],
    ['Жанры', formatMetaValue(slot.genres)],
    ['Первоисточник', formatMetaValue(slot.source)],
    ['Студия', slot.studio || 'Не указана', true],
    ['Режиссёр', formatMetaValue(slot.director)],
    ['Количество серий', formatMetaValue(slot.episodes)],
  ];

  metaFields.forEach(([label, value, isStudio]) => {
    const row = el('div', 'anime-meta-row');
    row.appendChild(el('span', 'anime-meta-key', label));
    if (isStudio) {
      const studioBtn = el('button', 'studio-link-btn', value);
      studioBtn.type = 'button';
      studioBtn.addEventListener('click', () => {
        if (slot.studio) {
          state.filters = createDefaultFilterState();
          state.filters.studio = slot.studio;
        }
        onNavigate('catalog');
      });
      row.appendChild(studioBtn);
    } else {
      row.appendChild(el('span', 'anime-meta-val', value));
    }
    metaTable.appendChild(row);
  });
  rightCol.appendChild(metaTable);

  const descBlock = el('div', 'anime-description-block');
  descBlock.appendChild(el('h2', 'section-heading', 'Описание'));
  descBlock.appendChild(
    el(
      'p',
      'anime-description-text',
      slot.description ||
        'Описание произведения пока не заполнено. Текст можно добавить в массив слотов.'
    )
  );
  rightCol.appendChild(descBlock);
  heroGrid.appendChild(rightCol);
  container.appendChild(heroGrid);

  // Порядок просмотра
  const watchOrderSection = el('section', 'anime-section-card');
  const watchHeader = el('div', 'anime-section-header');
  watchHeader.appendChild(el('h2', 'section-heading', 'Порядок просмотра'));
  const toggleOrderBtn = el(
    'button',
    'btn btn-secondary btn-sm',
    state.watchOrderExpanded ? 'Скрыть' : 'Показать'
  );
  toggleOrderBtn.type = 'button';
  toggleOrderBtn.setAttribute(
    'aria-expanded',
    state.watchOrderExpanded ? 'true' : 'false'
  );
  watchHeader.appendChild(toggleOrderBtn);
  watchOrderSection.appendChild(watchHeader);

  const watchPanel = el('div', 'watch-order-panel');
  watchPanel.hidden = !state.watchOrderExpanded;
  if (slot.watchOrder && slot.watchOrder.length > 0) {
    slot.watchOrder.forEach((step, idx) => {
      watchPanel.appendChild(
        el('div', 'watch-order-placeholder', `${idx + 1}. ${step}`)
      );
    });
  } else {
    watchPanel.appendChild(
      el(
        'div',
        'watch-order-placeholder',
        'Связанные сезоны, фильмы и спешлы в порядке просмотра пока не добавлены.'
      )
    );
  }
  toggleOrderBtn.addEventListener('click', () => {
    state.watchOrderExpanded = !state.watchOrderExpanded;
    watchPanel.hidden = !state.watchOrderExpanded;
    toggleOrderBtn.textContent = state.watchOrderExpanded ? 'Скрыть' : 'Показать';
    toggleOrderBtn.setAttribute(
      'aria-expanded',
      state.watchOrderExpanded ? 'true' : 'false'
    );
  });
  watchOrderSection.appendChild(watchPanel);
  container.appendChild(watchOrderSection);

  // Кадры
  const framesSection = el('section', 'anime-section-card');
  framesSection.appendChild(el('h2', 'section-heading', 'Кадры из аниме'));
  const framesGrid = el('div', 'frames-grid');
  for (let i = 0; i < (slot.framesCount || 4); i += 1) {
    const frameBox = el('div', 'frame-stub-box');
    frameBox.setAttribute('aria-label', `Заготовка кадра ${i + 1}`);
    framesGrid.appendChild(frameBox);
  }
  framesSection.appendChild(framesGrid);
  container.appendChild(framesSection);

  // Трейлер
  const trailerSection = el('section', 'anime-section-card');
  trailerSection.appendChild(el('h2', 'section-heading', 'Трейлер'));
  const trailerWrap = el('div', 'trailer-frame-wrap');
  if (slot.trailerUrl) {
    const iframe = el('iframe', 'trailer-iframe');
    iframe.src = slot.trailerUrl;
    iframe.title = `Трейлер — ${slot.title}`;
    iframe.allowFullscreen = true;
    trailerWrap.appendChild(iframe);
  } else {
    trailerWrap.appendChild(
      el('span', '', 'Область 16:9 для YouTube-трейлера')
    );
  }
  trailerSection.appendChild(trailerWrap);
  container.appendChild(trailerSection);

  // Комментарии
  const commentsSection = el('section', 'anime-section-card');
  commentsSection.appendChild(el('h2', 'section-heading', 'Комментарии'));

  const commentForm = el('form', 'comment-form');
  const commentLabel = el('label', 'visually-hidden', 'Текст комментария');
  commentLabel.setAttribute('for', 'anime-comment-input');
  commentForm.appendChild(commentLabel);

  const commentInput = el('textarea', 'textarea');
  commentInput.id = 'anime-comment-input';
  commentInput.placeholder = 'Написать комментарий...';
  commentForm.appendChild(commentInput);

  const formActions = el('div', 'comment-form-actions');
  const submitBtn = el('button', 'btn btn-primary btn-sm', 'Отправить');
  submitBtn.type = 'submit';
  formActions.appendChild(submitBtn);
  commentForm.appendChild(formActions);

  const commentsList = el('div', 'comments-list');

  function renderCommentsItems() {
    commentsList.replaceChildren();
    const list = state.slotComments[slot.id] || [];
    if (list.length === 0) {
      commentsList.appendChild(
        el('div', 'empty-state-box', 'Комментариев пока нет.')
      );
      return;
    }
    list.forEach((comment) => {
      const item = el('article', 'comment-item');
      if (comment.id) {
        item.id = `comment-${comment.id}`;
        item.dataset.commentId = comment.id;
        if (state.targetCommentId === comment.id) {
          item.classList.add('is-highlighted');
        }
      }
      const meta = el('div', 'comment-item-meta');
      meta.appendChild(el('span', 'comment-item-author', comment.author));
      meta.appendChild(
        el(
          'span',
          'tabular-nums',
          comment.time ? `${comment.date} · ${comment.time}` : comment.date
        )
      );
      item.appendChild(meta);
      item.appendChild(el('p', 'comment-item-body', comment.text));
      commentsList.appendChild(item);
    });
  }

  commentForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const text = commentInput.value.trim();
    if (!text) return;
    if (!state.slotComments[slot.id]) {
      state.slotComments[slot.id] = [];
    }
    const now = new Date();
    const dateStr = now.toLocaleDateString('ru-RU');
    const timeStr = now.toLocaleTimeString('ru-RU', {
      hour: '2-digit',
      minute: '2-digit',
    });
    state.commentSeq += 1;
    state.targetCommentId = '';
    state.slotComments[slot.id].unshift({
      id: `c_${now.getTime()}_${state.commentSeq}`,
      slotId: slot.id,
      author: state.profile.nickname || 'Гость',
      date: dateStr,
      time: timeStr,
      createdAt: now.getTime(),
      text,
    });
    commentInput.value = '';
    renderCommentsItems();
  });

  renderCommentsItems();
  commentsSection.appendChild(commentForm);
  commentsSection.appendChild(commentsList);
  container.appendChild(commentsSection);

  return container;
}
