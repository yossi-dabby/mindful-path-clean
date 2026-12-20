import { describe, expect, it } from 'vitest';
import { INFORMATION_LANGUAGES } from '../../src/lib/publicLegalUrls.js';
import { libraryCopy } from '../../src/components/forms/selfPractice/libraryCopy.js';
import { groups } from '../../src/components/forms/selfPractice/topicGroups.js';
import { practiceCopy } from '../../server/introduction/practice-copy.mjs';
import { renderPublicInformation } from '../../server/public-information.mjs';

const esc = text => text.replaceAll('&', '&amp;').replaceAll("'", '&#39;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

describe('Public self-guided practice catalogue', () => {
  it.each(INFORMATION_LANGUAGES)('matches the signed-in library and shows only a static example in %s', lang => {
    const render = path => renderPublicInformation(path, lang);
    const home = render('/'), detail = render('/features'), tour = render('/tour');
    const c = practiceCopy[lang];
    for (const page of [home, detail]) {
      for (const name of [c.thought, c.goal]) expect(page).toContain(esc(name));
      expect(page).toContain('/tour?lang=' + lang + '#practice-walkthrough');
    }
    expect(render('/start')).toContain('/tour?lang=' + lang + '#practice-walkthrough');
    expect(render('/faq')).toContain(esc(c.choices));
    expect(home).toContain('/features?lang=' + lang + '#self-practice');
    expect(detail).toContain('id="self-practice"');
    expect(detail).toContain('href="https://app.mindful-path.me/TherapeuticForms?practice=library"');
    const ids = [...detail.matchAll(/<li data-topic="([^"]+)">/g)].map(m => m[1]);
    expect(ids).toEqual([...groups.planning, ...groups.personal, ...groups.digital, ...groups.thoughts, ...groups.communication, ...groups.emotions]);
    expect(new Set(ids).size).toBe(26);
    expect(c.browse).toContain(String(ids.length));
    expect(home).toContain(esc(c.browse));
    expect(detail).toContain(esc(c.intro));
    const cards = libraryCopy[lang].cards;
    for (const card of cards) expect(detail).toContain('data-topic="' + card.id + '">' + esc(card.title) + '</li>');
    const example = cards.find(card => card.id === 'time');
    expect(tour).toContain('id="practice-walkthrough"');
    for (const [question, answer] of example.steps) {
      expect(tour).toContain('<strong>' + esc(question) + '</strong><p>' + esc(answer) + '</p>');
    }
    for (const page of [home, detail, tour, render('/faq'), render('/start')]) {
      expect(page).not.toMatch(/<input|<textarea|<script|<form|\/api\/|getHebrewFormsPilot|\.pdf["?]/i);
    }
  });
});
