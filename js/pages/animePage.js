import { createDefaultFilterState } from '../filters/index.js';
import {
  getSlotDescription,
  getSlotDirector,
  getSlotTitle,
  t,
  translateGenre,
  translateSource,
  translateStatus,
  translateTag,
  translateType,
} from '../i18n/index.js';
import { openPosterLightbox } from '../modals/posterLightbox.js';
import { saveSlotRatings } from '../storage.js';
import { el, formatMetaValue } from '../utils/dom.js';
import { createAnimeBookmarkControls } from './animeBookmarkControls.js';
import { createAnimeCommentsSection } from './animeComments.js';
import {
  createAnimePlayerSection,
  createAnimeWatchOrderSection,
} from './animeMediaSections.js';

const STAR_RATING_COLORS = {
  1: '#C84B4B',
  2: '#CC7D42',
  3: '#C9AD47',
  4: '#87B34D',
  5: '#4A9E66',
};

const STAR_SVG_NS = 'http://www.w3.org/2000/svg';
const STAR_PATH_D =
  'M12 2.2l2.92 5.92 6.53.95-4.72 4.6 1.11 6.5L12 17.1l-5.84 3.07 1.11-6.5-4.72-4.6 6.53-.95L12 2.2z';

function normalizeHalfStar(val) {
  const num = Number(val);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return Math.min(5, Math.max(0.5, Math.round(num * 2) / 2));
}

function formatRatingText(val) {
  const clean = normalizeHalfStar(val);
  if (!clean) return '—';
  return `${Number.isInteger(clean) ? clean : clean.toFixed(1)} / 5`;
}

function createHalfStarSvg() {
  const svg = document.createElementNS(STAR_SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', 'star-svg');
  svg.setAttribute('aria-hidden', 'true');

  const basePath = document.createElementNS(STAR_SVG_NS, 'path');
  basePath.setAttribute('d', STAR_PATH_D);
  basePath.setAttribute('class', 'star-svg-base');

  const fillPath = document.createElementNS(STAR_SVG_NS, 'path');
  fillPath.setAttribute('d', STAR_PATH_D);
  fillPath.setAttribute('class', 'star-svg-fill');

  svg.appendChild(basePath);
  svg.appendChild(fillPath);
  return svg;
}

export function renderAnimeDetailView({
  slot,
  state,
  onNavigate,
  onOpenUserProfile,
  onBack,
  onRerender,
  animateEntrance = false,
}) {
  const displayTitle = getSlotTitle(slot);
  const notSpecified = t('anime.notSpecified');

  const container = el(
    'div',
    animateEntrance ? 'anime-page-view is-entering' : 'anime-page-view'
  );

  const backRow = el('div', 'anime-back-row');
  const backBtn = el('button', 'btn btn-secondary btn-sm', t('anime.back'));
  backBtn.type = 'button';
  backBtn.id = 'anime-back-btn';
  backBtn.addEventListener('click', () => {
    if (typeof onBack === 'function') {
      onBack();
    } else {
      onNavigate('home');
    }
  });
  backRow.appendChild(backBtn);
  container.appendChild(backRow);

  const unifiedSheet = el('div', 'anime-unified-sheet');
  const heroGrid = el('div', 'anime-hero-grid');

  const leftCol = el('aside', 'anime-left-col');
  const coverBox = el('button', 'anime-cover-box anime-cover-trigger');
  coverBox.type = 'button';
  coverBox.id = 'anime-cover-trigger';
  coverBox.setAttribute('aria-label', t('anime.openPosterAria', { title: displayTitle }));
  coverBox.title = t('anime.openPosterTitle');

  const coverImg = el('img', 'anime-cover-img');
  coverImg.src = slot.poster;
  coverImg.alt = displayTitle;
  coverImg.decoding = 'async';
  coverImg.addEventListener('error', () => {
    coverImg.classList.add('is-missing');
    coverBox.disabled = true;
  });

  const zoomBadge = el('span', 'anime-cover-zoom-badge', t('anime.openBadge'));
  zoomBadge.setAttribute('aria-hidden', 'true');

  coverBox.addEventListener('click', () => {
    if (!coverImg.classList.contains('is-missing') && slot.poster) {
      openPosterLightbox({ src: slot.poster, title: displayTitle });
    }
  });

  coverBox.append(coverImg, zoomBadge);
  leftCol.appendChild(coverBox);

  const continueBtn = el('button', 'btn btn-primary anime-continue-btn', t('anime.continueBtn'));
  continueBtn.type = 'button';
  continueBtn.id = 'anime-continue-btn';
  leftCol.appendChild(continueBtn);

  leftCol.appendChild(createAnimeBookmarkControls({ slot, state }));

  const ratingGroup = el('div', 'anime-control-group');
  const ratingRow = el('div', 'star-rating-row');
  const starsList = el('div', 'stars-list');
  starsList.setAttribute('role', 'group');
  starsList.setAttribute('aria-label', t('anime.rating'));

  let currentRating = normalizeHalfStar(state.slotRatings[slot.id] || 0);
  const starButtons = [];
  const ratingBadgeEl = el('div', 'anime-corner-rating');
  ratingBadgeEl.id = 'anime-rating-badge';
  const ratingBadgeStar = document.createElementNS(STAR_SVG_NS, 'svg');
  ratingBadgeStar.setAttribute('viewBox', '0 0 24 24');
  ratingBadgeStar.setAttribute('class', 'anime-corner-rating-star');
  ratingBadgeStar.setAttribute('aria-hidden', 'true');
  const ratingBadgeStarPath = document.createElementNS(STAR_SVG_NS, 'path');
  ratingBadgeStarPath.setAttribute('d', STAR_PATH_D);
  ratingBadgeStar.appendChild(ratingBadgeStarPath);

  const ratingValueEl = el(
    'span',
    'star-value-text tabular-nums',
    formatRatingText(currentRating)
  );
  ratingValueEl.id = 'anime-rating-value';
  ratingBadgeEl.appendChild(ratingBadgeStar);
  ratingBadgeEl.appendChild(ratingValueEl);

  function resolvePointerRating(event, star, btn) {
    const rect = btn.getBoundingClientRect();
    if (!rect || rect.width <= 0) return star;
    const relX = event.clientX - rect.left;
    return relX <= rect.width / 2 ? star - 0.5 : star;
  }

  function applyStarPreview(hoverRating = 0) {
    const activeRating = normalizeHalfStar(
      hoverRating > 0 ? hoverRating : currentRating
    );
    const colorLevel =
      activeRating > 0 ? Math.max(1, Math.min(5, Math.ceil(activeRating))) : 0;
    const activeColor = STAR_RATING_COLORS[colorLevel] || '';

    if (activeColor) {
      starsList.dataset.ratingLevel = String(colorLevel);
      ratingValueEl.dataset.ratingLevel = String(colorLevel);
      ratingBadgeEl.dataset.ratingLevel = String(colorLevel);
      starsList.style.setProperty('--star-active-color', activeColor);
      ratingValueEl.style.setProperty('--star-active-color', activeColor);
      ratingBadgeEl.style.setProperty('--star-active-color', activeColor);
      ratingValueEl.classList.add('has-rating');
      ratingBadgeEl.classList.add('has-rating');
    } else {
      delete starsList.dataset.ratingLevel;
      delete ratingValueEl.dataset.ratingLevel;
      delete ratingBadgeEl.dataset.ratingLevel;
      starsList.style.removeProperty('--star-active-color');
      ratingValueEl.style.removeProperty('--star-active-color');
      ratingBadgeEl.style.removeProperty('--star-active-color');
      ratingValueEl.classList.remove('has-rating');
      ratingBadgeEl.classList.remove('has-rating');
    }

    starButtons.forEach((btn, idx) => {
      const starNum = idx + 1;
      const fillState =
        activeRating >= starNum
          ? 'full'
          : activeRating >= starNum - 0.5
            ? 'half'
            : 'empty';
      const isLit = fillState !== 'empty';
      btn.dataset.fill = fillState;
      btn.classList.toggle('is-hover', hoverRating > 0 && isLit);
      btn.classList.toggle('is-active', hoverRating === 0 && isLit);
      btn.classList.toggle('is-lit', isLit);
    });

    ratingValueEl.textContent = formatRatingText(activeRating);
  }

  for (let star = 1; star <= 5; star += 1) {
    const starBtn = el('button', 'star-btn');
    starBtn.type = 'button';
    starBtn.id = `anime-star-${star}`;
    starBtn.dataset.star = String(star);
    starBtn.dataset.fill = 'empty';
    starBtn.setAttribute('aria-label', t('anime.rateAria', { star }));
    starBtn.appendChild(createHalfStarSvg());

    starBtn.addEventListener('pointerenter', (event) => {
      applyStarPreview(resolvePointerRating(event, star, starBtn));
    });
    starBtn.addEventListener('pointermove', (event) => {
      applyStarPreview(resolvePointerRating(event, star, starBtn));
    });
    starBtn.addEventListener('focus', () => applyStarPreview(star));
    starBtn.addEventListener('click', (event) => {
      const chosen =
        event.detail === 0 ? star : resolvePointerRating(event, star, starBtn);
      const prev = normalizeHalfStar(state.slotRatings[slot.id] || 0);
      const nextRating = prev === chosen ? 0 : chosen;
      state.slotRatings[slot.id] = nextRating;
      if (nextRating <= 0) {
        delete state.slotRatings[slot.id];
      }
      state.slotRatings = saveSlotRatings(state.slotRatings, state.activeAccountId);
      currentRating = nextRating;
      applyStarPreview(0);
    });
    starButtons.push(starBtn);
    starsList.appendChild(starBtn);
  }

  starsList.addEventListener('pointerleave', () => applyStarPreview(0));
  starsList.addEventListener('focusout', (event) => {
    if (!starsList.contains(event.relatedTarget)) {
      applyStarPreview(0);
    }
  });
  applyStarPreview(0);

  ratingRow.appendChild(starsList);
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

  const rightCol = el('div', 'anime-right-col');
  const titleHeaderRow = el('div', 'anime-title-header-row');
  const titleGroup = el('div', 'anime-title-group');
  titleGroup.appendChild(el('h1', 'page-title', displayTitle));
  if (slot.originalTitle && slot.originalTitle !== displayTitle) {
    titleGroup.appendChild(el('div', 'anime-original-title', slot.originalTitle));
  }
  titleHeaderRow.appendChild(titleGroup);
  titleHeaderRow.appendChild(ratingBadgeEl);
  rightCol.appendChild(titleHeaderRow);

  const metaTable = el('div', 'anime-meta-table');

  function createMetaTextLink(text, onClick, extraClass = '') {
    const btn = el(
      'button',
      extraClass ? `anime-meta-link ${extraClass}` : 'anime-meta-link',
      text
    );
    btn.type = 'button';
    btn.addEventListener('click', onClick);
    return btn;
  }

  function navigateCatalogWith(patchFilters) {
    state.filters = { ...createDefaultFilterState(), ...patchFilters };
    onNavigate('catalog');
  }

  const metaFields = [
    {
      label: t('anime.status'),
      kind: 'single',
      raw: slot.status,
      display: formatMetaValue(translateStatus(slot.status), notSpecified),
      onFilter: () => navigateCatalogWith({ status: [slot.status] }),
    },
    {
      label: t('anime.type'),
      kind: 'single',
      raw: slot.type,
      display: formatMetaValue(translateType(slot.type), notSpecified),
      onFilter: () => navigateCatalogWith({ type: [slot.type] }),
    },
    {
      label: t('anime.year'),
      kind: 'single',
      raw: slot.year,
      display: formatMetaValue(slot.year, notSpecified),
      onFilter: () => navigateCatalogWith({ selectedYears: [Number(slot.year)] }),
    },
    {
      label: t('anime.ageRating'),
      kind: 'single',
      raw: slot.ageRating,
      display: formatMetaValue(slot.ageRating, notSpecified),
      onFilter: () => navigateCatalogWith({ ageRating: [slot.ageRating] }),
    },
    {
      label: t('anime.genres'),
      kind: 'list',
      items: Array.isArray(slot.genres) ? slot.genres : [],
      formatItem: (rawGenre) => translateGenre(rawGenre),
      onFilterItem: (rawGenre) => navigateCatalogWith({ genresInclude: [rawGenre] }),
      dataAttr: 'genre',
      wrapId: 'anime-detail-genres',
    },
    {
      label: t('anime.tags'),
      kind: 'list',
      items: Array.isArray(slot.tags) ? slot.tags : [],
      formatItem: (rawTag) => translateTag(rawTag),
      onFilterItem: (rawTag) => navigateCatalogWith({ tagsInclude: [rawTag] }),
      dataAttr: 'tag',
      wrapId: 'anime-detail-tags',
    },
    {
      label: t('anime.source'),
      kind: 'single',
      raw: slot.source,
      display: formatMetaValue(translateSource(slot.source), notSpecified),
      onFilter: () => navigateCatalogWith({ source: slot.source }),
    },
    {
      label: t('anime.studio'),
      kind: 'single',
      raw: slot.studio,
      display: slot.studio || t('anime.studioMissing'),
      extraClass: 'studio-link-btn',
      onFilter: () => navigateCatalogWith({ studio: slot.studio }),
    },
    {
      label: t('anime.director'),
      kind: 'single',
      raw: slot.director,
      display: formatMetaValue(getSlotDirector(slot), notSpecified),
      onFilter: () => navigateCatalogWith({ director: slot.director }),
    },
    {
      label: t('anime.episodes'),
      kind: 'static',
      display: formatMetaValue(slot.episodes, notSpecified),
    },
  ];

  metaFields.forEach((field) => {
    const row = el('div', 'anime-meta-row');
    row.appendChild(el('span', 'anime-meta-key', field.label));

    if (field.kind === 'list') {
      if (field.items.length === 0) {
        row.appendChild(el('span', 'anime-meta-val', notSpecified));
      } else {
        const inlineWrap = el('div', 'anime-meta-inline-list');
        inlineWrap.id = field.wrapId;
        field.items.forEach((rawItem, idx) => {
          const itemBtn = createMetaTextLink(
            field.formatItem(rawItem),
            () => field.onFilterItem(rawItem)
          );
          if (field.dataAttr) {
            itemBtn.dataset[field.dataAttr] = rawItem;
          }
          inlineWrap.appendChild(itemBtn);
          if (idx < field.items.length - 1) {
            inlineWrap.appendChild(el('span', 'anime-meta-sep', ', '));
          }
        });
        row.appendChild(inlineWrap);
      }
    } else if (field.kind === 'single' && field.raw) {
      row.appendChild(
        createMetaTextLink(field.display, field.onFilter, field.extraClass || '')
      );
    } else {
      row.appendChild(el('span', 'anime-meta-val', field.display));
    }

    metaTable.appendChild(row);
  });
  rightCol.appendChild(metaTable);

  const descBlock = el('div', 'anime-description-block');
  descBlock.appendChild(el('h2', 'section-heading', t('anime.description')));
  descBlock.appendChild(
    el(
      'p',
      'anime-description-text',
      getSlotDescription(slot) || t('anime.descriptionEmpty')
    )
  );
  rightCol.appendChild(descBlock);
  heroGrid.appendChild(rightCol);
  unifiedSheet.appendChild(heroGrid);

  const watchOrderSection = createAnimeWatchOrderSection({
    slot,
    state,
    onNavigate,
  });
  if (watchOrderSection) {
    unifiedSheet.appendChild(watchOrderSection);
  }

  const player = createAnimePlayerSection({ slot, displayTitle });
  continueBtn.addEventListener('click', player.openPlayer);
  unifiedSheet.appendChild(player.section);

  unifiedSheet.appendChild(
    createAnimeCommentsSection({ slot, state, onOpenUserProfile })
  );
  container.appendChild(unifiedSheet);

  return container;
}
