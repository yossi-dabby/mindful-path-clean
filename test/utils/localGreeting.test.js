import { test, expect } from 'vitest';
import { localGreeting } from '../../src/lib/localGreeting';

for (const [locale, night] of Object.entries({en:'Good night',he:'לילה טוב',es:'Buenas noches',fr:'Bonne nuit',de:'Gute Nacht',it:'Buonanotte',pt:'Boa noite'})) {
  test('local hour boundaries in ' + locale, () => {
    for (let hour = 0; hour < 24; hour++) {
      const actual = localGreeting(hour, locale, key => key.split('.').pop());
      const expected = hour >= 5 && hour <= 11 ? 'morning' : hour >= 12 && hour <= 16 ? 'afternoon' : hour >= 17 && hour <= 20 ? 'evening' : night;
      expect(actual).toBe(expected);
    }
  });
}
