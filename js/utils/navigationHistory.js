export const MAX_ROUTE_HISTORY = 30;

export function normalizeScrollY(value) {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return Math.round(num);
}

/**
 * @param {any} state
 * @param {number | undefined} [scrollY]
 * @returns {{ route: string, animeId?: number, scrollY?: number }}
 */
export function createRouteSnapshot(state, scrollY) {
  const route = state?.route || 'home';

  const snapshot =
    route === 'anime'
      ? {
          route: 'anime',
          animeId: Number(state?.selectedAnimeId) || 1,
        }
      : { route };

  if (scrollY !== undefined) {
    snapshot.scrollY = normalizeScrollY(scrollY);
  }
  return snapshot;
}

export function isSameRouteSnapshot(a, b) {
  if (!a || !b || a.route !== b.route) return false;
  if (a.route === 'anime') {
    return Number(a.animeId) === Number(b.animeId);
  }
  return true;
}

export function pushRouteHistory(history, currentSnapshot, nextSnapshot) {
  const list = Array.isArray(history) ? history.slice() : [];
  if (!currentSnapshot || isSameRouteSnapshot(currentSnapshot, nextSnapshot)) {
    return list;
  }
  const last = list[list.length - 1];
  if (last && isSameRouteSnapshot(last, currentSnapshot)) {
    list[list.length - 1] = currentSnapshot;
    return list;
  }
  list.push(currentSnapshot);
  if (list.length > MAX_ROUTE_HISTORY) {
    return list.slice(list.length - MAX_ROUTE_HISTORY);
  }
  return list;
}

export function popRouteHistory(history, fallbackRoute = 'home') {
  const list = Array.isArray(history) ? history.slice() : [];
  if (list.length === 0) {
    return {
      target: { route: fallbackRoute },
      nextHistory: [],
    };
  }
  const target = list.pop();
  return {
    target,
    nextHistory: list,
  };
}
