import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SLOTS_DATA,
  computeFolderStats,
  getWatchOrderSlots,
  pickRandomSlotId,
  searchSlots,
} from '../js/slotsData.js';
import {
  AGE_RATINGS_LIST,
  YEAR_MAX,
  YEAR_MIN,
  computeYearFilterSummary,
  createDefaultFilterState,
  cycleGenreState,
  cycleTagState,
  filterCatalogSlots,
  filterTaxonomyItems,
  filterYearsByQuery,
  getGenreState,
  getTagState,
  resolveTaxonomyMatch,
  resolveYearFromInput,
  toggleMetaSelection,
  toggleYearSelection,
} from '../js/filters/index.js';
import { createInitialSlots } from './helpers.js';
import { createDefaultBlacklistState, filterOutBlacklistedSlots, toggleBlacklistedGenre } from '../js/profile/blacklistStorage.js';

test('SLOTS_DATA provides 94 populated anime titles with optimized webp poster paths', () => {
  assert.equal(SLOTS_DATA.length, 94);
  assert.equal(SLOTS_DATA[0].id, 1);
  assert.equal(SLOTS_DATA[0].poster, 'assets/posters/1.webp');
  assert.equal(SLOTS_DATA[0].title, '91 день');
  assert.equal(SLOTS_DATA[44].id, 45);
  assert.equal(SLOTS_DATA[44].poster, 'assets/posters/45.webp');
  assert.equal(SLOTS_DATA[44].title, 'Ходячий замок');
  assert.equal(SLOTS_DATA[63].id, 64);
  assert.equal(SLOTS_DATA[63].poster, 'assets/posters/64.webp');
  assert.equal(SLOTS_DATA[63].title, 'Иллюзия рая');
  assert.equal(SLOTS_DATA[92].id, 93);
  assert.equal(SLOTS_DATA[92].poster, 'assets/posters/93.webp');
  assert.equal(SLOTS_DATA[92].title, 'Адская девочка: Сумеречные сказания');
  assert.equal(SLOTS_DATA[93].id, 94);
  assert.equal(SLOTS_DATA[93].poster, 'assets/posters/94.webp');
  assert.equal(SLOTS_DATA[93].title, 'Чёрный клевер');
});

test('filterCatalogSlots returns all 30 slots when no filters are active', () => {
  const slots = createInitialSlots(30);
  const filters = createDefaultFilterState();
  assert.equal(filters.yearFrom, YEAR_MIN);
  assert.equal(filters.yearTo, YEAR_MAX);
  const res = filterCatalogSlots(slots, filters);
  assert.equal(res.length, 30);
});

test('cycleGenreState transitions none -> include -> exclude -> none', () => {
  let filters = createDefaultFilterState();
  assert.equal(getGenreState('Экшен', filters), 'none');

  filters = cycleGenreState('Экшен', filters);
  assert.equal(getGenreState('Экшен', filters), 'include');
  assert.deepEqual(filters.genresInclude, ['Экшен']);
  assert.deepEqual(filters.genresExclude, []);

  filters = cycleGenreState('Экшен', filters);
  assert.equal(getGenreState('Экшен', filters), 'exclude');
  assert.deepEqual(filters.genresInclude, []);
  assert.deepEqual(filters.genresExclude, ['Экшен']);

  filters = cycleGenreState('Экшен', filters);
  assert.equal(getGenreState('Экшен', filters), 'none');
  assert.deepEqual(filters.genresInclude, []);
  assert.deepEqual(filters.genresExclude, []);
});

test('filterCatalogSlots filters by included genres, excluded genres, year, and studio', () => {
  const slots: Array<Record<string, unknown>> = createInitialSlots(3);
  slots[0].year = 2020;
  slots[0].genres = ['Экшен', 'Фэнтези'];
  slots[0].type = 'Сериал';
  slots[0].status = 'Вышел';
  slots[0].ageRating = 'PG-13';
  slots[0].studio = 'Studio A';
  slots[0].source = 'Манга';
  slots[0].director = 'Хаяо Миядзаки';

  slots[1].year = 2024;
  slots[1].genres = ['Экшен', 'Комедия'];
  slots[1].type = 'Фильм';
  slots[1].source = 'Оригинал';

  slots[2].year = 2022;
  slots[2].genres = ['Драма'];

  const incExc = filterCatalogSlots(slots, {
    ...createDefaultFilterState(),
    genresInclude: ['Экшен'],
    genresExclude: ['Комедия'],
  });
  assert.equal(incExc.length, 1);
  assert.equal(incExc[0].id, 1);

  const onlyExclude = filterCatalogSlots(slots, {
    ...createDefaultFilterState(),
    genresExclude: ['Драма'],
  });
  assert.deepEqual(
    onlyExclude.map((s: Record<string, unknown>) => s.id),
    [1, 2]
  );

  const byYear = filterCatalogSlots(slots, {
    ...createDefaultFilterState(),
    yearFrom: 2023,
    yearTo: 2025,
  });
  assert.equal(byYear.length, 1);
  assert.equal(byYear[0].id, 2);

  const byStudio = filterCatalogSlots(slots, {
    ...createDefaultFilterState(),
    studio: 'Studio A',
  });
  assert.equal(byStudio.length, 1);
  assert.equal(byStudio[0].id, 1);

  const bySource = filterCatalogSlots(slots, {
    ...createDefaultFilterState(),
    source: 'Манга',
  });
  assert.equal(bySource.length, 1);
  assert.equal(bySource[0].id, 1);

  const byDirector = filterCatalogSlots(slots, {
    ...createDefaultFilterState(),
    director: 'Хаяо Миядзаки',
  });
  assert.equal(byDirector.length, 1);
  assert.equal(byDirector[0].id, 1);

  let selectedTypes = toggleMetaSelection([], 'Сериал');
  selectedTypes = toggleMetaSelection(selectedTypes, 'Фильм');
  assert.deepEqual(selectedTypes, ['Сериал', 'Фильм']);

  const byMultiType = filterCatalogSlots(slots, {
    ...createDefaultFilterState(),
    type: selectedTypes,
  });
  assert.deepEqual(
    byMultiType.map((s: Record<string, unknown>) => s.id),
    [1, 2]
  );

  selectedTypes = toggleMetaSelection(selectedTypes, 'Сериал');
  assert.deepEqual(selectedTypes, ['Фильм']);
});

test('catalog year checkboxes count titles jointly with active filters, prune non-matching years, and support tag search', () => {
  const slots: Array<Record<string, unknown>> = createInitialSlots(4);
  slots[0].year = 2020;
  slots[0].genres = ['Экшен'];
  slots[0].tags = ['Исекай', 'Магия'];

  slots[1].year = 2024;
  slots[1].genres = ['Экшен'];
  slots[1].tags = ['Киберпанк'];

  slots[2].year = 2024;
  slots[2].genres = ['Комедия'];
  slots[2].tags = ['Школа'];

  slots[3].year = 2022;
  slots[3].genres = ['Драма'];
  slots[3].tags = ['Выживание'];

  const allSummary = computeYearFilterSummary(slots, createDefaultFilterState());
  const allCounts = allSummary.counts as Record<number, number>;
  assert.equal(allSummary.hasAnyDatedSlot, true);
  assert.equal(allCounts[2024], 2);
  assert.equal(allCounts[2020], 1);
  assert.equal(allCounts[2021], 0);
  assert.ok(allSummary.visibleYears.includes(2021));

  const genreSummary = computeYearFilterSummary(slots, {
    ...createDefaultFilterState(),
    genresInclude: ['Экшен'],
  });
  const genreCounts = genreSummary.counts as Record<number, number>;
  assert.deepEqual(genreSummary.visibleYears, [2024, 2020]);
  assert.equal(genreCounts[2024], 1);
  assert.equal(genreCounts[2020], 1);

  let filters: {
    selectedYears: number[];
    yearFrom: number;
    yearTo: number;
    yearQuery: string;
    genresInclude: string[];
    genresExclude: string[];
    genreQuery: string;
    tagsInclude: string[];
    tagsExclude: string[];
    tagQuery: string;
    type: string[];
    status: string[];
    ageRating: string[];
    studio: string;
  } = createDefaultFilterState();
  filters.selectedYears = toggleYearSelection(2020, filters.selectedYears);
  filters.selectedYears = toggleYearSelection(2024, filters.selectedYears);
  assert.deepEqual(filters.selectedYears, [2024, 2020]);

  filters = cycleTagState('Киберпанк', filters);
  assert.equal(getTagState('Киберпанк', filters), 'include');

  const taggedSlots = filterCatalogSlots(slots, filters);
  assert.equal(taggedSlots.length, 1);
  assert.equal(taggedSlots[0].id, 2);

  const taggedSummary = computeYearFilterSummary(slots, filters);
  const taggedCounts = taggedSummary.counts as Record<number, number>;
  assert.deepEqual(taggedSummary.visibleYears, [2024, 2020]);
  assert.equal(taggedCounts[2024], 1);
  assert.equal(taggedCounts[2020], 0);

  assert.deepEqual(filterYearsByQuery([2026, 2025, 2024, 2019, 1999], '202'), [
    2026,
    2025,
    2024,
  ]);
  assert.equal(resolveYearFromInput('2024', [2026, 2025, 2024, 1999]), 2024);
  assert.equal(resolveYearFromInput('2020', [2026, 2025, 2024]), null);
  assert.equal(resolveYearFromInput('199', [2026, 1999, 1995]), 1999);
  assert.equal(resolveTaxonomyMatch('фэн', ['Экшен', 'Фэнтези', 'Романтика']), 'Фэнтези');
  assert.equal(resolveTaxonomyMatch('кибер', ['Сёнэн', 'Киберпанк']), 'Киберпанк');
  assert.equal(resolveTaxonomyMatch('неттакого', ['Экшен', 'Фэнтези']), null);
  assert.deepEqual(filterTaxonomyItems(['Экшен', 'Фэнтези', 'Романтика'], 'фэн'), [
    'Фэнтези',
  ]);
  assert.deepEqual(filterTaxonomyItems(['Киберпанк', 'Исекай'], 'киб'), [
    'Киберпанк',
  ]);
});

test('computeFolderStats starts at 0% everywhere when profile is empty and recalculates cleanly', () => {
  const emptyStats = computeFolderStats({});
  assert.equal(emptyStats.total, 0);
  assert.equal(emptyStats.gradient, 'conic-gradient(var(--border-color) 0% 100%)');
  emptyStats.segments.forEach((seg) => {
    assert.equal(seg.count, 0);
    assert.equal(seg.percent, 0);
  });

  const populated = computeFolderStats({
    1: 'completed',
    2: 'completed',
    3: 'planned',
    4: 'watching',
  });
  assert.equal(populated.total, 4);
  const watching = populated.segments.find((s) => s.key === 'watching');
  const completed = populated.segments.find((s) => s.key === 'completed');
  const planned = populated.segments.find((s) => s.key === 'planned');
  const dropped = populated.segments.find((s) => s.key === 'dropped');
  const favorites = populated.segments.find((s) => s.key === 'favorites');
  assert.equal(watching?.color, '#10B981');
  assert.equal(planned?.color, '#3B82F6');
  assert.equal(completed?.color, '#EAB308');
  assert.equal(dropped?.color, '#EF4444');
  assert.equal(favorites?.color, '#EC4899');
  assert.equal(completed?.count, 2);
  assert.equal(completed?.percent, 50);
  assert.equal(planned?.count, 1);
  assert.equal(planned?.percent, 25);
  assert.ok(populated.gradient.includes('#10B981 0.00% 25.00%'));
  assert.ok(populated.gradient.includes('#3B82F6 25.00% 50.00%'));
  assert.ok(populated.gradient.includes('#EAB308 50.00% 100.00%'));
});

test('pickRandomSlotId and searchSlots work deterministically', () => {
  const slots = createInitialSlots(30);
  assert.equal(pickRandomSlotId(slots, () => 0), 1);
  assert.equal(pickRandomSlotId(slots, () => 0.99), 30);
  assert.equal(pickRandomSlotId(slots, () => 0, 1), 2);
  assert.equal(pickRandomSlotId([slots[0]], () => 0, 1), 1);

  const found = searchSlots(slots, '15');
  assert.equal(found.length, 1);
  assert.equal(found[0].id, 15);
});

test('SLOTS_DATA contains all 94 fully populated anime titles with working search and filters', () => {
  assert.equal(SLOTS_DATA.length, 94);

  SLOTS_DATA.forEach((slot, idx) => {
    assert.equal(slot.id, idx + 1);
    assert.equal(slot.poster, `assets/posters/${idx + 1}.webp`);
    assert.ok(slot.title && slot.title.length > 0);
    assert.ok(slot.originalTitle && slot.originalTitle.length > 0);
    assert.ok(slot.status === 'Вышел' || slot.status === 'Анонс');
    assert.ok(['TV Сериал', 'Фильм', 'OVA', 'ONA', 'Спешл'].includes(slot.type));
    assert.equal(typeof slot.year, 'number');
    assert.ok(slot.year >= YEAR_MIN && slot.year <= YEAR_MAX);
    assert.ok(AGE_RATINGS_LIST.includes(slot.ageRating));
    assert.ok(Array.isArray(slot.genres) && slot.genres.length > 0);
    assert.ok(slot.source && slot.source.length > 0);
    assert.ok(slot.studio && slot.studio.length > 0);
    assert.ok(slot.director && slot.director.length > 0);
    assert.ok(slot.episodes && slot.episodes.length > 0);
    assert.ok(slot.description && slot.description.length > 50);
  });

  assert.equal(searchSlots(SLOTS_DATA, 'Ковбой Бибоп')[0]?.id, 16);
  assert.equal(searchSlots(SLOTS_DATA, 'Cowboy Bebop')[0]?.id, 16);
  assert.equal(searchSlots(SLOTS_DATA, 'Death Note')[0]?.id, 25);
  assert.equal(searchSlots(SLOTS_DATA, 'Эксперименты Лэйн')[0]?.id, 29);
  assert.equal(searchSlots(SLOTS_DATA, 'Вайолет Эвергарден')[0]?.id, 30);
  assert.equal(searchSlots(SLOTS_DATA, 'Монолог фармацевта')[0]?.id, 35);
  assert.equal(searchSlots(SLOTS_DATA, 'Frieren')[0]?.id, 40);
  assert.equal(searchSlots(SLOTS_DATA, 'Ходячий замок')[0]?.id, 45);
  assert.equal(searchSlots(SLOTS_DATA, 'Perfect Blue')[0]?.id, 46);
  assert.equal(searchSlots(SLOTS_DATA, 'Black Lagoon')[0]?.id, 47);
  assert.equal(searchSlots(SLOTS_DATA, 'Эрго Прокси')[0]?.id, 48);
  assert.equal(searchSlots(SLOTS_DATA, 'Голубая шкатулка')[0]?.id, 50);
  assert.equal(searchSlots(SLOTS_DATA, 'Могила светлячков')[0]?.id, 59);
  assert.equal(searchSlots(SLOTS_DATA, 'Heavenly Delusion')[0]?.id, 64);
  assert.equal(searchSlots(SLOTS_DATA, 'Burn the Witch')[0]?.id, 76);
  assert.equal(searchSlots(SLOTS_DATA, 'Город, в котором меня нет')[0]?.id, 77);
  assert.equal(searchSlots(SLOTS_DATA, 'Devil May Cry')[0]?.id, 79);
  assert.equal(searchSlots(SLOTS_DATA, 'Texhnolyze')[0]?.id, 81);
  assert.equal(searchSlots(SLOTS_DATA, 'Я хочу съесть твою поджелудочную')[0]?.id, 88);
  assert.equal(searchSlots(SLOTS_DATA, 'Чёрный клевер')[0]?.id, 94);
  assert.equal(searchSlots(SLOTS_DATA, 'Black Clover')[0]?.id, 94);

  const cyberpunk = filterCatalogSlots(SLOTS_DATA, {
    ...createDefaultFilterState(),
    tagsInclude: ['Киберпанк'],
  });
  assert.deepEqual(
    cyberpunk.map((s: { title: string }) => s.title),
    [
      'Акира',
      'Киберпанк: Бегущие по краю 2',
      'Киберпанк: Бегущие по краю',
      'Эксперименты Лэйн',
      'Эрго Прокси',
      'Технолайз',
    ]
  );

  const announced = filterCatalogSlots(SLOTS_DATA, {
    ...createDefaultFilterState(),
    status: ['Анонс'],
  });
  assert.deepEqual(
    announced.map((s: { title: string }) => s.title),
    [
      'Киберпанк: Бегущие по краю 2',
      'Подземелье вкусностей 2',
      'Провожающая в последний путь Фрирен 2',
      'Волчица и пряности: Торговец встречает мудрую волчицу 2',
      'Голубая шкатулка 2',
    ]
  );

  const year2027 = filterCatalogSlots(SLOTS_DATA, {
    ...createDefaultFilterState(),
    selectedYears: [2027],
  });
  assert.deepEqual(
    year2027.map((s: { id: number }) => s.id),
    [49]
  );

  const vampires = filterCatalogSlots(SLOTS_DATA, {
    ...createDefaultFilterState(),
    tagsInclude: ['Вампиры'],
  });
  assert.deepEqual(
    vampires.map((s: { id: number }) => s.id),
    [51, 52]
  );

  assert.deepEqual(AGE_RATINGS_LIST, ['G', 'PG', 'PG-13', 'R-17', 'R+']);
  const allAges = filterCatalogSlots(SLOTS_DATA, {
    ...createDefaultFilterState(),
    ageRating: ['G'],
  });
  assert.deepEqual(
    allAges.map((s: { title: string }) => s.title),
    ['Мой сосед Тоторо', 'Рыбка Поньо на утёсе']
  );
  const pgTitles = filterCatalogSlots(SLOTS_DATA, {
    ...createDefaultFilterState(),
    ageRating: ['PG'],
  });
  assert.deepEqual(
    pgTitles.map((s: { title: string }) => s.title),
    ['Ведьмина служба доставки', 'Унесённые призраками', 'Порко Россо', 'Ходячий замок']
  );
});

test('catalog filtering works independently across expanded non-overlapping genres and categorized tags', () => {

  const combined = filterCatalogSlots(SLOTS_DATA, {
    ...createDefaultFilterState(),
    genresInclude: ['Драма', 'Сэйнэн'],
    tagsInclude: ['Киберпанк'],
    tagsExclude: ['Виртуальный мир'],
  });
  assert.deepEqual(
    combined.map((s: any) => s.title),
    ['Киберпанк: Бегущие по краю 2', 'Киберпанк: Бегущие по краю']
  );

  const kidsTitles = filterCatalogSlots(SLOTS_DATA, {
    ...createDefaultFilterState(),
    genresInclude: ['Детское'],
  });
  assert.deepEqual(
    kidsTitles.map((s: any) => s.title),
    [
      'Ведьмина служба доставки',
      'Мой сосед Тоторо',
      'Унесённые призраками',
      'Рыбка Поньо на утёсе',
    ]
  );

  const blKids = toggleBlacklistedGenre(createDefaultBlacklistState(), 'Детское');
  const withoutKids = filterOutBlacklistedSlots(SLOTS_DATA, blKids);
  assert.equal(withoutKids.length, SLOTS_DATA.length - kidsTitles.length);
  assert.equal(
    withoutKids.some((s: any) => s.genres.includes('Детское')),
    false
  );

  const spiceRu = filterCatalogSlots(SLOTS_DATA, {
    ...createDefaultFilterState(),
    searchQuery: 'Волчица и пряности',
  });
  assert.deepEqual(
    spiceRu.map((s: any) => s.id),
    [49, 58, 61, 62, 66, 78]
  );

  const spiceEn = filterCatalogSlots(SLOTS_DATA, {
    ...createDefaultFilterState(),
    searchQuery: 'Spice and Wolf',
  });
  assert.deepEqual(
    spiceEn.map((s: any) => s.id),
    [49, 58, 61, 62, 66, 78]
  );

  assert.deepEqual(getWatchOrderSlots(SLOTS_DATA, 1), []);
  assert.deepEqual(
    getWatchOrderSlots(SLOTS_DATA, 62).map((s: any) => s.id),
    [62, 58, 78, 66, 61, 49]
  );
});
