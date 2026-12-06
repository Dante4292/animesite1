const SVG_NS = 'http://www.w3.org/2000/svg';

function makeSvgBase() {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.85');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('settings-sidebar-icon');
  return svg;
}

function addNode(svg, tag, attrs) {
  const node = document.createElementNS(SVG_NS, tag);
  Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, String(v)));
  svg.appendChild(node);
}

export function createSettingsTabIcon(key) {
  const svg = makeSvgBase();

  if (key === 'visual') {

    addNode(svg, 'path', {
      d: 'M12 3a9 9 0 0 0 0 18h1.5a2.5 2.5 0 0 0 0-5h-.5a2 2 0 0 1 0-4h3a5 5 0 0 0 5-5c0-2.2-1.8-4-9-4Z',
    });
    addNode(svg, 'circle', { cx: 7.5, cy: 10.5, r: 1, fill: 'currentColor', stroke: 'none' });
    addNode(svg, 'circle', { cx: 10.5, cy: 7.5, r: 1, fill: 'currentColor', stroke: 'none' });
    addNode(svg, 'circle', { cx: 14.5, cy: 7.5, r: 1, fill: 'currentColor', stroke: 'none' });
    return svg;
  }

  if (key === 'privacy') {

    addNode(svg, 'path', {
      d: 'M12 3 5 6v6c0 4.5 3 7.8 7 9 4-1.2 7-4.5 7-9V6l-7-3Z',
    });
    addNode(svg, 'path', { d: 'm9.5 12 1.8 1.8 3.7-3.8' });
    return svg;
  }

  if (key === 'blacklist') {

    addNode(svg, 'circle', { cx: 12, cy: 12, r: 9 });
    addNode(svg, 'path', { d: 'm5.7 5.7 12.6 12.6' });
    return svg;
  }

  if (key === 'reset') {

    addNode(svg, 'path', { d: 'M3 12a9 9 0 1 0 3-6.7L3 8' });
    addNode(svg, 'path', { d: 'M3 3v5h5' });
    return svg;
  }

  addNode(svg, 'path', { d: 'M3 6h18' });
  addNode(svg, 'path', { d: 'M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2' });
  addNode(svg, 'path', { d: 'M6 6l1 14a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-14' });
  addNode(svg, 'path', { d: 'M10 11v6' });
  addNode(svg, 'path', { d: 'M14 11v6' });
  return svg;
}
