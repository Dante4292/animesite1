import { computeEdgeCardOpacity } from '../home/recommendations.js';
import { getSlotTitle, t, translateType } from '../i18n/index.js';
import { getWatchOrderSlots, SLOTS_DATA } from '../slotsData.js';
import { el, inspectPlayerUrl } from '../utils/dom.js';
import { attachInertialHorizontalScroll } from '../utils/inertialScroll.js';
import { setPlayerActive } from '../utils/scrollbar.js';

export function createAnimeWatchOrderSection({ slot, state, onNavigate }) {
  const watchOrderSlots = getWatchOrderSlots(SLOTS_DATA, slot.id);
  if (watchOrderSlots.length === 0) return null;

  const watchOrderSection = el('section', 'anime-section-card');
  watchOrderSection.id = 'anime-watch-order-section';
  const watchHeader = el('div', 'anime-section-header');
  watchHeader.appendChild(el('h2', 'section-heading', t('anime.watchOrder')));
  const toggleOrderBtn = el(
    'button',
    'btn btn-secondary btn-sm',
    state.watchOrderExpanded ? t('anime.hide') : t('anime.show')
  );
  toggleOrderBtn.type = 'button';
  toggleOrderBtn.id = 'anime-watch-order-toggle';
  toggleOrderBtn.setAttribute(
    'aria-expanded',
    state.watchOrderExpanded ? 'true' : 'false'
  );
  watchHeader.appendChild(toggleOrderBtn);
  watchOrderSection.appendChild(watchHeader);

  const watchPanel = el('div', 'watch-order-panel');
  watchPanel.id = 'anime-watch-order-panel';
  watchPanel.hidden = !state.watchOrderExpanded;

  const orderTrack = el('div', 'carousel-track watch-order-carousel');
  orderTrack.id = 'anime-watch-order-track';
  orderTrack.setAttribute('role', 'list');

  watchOrderSlots.forEach((relatedSlot) => {
    const isCurrent = relatedSlot.id === slot.id;
    const relatedTitle = getSlotTitle(relatedSlot);
    const typeLabel = translateType(relatedSlot.type);

    const card = el(
      'article',
      isCurrent
        ? 'poster-card watch-order-card is-current'
        : 'poster-card watch-order-card'
    );
    card.setAttribute('role', 'listitem');
    card.dataset.slotId = String(relatedSlot.id);
    if (isCurrent) {
      card.setAttribute('aria-current', 'page');
    }

    const trigger = el(
      isCurrent ? 'div' : 'button',
      'poster-trigger watch-order-trigger'
    );
    if (!isCurrent) {
      trigger.type = 'button';
      trigger.setAttribute(
        'aria-label',
        t('anime.watchOrderOpenAria', { title: relatedTitle })
      );
    }

    const frame = el('div', 'poster-box watch-order-poster-frame');
    const img = el('img', 'poster-img');
    img.src = relatedSlot.poster;
    img.alt = relatedTitle;
    img.loading = 'lazy';
    img.decoding = 'async';
    img.draggable = false;
    img.addEventListener('error', () => img.classList.add('is-missing'));
    frame.appendChild(img);

    if (isCurrent) {
      frame.appendChild(
        el('span', 'watch-order-current-badge', t('anime.watchOrderCurrent'))
      );
    }

    if (typeLabel) {
      frame.appendChild(el('span', 'watch-order-type-badge', typeLabel));
    }

    const titleOverlay = el('div', 'poster-title-overlay');
    titleOverlay.appendChild(el('span', 'poster-title', relatedTitle));
    frame.appendChild(titleOverlay);

    trigger.appendChild(frame);
    card.appendChild(trigger);

    if (!isCurrent) {
      trigger.addEventListener('click', () => {
        onNavigate('anime', { animeId: relatedSlot.id });
      });
    }

    orderTrack.appendChild(card);
  });

  let edgeRafId = 0;

  const updateWatchOrderFades = () => {
    edgeRafId = 0;
    if (!orderTrack.isConnected || watchPanel.hidden) return;
    const trackRect = orderTrack.getBoundingClientRect();
    if (trackRect.width <= 0) return;
    const computed = window.getComputedStyle(orderTrack);
    const padLeft = parseFloat(computed.paddingLeft) || 0;
    const padRight = parseFloat(computed.paddingRight) || 0;
    const innerLeft = trackRect.left + padLeft - 2;
    const innerRight = trackRect.right - padRight + 2;

    orderTrack.querySelectorAll('.poster-card').forEach((cardEl) => {
      const rect = cardEl.getBoundingClientRect();
      const fade = computeEdgeCardOpacity({
        cardLeft: rect.left,
        cardRight: rect.right,
        trackLeft: innerLeft,
        trackRight: innerRight,
      });
      cardEl.style.setProperty('--edge-fade', String(fade));
    });
  };

  const scheduleWatchOrderFadeUpdate = () => {
    if (edgeRafId || typeof window === 'undefined') return;
    edgeRafId = requestAnimationFrame(updateWatchOrderFades);
  };

  attachInertialHorizontalScroll(orderTrack, {
    wheelMultiplier: 0.42,
    friction: 0.91,
    maxVelocity: 90,
    onScrollMove: scheduleWatchOrderFadeUpdate,
  });

  orderTrack.addEventListener('scroll', scheduleWatchOrderFadeUpdate, {
    passive: true,
  });

  if (typeof window !== 'undefined') {
    const handleResize = () => {
      if (!orderTrack.isConnected) {
        window.removeEventListener('resize', handleResize);
        return;
      }
      scheduleWatchOrderFadeUpdate();
    };
    window.addEventListener('resize', handleResize, { passive: true });
    scheduleWatchOrderFadeUpdate();
  }

  watchPanel.appendChild(orderTrack);

  toggleOrderBtn.addEventListener('click', () => {
    state.watchOrderExpanded = !state.watchOrderExpanded;
    watchPanel.hidden = !state.watchOrderExpanded;
    toggleOrderBtn.textContent = state.watchOrderExpanded
      ? t('anime.hide')
      : t('anime.show');
    toggleOrderBtn.setAttribute(
      'aria-expanded',
      state.watchOrderExpanded ? 'true' : 'false'
    );
    if (state.watchOrderExpanded) {
      requestAnimationFrame(updateWatchOrderFades);
    }
  });
  watchOrderSection.appendChild(watchPanel);
  return watchOrderSection;
}

function resolveEpisodeCount(episodesValue) {
  const match = String(episodesValue ?? '').match(/\d+/);
  const parsed = match ? Number(match[0]) : 12;
  if (!Number.isFinite(parsed) || parsed < 1) return 12;
  return Math.min(200, parsed);
}

export function createAnimePlayerSection({ slot, displayTitle }) {
  const trailerSection = el('section', 'anime-section-card anime-player-section');
  trailerSection.id = 'anime-player-section';
  trailerSection.setAttribute('aria-label', t('anime.playerTitle'));

  const totalEpisodes = resolveEpisodeCount(slot.episodes);
  const voiceOptions = [
    { key: 'sub', label: t('anime.playerVoiceSub') },
    { key: 'anilibria', label: 'AniLibria' },
    { key: 'anidub', label: 'AniDUB' },
    { key: 'band', label: 'Studio Band' },
  ];

  let isPlaying = false;
  let activeEpisode = 1;
  let activeVoice = voiceOptions[0].key;

  const stage = el('div', 'anime-player-stage');

  const episodesPanel = el('aside', 'player-side-panel player-episodes-panel');
  episodesPanel.id = 'player-episodes-panel';
  const episodesInner = el('div', 'player-side-inner');

  const episodesList = el('div', 'player-episodes-list');
  episodesList.setAttribute('role', 'listbox');
  episodesList.setAttribute('aria-label', t('anime.playerEpisodes'));

  const episodeButtons = [];
  for (let ep = 1; ep <= totalEpisodes; ep += 1) {
    const epLabel =
      totalEpisodes === 1
        ? t('anime.playerMovieItem')
        : t('anime.playerEpisodeItem', { num: ep });
    const epBtn = el('button', 'player-side-btn player-ep-btn');
    epBtn.type = 'button';
    epBtn.dataset.episode = String(ep);
    epBtn.setAttribute('role', 'option');
    epBtn.appendChild(el('span', 'player-ep-label', epLabel));
    epBtn.addEventListener('click', () => {
      activeEpisode = ep;
      syncSideControls();
      if (isPlaying) renderTrailerBody();
    });
    episodeButtons.push(epBtn);
    episodesList.appendChild(epBtn);
  }
  episodesInner.appendChild(episodesList);
  episodesPanel.appendChild(episodesInner);

  const trailerWrap = el('div', 'trailer-frame-wrap');

  const optionsPanel = el('aside', 'player-side-panel player-options-panel');
  optionsPanel.id = 'player-options-panel';
  const optionsInner = el('div', 'player-side-inner');

  const voiceList = el('div', 'player-voice-list');
  voiceList.setAttribute('aria-label', t('anime.playerVoiceover'));
  const voiceButtons = voiceOptions.map((opt) => {
    const btn = el('button', 'player-side-btn player-voice-btn', opt.label);
    btn.type = 'button';
    btn.dataset.voice = opt.key;
    btn.addEventListener('click', () => {
      activeVoice = opt.key;
      syncSideControls();
      if (isPlaying) renderTrailerBody();
    });
    voiceList.appendChild(btn);
    return btn;
  });
  optionsInner.appendChild(voiceList);
  optionsPanel.appendChild(optionsInner);

  function syncSideControls() {
    episodeButtons.forEach((btn) => {
      const selected = Number(btn.dataset.episode) === activeEpisode;
      btn.classList.toggle('is-active', selected);
      btn.setAttribute('aria-selected', selected ? 'true' : 'false');
    });
    voiceButtons.forEach((btn) => {
      const selected = btn.dataset.voice === activeVoice;
      btn.classList.toggle('is-active', selected);
      btn.setAttribute('aria-pressed', selected ? 'true' : 'false');
    });
  }

  function renderTrailerBody() {
    trailerWrap.replaceChildren();
    trailerWrap.classList.toggle('is-playing', isPlaying);
    setPlayerActive(isPlaying);

    if (!isPlaying) {
      trailerWrap.appendChild(el('span', 'trailer-idle-text', t('anime.playerIdle')));
      return;
    }

    const inspected = inspectPlayerUrl(slot.trailerUrl);
    if (inspected.kind === 'video') {
      const video = document.createElement('video');
      video.className = 'trailer-video';
      video.src = inspected.normalizedUrl;
      video.controls = true;
      trailerWrap.appendChild(video);
      return;
    }

    if (inspected.kind === 'iframe') {
      const iframe = el('iframe', 'trailer-iframe');
      iframe.src = inspected.normalizedUrl;
      iframe.title = t('anime.playerIframeTitle', { title: displayTitle });
      iframe.allow = 'autoplay *; fullscreen *; picture-in-picture *';
      iframe.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
      trailerWrap.appendChild(iframe);
      return;
    }

    const voiceLabel =
      voiceOptions.find((v) => v.key === activeVoice)?.label || voiceOptions[0].label;
    const epLabel =
      totalEpisodes === 1
        ? t('anime.playerMovieItem')
        : t('anime.playerEpisodeItem', { num: activeEpisode });

    const activeStage = el('div', 'trailer-active-stage');
    activeStage.appendChild(
      el('div', 'trailer-active-title', `${displayTitle} — ${epLabel}`)
    );
    activeStage.appendChild(el('div', 'trailer-active-sub', voiceLabel));
    trailerWrap.appendChild(activeStage);
  }

  syncSideControls();
  renderTrailerBody();

  stage.appendChild(episodesPanel);
  stage.appendChild(trailerWrap);
  stage.appendChild(optionsPanel);
  trailerSection.appendChild(stage);

  return {
    section: trailerSection,
    openPlayer: () => {
      if (!isPlaying) {
        isPlaying = true;
        renderTrailerBody();
      }
      trailerSection.scrollIntoView({ behavior: 'smooth', block: 'center' });
    },
  };
}
