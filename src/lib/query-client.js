import { QueryClient } from '@tanstack/react-query';


export const queryClientInstance = new QueryClient({
	defaultOptions: {
		queries: {
			refetchOnWindowFocus: false,
			retry: 1,
		},
	},
});

// Module scope survives AuthProvider remounts in the same browser document.
// Auth transitions must clear old unscoped query results before another user
// can render them. TanStack clear() also destroys/cancels in-flight queries.
let queryCacheOwner = null;
export function setQueryCacheOwner(userId) {
  const next = typeof userId === 'string' && userId ? userId : null;
  if (next === queryCacheOwner) return false;
  queryCacheOwner = next;
  queryClientInstance.clear();
  try { globalThis.sessionStorage?.removeItem('user_prefs_loaded'); } catch { /* unavailable storage */ }
  return true;
}

// A final checkpoint may finish after navigation, but never after a user switch.
export function isQueryCacheOwner(userId) {
  return !!userId && queryCacheOwner === userId;
}
