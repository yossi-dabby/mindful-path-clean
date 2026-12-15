// The list is the only optimistic surface. Never roll a composer back to an
// earlier selection, even when a different delete finishes out of order.
export async function hideChatSessions(ids, persist) {
  const unique = [...new Set(ids.filter(Boolean))];
  const results = await Promise.allSettled(unique.map(async id => persist(id)));
  const hidden = [];
  const failed = [];
  results.forEach((result, i) => {
    (result.status === 'fulfilled' ? hidden : failed).push(unique[i]);
  });
  return { hidden, failed };
}
