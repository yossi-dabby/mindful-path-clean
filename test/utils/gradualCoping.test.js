import { describe, expect, it } from 'vitest';
import { renderPublicInformation } from '../../server/public-information.mjs';
import { SUPPORTED_APP_LOCALES } from '../../src/components/i18n/appLocale.js';
import { getCopingPlannerCopy } from '../../src/components/i18n/gradualCoping.js';
import { cbtGuideNames } from '../../src/components/i18n/cbtGuideNames.js';
import { getExercisePlanner } from '../../src/components/exercises/exercisePlanner.js';
import { LOCAL_EXERCISES } from '../../src/components/exercises/exercisesData.js';
import { localizeExerciseCollection } from '../../src/components/exercises/exerciseLocalization.js';

const id = 'local-exposure-fear-hierarchy';
const original = LOCAL_EXERCISES.find(exercise => exercise.id === id);
const escape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;').replaceAll("'", '&#39;');

describe('Gradual coping planner presentation', () => {
  it.each(SUPPORTED_APP_LOCALES)('describes the existing AI feature in %s without relabeling the product tier', language => {
    const copy = getCopingPlannerCopy(language);
    const page = renderPublicInformation('/features', language);
    const ai = page.split('data-feature="ai">')[1].split('</article>')[0];
    expect(copy.description).toContain(cbtGuideNames[language]);
    expect(ai).toContain('<h3>' + escape(copy.title) + '</h3>');
    expect(ai).toContain('<p>' + escape(copy.description) + '</p>');
    expect(page.split(escape(copy.title))).toHaveLength(2);
    expect(renderPublicInformation('/pricing', language)).not.toContain(escape(copy.title));
    expect(getCopingPlannerCopy(language + '-XX')).toEqual(copy);
  });

  it.each(SUPPORTED_APP_LOCALES)('keeps %s exercise records and identifiers intact, including saved duplicates', language => {
    const saved = { ...original, id: 'saved-copy', favorite: true };
    const catalog = localizeExerciseCollection([...LOCAL_EXERCISES, saved], language);
    const snapshot = JSON.stringify(catalog);
    const planners = catalog.filter(exercise => getExercisePlanner(exercise, language));
    expect(planners).toHaveLength(1);
    expect(planners[0]).toMatchObject({ id: 'saved-copy', favorite: true, category: 'exposure' });
    expect(planners[0].title).not.toEqual(getCopingPlannerCopy(language).title);
    expect(getExercisePlanner(original, language)).toEqual(getCopingPlannerCopy(language));
    expect(getExercisePlanner({ ...saved, category: 'other' }, language)).toBeNull();
    expect(JSON.stringify(catalog)).toEqual(snapshot);
    expect(snapshot).not.toContain(getCopingPlannerCopy(language).description);
  });

  it('uses seven distinct titles and descriptions with English fallback', () => {
    const entries = SUPPORTED_APP_LOCALES.map(getCopingPlannerCopy);
    expect(new Set(entries.map(row => row.title)).size).toBe(7);
    expect(new Set(entries.map(row => row.description)).size).toBe(7);
    expect(getCopingPlannerCopy('unknown')).toEqual(getCopingPlannerCopy('en'));
  });
});
