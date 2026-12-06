import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SLOTS_DATA,
  WATCH_ORDER_GROUPS,
  getWatchOrderSlots,
  searchSlots,
} from '../js/slotsData.js';
import {
  getLanguage,
  getSearchResultTitle,
  getSlotDescription,
  getSlotDirector,
  getSlotTitle,
  isLatinSearchQuery,
  setLanguage,
  t,
  toggleLanguage,
  translateGenre,
  translateSource,
  translateStatus,
  translateTag,
  translateTagsList,
  translateType,
} from '../js/i18n/index.js';
import { TAGS_LIST } from '../js/filters/tags.js';

test('i18n translates UI, metadata, and all 93 anime titles cleanly between RU and EN', () => {
  try {
    setLanguage('ru');
    assert.equal(getLanguage(), 'ru');
    assert.equal(t('nav.catalog'), 'Каталог');

    SLOTS_DATA.forEach((slot) => {
      assert.ok(slot.titleEn && slot.titleEn.length > 0, `Missing titleEn for #${slot.id}`);
      assert.ok(
        slot.directorEn && slot.directorEn.length > 0,
        `Missing directorEn for #${slot.id}`
      );
      assert.ok(
        slot.descriptionEn && slot.descriptionEn.length > 40,
        `Missing descriptionEn for #${slot.id}`
      );
    });

    assert.equal(toggleLanguage(), 'en');
    assert.equal(getLanguage(), 'en');
    assert.equal(t('nav.catalog'), 'Catalog');
    assert.equal(t('menu.profile'), 'Profile');
    assert.equal(t('menu.profile', {}, 'ru'), 'Профиль');
    assert.equal(translateGenre('Фантастика'), 'Sci-Fi');
    assert.equal(translateGenre('Сёнен'), 'Shounen');
    assert.equal(translateTag('Киберпанк'), 'Cyberpunk');
    assert.equal(translateType('TV Сериал'), 'TV Series');
    assert.equal(translateStatus('Вышел'), 'Released');
    assert.equal(translateSource('Манга'), 'Manga');

    const spirited = SLOTS_DATA.find((s) => s.id === 27);
    assert.equal(getSlotTitle(spirited), 'Spirited Away');
    assert.equal(getSlotDirector(spirited), 'Hayao Miyazaki');
    assert.ok(getSlotDescription(spirited).includes('Chihiro'));
    assert.equal(t('lang.short', {}, 'ru'), 'EN');
    assert.equal(t('lang.short', {}, 'en'), 'RU');
  } finally {
    setLanguage('ru');
  }
});

test('Latin search queries match English anime titles and display English title even in Russian UI', () => {
  setLanguage('ru');
  assert.equal(isLatinSearchQuery('spirited'), true);
  assert.equal(isLatinSearchQuery('Cowboy Bebop'), true);
  assert.equal(isLatinSearchQuery('унесённые'), false);
  assert.equal(isLatinSearchQuery('1234'), false);

  const spiritedMatches = searchSlots(SLOTS_DATA, 'Spirited Away');
  assert.equal(spiritedMatches[0]?.id, 27);
  assert.equal(getSearchResultTitle(spiritedMatches[0], 'Spirited Away', 'ru'), 'Spirited Away');
  assert.equal(getSearchResultTitle(spiritedMatches[0], 'унесённые', 'ru'), 'Унесённые призраками');

  const dungeonMatches = searchSlots(SLOTS_DATA, 'Delicious in Dungeon');
  assert.equal(dungeonMatches[0]?.id, 21);
  assert.equal(
    getSearchResultTitle(dungeonMatches[0], 'delicious', 'ru'),
    'Delicious in Dungeon Season 2'
  );

  const silentVoice = searchSlots(SLOTS_DATA, 'A Silent Voice');
  assert.equal(silentVoice[0]?.id, 28);
});

test('getWatchOrderSlots links all sequel/prequel franchises in order and stays empty for standalone titles', () => {
  assert.equal(WATCH_ORDER_GROUPS.length, 13);

  const spiceAndWolfChain = [
    'Волчица и пряности',
    'Волчица и пряности II: Волчица и янтарная меланхолия',
    'Волчица и пряности II',
    'Волчица и пряности II: Спецвыпуски',
    'Волчица и пряности: Торговец встречает мудрую волчицу',
    'Волчица и пряности: Торговец встречает мудрую волчицу 2',
  ];

  const attackOnTitanChain = [
    'Атака титанов',
    'Атака титанов OVA',
    'Атака титанов: Выбор без сожалений',
    'Атака титанов 2',
    'Атака титанов: Потерянные девушки',
    'Атака титанов 3',
    'Атака титанов 3. Часть 2',
    'Атака титанов: Финал',
    'Атака титанов: Финал. Часть 2',
    'Атака титанов: Финал — Заключительная глава',
    'Атака титанов: Последняя атака',
  ];

  const blackButlerChain = [
    'Тёмный дворецкий',
    'Тёмный дворецкий 2',
    'Тёмный дворецкий: Книга цирка',
    'Тёмный дворецкий: Глава об убийстве',
    'Тёмный дворецкий: Глава об Атлантике',
    'Тёмный дворецкий: Школа-интернат',
    'Тёмный дворецкий: Зелёная ведьма',
  ];

  const hellGirlChain = [
    'Адская девочка',
    'Адская девочка: Две клетки',
    'Адская девочка: Три сосуда',
    'Адская девочка: Сумеречные сказания',
  ];

  const expectedTitlesById: Record<number, string[]> = {
    13: ['Иная', 'Иная: Другая'],
    33: ['Иная', 'Иная: Другая'],
    15: ['Киберпанк: Бегущие по краю', 'Киберпанк: Бегущие по краю 2'],
    14: ['Киберпанк: Бегущие по краю', 'Киберпанк: Бегущие по краю 2'],
    38: ['Подземелье вкусностей', 'Подземелье вкусностей 2'],
    21: ['Подземелье вкусностей', 'Подземелье вкусностей 2'],
    35: ['Монолог фармацевта', 'Монолог фармацевта 2'],
    36: ['Монолог фармацевта', 'Монолог фармацевта 2'],
    43: ['Смертельный бильярд', 'Парад смерти'],
    37: ['Смертельный бильярд', 'Парад смерти'],
    40: [
      'Провожающая в последний путь Фрирен',
      'Провожающая в последний путь Фрирен 2',
    ],
    41: [
      'Провожающая в последний путь Фрирен',
      'Провожающая в последний путь Фрирен 2',
    ],
    47: ['Пираты «Чёрной лагуны»', 'Пираты «Чёрной лагуны»: Второй залп'],
    53: ['Пираты «Чёрной лагуны»', 'Пираты «Чёрной лагуны»: Второй залп'],
    52: ['Ди: Охотник на вампиров', 'Ди: Охотник на вампиров: Жажда крови'],
    51: ['Ди: Охотник на вампиров', 'Ди: Охотник на вампиров: Жажда крови'],
    54: ['Голубая шкатулка', 'Голубая шкатулка 2'],
    50: ['Голубая шкатулка', 'Голубая шкатулка 2'],
    62: spiceAndWolfChain,
    58: spiceAndWolfChain,
    78: spiceAndWolfChain,
    66: spiceAndWolfChain,
    61: spiceAndWolfChain,
    49: spiceAndWolfChain,
    75: attackOnTitanChain,
    71: attackOnTitanChain,
    91: attackOnTitanChain,
    83: blackButlerChain,
    86: blackButlerChain,
    90: hellGirlChain,
    93: hellGirlChain,
  };

  for (const [idStr, expectedTitles] of Object.entries(expectedTitlesById)) {
    const id = Number(idStr);
    const resolved = getWatchOrderSlots(SLOTS_DATA, id);
    assert.deepEqual(
      resolved.map((s: { title: string }) => s.title),
      expectedTitles
    );
  }

  assert.deepEqual(getWatchOrderSlots(SLOTS_DATA, 1), []);
  assert.deepEqual(getWatchOrderSlots(SLOTS_DATA, 25), []);
  assert.deepEqual(getWatchOrderSlots(SLOTS_DATA, 46), []);
  assert.deepEqual(getWatchOrderSlots(SLOTS_DATA, 64), []);
  assert.deepEqual(getWatchOrderSlots(SLOTS_DATA, 76), []);
  assert.deepEqual(getWatchOrderSlots(SLOTS_DATA, 77), []);
  assert.deepEqual(getWatchOrderSlots(SLOTS_DATA, 79), []);
  assert.deepEqual(getWatchOrderSlots(SLOTS_DATA, 81), []);
  assert.deepEqual(getWatchOrderSlots(SLOTS_DATA, 88), []);
});

test('all 93 anime titles have valid strictly non-overlapping genres and tags and translate cleanly to English', async () => {
  const {
    GENRES_LIST,
    TAXONOMY_DICTIONARY,
    validateTaxonomyIntegrity,
  } = await import('../js/filters/index.js');
  const {
    translateGenre,
    translateTag,
    translateTagCategory,
  } = await import('../js/i18n/index.js');

  const integrity = validateTaxonomyIntegrity(TAXONOMY_DICTIONARY);
  assert.equal(integrity.valid, true, `Taxonomy errors: ${integrity.errors.join('; ')}`);
  assert.equal(integrity.counts.genres, 23);
  assert.ok(integrity.counts.tags >= 45 && integrity.counts.tags <= 60);

  SLOTS_DATA.forEach((slot: any) => {
    assert.equal('demographics' in slot, false, `Unexpected demographics field on #${slot.id}`);
    assert.ok(Array.isArray(slot.genres) && slot.genres.length >= 1, `Missing genres for #${slot.id}`);
    assert.ok(Array.isArray(slot.tags) && slot.tags.length >= 2, `Missing tags for #${slot.id}`);

    slot.genres.forEach((g: string) => {
      assert.ok(GENRES_LIST.includes(g), `Invalid genre "${g}" on slot #${slot.id}`);
      assert.equal(TAGS_LIST.includes(g), false, `Tag "${g}" leaked into genres on #${slot.id}`);
    });
    slot.tags.forEach((tag: string) => {
      assert.ok(TAGS_LIST.includes(tag), `Unknown tag "${tag}" on slot #${slot.id}`);
      assert.equal(GENRES_LIST.includes(tag), false, `Genre "${tag}" leaked into tags on #${slot.id}`);
    });
  });

  const frieren: any = SLOTS_DATA.find((s) => s.id === 40);
  assert.ok(frieren?.genres.includes('Сёнен'));
  assert.ok(frieren?.tags.includes('Эльфы'));
  assert.ok(frieren?.tags.includes('Сильный ГГ'));
  assert.ok(translateTagsList(frieren?.tags, 'en').includes('Elves'));
  assert.equal(translateGenre('Сёнен', 'en'), 'Shounen');
  assert.equal(translateGenre('Фэнтези', 'en'), 'Fantasy');
  assert.equal(translateTag('Исекай', 'en'), 'Isekai');
  assert.equal(translateTagCategory('setting', 'en'), 'Setting');
});
