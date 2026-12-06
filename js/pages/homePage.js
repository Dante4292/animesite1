import { createRecommendationsSection } from '../home/recommendations.js';
import { createNewsSection } from '../home/reviewsSection.js';
import { el } from '../utils/dom.js';

export function renderHomeView({
  slots,
  createCard,
  onHidePopover,
  animateEntrance = false,
}) {
  const container = el(
    'div',
    animateEntrance ? 'home-view is-entering' : 'home-view'
  );

  container.appendChild(
    createRecommendationsSection({
      slots,
      createPosterCard: createCard,
      onScrollMove: onHidePopover,
    })
  );

  const columns = el('div', 'home-columns');
  columns.appendChild(createNewsSection());

  container.appendChild(columns);
  return container;
}
