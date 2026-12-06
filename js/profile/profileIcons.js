const SVG_NS = 'http://www.w3.org/2000/svg';

function createIconSvg(className, shapes) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add(className);

  shapes.forEach(([tag, attrs]) => {
    const node = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs).forEach(([key, value]) => {
      node.setAttribute(key, String(value));
    });
    svg.appendChild(node);
  });

  return svg;
}

export function createCameraSvg() {
  return createIconSvg('profile-avatar-camera-icon', [
    [
      'path',
      {
        d: 'M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z',
      },
    ],
    ['circle', { cx: 12, cy: 13, r: 4 }],
  ]);
}

export function createChevronSvg(className = 'profile-chevron-icon') {
  return createIconSvg(className, [['polyline', { points: '6 9 12 15 18 9' }]]);
}

export function createHiddenLockSvg(className = 'profile-tab-hidden-icon') {
  return createIconSvg(className, [
    ['rect', { x: 4, y: 11, width: 16, height: 10, rx: 2 }],
    ['path', { d: 'M8 11V7a4 4 0 0 1 8 0v4' }],
  ]);
}
