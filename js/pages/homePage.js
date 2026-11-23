/* Главная страница: минималистичная лента «Рекомендации» и заглушки рецензий и новостей. */

import { createRecommendationsSection } from '../home/recommendations.js';
import { el } from '../utils/dom.js';

function createStubColumn(headingText, metaPrefix, titleText, excerptText) {
  const col = el('section', 'home-column-block');
  col.appendChild(el('h2', 'section-heading', headingText));
  const list = el('div', 'stub-cards-list');
  for (let i = 1; i <= 3; i += 1) {
    const stubCard = el('article', 'stub-feed-card');
    stubCard.appendChild(el('div', 'stub-feed-meta', `${metaPrefix} #${i}`));
    stubCard.appendChild(el('h3', 'stub-feed-title', titleText));
    stubCard.appendChild(el('p', 'stub-feed-excerpt', excerptText));
    list.appendChild(stubCard);
  }
  col.appendChild(list);
  return col;
}

export function renderHomeView({ slots, createCard, onHidePopover }) {
  const container = el('div', 'home-view');

  container.appendChild(
    createRecommendationsSection({
      slots,
      createPosterCard: createCard,
      onScrollMove: onHidePopover,
    })
  );

  const columns = el('div', 'home-columns');
  columns.appendChild(
    createStubColumn(
      'Рецензии на аниме',
      'Заготовка рецензии',
      'Заголовок будущей рецензии',
      'Пустой блок-заглушка для текста обзора или мнения пользователя.'
    )
  );
  columns.appendChild(
    createStubColumn(
      'Новости',
      'Заготовка новости',
      'Заголовок будущей новости',
      'Пустой блок-заглушка для анонсов, обновлений и новостей портала.'
    )
  );

  container.appendChild(columns);
  return container;
}
