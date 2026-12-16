import { test, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';

test('camera capture and cleanup on a simulated media device', async () => {
  test.setTimeout(75000);
  const log = execFileSync(process.execPath, ['scripts/qa/android12-media.mjs'], { encoding:'utf8', timeout:60000 });
  expect(log).toContain('PASS simulated camera');
});
