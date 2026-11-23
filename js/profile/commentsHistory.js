/* Изолированный модуль перехода к своим комментариям в профиле.
   Полностью независим от списков тайтлов и истории просмотра. */

export function collectUserComments(slotComments, slots) {
  const entries = [];
  const slotsMap = new Map((slots || []).map((slot) => [Number(slot.id), slot]));

  for (const [rawSlotId, list] of Object.entries(slotComments || {})) {
    const slotId = Number(rawSlotId);
    const slot = slotsMap.get(slotId);
    if (!Array.isArray(list) || list.length === 0) continue;

    list.forEach((comment, idx) => {
      if (!comment || !comment.text) return;
      entries.push({
        id: comment.id || `comment-${slotId}-${idx}`,
        slotId,
        slotTitle: slot ? slot.title : `Тайтл #${slotId}`,
        author: comment.author || 'Гость',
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

export function createProfileCommentsSection({
  slotComments,
  slots,
  onOpenComment,
}) {
  const section = document.createElement('section');
  section.className = 'profile-comments-section';
  section.id = 'profile-comments-section';

  const comments = collectUserComments(slotComments, slots);

  const header = document.createElement('div');
  header.className = 'profile-section-header';

  const heading = document.createElement('h2');
  heading.className = 'section-heading';
  heading.textContent = 'Мои комментарии';
  header.appendChild(heading);

  const countBadge = document.createElement('span');
  countBadge.className = 'profile-section-count tabular-nums';
  countBadge.textContent = `Всего: ${comments.length}`;
  header.appendChild(countBadge);

  section.appendChild(header);

  if (comments.length === 0) {
    const emptyBox = document.createElement('div');
    emptyBox.className = 'empty-state-box';
    emptyBox.textContent =
      'Вы пока не оставляли комментариев. Напишите комментарий на странице аниме, чтобы быстро переходить к нему из профиля.';
    section.appendChild(emptyBox);
    return section;
  }

  const listEl = document.createElement('div');
  listEl.className = 'profile-comments-list';

  comments.forEach((item) => {
    const card = document.createElement('article');
    card.className = 'profile-comment-card';
    card.dataset.commentId = item.id;
    card.dataset.slotId = String(item.slotId);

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
    card.appendChild(topRow);

    const body = document.createElement('p');
    body.className = 'profile-comment-text';
    body.textContent = item.text;
    card.appendChild(body);

    const footer = document.createElement('div');
    footer.className = 'profile-comment-footer';

    const jumpBtn = document.createElement('button');
    jumpBtn.type = 'button';
    jumpBtn.className = 'profile-comment-jump-btn';
    jumpBtn.textContent = 'Перейти к комментарию →';
    jumpBtn.addEventListener('click', () => {
      if (typeof onOpenComment === 'function') {
        onOpenComment(item.slotId, item.id);
      }
    });

    footer.appendChild(jumpBtn);
    card.appendChild(footer);
    listEl.appendChild(card);
  });

  section.appendChild(listEl);
  return section;
}
