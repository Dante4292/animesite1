import { t } from '../i18n/index.js';

export function computeEdgeCardOpacity({
  cardLeft,
  cardRight,
  trackLeft,
  trackRight,
  minOpacity = 0.14,
}) {
  if (cardRight <= trackLeft || cardLeft >= trackRight) {
    return minOpacity;
  }
  const cardWidth = Math.max(1, cardRight - cardLeft);
  const visibleWidth = Math.max(
    0,
    Math.min(cardRight, trackRight) - Math.max(cardLeft, trackLeft)
  );
  const visibleRatio = Math.max(0, Math.min(1, visibleWidth / cardWidth));
  if (visibleRatio >= 0.995) {
    return 1;
  }
  return Number(
    (minOpacity + (1 - minOpacity) * Math.pow(visibleRatio, 0.85)).toFixed(3)
  );
}

export function createRecommendationsSection({
  slots,
  createPosterCard,
  onScrollMove,
}) {
  const section = document.createElement('section');
  section.className = 'home-carousel-section';
  section.setAttribute('aria-label', t('home.recommendations'));

  const track = document.createElement('div');
  track.className = 'carousel-track';
  track.id = 'home-carousel-track';

  slots.slice(0, 10).forEach((slot, index) => {
    const card = createPosterCard(slot, { priority: index < 5 });
    card.style.setProperty('--stagger-i', String(index));
    track.appendChild(card);
  });

  let isDragging = false;
  let startX = 0;
  let startScrollLeft = 0;
  let draggedDistance = 0;
  let lastPointerX = 0;
  let lastPointerTime = 0;
  let dragVelocity = 0;

  let scrollPos = track.scrollLeft;
  let velocity = 0;
  let rafId = 0;
  let lastFrameTime = 0;

  let edgeRafId = 0;
  let cachedPadLeft = 0;
  let cachedPadRight = 0;
  let paddingMeasured = false;
  let cardNodes = [];

  function measureTrackPadding() {
    const computed = window.getComputedStyle(track);
    cachedPadLeft = parseFloat(computed.paddingLeft) || 0;
    cachedPadRight = parseFloat(computed.paddingRight) || 0;
    paddingMeasured = true;
    cardNodes = Array.from(track.querySelectorAll('.poster-card'));
  }

  function updateCardEdgeFades() {
    edgeRafId = 0;
    if (!track.isConnected) return;
    const trackRect = track.getBoundingClientRect();
    if (trackRect.width <= 0) return;

    if (!paddingMeasured) {
      measureTrackPadding();
    }
    const innerLeft = trackRect.left + cachedPadLeft - 2;
    const innerRight = trackRect.right - cachedPadRight + 2;

    for (let i = 0; i < cardNodes.length; i += 1) {
      const cardEl = cardNodes[i];
      const rect = cardEl.getBoundingClientRect();
      const fade = computeEdgeCardOpacity({
        cardLeft: rect.left,
        cardRight: rect.right,
        trackLeft: innerLeft,
        trackRight: innerRight,
      });
      cardEl.style.setProperty('--edge-fade', String(fade));
    }
  }

  function scheduleEdgeFadeUpdate() {
    if (edgeRafId) return;
    edgeRafId = requestAnimationFrame(updateCardEdgeFades);
  }

  const notifyScrollMove = () => {
    scheduleEdgeFadeUpdate();
    if (typeof onScrollMove === 'function') {
      onScrollMove();
    }
  };

  function stopInertia() {
    velocity = 0;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    track.classList.remove('is-inertial');
  }

  function stepInertia(now) {
    if (!track.isConnected || isDragging) {
      rafId = 0;
      track.classList.remove('is-inertial');
      return;
    }

    const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
    const dtFrames = Math.min(3, Math.max(0.25, (now - lastFrameTime) / 16.67));
    lastFrameTime = now;

    scrollPos += velocity * dtFrames;

    if (scrollPos <= 0) {
      scrollPos = 0;
      velocity = 0;
    } else if (scrollPos >= maxScroll) {
      scrollPos = maxScroll;
      velocity = 0;
    }

    track.scrollLeft = scrollPos;
    velocity *= Math.pow(0.91, dtFrames);
    notifyScrollMove();

    if (Math.abs(velocity) < 0.25) {
      velocity = 0;
      rafId = 0;
      track.classList.remove('is-inertial');
      return;
    }

    rafId = requestAnimationFrame(stepInertia);
  }

  function startInertia(initialVelocity) {
    const clamped = Math.max(-95, Math.min(95, initialVelocity));
    if (Math.abs(clamped) < 0.4) return;
    if (!rafId) {
      scrollPos = track.scrollLeft;
      lastFrameTime = performance.now();
    }
    velocity = clamped;
    track.classList.add('is-inertial');
    if (!rafId) {
      rafId = requestAnimationFrame(stepInertia);
    }
  }

  track.addEventListener(
    'wheel',
    (event) => {
      const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
      if (maxScroll <= 0) return;

      let rawDelta =
        Math.abs(event.deltaY) >= Math.abs(event.deltaX)
          ? event.deltaY
          : event.deltaX;
      if (event.deltaMode === 1) {
        rawDelta *= 32;
      } else if (event.deltaMode === 2) {
        rawDelta *= track.clientWidth * 0.8;
      }
      if (rawDelta === 0) return;

      const atStart = track.scrollLeft <= 0 && rawDelta < 0 && velocity >= -0.2;
      const atEnd =
        track.scrollLeft >= maxScroll - 0.5 && rawDelta > 0 && velocity <= 0.2;
      if (atStart || atEnd) return;

      event.preventDefault();
      if (!rafId) {
        scrollPos = track.scrollLeft;
      }
      startInertia(velocity + rawDelta * 0.22);
    },
    { passive: false }
  );

  track.addEventListener('mousedown', (event) => {
    if (event.button !== 0) return;
    stopInertia();
    isDragging = true;
    startX = event.clientX;
    startScrollLeft = track.scrollLeft;
    draggedDistance = 0;
    lastPointerX = event.clientX;
    lastPointerTime = performance.now();
    dragVelocity = 0;
    track.classList.add('is-dragging');
  });

  const handleMouseMove = (event) => {
    if (!isDragging) return;
    if (!track.isConnected) {
      isDragging = false;
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', stopDragging);
      window.removeEventListener('blur', stopDragging);
      return;
    }
    const now = performance.now();
    const dxTotal = event.clientX - startX;
    const dxStep = event.clientX - lastPointerX;
    const dt = Math.max(1, now - lastPointerTime);

    draggedDistance = Math.max(draggedDistance, Math.abs(dxTotal));
    if (draggedDistance >= 4) {
      notifyScrollMove();
    }

    track.scrollLeft = startScrollLeft - dxTotal;
    scrollPos = track.scrollLeft;

    const instantVel = (-dxStep / dt) * 16.67;
    dragVelocity = dragVelocity * 0.55 + instantVel * 0.45;
    lastPointerX = event.clientX;
    lastPointerTime = now;
  };

  const stopDragging = () => {
    if (!isDragging) return;
    isDragging = false;
    track.classList.remove('is-dragging');
    const elapsedSinceMove = performance.now() - lastPointerTime;
    if (elapsedSinceMove < 90 && Math.abs(dragVelocity) > 0.8) {
      startInertia(dragVelocity);
    }
  };

  window.addEventListener('mousemove', handleMouseMove);
  window.addEventListener('mouseup', stopDragging);
  window.addEventListener('blur', stopDragging);

  track.addEventListener(
    'click',
    (event) => {
      if (draggedDistance >= 6) {
        event.preventDefault();
        event.stopPropagation();
        draggedDistance = 0;
      }
    },
    true
  );

  const handleResize = () => {
    if (!track.isConnected) {
      window.removeEventListener('resize', handleResize);
      return;
    }
    paddingMeasured = false;
    scheduleEdgeFadeUpdate();
  };

  track.addEventListener('scroll', notifyScrollMove, { passive: true });
  window.addEventListener('resize', handleResize, { passive: true });
  requestAnimationFrame(updateCardEdgeFades);

  section.appendChild(track);
  return section;
}
