import { test, expect } from '@playwright/test';
import { preparePathStage3, assertPathWidth } from '../helpers/pathStage3';

const remote = [
  { id: 'five', title: 'Five Senses Grounding', category: 'mindfulness', language: 'en' },
  { id: 'short', title: '5-4-3-2-1 Grounding', category: 'grounding', language: 'en' },
  { id: 'extra', title: 'Self-Compassion Break', category: 'mindfulness', language: 'en' },
  { id: 'breath', title: 'Box Breathing', category: 'breathing', language: 'en' },
];

const cases = [
  ['en', 'Five Senses Grounding', '5-4-3-2-1 Sensory Grounding', 'Look around and name'],
  ['he', 'קרקוע באמצעות חמשת החושים', 'קרקוע חושי 5‑4‑3‑2‑1', 'הביטו סביב וציינו'],
  ['es', 'Anclaje mediante los cinco sentidos', 'Anclaje sensorial 5‑4‑3‑2‑1', 'Mira a tu alrededor'],
  ['fr', 'Ancrage par les cinq sens', 'Ancrage sensoriel 5‑4‑3‑2‑1', 'Regardez autour de vous'],
  ['de', 'Erdung mit den fünf Sinnen', 'Sinnesübung 5‑4‑3‑2‑1', 'Sieh dich um'],
  ['it', 'Radicamento con i cinque sensi', 'Radicamento sensoriale 5‑4‑3‑2‑1', 'Guardati intorno'],
  ['pt', 'Ancoragem pelos cinco sentidos', 'Ancoragem sensorial 5‑4‑3‑2‑1', 'Olhe ao redor'],
];

for (const [language, alias, title, instruction] of cases) {
  test('legacy search finds one translated exercise and opens its steps in ' + language, async ({ page }) => {
    const { db, writes } = await preparePathStage3(page, { language, populated: false });
    db.Exercise = remote;
    db.UserExerciseProgress = [];
    await page.goto('/Exercises');
    const grid = page.getByTestId('exercise-library');
    await expect(grid.locator('h3')).toHaveCount(41);
    await page.getByRole('textbox').fill(alias);
    await expect(grid.locator('h3')).toHaveText([title]);
    await grid.locator('h3').click();
    const detail = page.getByRole('dialog', { name: title });
    await expect(detail).toBeVisible();
    await detail.getByRole("tab").nth(1).click();
    await expect(detail).toContainText(instruction);
    await assertPathWidth(page);
    expect(writes.filter(row => ['Exercise', 'UserExerciseProgress'].includes(row.entity))).toEqual([]);
  });
}

test('favorite removal and completion preserve separate histories across reloads', async ({ page }) => {
  const { db, writes } = await preparePathStage3(page, { populated: false });
  db.Exercise = remote;
  db.UserExerciseProgress = [
    { id: 'old', exercise_id: 'five', completed_count: 3, favorite: true },
    { id: 'current', exercise_id: 'local-grounding-54321', completed_count: 2, favorite: true },
    { id: 'other', exercise_id: 'breath', favorite: true },
  ];
  await page.goto('/Exercises');
  const grid = page.getByTestId('exercise-library');
  await page.getByRole('button', { name: 'Favorites', exact: true }).click();
  await expect(grid.locator('h3')).toHaveText([cases[0][2]]);
  await expect(grid).toContainText(/Completed 5/i);
  await grid.locator('[data-favorite="true"]').click();
  await expect(page.getByText('No favorites yet')).toBeVisible();
  await page.reload();
  await page.getByRole('textbox').fill('Five Senses Grounding');
  await expect(grid.locator('[data-favorite="false"]')).toHaveCount(1);
  await grid.locator('h3').click();
  await page.getByRole('dialog').getByRole('button', { name: 'Mark as Complete' }).click();
  await expect.poll(() => db.UserExerciseProgress[1].completed_count).toBe(3);
  await page.reload();
  await page.getByRole('textbox').fill('5-4-3-2-1');
  await expect(grid).toContainText(/Completed 6/i);
  expect(db.UserExerciseProgress[0]).toMatchObject({ completed_count: 3, favorite: false });
  expect(db.UserExerciseProgress[2].favorite).toBe(true);
  expect(writes.filter(w => w.entity === 'Exercise')).toHaveLength(0);
  expect(writes.filter(w => w.entity === 'UserExerciseProgress')).toHaveLength(3);
});

test('catalog outage is visible and retry recovers without an early partial grid', async ({ page }) => {
  const { db } = await preparePathStage3(page, { populated: false });
  db.Exercise = remote;
  db.UserExerciseProgress = [];
  let failed = true;
  await page.route(/\/entities\/Exercise(?:[/?]|$)/, route => failed
    ? route.fulfill({ status: 403, json: { message: 'unavailable' } }) : route.fallback());
  await page.goto('/Exercises');
  const grid = page.getByTestId('exercise-library');
  const warning = page.getByText(/Showing built-in exercises only/);
  await expect(warning).toBeVisible();
  await expect(grid.locator('h3')).toHaveCount(40);
  failed = false;
  await page.getByRole('button', { name: 'Retry' }).click();
  await expect(grid.locator('h3')).toHaveCount(41);
  await expect(warning).toHaveCount(0);
});

test('one merged exercise exposes recordings owned by each original row', async ({ page }) => {
  const { db } = await preparePathStage3(page, { populated: false });
  db.Exercise = [{ ...remote[0], video_url: '/qa-video' }, { ...remote[1], audio_url: '/qa-audio' }];
  db.UserExerciseProgress = [];
  await page.route('**/qa-video', route => route.fulfill({ contentType: 'text/html', body: 'QA media' }));
  await page.route('**/qa-audio*', route => route.abort());
  await page.route('**/entities/AudioContent**', route => {
    const query = JSON.parse(new URL(route.request().url()).searchParams.get('q') || '{}');
    return route.fulfill({ json: query.linked_exercise_id === 'short'
      ? [{ id: 'clip', linked_exercise_id: 'short', title: 'QA guide', audio_url: '/qa-audio2' }] : [] });
  });
  await page.goto('/Exercises');
  await page.getByRole('textbox').fill('Five Senses Grounding');
  await page.getByTestId('exercise-library').locator('h3').click();
  const detail = page.getByRole('dialog', { name: cases[0][2] });
  await expect(detail.locator('iframe')).toHaveAttribute('src', '/qa-video');
  await expect(detail.locator('audio')).toHaveAttribute('src', '/qa-audio');
  await detail.getByRole('tab', { name: /audio/i }).click();
  await expect(detail.getByText('QA guide')).toBeVisible();
});

test('order and search survive reordered rows and using the breathing tool', async ({ page }) => {
  const { db, writes } = await preparePathStage3(page, { populated: false });
  db.Exercise = [...remote, { id: 'z', title: 'ZZ practice', category: 'grounding' },
    { id: 'a', title: 'AA practice', category: 'grounding' }];
  db.UserExerciseProgress = [{ id: 'p', exercise_id: 'local-sleep-hygiene', completed_count: 1 }];
  await page.goto('/Exercises');
  const grid = page.getByTestId('exercise-library');
  const names = grid.locator('h3');
  await expect(names).toHaveCount(43);
  await expect(grid).not.toContainText(/\b(\d+)\s*[-–]\s*\1 min/);
  const order = await names.allTextContents();
  db.Exercise.reverse();
  await page.reload();
  await expect(names).toHaveText(order);
  for (const query of ['Sleep Wind-Down', 'sleep wind down', 'Sleep Wind‑Down']) {
    await page.getByRole('textbox').fill(query);
    await expect(names).toHaveCount(1);
    await expect(grid).toContainText('Completed once');
  }
  await expect(grid).toContainText('Not timed');
  await expect(page.getByRole('tab', { name: 'Breathing' })).toHaveCount(0);
  const breathing = page.getByRole('button', { name: 'Start breathing practice' });
  await breathing.click();
  await expect(page.getByTestId('breathing-circle')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(breathing).toBeFocused();
  await expect(page.getByRole('textbox')).toHaveValue('Sleep Wind‑Down');
  await expect(names).toHaveCount(1);
  expect(writes.filter(w => w.entity === 'UserExerciseProgress')).toEqual([]);
});
