/**
 * Keep favorite ordering unique, stable, and restricted to current favorites.
 * Newly favorited package names append in Set insertion order.
 */
export function normalizeFavoriteOrder(order, favorites) {
  const allowed = favorites instanceof Set ? favorites : new Set(favorites || []);
  const normalized = [];
  for (const packageName of Array.isArray(order) ? order : []) {
    if (typeof packageName === "string" && allowed.has(packageName)
        && !normalized.includes(packageName)) normalized.push(packageName);
  }
  for (const packageName of allowed) {
    if (typeof packageName === "string" && !normalized.includes(packageName)) {
      normalized.push(packageName);
    }
  }
  return normalized;
}

/** Return a new order with one adjacent move; invalid moves are harmless no-ops. */
export function moveFavoriteOrder(order, packageName, direction) {
  const next = Array.isArray(order) ? [...order] : [];
  if (direction !== -1 && direction !== 1) return next;
  const index = next.indexOf(packageName);
  const target = index + direction;
  if (index < 0 || target < 0 || target >= next.length) return next;
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}
