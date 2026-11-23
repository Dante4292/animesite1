/* Изолированный модуль истории просмотра аниме в профиле.
   Полностью независим от списков тайтлов и комментариев. */

const MAX_HISTORY_ENTRIES = 50;

function formatWatchedAt(dateObj) {
  const datePart = dateObj.toLocaleDateString('ru-RU');
  const timePart = dateObj.toLocaleTimeString('ru-RU', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${datePart} · ${timePart}`;
}

export function recordWatchHistoryEntry(historyList, slot, now = new Date()) {
  if (!slot || !slot.id) return Array.isArray(historyList) ? [...historyList] : [];
  const slotId = Number(slot.id);
  const filtered = (Array.isArray(historyList) ? historyList : []).filter(
    (entry) => Number(entry.slotId) !== slotId
  );

  const nextEntry = {
    slotId,
    title: slot.title || `Тайтл #${slotId}`,
    poster: slot.poster || `assets/posters/${slotId}.jpg`,
    type: slot.type || '',
    year: slot.year || null,
    watchedAtLabel: formatWatchedAt(now),
    timestamp: now.getTime(),
  };

  return [nextEntry, ...filtered].slice(0, MAX_HISTORY_ENTRIES);
}

export function removeWatchHistoryEntry(historyList, slotId) {
  const targetId = Number(slotId);
  return (Array.isArray(historyList) ? historyList : []).filter(
    (entry) => Number(entry.slotId) !== targetId
  );
}

export function clearWatchHistoryEntries() {
  return [];
}

export function createProfileHistorySection({
  history,
  onOpenAnime,
  onRemoveEntry,
  onClearHistory,
}) {
  const section = document.createElement('section');
  section.className = 'profile-history-section';
  section.id = 'profile-history-section';

  const items = Array.isArray(history) ? history : [];

  const header = document.createElement('div');
  header.className = 'profile-section-header';

  const heading = document.createElement('h2');
  heading.className = 'section-heading';
  heading.textContent = 'История просмотра';
  header.appendChild(heading);

  const rightGroup = document.createElement('div');
  rightGroup.className = 'profile-history-header-right';

  const countLabel = document.createElement('span');
  countLabel.className = 'profile-section-count tabular-nums';
  countLabel.textContent = `Просмотрено: ${items.length}`;
  rightGroup.appendChild(countLabel);

  if (items.length > 0 && typeof onClearHistory === 'function') {
    const clearBtn = document.createElement('button');
    clearBtn.type = 'button';
    clearBtn.className = 'btn btn-secondary btn-sm';
    clearBtn.id = 'clear-watch-history-btn';
    clearBtn.textContent = 'Очистить историю';
    clearBtn.addEventListener('click', () => {
      onClearHistory();
    });
    rightGroup.appendChild(clearBtn);
  }

  header.appendChild(rightGroup);
  section.appendChild(header);

  if (items.length === 0) {
    const emptyBox = document.createElement('div');
    emptyBox.className = 'empty-state-box';
    emptyBox.textContent =
      'История просмотра пока пуста. Откройте страницу любого аниме, и оно сохранится здесь.';
    section.appendChild(emptyBox);
    return section;
  }

  const listEl = document.createElement('div');
  listEl.className = 'profile-history-list';

  items.forEach((entry) => {
    const row = document.createElement('article');
    row.className = 'profile-history-item';
    row.dataset.slotId = String(entry.slotId);

    const openBtn = document.createElement('button');
    openBtn.type = 'button';
    openBtn.className = 'profile-history-open-btn';

    const thumbBox = document.createElement('div');
    thumbBox.className = 'profile-history-thumb';
    const thumbImg = document.createElement('img');
    thumbImg.className = 'profile-history-thumb-img';
    thumbImg.src = entry.poster;
    thumbImg.alt = '';
    thumbImg.loading = 'lazy';
    thumbImg.addEventListener('error', () => {
      thumbImg.classList.add('is-missing');
    });
    thumbBox.appendChild(thumbImg);

    const info = document.createElement('div');
    info.className = 'profile-history-info';

    const title = document.createElement('span');
    title.className = 'profile-history-title';
    title.textContent = entry.title;

    const metaParts = [`#${entry.slotId}`];
    if (entry.type) metaParts.push(entry.type);
    if (entry.year) metaParts.push(String(entry.year));

    const meta = document.createElement('span');
    meta.className = 'profile-history-meta tabular-nums';
    meta.textContent = metaParts.join(' · ');

    const time = document.createElement('span');
    time.className = 'profile-history-time tabular-nums';
    time.textContent = entry.watchedAtLabel || '';

    info.appendChild(title);
    info.appendChild(meta);
    info.appendChild(time);

    openBtn.appendChild(thumbBox);
    openBtn.appendChild(info);
    openBtn.addEventListener('click', () => {
      if (typeof onOpenAnime === 'function') {
        onOpenAnime(entry.slotId);
      }
    });

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'profile-history-remove-btn';
    removeBtn.setAttribute('aria-label', `Удалить «${entry.title}» из истории`);
    removeBtn.title = 'Удалить из истории';
    removeBtn.textContent = '×';
    removeBtn.addEventListener('click', () => {
      if (typeof onRemoveEntry === 'function') {
        onRemoveEntry(entry.slotId);
      }
    });

    row.appendChild(openBtn);
    row.appendChild(removeBtn);
    listEl.appendChild(row);
  });

  section.appendChild(listEl);
  return section;
}
