import { getSlotTitle, t } from '../i18n/index.js';
import { createChevronSvg } from './profileIcons.js';

export function collectUserComments(slotComments, slots, accountId = '') {
  const entries = [];
  const slotsMap = new Map((slots || []).map((slot) => [Number(slot.id), slot]));
  const filterAccountId = String(accountId || '').trim();

  for (const [rawSlotId, list] of Object.entries(slotComments || {})) {
    const slotId = Number(rawSlotId);
    const slot = slotsMap.get(slotId);
    if (!Array.isArray(list) || list.length === 0) continue;

    list.forEach((comment, idx) => {
      if (!comment || !comment.text) return;
      const commentAuthorId = String(comment.authorId || '').trim() || '__self__';
      if (filterAccountId && commentAuthorId !== filterAccountId) return;
      entries.push({
        id: comment.id || `comment-${slotId}-${idx}`,
        slotId,
        slotTitle: slot ? getSlotTitle(slot) : `#${slotId}`,
        slotTitleRu: slot ? slot.title : '',
        slotTitleEn: slot ? slot.titleEn || slot.originalTitle || '' : '',
        poster: slot?.poster || `assets/posters/${slotId}.webp`,
        authorId: commentAuthorId,
        author: comment.author || t('user.guest'),
        date: comment.date || '',
        time: comment.time || '',
        createdAt: typeof comment.createdAt === 'number' ? comment.createdAt : 0,
        text: comment.text,
      });
    });
  }

  entries.sort((a, b) => b.createdAt - a.createdAt);
  return entries;
}

export function removeUserComment(slotComments, slotId, commentId) {
  const next = { ...(slotComments || {}) };
  const targetSlotId = Number(slotId);
  const key = Object.prototype.hasOwnProperty.call(next, targetSlotId)
    ? targetSlotId
    : String(targetSlotId);
  const list = Array.isArray(next[key]) ? next[key] : [];
  const filtered = list.filter((comment, idx) => {
    const entryId = comment?.id || `comment-${targetSlotId}-${idx}`;
    return entryId !== commentId;
  });

  if (filtered.length > 0) {
    next[key] = filtered;
  } else {
    delete next[key];
  }
  return next;
}

export function filterUserCommentsByTitle(comments, query) {
  const list = Array.isArray(comments) ? comments : [];
  const normalized = String(query || '').trim().toLowerCase();
  if (!normalized) return list;
  return list.filter((item) => {
    const current = String(item?.slotTitle || '').toLowerCase();
    const ru = String(item?.slotTitleRu || '').toLowerCase();
    const en = String(item?.slotTitleEn || '').toLowerCase();
    return current.includes(normalized) || ru.includes(normalized) || en.includes(normalized);
  });
}

export function createProfileCommentsSection({
  slotComments,
  slots,
  accountId = '',
  hiddenFromOthers = false,
  collapsed = false,
  onToggleCollapse,
  onOpenComment,
  onDeleteComment,
}) {
  const section = document.createElement('section');
  section.className = 'profile-comments-section';
  section.id = 'profile-comments-section';

  let comments = collectUserComments(slotComments, slots, accountId);
  let isCollapsed = Boolean(collapsed);

  const header = document.createElement('div');
  header.className = 'profile-section-header profile-comments-header';

  const titleGroup = document.createElement('div');
  titleGroup.className = 'profile-comments-title-group';

  const heading = document.createElement('h2');
  heading.className = 'section-heading';
  heading.textContent = t('profile.myComments');
  titleGroup.appendChild(heading);

  if (hiddenFromOthers) {
    const hiddenNote = document.createElement('span');
    hiddenNote.className = 'profile-privacy-tag';
    hiddenNote.id = 'profile-comments-hidden-note';
    hiddenNote.textContent = t('profile.hiddenFromOthers');
    titleGroup.appendChild(hiddenNote);
  }

  header.appendChild(titleGroup);

  const headerRight = document.createElement('div');
  headerRight.className = 'profile-comments-header-right';

  const searchWrap = document.createElement('div');
  searchWrap.className = 'profile-comments-search-wrap';

  const searchInput = document.createElement('input');
  searchInput.type = 'search';
  searchInput.id = 'profile-comments-search-input';
  searchInput.className = 'input profile-comments-search-input';
  searchInput.placeholder = t('profile.commentsSearchPlaceholder');
  searchInput.setAttribute('aria-label', t('profile.commentsSearchAria'));
  searchWrap.appendChild(searchInput);
  headerRight.appendChild(searchWrap);

  const collapseBtn = document.createElement('button');
  collapseBtn.type = 'button';
  collapseBtn.id = 'profile-comments-collapse-btn';
  collapseBtn.className = 'btn btn-secondary btn-sm profile-collapse-btn';
  collapseBtn.setAttribute('aria-controls', 'profile-comments-body');

  const collapseLabel = document.createElement('span');
  collapseBtn.appendChild(collapseLabel);
  collapseBtn.appendChild(createChevronSvg('profile-collapse-chevron'));
  headerRight.appendChild(collapseBtn);

  header.appendChild(headerRight);
  section.appendChild(header);

  const bodyContainer = document.createElement('div');
  bodyContainer.className = 'profile-comments-body';
  bodyContainer.id = 'profile-comments-body';
  section.appendChild(bodyContainer);

  function syncCollapseUI() {
    bodyContainer.hidden = isCollapsed;
    collapseBtn.classList.toggle('is-collapsed', isCollapsed);
    collapseBtn.setAttribute('aria-expanded', isCollapsed ? 'false' : 'true');
    collapseLabel.textContent = isCollapsed ? t('profile.expand') : t('profile.collapse');
  }

  collapseBtn.addEventListener('click', () => {
    isCollapsed = !isCollapsed;
    syncCollapseUI();
    if (typeof onToggleCollapse === 'function') {
      onToggleCollapse(isCollapsed);
    }
  });

  function renderCommentsList(query = '') {
    bodyContainer.replaceChildren();
    const trimmed = String(query || '').trim();

    if (comments.length === 0) {
      const emptyBox = document.createElement('div');
      emptyBox.className = 'empty-state-box';
      emptyBox.textContent = t('profile.commentsEmpty');
      bodyContainer.appendChild(emptyBox);
      return;
    }

    const filtered = filterUserCommentsByTitle(comments, trimmed);

    if (filtered.length === 0) {
      const emptySearchBox = document.createElement('div');
      emptySearchBox.className = 'empty-state-box';
      emptySearchBox.textContent = t('profile.commentsNotFound', { query: trimmed });
      bodyContainer.appendChild(emptySearchBox);
      return;
    }

    const listEl = document.createElement('div');
    listEl.className = 'profile-comments-list';

    filtered.forEach((item) => {
      const card = document.createElement('article');
      card.className = 'profile-comment-card';
      card.dataset.commentId = item.id;
      card.dataset.slotId = String(item.slotId);

      const mainBtn = document.createElement('button');
      mainBtn.type = 'button';
      mainBtn.className = 'profile-comment-open-btn';
      mainBtn.title = t('profile.jumpToComment');
      mainBtn.addEventListener('click', () => {
        if (typeof onOpenComment === 'function') {
          onOpenComment(item.slotId, item.id);
        }
      });

      const thumbBox = document.createElement('div');
      thumbBox.className = 'profile-comment-thumb';
      const thumbImg = document.createElement('img');
      thumbImg.className = 'profile-comment-thumb-img';
      thumbImg.src = item.poster;
      thumbImg.alt = item.slotTitle;
      thumbImg.loading = 'lazy';
      thumbImg.addEventListener('error', () => {
        thumbImg.classList.add('is-missing');
      });
      thumbBox.appendChild(thumbImg);

      const contentCol = document.createElement('div');
      contentCol.className = 'profile-comment-content';

      const topRow = document.createElement('div');
      topRow.className = 'profile-comment-top';

      const animeTitle = document.createElement('span');
      animeTitle.className = 'profile-comment-anime';
      animeTitle.textContent = item.slotTitle;

      const dateLabel = document.createElement('span');
      dateLabel.className = 'profile-comment-date tabular-nums';
      dateLabel.textContent = item.time ? `${item.date} · ${item.time}` : item.date;

      topRow.appendChild(animeTitle);
      topRow.appendChild(dateLabel);
      contentCol.appendChild(topRow);

      const body = document.createElement('p');
      body.className = 'profile-comment-text';
      body.textContent = item.text;
      contentCol.appendChild(body);

      mainBtn.appendChild(thumbBox);
      mainBtn.appendChild(contentCol);
      card.appendChild(mainBtn);

      if (typeof onDeleteComment === 'function') {
        const deleteBtn = document.createElement('button');
        deleteBtn.type = 'button';
        deleteBtn.className = 'profile-comment-delete-btn';
        deleteBtn.setAttribute(
          'aria-label',
          t('profile.deleteCommentAria', { title: item.slotTitle })
        );
        deleteBtn.title = t('profile.deleteCommentTitle');
        deleteBtn.textContent = '×';
        deleteBtn.addEventListener('click', () => {
          comments = comments.filter(
            (entry) => !(entry.slotId === item.slotId && entry.id === item.id)
          );
          onDeleteComment(item.slotId, item.id);
          renderCommentsList(searchInput.value);
        });
        card.appendChild(deleteBtn);
      }

      listEl.appendChild(card);
    });

    bodyContainer.appendChild(listEl);
  }

  searchInput.addEventListener('input', () => {
    if (isCollapsed && searchInput.value.trim()) {
      isCollapsed = false;
      syncCollapseUI();
      if (typeof onToggleCollapse === 'function') {
        onToggleCollapse(false);
      }
    }
    renderCommentsList(searchInput.value);
  });

  syncCollapseUI();
  renderCommentsList('');
  return section;
}
