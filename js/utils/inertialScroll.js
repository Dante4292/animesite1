export function attachInertialHorizontalScroll(
  container,
  { wheelMultiplier = 0.24, friction = 0.9, maxVelocity = 85, onScrollMove } = {}
) {
  if (!container) return { stop: () => {} };

  const notifyScrollMove = () => {
    if (typeof onScrollMove === 'function') {
      onScrollMove();
    }
  };

  let isDragging = false;
  let startX = 0;
  let startScrollLeft = 0;
  let draggedDistance = 0;
  let lastPointerX = 0;
  let lastPointerTime = 0;
  let dragVelocity = 0;

  let scrollPos = container.scrollLeft;
  let velocity = 0;
  let rafId = 0;
  let lastFrameTime = 0;

  function stopInertia() {
    velocity = 0;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    container.classList.remove('is-inertial');
  }

  function stepInertia(now) {
    if (!container.isConnected || isDragging) {
      rafId = 0;
      container.classList.remove('is-inertial');
      return;
    }

    const maxScroll = Math.max(0, container.scrollWidth - container.clientWidth);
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

    container.scrollLeft = scrollPos;
    velocity *= Math.pow(friction, dtFrames);
    notifyScrollMove();

    if (Math.abs(velocity) < 0.22) {
      velocity = 0;
      rafId = 0;
      container.classList.remove('is-inertial');
      return;
    }

    rafId = requestAnimationFrame(stepInertia);
  }

  function startInertia(initialVelocity) {
    const clamped = Math.max(-maxVelocity, Math.min(maxVelocity, initialVelocity));
    if (Math.abs(clamped) < 0.35) return;
    if (!rafId) {
      scrollPos = container.scrollLeft;
      lastFrameTime = performance.now();
    }
    velocity = clamped;
    container.classList.add('is-inertial');
    if (!rafId) {
      rafId = requestAnimationFrame(stepInertia);
    }
  }

  container.addEventListener(
    'wheel',
    (event) => {
      const maxScroll = Math.max(0, container.scrollWidth - container.clientWidth);
      if (maxScroll <= 0) return;

      let rawDelta =
        Math.abs(event.deltaY) >= Math.abs(event.deltaX)
          ? event.deltaY
          : event.deltaX;
      if (event.deltaMode === 1) {
        rawDelta *= 32;
      } else if (event.deltaMode === 2) {
        rawDelta *= container.clientWidth * 0.8;
      }
      if (rawDelta === 0) return;

      const atStart =
        container.scrollLeft <= 0 && rawDelta < 0 && velocity >= -0.2;
      const atEnd =
        container.scrollLeft >= maxScroll - 0.5 &&
        rawDelta > 0 &&
        velocity <= 0.2;
      if (atStart || atEnd) return;

      event.preventDefault();
      if (!rafId) {
        scrollPos = container.scrollLeft;
      }
      startInertia(velocity + rawDelta * wheelMultiplier);
    },
    { passive: false }
  );

  container.addEventListener('mousedown', (event) => {
    if (event.button !== 0) return;
    const maxScroll = Math.max(0, container.scrollWidth - container.clientWidth);
    if (maxScroll <= 0) return;

    stopInertia();
    isDragging = true;
    startX = event.clientX;
    startScrollLeft = container.scrollLeft;
    draggedDistance = 0;
    lastPointerX = event.clientX;
    lastPointerTime = performance.now();
    dragVelocity = 0;
    container.classList.add('is-dragging');
  });

  const handleMouseMove = (event) => {
    if (!isDragging) return;
    if (!container.isConnected) {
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
    container.scrollLeft = startScrollLeft - dxTotal;
    scrollPos = container.scrollLeft;
    notifyScrollMove();

    const instantVel = (-dxStep / dt) * 16.67;
    dragVelocity = dragVelocity * 0.55 + instantVel * 0.45;
    lastPointerX = event.clientX;
    lastPointerTime = now;
  };

  const stopDragging = () => {
    if (!isDragging) return;
    isDragging = false;
    container.classList.remove('is-dragging');
    const elapsedSinceMove = performance.now() - lastPointerTime;
    if (elapsedSinceMove < 95 && Math.abs(dragVelocity) > 0.7) {
      startInertia(dragVelocity);
    }
  };

  window.addEventListener('mousemove', handleMouseMove);
  window.addEventListener('mouseup', stopDragging);
  window.addEventListener('blur', stopDragging);

  container.addEventListener(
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

  return { stop: stopInertia };
}
