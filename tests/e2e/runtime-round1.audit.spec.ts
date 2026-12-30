import { getRuntimeRecoveryCopy } from '../../src/lib/runtimeRecoveryCopy';
import { test, expect, type Page } from '@playwright/test';
import { prepareJournalStage4, journalCopy, openJournalTemplate, advanceJournalToSave, closeJournalDialog } from '../helpers/journalStage4';

// Regression coverage: real app + SDK + QueryClient, synthetic HTTP responses and records.
// No real account, provider request, payment, or production write is used.
test.describe.configure({ mode: 'parallel' });
test.setTimeout(90_000);
const mePattern = '**/entities/User/me';
const journalPattern = /\/api\/apps\/[^/]+\/entities\/ThoughtJournal(?:[/?]|$)/;
const copy = journalCopy('en');

async function prepare(page: Page) {
  page.setDefaultTimeout(15_000);
  return prepareJournalStage4(page, { language: 'en', populated: false });
}
async function formAtSave(page: Page) {
  await page.goto('/Journal');
  await expect(page.getByTestId('journal-page')).toBeVisible();
  await openJournalTemplate(page, 'en', copy.templates.default.cbt.name);
  return advanceJournalToSave(page, 'en', 'SYNTHETIC runtime audit');
}
async function evidence(name: string, details: unknown) {
  await test.info().attach(name, { body: JSON.stringify(details, null, 2), contentType: 'application/json' });
}

test('R1-AUTH-01 temporary startup 401 is retried and opens the journal', async ({ page }) => {
  await prepare(page);
  let failures = 1, calls = 0;
  const responses: number[] = [];
  page.on('response', response => { if (response.url().includes('/entities/User/me')) responses.push(response.status()); });
  await page.route(mePattern, async route => {
    calls++;
    if (failures-- > 0) return route.fulfill({ status: 401, json: { message: 'Unauthorized' } });
    // A modest transport delay makes premature completion of the retry visible.
    await new Promise(resolve => setTimeout(resolve, 250));
    return route.fallback();
  });
  await page.goto('/Journal');
  await expect.poll(() => responses.includes(200)).toBe(true);
  await evidence('transient-auth-retry', { calls, responses, finalPath: new URL(page.url()).pathname });
  expect(calls).toBeGreaterThanOrEqual(2);
  await expect(page.getByTestId('journal-page')).toBeVisible();
  await expect(page).toHaveURL(/\/Journal$/);
});

test('R1-AUTH-02 expired startup session reaches the login page', async ({ page }) => {
  await prepare(page);
  await page.route(mePattern, route => route.fulfill({ status: 401, json: { message: 'Unauthorized' } }));
  await page.goto('/Journal');
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.locator('#email')).toBeVisible();
  await expect(page.getByTestId('journal-page')).toHaveCount(0);
});

test('R1-NET-01 startup network failure recovers on the online event', async ({ page }) => {
  await prepare(page);
  let disconnected = true;
  await page.route(mePattern, route => disconnected ? route.abort('internetdisconnected') : route.fallback());
  await page.goto('/Journal');
  await expect(page.getByRole('button', { name: 'Try again', exact: true })).toBeVisible();
  await expect(page).toHaveURL(/\/Journal$/);
  disconnected = false;
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect(page.getByTestId('journal-page')).toBeVisible();
});

test('R1-DATA-01 a lost acknowledgement followed by retry creates only one journal entry', async ({ page }) => {
  const state = await prepare(page);
  const dialog = await formAtSave(page);
  let first = true;
  await page.route(journalPattern, async route => {
    if (route.request().method() !== 'POST' || !first) return route.fallback();
    first = false;
    const data = route.request().postDataJSON();
    state.writes.push({ entity: 'ThoughtJournal', method: 'POST', data, responseLost: true });
    state.db.ThoughtJournal.push({ ...data, id: 'synthetic-committed-before-disconnect', created_by: 'test@example.com', created_date: new Date().toISOString() });
    await route.abort('connectionreset');
  });
  await dialog.getByRole('button', { name: copy.form.save_entry, exact: true }).click();
  await expect(dialog.getByText(getRuntimeRecoveryCopy('en').saveUnconfirmed, { exact: true })).toBeVisible();
  expect(state.db.ThoughtJournal).toHaveLength(1);
  await dialog.getByRole('button', { name: copy.form.save_entry, exact: true }).click();
  await expect(dialog.getByRole('heading', { name: copy.form.saved_title, exact: true })).toBeVisible();
  await closeJournalDialog(page);
  await page.reload();
  await expect(page.getByTestId('journal-page')).toBeVisible();
  await expect(page.getByTestId('journal-entry-card')).toHaveCount(state.db.ThoughtJournal.length);
  await evidence('lost-save-acknowledgement', {
    serverRecordCount: state.db.ThoughtJournal.length,
    visibleCards: await page.getByTestId('journal-entry-card').count(),
    ids: state.db.ThoughtJournal.map(row => row.id),
    writes: state.writes,
  });
  expect(state.db.ThoughtJournal, 'Retry must reconcile an uncertain committed write').toHaveLength(1);
});

for (const message of ['Unauthorized', 'Please log in']) {
  test(`R1-AUTH-03 journal save HTTP 401 offers sign-in regardless of message: ${message}`, async ({ page }) => {
    const state = await prepare(page);
    const dialog = await formAtSave(page);
    await page.route(journalPattern, route => route.request().method() === 'POST'
      ? route.fulfill({ status: 401, json: { message } }) : route.fallback());
    const response = page.waitForResponse(response => journalPattern.test(response.url()) && response.request().method() === 'POST' && response.status() === 401);
    await dialog.getByRole('button', { name: copy.form.save_entry, exact: true }).click();
    await response;
    const rawSignIn = page.locator('button').filter({ hasText: /^Sign In$/ });
    await expect.poll(async () => await rawSignIn.count() + await dialog.getByText(copy.form.save_error, { exact: true }).count()).toBeGreaterThan(0);
    await expect(dialog.getByRole('button', { name: copy.form.save_entry, exact: true })).toBeEnabled();
    await evidence('expired-session-save', {
      status: 401, serverMessage: message, records: state.db.ThoughtJournal.length,
      signInButtons: await page.getByRole('button', { name: 'Sign In', exact: true }).count(),
      genericSaveError: await dialog.getByText(copy.form.save_error, { exact: true }).count(),
      signInDomState: await rawSignIn.evaluateAll(elements => elements.map(element => {
        const rect = element.getBoundingClientRect();
        const top = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2);
        return { ariaHiddenAncestor: Boolean(element.closest('[aria-hidden="true"]')), pointerEvents: getComputedStyle(element).pointerEvents, topElementIsButton: Boolean(top && element.contains(top)) };
      })),
    });
    expect(state.db.ThoughtJournal).toHaveLength(0);
    await expect(page.getByRole('button', { name: 'Sign In', exact: true })).toBeVisible({ timeout: 3_000 });
  });
}

test('R1-ISOLATION-01 changing identity through a new document clears private rows and drafts', async ({ page }) => {
  const state = await prepare(page);
  state.db.ThoughtJournal.push({ id: 'synthetic-account-a-entry', created_by: 'test@example.com', created_date: new Date().toISOString(), situation: 'SYNTHETIC PRIVATE ACCOUNT A', entry_type: 'cbt_standard', emotions: [], tags: [] });
  await page.goto('/Journal');
  await expect(page.getByTestId('journal-entry-card')).toContainText('SYNTHETIC PRIVATE ACCOUNT A');
  const dialog = await openJournalTemplate(page, 'en', copy.templates.default.cbt.name);
  await dialog.locator('.ql-editor').first().fill('SYNTHETIC PRIVATE DRAFT A');
  await closeJournalDialog(page);
  const userB = { id: 'synthetic-account-b', email: 'b@example.test', full_name: 'Synthetic B', role: 'user', onboarding_completed: true };
  await page.route(mePattern, route => route.fulfill({ json: userB }));
  await page.route('**/functions/accountAccess', route => route.fulfill({ json: {
    schema_version: 1, user_id: userB.id, policy_version: '2026-11-11', adult_status: 'confirmed', eligible: true, forms_review_allowed: false,
  } }));
  // Login and native logout currently force a fresh document. Reproduce that boundary.
  await page.reload();
  await expect(page.getByTestId('journal-page')).toBeVisible();
  await expect(page.getByTestId('journal-entry-card')).toHaveCount(0);
  await expect(page.locator('body')).not.toContainText('SYNTHETIC PRIVATE ACCOUNT A');
  const newDialog = await openJournalTemplate(page, 'en', copy.templates.default.cbt.name);
  await expect(newDialog.locator('.ql-editor').first()).not.toContainText('SYNTHETIC PRIVATE DRAFT A');
  const storage = await page.evaluate(() => JSON.stringify([Object.entries(localStorage), Object.entries(sessionStorage)]));
  expect(storage).not.toContain('SYNTHETIC PRIVATE');
});

test('R1-NET-02 stalled login offers recovery after 60 seconds', async ({ page }) => {
  await prepare(page);
  let release: (() => void) | undefined;
  await page.route('**/auth/login', async route => {
    await new Promise<void>(resolve => { release = resolve; });
    await route.fulfill({ status: 503, json: { message: 'Synthetic service recovery' } }).catch(() => {});
  });
  await page.route(/\/entities\/User\/me(?:[?]|$)/, route => route.fulfill({status:401,json:{}}));
  await page.goto('/login');
  await page.locator('#email').fill('synthetic-login@example.test');
  await page.locator('#password').fill('Synthetic-NonCredential-Only');
  await page.clock.install();
  await page.locator('button[type="submit"]').click();
  await expect.poll(() => typeof release).toBe('function');
  try {
    await page.clock.fastForward(65_000);
    await evidence('stalled-login', {
      simulatedElapsedMs: 65_000,
      submitDisabled: await page.locator('button[type="submit"]').isDisabled(),
      emailDisabled: await page.locator('#email').isDisabled(),
      alerts: await page.getByRole('alert').allTextContents(),
    });
    await expect(page.locator('button[type="submit"]')).toBeEnabled({ timeout: 1_000 });
  } finally { release?.(); }
});

test('R1-RECOVERY-01 sign-in inside the journal keeps the draft and rejects another account', async ({page}) => {
  const state=await prepare(page), dialog=await formAtSave(page);
  let expired=true, differentAccount=true;
  await page.route(journalPattern, route => route.request().method()==='POST' && expired
    ? route.fulfill({status:401,json:{message:'Please log in'}}) : route.fallback());
  await page.route('**/auth/login', route => {
    if (!differentAccount) expired=false;
    return route.fulfill({json:{access_token:differentAccount?'synthetic-other':'synthetic-restored',user:{id:differentAccount?'different-user':'test-user-123',email:'test@example.com'}}});
  });
  await dialog.getByRole('button',{name:copy.form.save_entry,exact:true}).click();
  await dialog.getByRole('button',{name:'Sign In',exact:true}).click();
  await dialog.locator('#session-recovery-email').fill('test@example.com');
  await dialog.locator('#session-recovery-password').fill('Synthetic-NonCredential-Only');
  await dialog.locator('button[type="submit"]').click();
  await expect(dialog.getByText(getRuntimeRecoveryCopy('en').accountMismatch,{exact:true})).toHaveCount(2);
  expect(await page.evaluate(()=>localStorage.getItem('base44_access_token'))).not.toBe('synthetic-other');
  differentAccount=false;
  await dialog.locator('button[type="submit"]').click();
  await expect(dialog.locator('#session-recovery-email')).toHaveCount(0);
  await expect(page).toHaveURL(/\/Journal$/);
  await dialog.getByRole('button',{name:copy.form.save_entry,exact:true}).click();
  await expect(dialog.getByRole('heading',{name:copy.form.saved_title,exact:true})).toBeVisible();
  expect(state.db.ThoughtJournal).toHaveLength(1);
  expect(state.db.ThoughtJournal[0].situation).toContain('SYNTHETIC runtime audit');
});

test('R1-RECOVERY-02 ambiguous create is checked without resubmission and recovers when visible', async ({page}) => {
  const state=await prepare(page); let dialog=await formAtSave(page), submitted:any, posts=0;
  await page.route(journalPattern, async route => {
    if(route.request().method()!=='POST') return route.fallback();
    posts++;submitted=route.request().postDataJSON();
    return route.fulfill({status:503,json:{message:'Synthetic ambiguous failure'}});
  });
  await dialog.getByRole('button',{name:copy.form.save_entry,exact:true}).click();
  await expect(dialog.getByText(getRuntimeRecoveryCopy('en').saveUnconfirmed,{exact:true})).toBeVisible();
  await closeJournalDialog(page);
  dialog=await openJournalTemplate(page,'en',copy.templates.default.cbt.name,{editorCount:0});
  await expect(dialog.locator('[data-testid="journal-record-content"]')).toHaveAttribute('data-step','5');
  await dialog.getByRole('button',{name:copy.form.save_entry,exact:true}).click();
  await expect(dialog.getByText(getRuntimeRecoveryCopy('en').saveUnconfirmed,{exact:true})).toBeVisible();
  expect(posts).toBe(1);expect(state.db.ThoughtJournal).toHaveLength(0);
  state.db.ThoughtJournal.push({...submitted,id:'synthetic-delayed-record',created_by:'test@example.com',created_date:new Date().toISOString()});
  await dialog.getByRole('button',{name:copy.form.save_entry,exact:true}).click();
  await expect(dialog.getByRole('heading',{name:copy.form.saved_title,exact:true})).toBeVisible();
  expect(posts).toBe(1);expect(state.db.ThoughtJournal).toHaveLength(1);
});

test('R1-RECOVERY-03 timed-out SDK login cannot commit a late token; retry can succeed', async ({page}) => {
  await prepare(page); let release:(()=>void)|undefined; let calls=0;
  await page.route('**/auth/login', async route => {
    if (++calls===1) await new Promise<void>(resolve=>{release=resolve;});
    return route.fulfill({json:{access_token:calls===1?'synthetic-stale':'synthetic-current',user:{id:'test-user-123'}}});
  });
  await page.route(mePattern, route => calls < 2 ? route.fulfill({status:401,json:{}}) : route.fallback());
  await page.goto('/login?returnTo=%2FJournal');
  await page.locator('#email').fill('test@example.com');await page.locator('#password').fill('Synthetic-NonCredential-Only');
  await page.clock.install();await page.locator('button[type="submit"]').click();
  await expect.poll(()=>typeof release).toBe('function');
  await page.clock.fastForward(20_001);
  await expect(page.getByRole('alert')).toHaveText(getRuntimeRecoveryCopy('en').loginTimeout);
  const lateResponse=page.waitForResponse(response=>response.url().endsWith('/auth/login'));
  release?.();await lateResponse;await page.clock.runFor(100);
  expect(await page.evaluate(()=>localStorage.getItem('base44_access_token'))).not.toBe('synthetic-stale');
  await expect(page.locator('#email')).toBeEnabled();await expect(page).toHaveURL(/\/login\?/);
  await page.locator('button[type="submit"]').click();
  await expect(page.getByTestId('journal-page')).toBeVisible();
  expect(await page.evaluate(()=>localStorage.getItem('base44_access_token'))).toBe('synthetic-current');
});
