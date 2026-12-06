import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_SHAPE_MODE, SHAPE_MODE_OPTIONS, normalizeShapeMode } from '../js/theme/shapeMode.js';
import { computeCompressedDimensions, estimateDataUrlBytes } from '../js/utils/imageCompress.js';
import {
  DEFAULT_GRADIENT_COLOR_1,
  DEFAULT_GRADIENT_COLOR_2,
  DEFAULT_GRADIENT_FINISH,
  GRADIENT_FINISH_MODES,
  buildGradientCss,
  createDefaultGradientState,
  getGradientContrast,
  normalizeGradientState,
} from '../js/theme/gradientMode.js';
import { inspectPlayerUrl } from '../js/utils/dom.js';
import {
  ACCENT_OPTIONS,
  CORE_ACCENT_OPTIONS,
  DEFAULT_ACCENT,
  EXTRA_ACCENT_OPTIONS,
  computeHoverHex,
  getAccentContrastForHex,
  isCustomHexAccent,
  isExtraAccent,
  normalizeAccent,
  normalizeHexAccent,
} from '../js/theme/accents.js';
import {
  MAX_THEME_TEMPLATES,
  createThemeTemplate,
  getTemplatePreviewCss,
  normalizeThemeTemplates,
  saveThemeTemplate,
} from '../js/theme/themeTemplates.js';
import {
  MAX_GRADIENT_TEMPLATES,
  createGradientTemplate,
  getGradientTemplateCss,
  normalizeGradientTemplates,
  saveGradientTemplate,
} from '../js/theme/gradientTemplates.js';
import { extractDominantColorFromRgba } from '../js/theme/autoAccent.js';
import { computeEdgeCardOpacity } from '../js/home/recommendations.js';
import { computeReviewVerticalFade } from '../js/home/reviewsSection.js';
import { createRouteSnapshot, popRouteHistory, pushRouteHistory } from '../js/utils/navigationHistory.js';
import { SITE_SWITCH_LINKS } from '../js/pages/settingsPage.js';

test('ACCENT_OPTIONS provides 3 core + 7 extra dark-theme accents plus single custom HEX support', () => {
  const coreKeys = CORE_ACCENT_OPTIONS.map((item) => item.key);
  assert.deepEqual(coreKeys, ['crimson', 'aquamarine', 'purple']);

  const extraKeys = EXTRA_ACCENT_OPTIONS.map((item) => item.key);
  assert.deepEqual(extraKeys, [
    'orange',
    'blue',
    'yellow',
    'gray',
    'white',
    'olive',
    'soft-pink',
  ]);

  assert.equal(ACCENT_OPTIONS.length, 10);
  assert.equal(DEFAULT_ACCENT, 'purple');
  assert.equal(isExtraAccent('orange'), true);
  assert.equal(isExtraAccent('blue'), true);
  assert.equal(isExtraAccent('yellow'), true);
  assert.equal(isExtraAccent('crimson'), false);
  assert.equal(isExtraAccent('aquamarine'), false);
  assert.equal(isExtraAccent('purple'), false);
  assert.equal(normalizeAccent('aquamarine'), 'aquamarine');
  assert.equal(normalizeAccent('soft-pink'), 'soft-pink');
  assert.equal(normalizeAccent('lime'), 'purple');
  assert.equal(normalizeAccent('cream'), 'purple');
  assert.equal(normalizeAccent('chocolate'), 'purple');
  assert.equal(normalizeAccent('red'), 'purple');
  assert.equal(normalizeAccent('unknown'), 'purple');

  assert.equal(normalizeHexAccent('ff2e88'), '#FF2E88');
  assert.equal(normalizeHexAccent('#12ab34'), '#12AB34');
  assert.equal(normalizeHexAccent('#123'), '');
  assert.equal(normalizeAccent('#ff2e88'), '#FF2E88');
  assert.equal(isCustomHexAccent('#FF2E88'), true);
  assert.equal(isCustomHexAccent('purple'), false);
  assert.equal(getAccentContrastForHex('#FFFFFF'), '#111114');
  assert.equal(getAccentContrastForHex('#111114'), '#FFFFFF');
  assert.equal(computeHoverHex('#FFFFFF'), '#D9D9D9');
});

test('shapeMode supports rectangular and oval options and normalizes invalid keys', () => {
  assert.deepEqual(
    SHAPE_MODE_OPTIONS.map((item) => item.key),
    ['rectangular', 'oval']
  );
  assert.equal(DEFAULT_SHAPE_MODE, 'rectangular');
  assert.equal(normalizeShapeMode('oval'), 'oval');
  assert.equal(normalizeShapeMode('rectangular'), 'rectangular');
  assert.equal(normalizeShapeMode('circle'), 'rectangular');
});

test('gradientMode supports custom hex colors, 5 finish modes including standard, normalization, and readable contrast', () => {
  const defaults = createDefaultGradientState();
  assert.deepEqual(defaults, {
    enabled: false,
    color1: DEFAULT_GRADIENT_COLOR_1,
    color2: DEFAULT_GRADIENT_COLOR_2,
    finish: DEFAULT_GRADIENT_FINISH,
  });
  assert.equal(DEFAULT_GRADIENT_FINISH, 'standard');

  assert.deepEqual(
    GRADIENT_FINISH_MODES.map((m) => m.key),
    ['standard', 'chrome', 'metallic', 'chameleon', 'matte']
  );

  const normalized = normalizeGradientState({
    enabled: 1,
    color1: '#ff3366',
    color2: 'lime',
    finish: 'chrome',
  });
  assert.deepEqual(normalized, {
    enabled: true,
    color1: '#FF3366',
    color2: 'aquamarine',
    finish: 'chrome',
  });

  const twoCustom = normalizeGradientState({
    enabled: true,
    color1: '#123456',
    color2: '#abcdef',
    finish: 'chameleon',
  });
  assert.deepEqual(twoCustom, {
    enabled: true,
    color1: '#123456',
    color2: '#ABCDEF',
    finish: 'chameleon',
  });

  const standardCss = buildGradientCss('#E11D48', '#2DD4BF', 'standard');
  const chromeCss = buildGradientCss('#E11D48', '#2DD4BF', 'chrome');
  const metallicCss = buildGradientCss('#E11D48', '#2DD4BF', 'metallic');
  const chameleonCss = buildGradientCss('#E11D48', '#2DD4BF', 'chameleon');
  const matteCss = buildGradientCss('#E11D48', '#2DD4BF', 'matte');
  assert.equal(standardCss, 'linear-gradient(135deg, #E11D48 0%, #2DD4BF 100%)');
  assert.ok(chromeCss.startsWith('linear-gradient('));
  assert.ok(metallicCss.startsWith('linear-gradient('));
  assert.ok(chameleonCss.startsWith('linear-gradient('));
  assert.ok(matteCss.startsWith('linear-gradient('));
  assert.notEqual(standardCss, matteCss);
  assert.notEqual(chromeCss, matteCss);
  assert.notEqual(metallicCss, chameleonCss);

  assert.equal(getGradientContrast('#E11D48', '#8B5CF6', 'matte'), 'light');
  assert.equal(getGradientContrast('#EAB308', '#F4F4F5', 'matte'), 'dark');
});

test('themeTemplates normalizes, deduplicates, and builds preview CSS for accent + gradient presets', () => {
  const tpl = createThemeTemplate({
    id: 'tpl_1',
    name: '  Киберпанк  ',
    accent: '#ff00aa',
    gradient: {
      enabled: true,
      color1: '#ff00aa',
      color2: 'aquamarine',
      finish: 'standard',
    },
  });

  assert.equal(tpl.name, 'Киберпанк');
  assert.equal(tpl.accent, '#FF00AA');
  assert.equal(tpl.gradient.enabled, true);
  assert.equal(tpl.gradient.finish, 'standard');
  assert.ok(getTemplatePreviewCss(tpl).startsWith('linear-gradient('));

  const autoNamed = createThemeTemplate({
    accent: 'purple',
    gradient: { enabled: false },
  });
  assert.equal(autoNamed.name, 'Фиолетовый');
  assert.equal(getTemplatePreviewCss(autoNamed), '');

  const normalized = normalizeThemeTemplates([
    tpl,
    { ...tpl },
    null,
    'invalid',
  ]);
  assert.equal(normalized.length, 1);
  assert.equal(normalized[0].id, 'tpl_1');

  assert.equal(MAX_THEME_TEMPLATES, 3);
  let themeList: any[] = [];
  themeList = saveThemeTemplate({ id: 'a1', name: 'Один', accent: 'purple' }, themeList);
  themeList = saveThemeTemplate({ id: 'a2', name: 'Два', accent: 'blue' }, themeList);
  themeList = saveThemeTemplate({ id: 'a3', name: 'Три', accent: 'crimson' }, themeList);
  themeList = saveThemeTemplate({ id: 'a4', name: 'Четыре', accent: 'yellow' }, themeList);
  assert.equal(themeList.length, 3);
  assert.equal(themeList.some((item: any) => item.id === 'a4'), false);
});

test('extractDominantColorFromRgba extracts vibrant dominant color and handles empty/transparent buffers', () => {
  assert.equal(extractDominantColorFromRgba(new Uint8ClampedArray([])), null);
  assert.equal(extractDominantColorFromRgba(new Uint8ClampedArray([0, 0, 0, 0])), null);

  const pixels = new Uint8ClampedArray([
    16, 16, 20, 255,
    45, 212, 191, 255,
    45, 212, 191, 255,
    45, 212, 191, 255,
  ]);
  assert.equal(extractDominantColorFromRgba(pixels), '#2DD4BF');
});

test('computeEdgeCardOpacity keeps centered cards at 1 and fades clipped edge cards smoothly', () => {
  assert.equal(
    computeEdgeCardOpacity({
      cardLeft: 100,
      cardRight: 300,
      trackLeft: 0,
      trackRight: 1000,
    }),
    1
  );
  assert.equal(
    computeEdgeCardOpacity({
      cardLeft: 1050,
      cardRight: 1250,
      trackLeft: 0,
      trackRight: 1000,
    }),
    0.14
  );
  const partial = computeEdgeCardOpacity({
    cardLeft: 900,
    cardRight: 1100,
    trackLeft: 0,
    trackRight: 1000,
  });
  assert.ok(partial > 0.14 && partial < 1);
});

test('gradientTemplates normalizes, auto-labels, deduplicates, and builds preview CSS', () => {
  const tpl = createGradientTemplate({
    id: 'gtpl_1',
    name: '  Неоновый закат  ',
    color1: '#ff2e88',
    color2: 'aquamarine',
    finish: 'chrome',
  });

  assert.equal(tpl.id, 'gtpl_1');
  assert.equal(tpl.name, 'Неоновый закат');
  assert.equal(tpl.color1, '#FF2E88');
  assert.equal(tpl.color2, 'aquamarine');
  assert.equal(tpl.finish, 'chrome');
  assert.ok(getGradientTemplateCss(tpl).startsWith('linear-gradient('));

  const autoNamed = createGradientTemplate({
    color1: 'crimson',
    color2: 'purple',
    finish: 'standard',
  });
  assert.equal(autoNamed.name, 'Малиновый → Фиолетовый');

  const normalized = normalizeGradientTemplates([
    tpl,
    { ...tpl },
    null,
    'bad',
  ]);
  assert.equal(normalized.length, 1);
  assert.equal(normalized[0].id, 'gtpl_1');

  assert.equal(MAX_GRADIENT_TEMPLATES, 3);
  let gradList: any[] = [];
  gradList = saveGradientTemplate({ id: 'g1', name: 'Раз', color1: 'crimson', color2: 'purple' }, gradList);
  gradList = saveGradientTemplate({ id: 'g2', name: 'Два', color1: 'blue', color2: 'aquamarine' }, gradList);
  gradList = saveGradientTemplate({ id: 'g3', name: 'Три', color1: 'yellow', color2: 'orange' }, gradList);
  gradList = saveGradientTemplate({ id: 'g4', name: 'Четыре', color1: 'purple', color2: 'white' }, gradList);
  assert.equal(gradList.length, 3);
  assert.equal(gradList.some((item: any) => item.id === 'g4'), false);
});

test('computeReviewVerticalFade keeps visible review cards opaque and smoothly fades scrolled edge cards', () => {
  assert.equal(
    computeReviewVerticalFade({
      cardTop: 20,
      cardBottom: 140,
      containerTop: 0,
      containerBottom: 320,
    }),
    1
  );
  assert.equal(
    computeReviewVerticalFade({
      cardTop: 340,
      cardBottom: 460,
      containerTop: 0,
      containerBottom: 320,
    }),
    0.16
  );
  const partialBottom = computeReviewVerticalFade({
    cardTop: 250,
    cardBottom: 370,
    containerTop: 0,
    containerBottom: 320,
  });
  assert.ok(partialBottom > 0.16 && partialBottom < 1);
});

test('navigationHistory tracks previous routes and pops back accurately with fallback', () => {
  let history: Array<{ route: string; animeId?: number }> = [];
  history = pushRouteHistory(history, { route: 'home' }, { route: 'catalog' });
  history = pushRouteHistory(
    history,
    { route: 'catalog' },
    { route: 'anime', animeId: 4 }
  );
  history = pushRouteHistory(
    history,
    createRouteSnapshot({ route: 'anime', selectedAnimeId: 4 }),
    { route: 'anime', animeId: 12 }
  );
  assert.equal(history.length, 3);

  const step1 = popRouteHistory(history, 'home');
  assert.deepEqual(step1.target, { route: 'anime', animeId: 4 });

  const step2 = popRouteHistory(step1.nextHistory, 'home');
  assert.deepEqual(step2.target, { route: 'catalog' });

  const step3 = popRouteHistory(step2.nextHistory, 'home');
  assert.deepEqual(step3.target, { route: 'home' });

  const fallback = popRouteHistory(step3.nextHistory, 'home');
  assert.deepEqual(fallback.target, { route: 'home' });
});

test('navigationHistory preserves and normalizes scrollY when returning to catalog', () => {
  let history: Array<{ route: string; animeId?: number; scrollY?: number }> = [];
  const catalogSnap = createRouteSnapshot({ route: 'catalog' }, 942.7);
  assert.deepEqual(catalogSnap, { route: 'catalog', scrollY: 943 });

  history = pushRouteHistory(history, catalogSnap, {
    route: 'anime',
    animeId: 18,
  });
  const back = popRouteHistory(history, 'home');
  assert.deepEqual(back.target, { route: 'catalog', scrollY: 943 });

  const clamped = createRouteSnapshot({ route: 'catalog' }, -50);
  assert.equal(clamped.scrollY, 0);
});

test('settingsPage keeps only the Home back button in SITE_SWITCH_LINKS', () => {
  assert.equal(SITE_SWITCH_LINKS.length, 1);
  assert.equal(SITE_SWITCH_LINKS[0].route, 'home');
});

test('inspectPlayerUrl validates blob, https iframe, protocol-relative, and direct video URLs', () => {
  const blobRes = inspectPlayerUrl(
    'blob:https://kodikplayer.com/9d090f11-e645-4f66-90f2-455f4a91bdbf'
  );
  assert.equal(blobRes.kind, 'blob');
  assert.ok(blobRes.reason && blobRes.reason.includes('blob:'));

  const protoRel = inspectPlayerUrl('//kodik.info/video/12345/abc/720p');
  assert.equal(protoRel.kind, 'iframe');
  assert.equal(protoRel.normalizedUrl, 'https://kodik.info/video/12345/abc/720p');

  const directMp4 = inspectPlayerUrl('https://cdn.example.com/demo.mp4');
  assert.equal(directMp4.kind, 'video');
});

test('computeCompressedDimensions scales oversized images proportionally and keeps small images unchanged', () => {
  assert.deepEqual(computeCompressedDimensions(4000, 2000, 1920), {
    width: 1920,
    height: 960,
    resized: true,
  });
  assert.deepEqual(computeCompressedDimensions(1024, 2048, 512), {
    width: 256,
    height: 512,
    resized: true,
  });
  assert.deepEqual(computeCompressedDimensions(320, 240, 512), {
    width: 320,
    height: 240,
    resized: false,
  });
  assert.ok(estimateDataUrlBytes('data:image/webp;base64,AAAA') === 3);
});
