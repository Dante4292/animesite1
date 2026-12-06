import { translateFolderLabel } from '../i18n/index.js';
import { el } from '../utils/dom.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

export function svgEl(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== undefined && v !== null) {
      node.setAttribute(k, String(v));
    }
  }
  return node;
}

function lightenHexColor(hexColor, ratio = 0.52) {
  const clean = String(hexColor || '').trim();
  const match = clean.match(/^#([0-9a-fA-F]{6})$/);
  if (!match) return '#F4F4F8';
  const raw = match[1];
  const r = parseInt(raw.slice(0, 2), 16);
  const g = parseInt(raw.slice(2, 4), 16);
  const b = parseInt(raw.slice(4, 6), 16);
  const mix = (ch) =>
    Math.min(255, Math.round(ch + (255 - ch) * ratio))
      .toString(16)
      .padStart(2, '0');
  return `#${mix(r)}${mix(g)}${mix(b)}`.toUpperCase();
}

export function createBookmarksRadarChart({
  segments = [],
  total = 0,
  onSelectFolder,
}) {
  const wrap = el('div', 'stats-radar-wrap');
  const axes = Array.isArray(segments) && segments.length >= 3 ? segments : [];

  const W = 376;
  const H = 332;
  const cx = W / 2;
  const cy = H / 2;
  const R = 118;
  const labelRadius = R + 22;
  const n = Math.max(3, axes.length);
  const ringLevels = [0.2, 0.4, 0.6, 0.8, 1];

  const svg = svgEl('svg', {
    id: 'stats-radar-chart',
    class: 'stats-radar-svg',
    viewBox: `0 0 ${W} ${H}`,
    role: 'img',
    'aria-label': `Диаграмма закладок: ${total}`,
  });

  function polar(idx, radius) {
    const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / n;
    return {
      x: cx + Math.cos(angle) * radius,
      y: cy + Math.sin(angle) * radius,
      angle,
    };
  }

  function toPointsStr(pts) {
    return pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  }

  ringLevels.forEach((level, idx) => {
    const isOuter = idx === ringLevels.length - 1;
    const ringPts = Array.from({ length: n }, (_, i) => polar(i, R * level));
    svg.appendChild(
      svgEl('polygon', {
        points: toPointsStr(ringPts),
        class: isOuter ? 'stats-radar-grid-outer' : 'stats-radar-grid-ring',
      })
    );
  });

  for (let i = 0; i < n; i += 1) {
    const outerVertex = polar(i, R);
    svg.appendChild(
      svgEl('line', {
        x1: cx.toFixed(1),
        y1: cy.toFixed(1),
        x2: outerVertex.x.toFixed(1),
        y2: outerVertex.y.toFixed(1),
        class: 'stats-radar-axis',
      })
    );
  }

  for (let i = 0; i < n; i += 1) {
    const outerVertex = polar(i, R);
    svg.appendChild(
      svgEl('circle', {
        cx: outerVertex.x.toFixed(1),
        cy: outerVertex.y.toFixed(1),
        r: '3',
        class: 'stats-radar-grid-node',
      })
    );
  }

  const maxCount = Math.max(1, ...axes.map((s) => s.count));
  const vertices = axes.map((seg, i) => {
    let ratio = 0.16;
    if (total > 0) {
      ratio = seg.count > 0 ? 0.18 + 0.78 * (seg.count / maxCount) : 0.08;
    }
    return polar(i, R * ratio);
  });

  if (axes.length >= 3) {
    axes.forEach((seg, i) => {
      const prevIdx = (i - 1 + n) % n;
      const nextIdx = (i + 1) % n;
      const v = vertices[i];
      const vPrev = vertices[prevIdx];
      const vNext = vertices[nextIdx];
      const mPrev = { x: (vPrev.x + v.x) / 2, y: (vPrev.y + v.y) / 2 };
      const mNext = { x: (v.x + vNext.x) / 2, y: (v.y + vNext.y) / 2 };
      const color = seg.color || 'var(--accent)';

      const sectorGroup = svgEl('g', {
        class: 'stats-radar-sector-group',
        'data-folder-key': seg.key,
      });

      const sectorPath = svgEl('path', {
        d: `M ${cx.toFixed(1)} ${cy.toFixed(1)} L ${mPrev.x.toFixed(1)} ${mPrev.y.toFixed(1)} L ${v.x.toFixed(1)} ${v.y.toFixed(1)} L ${mNext.x.toFixed(1)} ${mNext.y.toFixed(1)} Z`,
        fill: color,
        'fill-opacity': '0.42',
        class: 'stats-radar-sector',
      });

      const edgeLine = svgEl('polyline', {
        points: `${mPrev.x.toFixed(1)},${mPrev.y.toFixed(1)} ${v.x.toFixed(1)},${v.y.toFixed(1)} ${mNext.x.toFixed(1)},${mNext.y.toFixed(1)}`,
        stroke: lightenHexColor(color, 0.25),
        'stroke-opacity': '1',
        class: 'stats-radar-edge',
      });

      const titleNode = svgEl('title');
      titleNode.textContent = `${translateFolderLabel(seg)}: ${seg.percent}%`;
      sectorGroup.appendChild(titleNode);
      sectorGroup.appendChild(sectorPath);
      sectorGroup.appendChild(edgeLine);

      if (typeof onSelectFolder === 'function') {
        sectorGroup.style.cursor = 'pointer';
        sectorGroup.addEventListener('click', () => onSelectFolder(seg.key));
      }

      svg.appendChild(sectorGroup);
    });
  }

  axes.forEach((seg, i) => {
    const v = vertices[i];
    const color = seg.color || 'var(--accent)';
    const dot = svgEl('circle', {
      cx: v.x.toFixed(1),
      cy: v.y.toFixed(1),
      r: total > 0 && seg.count > 0 ? '4.2' : '2.8',
      fill: color,
      class: 'stats-radar-dot',
      'data-folder-key': seg.key,
    });
    const titleNode = svgEl('title');
    titleNode.textContent = `${translateFolderLabel(seg)}: ${seg.percent}%`;
    dot.appendChild(titleNode);
    if (typeof onSelectFolder === 'function') {
      dot.style.cursor = 'pointer';
      dot.addEventListener('click', () => onSelectFolder(seg.key));
    }
    svg.appendChild(dot);
  });

  axes.forEach((seg, i) => {
    const pos = polar(i, labelRadius);
    const fullName = translateFolderLabel(seg);
    const pctText = `${seg.percent}%`;
    const color = seg.color || 'var(--accent)';
    const cos = Math.cos(pos.angle);
    const sin = Math.sin(pos.angle);

    let anchor = 'middle';
    if (cos > 0.25) anchor = 'start';
    else if (cos < -0.25) anchor = 'end';

    let dy = '0.35em';
    if (sin < -0.75) dy = '0em';
    else if (sin > 0.75) dy = '0.75em';

    const labelColor = lightenHexColor(color, 0.58);
    const labelNode = svgEl('text', {
      x: pos.x.toFixed(1),
      y: pos.y.toFixed(1),
      'text-anchor': anchor,
      dy,
      fill: labelColor,
      class: 'stats-radar-label stats-radar-label-pct',
      'data-folder-key': seg.key,
    });
    labelNode.textContent = pctText;

    const titleNode = svgEl('title');
    titleNode.textContent = `${fullName}: ${pctText}`;
    labelNode.appendChild(titleNode);

    if (typeof onSelectFolder === 'function') {
      labelNode.style.cursor = 'pointer';
      labelNode.addEventListener('click', () => onSelectFolder(seg.key));
    }

    svg.appendChild(labelNode);
  });

  wrap.appendChild(svg);
  return wrap;
}
