import { t } from '../i18n/index.js';
import { el } from '../utils/dom.js';

export function computeReviewVerticalFade({
  cardTop,
  cardBottom,
  containerTop,
  containerBottom,
  minOpacity = 0.16,
}) {
  if (cardBottom <= containerTop || cardTop >= containerBottom) {
    return minOpacity;
  }
  const cardHeight = Math.max(1, cardBottom - cardTop);
  const visibleHeight = Math.max(
    0,
    Math.min(cardBottom, containerBottom) - Math.max(cardTop, containerTop)
  );
  const visibleRatio = Math.max(0, Math.min(1, visibleHeight / cardHeight));
  if (visibleRatio >= 0.96) {
    return 1;
  }
  return Number(
    (minOpacity + (1 - minOpacity) * Math.pow(visibleRatio, 0.88)).toFixed(3)
  );
}

export function createVolumetricFeedColumn({
  sectionId,
  listId,
  headingText,
  metaPrefix,
  titleText,
  excerptText,
  extraSectionClass = '',
  extraCardClass = '',
}) {
  const sectionClass = [
    'home-column-block',
    'home-column-block--volumetric',
    extraSectionClass,
  ]
    .filter(Boolean)
    .join(' ');
  const section = el('section', sectionClass);
  if (sectionId) section.id = sectionId;
  section.appendChild(el('h2', 'section-heading', headingText));

  const list = el('div', 'stub-cards-list volumetric-cards-list');
  if (listId) list.id = listId;

  const cardClass = ['stub-feed-card', 'volumetric-feed-card', extraCardClass]
    .filter(Boolean)
    .join(' ');

  for (let i = 1; i <= 3; i += 1) {
    const card = el('article', cardClass);
    card.tabIndex = 0;
    card.appendChild(el('div', 'stub-feed-meta', `${metaPrefix} #${i}`));
    card.appendChild(el('h3', 'stub-feed-title', titleText));
    card.appendChild(el('p', 'stub-feed-excerpt', excerptText));
    list.appendChild(card);
  }

  let fadeRafId = 0;

  function updateCardFades() {
    fadeRafId = 0;
    if (!list.isConnected) return;
    const listRect = list.getBoundingClientRect();
    if (listRect.height <= 0) return;

    const cards = list.querySelectorAll('.volumetric-feed-card');
    cards.forEach((cardEl) => {
      const rect = cardEl.getBoundingClientRect();
      const fade = computeReviewVerticalFade({
        cardTop: rect.top,
        cardBottom: rect.bottom,
        containerTop: listRect.top,
        containerBottom: listRect.bottom,
      });
      cardEl.style.setProperty('--feed-edge-fade', String(fade));
    });
  }

  function scheduleFadeUpdate() {
    if (fadeRafId) return;
    fadeRafId = requestAnimationFrame(updateCardFades);
  }

  const handleResize = () => {
    if (!list.isConnected) {
      window.removeEventListener('resize', handleResize);
      return;
    }
    scheduleFadeUpdate();
  };

  list.addEventListener('scroll', scheduleFadeUpdate, { passive: true });
  window.addEventListener('resize', handleResize, { passive: true });
  requestAnimationFrame(updateCardFades);

  section.appendChild(list);
  return section;
}

export function createNewsSection() {
  return createVolumetricFeedColumn({
    sectionId: 'home-news-section',
    listId: 'home-news-list',
    headingText: t('home.news'),
    metaPrefix: t('home.newsMeta'),
    titleText: t('home.newsTitle'),
    excerptText: t('home.newsExcerpt'),
    extraSectionClass: 'home-column-block--news',
    extraCardClass: 'news-feed-card',
  });
}
