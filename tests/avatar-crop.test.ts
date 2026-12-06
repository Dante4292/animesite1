import test from 'node:test';
import assert from 'node:assert/strict';

import {
  CROP_MAX_ZOOM,
  CROP_MIN_ZOOM,
  clampCropOffset,
  computeBaseCoverSize,
  computeSourceCropRect,
  zoomAroundCenter,
} from '../js/utils/avatarCropMath.js';

test('computeBaseCoverSize covers crop hole minimally for landscape, portrait, and square images', () => {
  const landscape = computeBaseCoverSize(1000, 500, 250);
  assert.equal(landscape.baseWidth, 500);
  assert.equal(landscape.baseHeight, 250);

  const portrait = computeBaseCoverSize(500, 1000, 250);
  assert.equal(portrait.baseWidth, 250);
  assert.equal(portrait.baseHeight, 500);

  const square = computeBaseCoverSize(400, 400, 200);
  assert.equal(square.baseWidth, 200);
  assert.equal(square.baseHeight, 200);
});

test('clampCropOffset strictly prevents exposing blank edges outside image bounds', () => {
  const clamped = clampCropOffset({
    naturalWidth: 1000,
    naturalHeight: 500,
    holeSize: 250,
    zoom: 1,
    offsetX: 999,
    offsetY: -999,
  });
  assert.equal(clamped.offsetX, 125);
  assert.equal(clamped.offsetY, 0);

  const zoomed = clampCropOffset({
    naturalWidth: 500,
    naturalHeight: 500,
    holeSize: 200,
    zoom: 2,
    offsetX: -500,
    offsetY: 500,
  });
  assert.equal(zoomed.offsetX, -100);
  assert.equal(zoomed.offsetY, 100);
  assert.equal(zoomed.zoom, 2);

  const overZoom = clampCropOffset({
    naturalWidth: 500,
    naturalHeight: 500,
    holeSize: 200,
    zoom: 10,
  });
  assert.equal(overZoom.zoom, CROP_MAX_ZOOM);

  const underZoom = clampCropOffset({
    naturalWidth: 500,
    naturalHeight: 500,
    holeSize: 200,
    zoom: 0.2,
  });
  assert.equal(underZoom.zoom, CROP_MIN_ZOOM);
});

test('zoomAroundCenter scales pan offset proportionally and clamps when zooming out', () => {
  const zoomedIn = zoomAroundCenter({
    naturalWidth: 1000,
    naturalHeight: 1000,
    holeSize: 200,
    prevZoom: 2,
    nextZoom: 4,
    offsetX: 50,
    offsetY: -40,
  });
  assert.equal(zoomedIn.offsetX, 100);
  assert.equal(zoomedIn.offsetY, -80);

  const zoomedOut = zoomAroundCenter({
    naturalWidth: 1000,
    naturalHeight: 1000,
    holeSize: 200,
    prevZoom: 3,
    nextZoom: 1,
    offsetX: 180,
    offsetY: -180,
  });
  assert.equal(zoomedOut.offsetX, 0);
  assert.equal(zoomedOut.offsetY, 0);
});

test('computeSourceCropRect maps centered, edge-panned, and zoomed areas accurately to source pixels', () => {
  const centered = computeSourceCropRect({
    naturalWidth: 1000,
    naturalHeight: 500,
    holeSize: 250,
    zoom: 1,
    offsetX: 0,
    offsetY: 0,
  });
  assert.deepEqual(centered, { sx: 250, sy: 0, sw: 500, sh: 500 });

  const leftEdge = computeSourceCropRect({
    naturalWidth: 1000,
    naturalHeight: 500,
    holeSize: 250,
    zoom: 1,
    offsetX: 125,
    offsetY: 0,
  });
  assert.deepEqual(leftEdge, { sx: 0, sy: 0, sw: 500, sh: 500 });

  const rightEdge = computeSourceCropRect({
    naturalWidth: 1000,
    naturalHeight: 500,
    holeSize: 250,
    zoom: 1,
    offsetX: -125,
    offsetY: 0,
  });
  assert.deepEqual(rightEdge, { sx: 500, sy: 0, sw: 500, sh: 500 });

  const zoomedCenter = computeSourceCropRect({
    naturalWidth: 1000,
    naturalHeight: 500,
    holeSize: 250,
    zoom: 2,
    offsetX: 0,
    offsetY: 0,
  });
  assert.deepEqual(zoomedCenter, { sx: 375, sy: 125, sw: 250, sh: 250 });
});

test('avatarCropStore normalizes, saves, reads, and clears animated GIF crop rectangles', async () => {
  const {
    clearAvatarCropRect,
    computeNormalizedCrop,
    getAvatarCropRect,
    saveAvatarCropRect,
  } = await import('../js/profile/avatarCropStore.js');

  const gifDataUrl = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
  const norm = computeNormalizedCrop({ sx: 150, sy: 50, sw: 100, sh: 100 }, 400, 200);
  assert.deepEqual(norm, { x: 0.375, y: 0.25, w: 0.25, h: 0.5 });

  const saved = saveAvatarCropRect(gifDataUrl, norm);
  assert.deepEqual(saved, { x: 0.375, y: 0.25, w: 0.25, h: 0.5 });
  assert.deepEqual(getAvatarCropRect(gifDataUrl), { x: 0.375, y: 0.25, w: 0.25, h: 0.5 });

  clearAvatarCropRect(gifDataUrl);
  assert.equal(getAvatarCropRect(gifDataUrl), null);
});
