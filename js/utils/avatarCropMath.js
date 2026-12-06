export const CROP_MIN_ZOOM = 1;
export const CROP_MAX_ZOOM = 4;
export const CROP_DEFAULT_HOLE_SIZE = 248;
export const CROP_OUTPUT_SIZE = 384;

export function clampNumber(value, min, max) {
  const num = Number(value);
  if (!Number.isFinite(num)) return min === 0 ? 0 : min;
  const clamped = Math.min(max, Math.max(min, num));
  return clamped === 0 ? 0 : clamped;
}

export function computeBaseCoverSize(
  naturalWidth,
  naturalHeight,
  holeSize = CROP_DEFAULT_HOLE_SIZE
) {
  const w = Number(naturalWidth);
  const h = Number(naturalHeight);
  const hole = Math.max(32, Number(holeSize) || CROP_DEFAULT_HOLE_SIZE);

  if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) {
    return { baseWidth: hole, baseHeight: hole, baseScale: 1 };
  }

  const baseScale = Math.max(hole / w, hole / h);
  return {
    baseWidth: w * baseScale,
    baseHeight: h * baseScale,
    baseScale,
  };
}

export function clampCropOffset({
  naturalWidth,
  naturalHeight,
  holeSize = CROP_DEFAULT_HOLE_SIZE,
  zoom = CROP_MIN_ZOOM,
  offsetX = 0,
  offsetY = 0,
}) {
  const hole = Math.max(32, Number(holeSize) || CROP_DEFAULT_HOLE_SIZE);
  const safeZoom = clampNumber(zoom, CROP_MIN_ZOOM, CROP_MAX_ZOOM);
  const { baseWidth, baseHeight } = computeBaseCoverSize(
    naturalWidth,
    naturalHeight,
    hole
  );

  const renderedWidth = baseWidth * safeZoom;
  const renderedHeight = baseHeight * safeZoom;
  const maxOffsetX = Math.max(0, (renderedWidth - hole) / 2);
  const maxOffsetY = Math.max(0, (renderedHeight - hole) / 2);

  return {
    zoom: safeZoom,
    offsetX: clampNumber(offsetX, -maxOffsetX, maxOffsetX),
    offsetY: clampNumber(offsetY, -maxOffsetY, maxOffsetY),
    renderedWidth,
    renderedHeight,
    maxOffsetX,
    maxOffsetY,
  };
}

export function zoomAroundCenter({
  naturalWidth,
  naturalHeight,
  holeSize = CROP_DEFAULT_HOLE_SIZE,
  prevZoom = CROP_MIN_ZOOM,
  nextZoom = CROP_MIN_ZOOM,
  offsetX = 0,
  offsetY = 0,
}) {
  const safePrev = clampNumber(prevZoom, CROP_MIN_ZOOM, CROP_MAX_ZOOM);
  const safeNext = clampNumber(nextZoom, CROP_MIN_ZOOM, CROP_MAX_ZOOM);
  const factor = safeNext / safePrev;

  return clampCropOffset({
    naturalWidth,
    naturalHeight,
    holeSize,
    zoom: safeNext,
    offsetX: (Number(offsetX) || 0) * factor,
    offsetY: (Number(offsetY) || 0) * factor,
  });
}

export function computeSourceCropRect({
  naturalWidth,
  naturalHeight,
  holeSize = CROP_DEFAULT_HOLE_SIZE,
  zoom = CROP_MIN_ZOOM,
  offsetX = 0,
  offsetY = 0,
}) {
  const nw = Math.max(1, Number(naturalWidth) || 1);
  const nh = Math.max(1, Number(naturalHeight) || 1);
  const hole = Math.max(32, Number(holeSize) || CROP_DEFAULT_HOLE_SIZE);

  const clamped = clampCropOffset({
    naturalWidth: nw,
    naturalHeight: nh,
    holeSize: hole,
    zoom,
    offsetX,
    offsetY,
  });

  const imgLeft = (hole - clamped.renderedWidth) / 2 + clamped.offsetX;
  const imgTop = (hole - clamped.renderedHeight) / 2 + clamped.offsetY;
  const scaleX = nw / clamped.renderedWidth;
  const scaleY = nh / clamped.renderedHeight;

  const sw = clampNumber(hole * scaleX, 1, nw);
  const sh = clampNumber(hole * scaleY, 1, nh);
  const sx = clampNumber(-imgLeft * scaleX, 0, Math.max(0, nw - sw));
  const sy = clampNumber(-imgTop * scaleY, 0, Math.max(0, nh - sh));

  return {
    sx,
    sy,
    sw,
    sh,
  };
}
