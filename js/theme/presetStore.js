import { t } from '../i18n/index.js';
import { getAccountStorageKey } from '../utils/accountScope.js';

export function normalizePresetCollection(rawList, { createItem, maxItems = 3 }) {
  if (!Array.isArray(rawList)) return [];
  const seen = new Set();
  const result = [];

  for (const item of rawList) {
    if (!item || typeof item !== 'object') continue;
    const normalized = createItem(item);
    if (seen.has(normalized.id)) continue;
    seen.add(normalized.id);
    result.push(normalized);
    if (result.length >= maxItems) break;
  }

  return result;
}

export function createPresetStorage({ storageKey, maxItems = 3, createItem }) {
  const normalizeList = (rawList) =>
    normalizePresetCollection(rawList, { createItem, maxItems });

  const persistList = (list) => {
    const normalized = normalizeList(list);
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(
          getAccountStorageKey(storageKey),
          JSON.stringify(normalized)
        );
      }
    } catch {

    }
    return normalized;
  };

  const loadList = () => {
    try {
      if (typeof localStorage === 'undefined') return [];
      const raw = localStorage.getItem(getAccountStorageKey(storageKey));
      if (!raw) return [];
      return normalizeList(JSON.parse(raw));
    } catch {
      return [];
    }
  };

  const saveEntry = (entry, currentList = loadList()) => {
    const existing = normalizeList(currentList);
    if (existing.length >= maxItems) {
      return persistList(existing);
    }
    const created = createItem(entry);
    const next = [created, ...existing].slice(0, maxItems);
    return persistList(next);
  };

  const deleteEntry = (id, currentList = loadList()) => {
    const next = normalizeList(currentList).filter((item) => item.id !== id);
    return persistList(next);
  };

  return {
    normalizeList,
    persistList,
    loadList,
    saveEntry,
    deleteEntry,
  };
}

export function createPresetListWidget({
  blockClass,
  blockId,
  titleClass = '',
  titleText = '',
  inputId,
  inputPlaceholder,
  inputAriaLabel,
  saveBtnId,
  listId,
  maxItems = 3,
  chipExtraClass = '',
  datasetKey = 'templateId',
  applyTitlePrefix = t('settings.applyTemplate'),
  deleteAriaPrefix = t('settings.deleteTemplate'),
  loadItems,
  onSaveItem,
  onDeleteItem,
  onApplyItem,
  paintSwatch,
}) {
  const wrap = document.createElement('div');
  wrap.className = blockClass;
  wrap.id = blockId;

  if (titleText) {
    const title = document.createElement('span');
    title.className = titleClass;
    title.textContent = titleText;
    wrap.appendChild(title);
  }

  const formRow = document.createElement('div');
  formRow.className = 'theme-templates-form';

  const nameInput = document.createElement('input');
  nameInput.type = 'text';
  nameInput.id = inputId;
  nameInput.className = 'input theme-template-name-input';
  nameInput.maxLength = 32;
  nameInput.placeholder = inputPlaceholder;
  nameInput.setAttribute('aria-label', inputAriaLabel);

  const saveBtn = document.createElement('button');
  saveBtn.type = 'button';
  saveBtn.id = saveBtnId;
  saveBtn.className = 'btn btn-secondary btn-sm';
  saveBtn.textContent = t('settings.saveTemplate');

  formRow.appendChild(nameInput);
  formRow.appendChild(saveBtn);
  wrap.appendChild(formRow);

  const listEl = document.createElement('div');
  listEl.className = 'theme-templates-list';
  listEl.id = listId;
  wrap.appendChild(listEl);

  let items = loadItems();

  function syncLimitState() {
    const atLimit = items.length >= maxItems;
    saveBtn.disabled = atLimit;
    nameInput.disabled = atLimit;
    if (atLimit) {
      const limitText = t('settings.templateLimitReached', { max: maxItems });
      nameInput.placeholder = limitText;
      saveBtn.title = limitText;
    } else {
      nameInput.placeholder = inputPlaceholder;
      saveBtn.removeAttribute('title');
    }
  }

  function renderList() {
    listEl.replaceChildren();
    syncLimitState();
    if (items.length === 0) {
      listEl.hidden = true;
      return;
    }
    listEl.hidden = false;

    items.forEach((tpl) => {
      const chip = document.createElement('div');
      chip.className = chipExtraClass
        ? `theme-template-chip ${chipExtraClass}`
        : 'theme-template-chip';
      chip.dataset[datasetKey] = tpl.id;

      const applyBtn = document.createElement('button');
      applyBtn.type = 'button';
      applyBtn.className = 'theme-template-apply';
      applyBtn.title = `${applyTitlePrefix} «${tpl.name}»`;

      const swatch = document.createElement('span');
      swatch.className = 'theme-template-swatch';
      paintSwatch(swatch, tpl);

      const nameSpan = document.createElement('span');
      nameSpan.className = 'theme-template-name';
      nameSpan.textContent = tpl.name;

      applyBtn.appendChild(swatch);
      applyBtn.appendChild(nameSpan);
      applyBtn.addEventListener('click', () => onApplyItem(tpl));

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'theme-template-del';
      delBtn.textContent = '×';
      delBtn.setAttribute('aria-label', `${deleteAriaPrefix} ${tpl.name}`);
      delBtn.addEventListener('click', () => {
        items = onDeleteItem(tpl.id, items);
        renderList();
      });

      chip.appendChild(applyBtn);
      chip.appendChild(delBtn);
      listEl.appendChild(chip);
    });
  }

  function handleSave() {
    if (items.length >= maxItems) return;
    items = onSaveItem(nameInput.value, items);
    nameInput.value = '';
    renderList();
  }

  saveBtn.addEventListener('click', handleSave);
  nameInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      handleSave();
    }
  });

  renderList();
  return wrap;
}
