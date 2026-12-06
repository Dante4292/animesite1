import { translateGenre, translateTag } from '../i18n/index.js';
import { el } from '../utils/dom.js';
import { attachInertialHorizontalScroll } from '../utils/inertialScroll.js';
import { svgEl } from './statsRadarChart.js';

function wrapAxisLabel(text, maxCharsPerLine = 15) {
  const clean = String(text || '').trim();
  if (!clean) return [''];

  const words = clean.split(/\s+/);
  if (words.length <= 1 || clean.length <= maxCharsPerLine) {
    return [clean];
  }

  let bestSplit = 1;
  let bestDiff = Infinity;
  for (let i = 1; i < words.length; i += 1) {
    const leftLen = words.slice(0, i).join(' ').length;
    const rightLen = words.slice(i).join(' ').length;
    const diff = Math.abs(leftLen - rightLen);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestSplit = i;
    }
  }

  return [
    words.slice(0, bestSplit).join(' '),
    words.slice(bestSplit).join(' '),
  ];
}

export function createDetailedLineChart({
  id,
  items = [],
  kind = 'genre',
  ariaLabel = '',
  emptyText = '',
  onSelectItem,
}) {
  const frame = el('div', `stats-chart-frame stats-chart-frame--${kind}`);
  frame.id = `${id}-frame`;

  const H = 390;
  const padTop = 26;
  const plotH = 304;
  const baseY = padTop + plotH;
  const yAxisW = 46;
  const padLeft = 10;
  const padRight = 18;

  let cursorX = padLeft;
  const coords = items.map((item) => {
    const label =
      kind === 'tag' ? translateTag(item.name) : translateGenre(item.name);
    const lines = wrapAxisLabel(label, 16);
    const maxLineChars = Math.max(1, ...lines.map((l) => l.length));
    const colW = Math.max(96, Math.ceil(maxLineChars * 7.6) + 28);
    const slotStart = cursorX;
    const x = slotStart + colW / 2;
    cursorX += colW;
    const clampedPct = Math.max(0, Math.min(100, Number(item.percent) || 0));
    const y = baseY - (clampedPct / 100) * plotH;
    return {
      item,
      label,
      lines,
      colW,
      slotStart,
      x,
      y,
      pct: clampedPct,
    };
  });

  const contentW = cursorX + padRight;
  const plotSvgW = Math.max(contentW, 120);

  const yAxisCol = el('div', 'stats-chart-yaxis');
  const yAxisSvg = svgEl('svg', {
    class: 'stats-chart-yaxis-svg',
    width: yAxisW,
    height: H,
    viewBox: `0 0 ${yAxisW} ${H}`,
    'aria-hidden': 'true',
  });

  yAxisSvg.appendChild(
    svgEl('line', {
      x1: yAxisW - 1,
      y1: padTop,
      x2: yAxisW - 1,
      y2: baseY,
      class: 'stats-line-yaxis-border',
    })
  );

  for (let pct = 0; pct <= 100; pct += 5) {
    const y = baseY - (pct / 100) * plotH;
    const isMajor = pct % 10 === 0;

    yAxisSvg.appendChild(
      svgEl('line', {
        x1: isMajor ? yAxisW - 6 : yAxisW - 3.5,
        y1: y.toFixed(1),
        x2: yAxisW - 1,
        y2: y.toFixed(1),
        class: isMajor ? 'stats-line-ytick-major' : 'stats-line-ytick-minor',
      })
    );

    if (isMajor) {
      const tickLabel = svgEl('text', {
        x: yAxisW - 9,
        y: y.toFixed(1),
        'text-anchor': 'end',
        dy: '0.35em',
        class: 'stats-line-y-label tabular-nums',
      });
      tickLabel.textContent = `${pct}%`;
      yAxisSvg.appendChild(tickLabel);
    }
  }

  yAxisCol.appendChild(yAxisSvg);
  frame.appendChild(yAxisCol);

  const scrollWrap = el('div', 'stats-chart-scroll');
  scrollWrap.id = `${id}-scroll`;
  attachInertialHorizontalScroll(scrollWrap, {
    wheelMultiplier: 0.35,
    friction: 0.9,
    maxVelocity: 85,
  });

  const gradId = `${id}-area-grad`;
  const svg = svgEl('svg', {
    id,
    class: `stats-line-svg stats-line-svg--${kind}`,
    width: plotSvgW,
    height: H,
    viewBox: `0 0 ${plotSvgW} ${H}`,
    preserveAspectRatio: 'xMinYMin meet',
    role: 'img',
    'aria-label': ariaLabel || 'Линейный график',
  });
  svg.style.width = `${plotSvgW}px`;

  const defs = svgEl('defs');
  const grad = svgEl('linearGradient', {
    id: gradId,
    x1: '0',
    y1: '0',
    x2: '0',
    y2: '1',
  });
  grad.appendChild(
    svgEl('stop', {
      offset: '0%',
      'stop-color': 'var(--chart-stroke, var(--accent))',
      'stop-opacity': '0.24',
    })
  );
  grad.appendChild(
    svgEl('stop', {
      offset: '100%',
      'stop-color': 'var(--chart-stroke, var(--accent))',
      'stop-opacity': '0.01',
    })
  );
  defs.appendChild(grad);
  svg.appendChild(defs);

  svg.appendChild(
    svgEl('line', {
      x1: 0,
      y1: baseY.toFixed(1),
      x2: plotSvgW,
      y2: baseY.toFixed(1),
      class: 'stats-line-baseline',
    })
  );

  if (coords.length >= 1) {
    const startPt = `0,${coords[0].y.toFixed(1)}`;
    const linePts = [
      startPt,
      ...coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`),
    ].join(' ');
    const areaPath = [
      `M 0 ${baseY.toFixed(1)}`,
      `L 0 ${coords[0].y.toFixed(1)}`,
      ...coords.map((c) => `L ${c.x.toFixed(1)} ${c.y.toFixed(1)}`),
      `L ${coords[coords.length - 1].x.toFixed(1)} ${baseY.toFixed(1)}`,
      'Z',
    ].join(' ');

    svg.appendChild(
      svgEl('path', {
        d: areaPath,
        fill: `url(#${gradId})`,
        class: 'stats-line-area',
      })
    );

    svg.appendChild(
      svgEl('polyline', {
        points: linePts,
        class: 'stats-line-path',
      })
    );
  }

  coords.forEach((c) => {
    const group = svgEl('g', {
      class: 'stats-line-point',
      tabindex: '0',
      role: 'button',
      'aria-label': `${c.label}: ${c.pct}%`,
    });

    const titleNode = svgEl('title');
    titleNode.textContent = `${c.label} — ${c.pct}%`;
    group.appendChild(titleNode);

    group.appendChild(
      svgEl('rect', {
        x: c.slotStart.toFixed(1),
        y: (padTop - 14).toFixed(1),
        width: c.colW.toFixed(1),
        height: (H - (padTop - 14)).toFixed(1),
        class: 'stats-line-hit-band',
      })
    );

    group.appendChild(
      svgEl('circle', {
        cx: c.x.toFixed(1),
        cy: c.y.toFixed(1),
        r: '9',
        class: 'stats-line-dot-halo',
      })
    );
    group.appendChild(
      svgEl('circle', {
        cx: c.x.toFixed(1),
        cy: c.y.toFixed(1),
        r: '4.6',
        class: 'stats-line-dot',
      })
    );

    const pctText = svgEl('text', {
      x: c.x.toFixed(1),
      y: (c.y - 10).toFixed(1),
      'text-anchor': 'middle',
      class: 'stats-line-pct-label tabular-nums',
    });
    pctText.textContent = `${c.pct}%`;
    group.appendChild(pctText);

    const labelTextEl = svgEl('text', {
      x: c.x.toFixed(1),
      y: (baseY + 18).toFixed(1),
      'text-anchor': 'middle',
      class: 'stats-line-axis-label',
    });
    c.lines.forEach((lineStr, lineIdx) => {
      const tspan = svgEl('tspan', {
        x: c.x.toFixed(1),
        dy: lineIdx === 0 ? '0' : '14',
      });
      tspan.textContent = lineStr;
      labelTextEl.appendChild(tspan);
    });
    group.appendChild(labelTextEl);

    const activate = () => {
      if (typeof onSelectItem === 'function') {
        onSelectItem(c.item.name);
      }
    };
    group.addEventListener('click', activate);
    group.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        activate();
      }
    });

    svg.appendChild(group);
  });

  const canvasWrap = el('div', 'stats-chart-canvas');
  canvasWrap.style.minWidth = `${plotSvgW}px`;

  const baselineTrack = el('div', 'stats-chart-baseline-track');
  baselineTrack.setAttribute('aria-hidden', 'true');
  canvasWrap.appendChild(baselineTrack);
  canvasWrap.appendChild(svg);

  if (coords.length === 0 && emptyText) {
    const emptyHint = el('div', 'stats-chart-empty-overlay', emptyText);
    canvasWrap.appendChild(emptyHint);
  }

  scrollWrap.appendChild(canvasWrap);
  frame.appendChild(scrollWrap);
  return frame;
}

export function createGenresLineChart({ items = [], emptyText = '', onSelectGenre }) {
  return createDetailedLineChart({
    id: 'stats-genres-line-chart',
    items,
    kind: 'genre',
    ariaLabel: 'Линейный график жанров',
    emptyText,
    onSelectItem: onSelectGenre,
  });
}

export function createTagsLineChart({ items = [], emptyText = '', onSelectTag }) {
  return createDetailedLineChart({
    id: 'stats-tags-line-chart',
    items,
    kind: 'tag',
    ariaLabel: 'Линейный график тегов',
    emptyText,
    onSelectItem: onSelectTag,
  });
}
