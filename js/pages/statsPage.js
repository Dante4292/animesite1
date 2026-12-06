import { createDefaultFilterState } from '../filters/index.js';
import { t, translateFolderLabel } from '../i18n/index.js';
import {
  createBookmarksRadarChart,
  createGenresLineChart,
  createTagsLineChart,
} from '../profile/statsCharts.js';
import {
  computeBookmarkDistribution,
  computeGenreAndTagPopularity,
} from '../profile/statsEngine.js';
import { createStatsFriendsSection } from '../profile/statsFriendsSection.js';
import { el } from '../utils/dom.js';

export function renderStatsView({
  slots,
  state,
  onNavigate,
  onOpenUserProfile,
}) {
  const container = el('div', 'stats-page-view');
  container.id = 'stats-page';

  const bookmarkDist = computeBookmarkDistribution(
    state.slotFolders,
    state.customFolders
  );

  const bookmarksCard = el('section', 'stats-card stats-bookmarks-card');
  bookmarksCard.id = 'stats-bookmarks-card';

  const bookmarksLayout = el('div', 'stats-bookmarks-layout');

  const radarCol = el('div', 'stats-donut-col');
  radarCol.appendChild(
    createBookmarksRadarChart({
      segments: bookmarkDist.segments,
      total: bookmarkDist.total,
      onSelectFolder: (folderKey) => {
        state.activeProfileTab = folderKey;
        state.profileListsCollapsed = false;
        onNavigate('profile');
      },
    })
  );
  bookmarksLayout.appendChild(radarCol);

  const barsCol = el('div', 'stats-bars-col');
  barsCol.id = 'stats-bookmark-bars';

  const maxBookmarkCount = Math.max(
    1,
    ...bookmarkDist.segments.map((seg) => seg.count)
  );

  bookmarkDist.segments.forEach((seg) => {
    const rowBtn = el('button', 'stats-bookmark-row');
    rowBtn.type = 'button';
    rowBtn.dataset.folderKey = seg.key;
    rowBtn.style.setProperty('--bookmark-color', seg.color);

    const rowHead = el('div', 'stats-bookmark-row-head');
    rowHead.appendChild(
      el('span', 'stats-bookmark-name', translateFolderLabel(seg))
    );

    const barLine = el('div', 'stats-bar-line');
    const track = el('div', 'stats-bar-track');
    const fill = el('div', 'stats-bar-fill');
    const widthPct =
      seg.count > 0 ? Math.max(6, Math.round((seg.count / maxBookmarkCount) * 100)) : 0;
    fill.style.width = `${widthPct}%`;
    fill.style.backgroundColor = seg.color;
    track.appendChild(fill);

    const countEl = el(
      'span',
      seg.count === 0 ? 'stats-bookmark-count is-zero' : 'stats-bookmark-count',
      String(seg.count)
    );
    barLine.appendChild(track);
    barLine.appendChild(countEl);

    rowBtn.appendChild(rowHead);
    rowBtn.appendChild(barLine);
    rowBtn.addEventListener('click', () => {
      state.activeProfileTab = seg.key;
      state.profileListsCollapsed = false;
      onNavigate('profile');
    });

    barsCol.appendChild(rowBtn);
  });

  bookmarksLayout.appendChild(barsCol);
  bookmarksCard.appendChild(bookmarksLayout);
  container.appendChild(bookmarksCard);

  const popularity = computeGenreAndTagPopularity(slots, state.slotFolders, 200);
  const chartsStack = el('div', 'stats-charts-stack');
  chartsStack.id = 'stats-popularity-grid';

  const genresCard = el('section', 'stats-card stats-genres-card');
  genresCard.id = 'stats-genres-card';
  genresCard.appendChild(el('h2', 'section-heading', t('stats.genresTitle')));
  genresCard.appendChild(
    createGenresLineChart({
      items: popularity.genres,
      emptyText: t('stats.popularityEmpty'),
      onSelectGenre: (genreName) => {
        state.filters = createDefaultFilterState();
        state.filters.genresInclude = [genreName];
        onNavigate('catalog');
      },
    })
  );
  chartsStack.appendChild(genresCard);

  const tagsCard = el('section', 'stats-card stats-tags-card');
  tagsCard.id = 'stats-tags-card';
  tagsCard.appendChild(el('h2', 'section-heading', t('stats.tagsTitle')));
  tagsCard.appendChild(
    createTagsLineChart({
      items: popularity.tags,
      emptyText: t('stats.popularityEmpty'),
      onSelectTag: (tagName) => {
        state.filters = createDefaultFilterState();
        state.filters.tagsInclude = [tagName];
        onNavigate('catalog');
      },
    })
  );
  chartsStack.appendChild(tagsCard);

  container.appendChild(chartsStack);

  container.appendChild(
    createStatsFriendsSection({
      slots,
      state,
      onOpenUserProfile,
    })
  );

  return container;
}
