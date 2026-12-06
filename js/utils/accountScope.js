export const PRIMARY_STORAGE_ACCOUNT_ID = '__self__';

let currentStorageAccountId = PRIMARY_STORAGE_ACCOUNT_ID;

export function getCurrentStorageAccountId() {
  return currentStorageAccountId;
}

export function setCurrentStorageAccountId(accountId) {
  const cleanId = String(accountId || '').trim();
  currentStorageAccountId = cleanId || PRIMARY_STORAGE_ACCOUNT_ID;
  return currentStorageAccountId;
}

export function getAccountStorageKey(
  baseKey,
  accountId = currentStorageAccountId
) {
  const cleanId = String(accountId || PRIMARY_STORAGE_ACCOUNT_ID).trim();
  if (!cleanId || cleanId === PRIMARY_STORAGE_ACCOUNT_ID) {
    return baseKey;
  }
  return `${baseKey}_${cleanId}`;
}
