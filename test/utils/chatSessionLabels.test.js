import { describe, expect, it } from 'vitest';
import { createSessionLabels, sessionNumbers } from '../../src/lib/chatSessionLabels.js';

const row = (id, n, time = '19:00') => ({
  id, metadata: { name: 'Session ' + n }, created_date: '2026-12-14T' + time + ':00Z',
});
const rows = [row('c', 7, '19:51'), row('b', 5, '19:30'), row('a', 5, '19:29'), row('d', 4)];

describe('stable automated session labels', () => {
  it('repairs duplicate names in creation order, keeping existing numbers and source records', () => {
    const labels = createSessionLabels();
    labels.observe(rows);
    expect(labels.display(rows, new Map(), 'מפגש').map(item => item.metadata.name))
      .toEqual(['מפגש 7', 'מפגש 6', 'מפגש 5', 'מפגש 4']);
    expect(rows[1].metadata.name).toBe('Session 5');
    expect(sessionNumbers(rows)).toEqual(sessionNumbers([...rows].reverse()));
    expect(labels.reserve(rows)).toBe('Session 8');
    expect(labels.reserve(rows)).toBe('Session 9');
  });
  it('avoids reuse when a high numbered session is hidden, and handles ties and stale lists', () => {
    const labels = createSessionLabels();
    labels.observe(rows, [{ conversation_title: 'Session 10' }]);
    expect(labels.reserve(rows.slice(2))).toBe('Session 11');
    labels.observe([]);
    expect(labels.reserve()).toBe('Session 12');
    const tied = [row('a', 2), row('b', 2), row('c', 3)];
    expect(sessionNumbers(tied)).toEqual(sessionNumbers([...tied].reverse()));
    expect(sessionNumbers(tied).get('b')).toBe(4);
    expect(createSessionLabels().reserve()).toBe('Session 1');
  });
  it('preserves manual names, pin state, intent labels and full identity across languages', () => {
    const labels = createSessionLabels();
    labels.observe(rows);
    const prefs = new Map([['a', { title: 'My project', is_pinned: true }], ['c', { title: 'Session 7', is_pinned: true }]]);
    for (const prefix of ['Session', 'מפגש', 'Sesión', 'Séance', 'Sitzung', 'Sessione', 'Sessão']) {
      const list = labels.display([...rows, { id: 'x', metadata: { name: 'Daily Check-in' } }], prefs, prefix);
      expect(list[2]).toMatchObject({ id: 'a', ui_is_pinned: true, metadata: { name: 'My project' } });
      expect(list[0].metadata.name).toBe(prefix + ' 7');
      expect(list[4].metadata.name).toBe('Daily Check-in');
    }
  });
});
