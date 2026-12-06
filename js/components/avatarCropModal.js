import { t } from '../i18n/index.js';
import {
  clearAvatarCropRect,
  computeNormalizedCrop,
  saveAvatarCropRect,
} from '../profile/avatarCropStore.js';
import {
  CROP_MAX_ZOOM,
  CROP_MIN_ZOOM,
  CROP_OUTPUT_SIZE,
  clampCropOffset,
  computeSourceCropRect,
  zoomAroundCenter,
} from '../utils/avatarCropMath.js';
import { el } from '../utils/dom.js';

const ZOOM_STEP = 0.25;
const DOUBLE_CLICK_ZOOM = 1.85;

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener('load', () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read file'));
      }
    });
    reader.addEventListener('error', () => reject(new Error('FileReader error')));
    reader.readAsDataURL(file);
  });
}

function loadImage(src, { crossOrigin = '' } = {}) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (crossOrigin) {
      img.crossOrigin = crossOrigin;
    }
    img.decoding = 'async';
    img.addEventListener('load', () => resolve(img));
    img.addEventListener('error', () => reject(new Error('Image load failed')));
    img.src = src;
  });
}

function renderCroppedDataUrl(img, cropRect, outputSize = CROP_OUTPUT_SIZE) {
  const canvas = document.createElement('canvas');
  canvas.width = outputSize;
  canvas.height = outputSize;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D unavailable');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(
    img,
    cropRect.sx,
    cropRect.sy,
    cropRect.sw,
    cropRect.sh,
    0,
    0,
    outputSize,
    outputSize
  );

  let dataUrl = canvas.toDataURL('image/webp', 0.88);
  if (!dataUrl.startsWith('data:image/webp')) {
    dataUrl = canvas.toDataURL('image/jpeg', 0.88);
  }
  return dataUrl;
}

export async function openAvatarCropModal(source, { outputSize = CROP_OUTPUT_SIZE } = {}) {
  if (typeof document === 'undefined') return null;

  const isFile = typeof File !== 'undefined' && source instanceof File;
  const fileMime = isFile ? String(source.type || '').toLowerCase() : '';
  const fileName = isFile ? String(source.name || '') : '';
  const isGifFile = isFile && (fileMime === 'image/gif' || /\.gif$/i.test(fileName));

  let rawSrc = isFile ? await readFileAsDataUrl(source) : String(source || '').trim();
  if (!rawSrc) return null;

  if (isGifFile && /^data:(application\/octet-stream)?;base64,/i.test(rawSrc)) {
    rawSrc = rawSrc.replace(/^data:[^,]*;base64,/i, 'data:image/gif;base64,');
  }

  const isGif =
    isGifFile ||
    /\.gif(\?|#|$)/i.test(rawSrc) ||
    rawSrc.toLowerCase().startsWith('data:image/gif');

  const isHttp = /^https?:\/\//i.test(rawSrc);
  const loadedImg = await loadImage(rawSrc, {
    crossOrigin: isHttp ? 'anonymous' : '',
  });
  const naturalWidth = loadedImg.naturalWidth || loadedImg.width || 1;
  const naturalHeight = loadedImg.naturalHeight || loadedImg.height || 1;

  return new Promise((resolve) => {
    const existing = document.getElementById('avatar-crop-backdrop');
    if (existing) existing.remove();

    const backdrop = el('div', 'avatar-crop-backdrop');
    backdrop.id = 'avatar-crop-backdrop';

    const modal = el('div', 'avatar-crop-modal');
    modal.id = 'avatar-crop-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'avatar-crop-title');

    const header = el('div', 'avatar-crop-header');
    const title = el('h2', 'avatar-crop-title', t('avatarCrop.title'));
    title.id = 'avatar-crop-title';
    const closeBtn = el('button', 'modal-close-x', '×');
    closeBtn.type = 'button';
    closeBtn.id = 'avatar-crop-close-btn';
    closeBtn.setAttribute('aria-label', t('avatarCrop.closeAria'));
    header.appendChild(title);
    header.appendChild(closeBtn);
    modal.appendChild(header);

    const stage = el('div', 'avatar-crop-stage');
    stage.id = 'avatar-crop-stage';

    const previewImg = document.createElement('img');
    previewImg.className = 'avatar-crop-image';
    previewImg.id = 'avatar-crop-image';
    previewImg.src = rawSrc;
    previewImg.alt = '';
    previewImg.draggable = false;

    const maskHole = el('div', 'avatar-crop-mask');
    maskHole.id = 'avatar-crop-mask';
    maskHole.setAttribute('aria-hidden', 'true');

    const gridOverlay = el('div', 'avatar-crop-grid');
    gridOverlay.setAttribute('aria-hidden', 'true');
    maskHole.appendChild(gridOverlay);

    stage.appendChild(previewImg);
    stage.appendChild(maskHole);
    modal.appendChild(stage);

    const controls = el('div', 'avatar-crop-controls');
    const zoomRow = el('div', 'avatar-crop-zoom-row');

    const zoomOutBtn = el('button', 'avatar-crop-zoom-btn', '−');
    zoomOutBtn.type = 'button';
    zoomOutBtn.id = 'avatar-crop-zoom-out';
    zoomOutBtn.setAttribute('aria-label', t('avatarCrop.zoomOutAria'));

    const zoomSlider = document.createElement('input');
    zoomSlider.type = 'range';
    zoomSlider.className = 'avatar-crop-zoom-slider';
    zoomSlider.id = 'avatar-crop-zoom-slider';
    zoomSlider.min = String(CROP_MIN_ZOOM);
    zoomSlider.max = String(CROP_MAX_ZOOM);
    zoomSlider.step = '0.01';
    zoomSlider.value = String(CROP_MIN_ZOOM);
    zoomSlider.setAttribute('aria-label', t('avatarCrop.zoomLabel'));

    const zoomInBtn = el('button', 'avatar-crop-zoom-btn', '+');
    zoomInBtn.type = 'button';
    zoomInBtn.id = 'avatar-crop-zoom-in';
    zoomInBtn.setAttribute('aria-label', t('avatarCrop.zoomInAria'));

    const resetBtn = el('button', 'btn btn-secondary btn-sm avatar-crop-reset-btn', t('avatarCrop.reset'));
    resetBtn.type = 'button';
    resetBtn.id = 'avatar-crop-reset-btn';

    zoomRow.appendChild(zoomOutBtn);
    zoomRow.appendChild(zoomSlider);
    zoomRow.appendChild(zoomInBtn);
    zoomRow.appendChild(resetBtn);

    const hintEl = el('p', 'avatar-crop-hint', t('avatarCrop.hint'));
    controls.appendChild(zoomRow);
    controls.appendChild(hintEl);
    modal.appendChild(controls);

    const actions = el('div', 'avatar-crop-actions');
    const cancelBtn = el('button', 'btn btn-secondary btn-sm', t('avatarCrop.cancel'));
    cancelBtn.type = 'button';
    cancelBtn.id = 'avatar-crop-cancel-btn';

    const applyBtn = el('button', 'btn btn-primary btn-sm', t('avatarCrop.apply'));
    applyBtn.type = 'button';
    applyBtn.id = 'avatar-crop-apply-btn';

    actions.appendChild(cancelBtn);
    if (isGif) {
      const keepGifBtn = el('button', 'btn btn-secondary btn-sm', t('avatarCrop.keepGif'));
      keepGifBtn.type = 'button';
      keepGifBtn.id = 'avatar-crop-keep-gif-btn';
      keepGifBtn.addEventListener('click', () => {
        clearAvatarCropRect(rawSrc);
        finish(rawSrc);
      });
      actions.appendChild(keepGifBtn);
    }
    actions.appendChild(applyBtn);
    modal.appendChild(actions);

    backdrop.appendChild(modal);
    document.body.appendChild(backdrop);

    let zoom = CROP_MIN_ZOOM;
    let offsetX = 0;
    let offsetY = 0;
    let activePointerId = null;
    let dragStartX = 0;
    let dragStartY = 0;
    let dragOriginX = 0;
    let dragOriginY = 0;

    function getHoleSize() {
      const rect = maskHole.getBoundingClientRect();
      return Math.max(120, Math.round(rect.width || 248));
    }

    function syncPreview() {
      const holeSize = getHoleSize();
      const clamped = clampCropOffset({
        naturalWidth,
        naturalHeight,
        holeSize,
        zoom,
        offsetX,
        offsetY,
      });
      zoom = clamped.zoom;
      offsetX = clamped.offsetX;
      offsetY = clamped.offsetY;

      previewImg.style.width = `${clamped.renderedWidth}px`;
      previewImg.style.height = `${clamped.renderedHeight}px`;
      previewImg.style.transform = `translate3d(calc(-50% + ${offsetX.toFixed(2)}px), calc(-50% + ${offsetY.toFixed(2)}px), 0)`;

      zoomSlider.value = zoom.toFixed(2);
      zoomOutBtn.disabled = zoom <= CROP_MIN_ZOOM + 0.001;
      zoomInBtn.disabled = zoom >= CROP_MAX_ZOOM - 0.001;
      resetBtn.disabled =
        zoom <= CROP_MIN_ZOOM + 0.001 &&
        Math.abs(offsetX) < 0.5 &&
        Math.abs(offsetY) < 0.5;
    }

    function applyZoom(nextZoom) {
      const holeSize = getHoleSize();
      const updated = zoomAroundCenter({
        naturalWidth,
        naturalHeight,
        holeSize,
        prevZoom: zoom,
        nextZoom,
        offsetX,
        offsetY,
      });
      zoom = updated.zoom;
      offsetX = updated.offsetX;
      offsetY = updated.offsetY;
      syncPreview();
    }

    function onPointerDown(event) {
      if (event.button !== 0 && event.pointerType === 'mouse') return;
      activePointerId = event.pointerId;
      dragStartX = event.clientX;
      dragStartY = event.clientY;
      dragOriginX = offsetX;
      dragOriginY = offsetY;
      stage.classList.add('is-dragging');
      try {
        stage.setPointerCapture(event.pointerId);
      } catch {

      }
      event.preventDefault();
    }

    function onPointerMove(event) {
      if (activePointerId === null || event.pointerId !== activePointerId) return;
      offsetX = dragOriginX + (event.clientX - dragStartX);
      offsetY = dragOriginY + (event.clientY - dragStartY);
      syncPreview();
    }

    function endDrag(event) {
      if (activePointerId === null) return;
      if (event && event.pointerId !== activePointerId) return;
      activePointerId = null;
      stage.classList.remove('is-dragging');
    }

    function onWheel(event) {
      event.preventDefault();
      const delta = event.deltaY < 0 ? 0.16 : -0.16;
      applyZoom(zoom + delta);
    }

    function onDoubleClick() {
      applyZoom(zoom > CROP_MIN_ZOOM + 0.15 ? CROP_MIN_ZOOM : DOUBLE_CLICK_ZOOM);
    }

    function onKeyDown(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        finish(null);
      } else if (event.key === '+' || event.key === '=') {
        applyZoom(zoom + ZOOM_STEP);
      } else if (event.key === '-') {
        applyZoom(zoom - ZOOM_STEP);
      }
    }

    function onResize() {
      syncPreview();
    }

    let settled = false;
    function finish(result) {
      if (settled) return;
      settled = true;
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
      backdrop.remove();
      resolve(result);
    }

    stage.addEventListener('pointerdown', onPointerDown);
    stage.addEventListener('pointermove', onPointerMove);
    stage.addEventListener('pointerup', endDrag);
    stage.addEventListener('pointercancel', endDrag);
    stage.addEventListener('wheel', onWheel, { passive: false });
    stage.addEventListener('dblclick', onDoubleClick);

    zoomSlider.addEventListener('input', () => {
      applyZoom(Number(zoomSlider.value));
    });
    zoomOutBtn.addEventListener('click', () => applyZoom(zoom - ZOOM_STEP));
    zoomInBtn.addEventListener('click', () => applyZoom(zoom + ZOOM_STEP));
    resetBtn.addEventListener('click', () => {
      zoom = CROP_MIN_ZOOM;
      offsetX = 0;
      offsetY = 0;
      syncPreview();
    });

    closeBtn.addEventListener('click', () => finish(null));
    cancelBtn.addEventListener('click', () => finish(null));
    backdrop.addEventListener('click', (event) => {
      if (event.target === backdrop) finish(null);
    });

    applyBtn.addEventListener('click', () => {
      try {
        const holeSize = getHoleSize();
        const cropRect = computeSourceCropRect({
          naturalWidth,
          naturalHeight,
          holeSize,
          zoom,
          offsetX,
          offsetY,
        });
        if (isGif) {
          const normCrop = computeNormalizedCrop(cropRect, naturalWidth, naturalHeight);
          saveAvatarCropRect(rawSrc, normCrop);
          finish(rawSrc);
          return;
        }
        const croppedDataUrl = renderCroppedDataUrl(loadedImg, cropRect, outputSize);
        finish(croppedDataUrl);
      } catch {
        finish(rawSrc);
      }
    });

    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize);

    syncPreview();
    applyBtn.focus();
  });
}
