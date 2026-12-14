// Base44 owns conversation ids. Labels are never used to load, delete, or
// associate records. Keep canonical automated names independent of UI locale.
function serialOf(name) {
  const match = typeof name === 'string' && /^Session ([1-9]\d{0,8})$/.exec(name);
  return match ? Number(match[1]) : 0;
}

function byCreation(a, b) {
  const time = row => Date.parse(row.created_date || '') || 0;
  return time(a) - time(b) || String(a.id).localeCompare(String(b.id), 'en');
}

// Reserve original numbers before resolving collisions, so an older duplicate
// cannot displace a different session. Include soft-deleted rows when known.
export function sessionNumbers(rows) {
  const used = new Set();
  const numbers = new Map();
  const duplicates = [];
  const ordered = Array.from(new Map(rows.filter(row => row?.id).map(row => [row.id, row])).values()).sort(byCreation);
  for (const row of ordered) {
    const n = serialOf(row.metadata?.name);
    if (!n) continue;
    if (used.has(n)) duplicates.push([row.id, n]);
    else {
      used.add(n);
      numbers.set(row.id, n);
    }
  }
  let cursor = 1;
  for (const [id, n] of duplicates.sort((a, b) => a[1] - b[1])) {
    cursor = Math.max(cursor, n + 1);
    while (used.has(cursor)) cursor++;
    numbers.set(id, cursor++);
  }
  return numbers;
}

export function createSessionLabels() {
  let maximum = 0;
  let assigned = new Map();
  function observe(rows, tombstones = []) {
    assigned = sessionNumbers(rows);
    for (const n of assigned.values()) maximum = Math.max(maximum, n);
    for (const record of tombstones) maximum = Math.max(maximum, serialOf(record?.conversation_title));
  }
  return {
    observe,
    reserve(rows = []) {
      for (const row of rows) maximum = Math.max(maximum, serialOf(row?.metadata?.name));
      maximum++;
      return 'Session ' + maximum;
    },
    display(rows, preferences, prefix) {
      // Reconcile stale or optimistic cache entries without mutating the cache.
      const fallback = sessionNumbers(rows);
      const taken = new Set();
      const result = new Map();
      const automatic = [];
      for (const row of rows) {
        const preference = preferences.get(row.id);
        const original = row.metadata?.name;
        const serial = assigned.get(row.id) ?? fallback.get(row.id);
        const name = preference?.title || original;
        const next = { ...row, metadata: { ...row.metadata, name }, ui_is_pinned: preference?.is_pinned === true };
        result.set(row.id, next);
        // Pinning also stores a copy of the canonical title.
        if (serial && name === original) automatic.push({ next, serial });
        else if (name) taken.add(name);
      }
      for (const { next, serial } of automatic.sort((a, b) => a.serial - b.serial || byCreation(a.next, b.next))) {
        let n = serial;
        while (taken.has(prefix + ' ' + n)) n++;
        next.metadata.name = prefix + ' ' + n;
        taken.add(next.metadata.name);
      }
      return Array.from(result.values());
    },
  };
}
