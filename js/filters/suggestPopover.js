import { t } from '../i18n/index.js';

function createNode(tag, className = '', text = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null && text !== '') {
    node.textContent = String(text);
  }
  return node;
}

export function attachSuggestPopover({
  input,
  activeSection,
  getItems,
  onSelectItem,
  onFeedbackHide,
  onResolveFallback,
}) {
  const wrap = createNode('div', 'filter-suggest-wrap');
  wrap.dataset.suggestSection = activeSection;
  input.autocomplete = 'off';
  input.removeAttribute('list');
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-expanded', 'false');

  const popover = createNode('div', 'filter-suggest-popover');
  popover.id = `suggest-popover-${activeSection}`;
  popover.hidden = true;
  popover.setAttribute('role', 'listbox');
  popover.dataset.section = activeSection;

  const listEl = createNode('div', 'filter-suggest-list');
  popover.appendChild(listEl);

  wrap.appendChild(input);
  wrap.appendChild(popover);

  let visibleItems = [];
  let activeIndex = -1;

  function updateHighlight() {
    const buttons = listEl.querySelectorAll('.filter-suggest-item');
    buttons.forEach((btn, idx) => {
      btn.classList.toggle('is-focused', idx === activeIndex);
    });
    if (activeIndex >= 0 && buttons[activeIndex]) {
      buttons[activeIndex].scrollIntoView({ block: 'nearest' });
    }
  }

  function renderList() {
    listEl.replaceChildren();
    visibleItems = getItems(input.value) || [];
    activeIndex = -1;

    if (visibleItems.length === 0) {
      listEl.appendChild(
        createNode('div', 'filter-suggest-empty', t('filters.suggestEmpty'))
      );
      return;
    }

    const selectedGroup = visibleItems.filter((item) => item.state !== 'none');
    const restGroup = visibleItems.filter((item) => item.state === 'none');
    const renderFlat = (entries, startOffset, showGroupHeaders = false) => {
      let lastGroup = '';
      entries.forEach((item, localIdx) => {
        if (showGroupHeaders && item.groupLabel && item.groupLabel !== lastGroup) {
          lastGroup = item.groupLabel;
          listEl.appendChild(
            createNode('div', 'filter-suggest-category', item.groupLabel)
          );
        }
        const idx = startOffset + localIdx;
        const btn = createNode('button', 'filter-suggest-item');
        btn.type = 'button';
        btn.setAttribute('role', 'option');
        btn.dataset.suggestValue = String(item.value);
        if (item.state === 'include') btn.classList.add('is-include');
        if (item.state === 'exclude') btn.classList.add('is-exclude');

        const textSpan = createNode('span', 'filter-suggest-text', item.label);
        btn.appendChild(textSpan);

        if (item.meta) {
          const badge = createNode(
            'span',
            'filter-suggest-badge tabular-nums',
            item.meta
          );
          btn.appendChild(badge);
        }

        btn.addEventListener('mouseenter', () => {
          activeIndex = idx;
          updateHighlight();
        });
        btn.addEventListener('mousedown', (event) => {
          event.preventDefault();
        });
        btn.addEventListener('click', () => {
          close();
          onSelectItem(item.value);
        });
        listEl.appendChild(btn);
      });
    };

    const hasCategories = visibleItems.some((item) => Boolean(item.groupLabel));

    if (selectedGroup.length > 0 && restGroup.length > 0) {
      listEl.appendChild(
        createNode('div', 'filter-suggest-divider', t('filters.suggestSelected'))
      );
      renderFlat(selectedGroup, 0, false);
      listEl.appendChild(
        createNode('div', 'filter-suggest-divider', t('filters.suggestAvailable'))
      );
      renderFlat(restGroup, selectedGroup.length, hasCategories);
      visibleItems = [...selectedGroup, ...restGroup];
    } else {
      renderFlat(visibleItems, 0, hasCategories && selectedGroup.length === 0);
    }
  }

  function open() {
    renderList();
    popover.hidden = false;
    wrap.classList.add('is-open');
    input.setAttribute('aria-expanded', 'true');
  }

  function close() {
    if (popover.hidden) return;
    popover.hidden = true;
    wrap.classList.remove('is-open');
    input.setAttribute('aria-expanded', 'false');
    activeIndex = -1;
  }

  input.addEventListener('focus', open);
  input.addEventListener('click', open);
  input.addEventListener('input', () => {
    if (typeof onFeedbackHide === 'function') onFeedbackHide();
    open();
  });

  input.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      close();
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (popover.hidden) open();
      if (visibleItems.length > 0) {
        activeIndex = (activeIndex + 1) % visibleItems.length;
        updateHighlight();
      }
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (popover.hidden) open();
      if (visibleItems.length > 0) {
        activeIndex =
          activeIndex <= 0 ? visibleItems.length - 1 : activeIndex - 1;
        updateHighlight();
      }
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      if (activeIndex >= 0 && visibleItems[activeIndex]) {
        const picked = visibleItems[activeIndex].value;
        close();
        onSelectItem(picked);
        return;
      }
      if (typeof onResolveFallback === 'function') {
        const resolved = onResolveFallback(input.value);
        if (resolved !== null && resolved !== undefined) {
          close();
          onSelectItem(resolved);
        }
      }
    }
  });

  function handleDocumentPointerDown(event) {
    if (!wrap.isConnected) {
      document.removeEventListener('pointerdown', handleDocumentPointerDown);
      return;
    }
    if (!wrap.contains(event.target)) {
      close();
    }
  }
  document.addEventListener('pointerdown', handleDocumentPointerDown);

  return { wrap, popover, open, close };
}
