import { readFile } from 'node:fs/promises';
import { test, expect, type Page, type Locator, type TestInfo } from '@playwright/test';
import { prepareJournalStage4, journalCopy, assertPathWidth } from '../helpers/journalStage4';

async function downloadedJournalText(page: Page, card: Locator, info: TestInfo) {
  const copy = journalCopy('he');
  const nativePdf = info.project.name !== 'small';
  const more = card.getByRole('button', { name: 'עוד פעולות' });
  // Neither an offline font chunk nor an image-only download may pass this test.
  await page.route(/DejaVuSans/, route => route.abort());
  const download = page.waitForEvent('download');
  if (await more.isVisible()) {
    await more.click();
    await page.getByRole('menuitem', { name: copy.common.export_pdf }).click();
  } else {
    await card.getByRole('button', { name: copy.common.export_pdf }).click();
  }
  const path = info.outputPath('journal.pdf');
  await (await download).saveAs(path);
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const bytes = await readFile(path);
  if (nativePdf) expect(bytes.includes(Buffer.from('/Subtype /Image'))).toBe(false);
  const pdf = await getDocument({ data: new Uint8Array(bytes), isEvalSupported: false }).promise;
  try {
    expect(await pdf.getMarkInfo()).toMatchObject({ Marked: true });
    expect((await pdf.getMetadata()).info).toMatchObject({ Language: 'he' });
    const lines: string[] = [];
    const roles: string[] = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      const sheet = await pdf.getPage(i);
      const { items } = await sheet.getTextContent({ includeMarkedContent: true });
      const tree = await sheet.getStructTree();
      const doc = tree.children[0];
      expect(doc.role).toBe('Document');
      if (!('children' in doc)) throw new Error('Missing journal structure');
      const references: string[] = [];
      for (const field of doc.children) {
        if (!field || !('children' in field)) continue;
        roles.push(field.role);
        for (const part of field.children) if (part && 'id' in part) references.push(part.id);
      }
      expect(references).toEqual(items.flatMap(item => 'id' in item && item.id ? [item.id] : []));
      for (const item of items) if ('str' in item) lines.push(item.str);
    }
    expect(roles[0]).toBe('H1');
    expect(roles).toContain('H2');
    expect(roles).toContain('P');
    return lines.join(' ').replace(/\s+/g, ' ');
  } finally {
    await pdf.destroy();
  }
}

test('review a practice and reopen the edited Hebrew record without inventing an intensity', async ({ page }, info) => {
  test.setTimeout(125000);
  const state = await prepareJournalStage4(page, { language: 'he', populated: false });
  const copy = journalCopy('he');
  const task = { task: 'לתרגל נשימה', duration_minutes: 3, success_criteria: 'אפעיל טיימר ואשלים את שלוש הדקות', user_committed: true };
  const marker = 'MPQA-7612';
  const message = marker + ' ביום ראשון Alex לא ענה להודעה שלי. חשבתי שהוא כועס עליי. הרגשתי חרדה 6 מתוך 10 וגם עצב. בעד המחשבה — הוא בדרך כלל עונה מהר. נגדה — הוא אמר שיהיה בפגישה.\nמחשבה מאוזנת — ייתכן שהוא עסוק. הסכמתי לתרגל נשימה במשך 3 דקות. אדע שסיימתי כשאפעיל טיימר ואשלים את שלוש הדקות.';
  const fields = {
    situation: 'ביום ראשון Alex לא ענה להודעה שלי', automatic_thoughts: 'חשבתי שהוא כועס עליי',
    evidence_for: 'הוא בדרך כלל עונה מהר', evidence_against: 'הוא אמר שיהיה בפגישה',
    balanced_thought: 'ייתכן שהוא עסוק'
  };
  // Exercise the real guided chat UI. Only the network responses are synthetic.
  const now = new Date().toISOString();
  const conversation = { id: 'qa-cora', agent_name: 'cbt_therapist', created_date: now, updated_date: now,
    metadata: { language: 'he', intent: 'thought_work' }, messages: [] as object[] };
  const sent: string[] = [];
  await page.route(/\/agents\/conversations(?:[/?]|$)/, async route => {
    const req = route.request();
    const path = new URL(req.url()).pathname;
    if (req.method() === 'POST' && path.endsWith('/messages')) {
      const content = req.postDataJSON().content;
      sent.push(content);
      const user = { id: 'user-' + sent.length, role: 'user', content, created_date: now };
      conversation.messages.push(user, { id: 'reply-' + sent.length, role: 'assistant',
        content: !content.includes('MPQA') ? 'אפשר להתחיל במה שקרה ולבדוק מה חשבת באותו רגע.' : 'אפשר לעבור על הרשומה יחד.',
        status: 'completed', created_date: now, metadata: { status: 'completed', completed: true } });
      return route.fulfill({ json: user });
    }
    if (req.method() === 'POST' || path.endsWith('/qa-cora')) return route.fulfill({ json: conversation });
    return route.fulfill({ json: [] });
  });
  const extracts: any[] = [];
  await page.route('**/functions/extractThoughtWorkData', route => {
    extracts.push(route.request().postDataJSON());
    return route.fulfill({ json: { success: true, data: {
      // A partial, misleading response must not supersede the explicit member text.
      situation: 'אלכס לא ענה', automatic_thoughts: 'אני לא מסוגל להתמודד עם זה',
      evidence_for: '', emotions: [], emotion_ratings: null, homework: []
    } } });
  });
  await page.goto('/Journal');
  await page.getByTestId('journal-with-cora').click();
  await expect(page.getByRole('log')).toContainText('אפשר להתחיל במה שקרה ולבדוק מה חשבת באותו רגע.', { timeout: 35000 });
  const open = page.getByTestId('chat-review-inline');
  await expect(open).toHaveCount(0);
  await page.getByTestId('therapist-chat-input').fill(message);
  await page.getByTestId('therapist-chat-send').click();
  await expect(page.getByRole('log')).toContainText('אפשר לעבור על הרשומה יחד.', { timeout: 45000 });
  await expect(open).toHaveAccessibleName(/רשומה מובנית ליומן מהשיחה/);
  await expect(page.getByTestId('journal-excerpt-open')).toHaveAccessibleName(/ההודעה בלבד כפתק/);
  expect(extracts).toHaveLength(0);
  await open.click();
  const review = page.getByTestId('thought-review');
  for (const [key, value] of Object.entries({ ...fields, situation: marker + ' ' + fields.situation, anxiety: '6', emotions: 'חרדה, עצב',
    'task-0': task.task, 'duration-0': '3', 'success-0': task.success_criteria })) {
    await expect(review.locator('[name=' + key + ']')).toHaveValue(value);
  }
  expect(sent.filter(text => text.includes('MPQA'))).toHaveLength(1);
  expect(extracts[0].locale).toBe('he');
  expect(extracts[0].conversation_messages.filter((m: any) => m.role === 'user')).toEqual([{ role: 'user', content: message }]);
  await page.keyboard.press('Escape');
  await expect(open).toBeFocused();
  expect(state.db.ThoughtJournal).toHaveLength(0);
  await open.click();
  await expect(review.locator('[name=anxiety]')).toHaveValue('6');
  await expect(review.locator('[name=emotion_intensity]')).toHaveValue('');
  await review.locator('[name=emotions]').fill('anxious, חרדה, Sad, עצב, פחד, מתח קל ליד Alex');
  const duration = review.locator('[name=duration-0]');
  await expect(duration).toHaveValue('3');
  await expect(review.locator('[name=practice-status-0]')).toHaveValue('committed');
  await expect(review.locator('[name=success-0]')).toHaveValue(task.success_criteria);
  await duration.fill('-1');
  await review.getByTestId('thought-confirm').click();
  expect(state.db.ThoughtJournal).toHaveLength(0);
  const revised = { ...task, duration_minutes: 4, success_criteria: 'הטיימר צלצל אחרי ארבע דקות' };
  await expect(review.locator('[name=evidence_for]')).toHaveValue(fields.evidence_for);
  const situation = review.locator('[name=situation]');
  const nativePdf = info.project.name !== 'small';
  await situation.fill((await situation.inputValue()) + ', נערך לפני אישור' + (nativePdf ? '' : ' 🌱'));
  await duration.fill('4');
  await review.locator('[name=success-0]').fill(revised.success_criteria);
  await review.getByTestId('thought-confirm').click();
  await expect.poll(() => state.db.ThoughtJournal.length).toBe(1);
  await expect(review.getByRole('status')).toBeVisible();
  await expect(open).toBeDisabled();
  await page.goto('/Journal');
  await page.reload();
  const card = page.getByTestId('journal-entry-card');
  await expect(card).toHaveCount(1);
  await expect(card).toContainText(marker);
  await expect(card).toContainText('חרדה 6 מתוך 10');
  await expect(card).not.toContainText('מתח קל ליד Alex');
  await card.getByRole('button', { name: copy.cards.show_full }).click();
  await expect(card).toContainText('מתח קל ליד Alex');
  await expect(card).toContainText(revised.success_criteria);
  await assertPathWidth(page);
  const more = card.getByRole('button', { name: 'עוד פעולות' });
  const text = await downloadedJournalText(page, card, info);
  expect(text).toContain(marker + ' ' + fields.situation + ', נערך לפני אישור');
  for (const term of [fields.evidence_for, fields.evidence_against, 'Alex', 'חרדה 6 מתוך 10', 'מתח קל ליד Alex', 'נשימה', '4 דקות', revised.success_criteria]) {
    expect(text).toContain(term);
  }
  expect(text).not.toContain('5/10');
  expect(text.split(marker)).toHaveLength(2);
  expect(text.split('Alex')).toHaveLength(3);
  expect(text).not.toContain('אני לא מסוגל להתמודד');
  if (await more.isVisible()) {
    await more.click();
    await page.getByRole('menuitem', { name: /^עריכת/ }).click();
  } else {
    await card.getByRole('button', { name: /^עריכת/ }).click();
  }
  const form = page.getByTestId('journal-record-form');
  const advance = () => form.getByRole('button', { name: copy.common.continue, exact: true }).click();
  await advance();
  await expect(form).toContainText('חרדה 6 מתוך 10');
  await expect(form).toContainText('מתח קל ליד Alex');
  const rating = form.getByRole('button', { name: copy.form.intensity_aria, exact: true });
  await expect(rating).toHaveText(copy.form.unrated);
  for (const option of ['4', copy.form.unrated]) {
    await rating.click();
    await page.getByRole('option', { name: option, exact: true }).click();
    await expect(rating).toHaveText(option);
  }
  await advance();
  await advance();
  await expect(form).toContainText(revised.success_criteria);
  await expect(form).toContainText('התחייבתי לתרגל');
  await expect(form).toContainText('4 דקות');
  await expect(form.getByRole('button', { name: copy.form.outcome_intensity, exact: true })).toHaveText(copy.form.unrated);
  await advance();
  await form.getByRole('button', { name: copy.form.save_entry, exact: true }).click();
  await expect(form.getByRole('heading', { name: copy.form.saved_title, exact: true })).toBeVisible();
  expect(state.db.ThoughtJournal).toHaveLength(1);
  const entry = state.db.ThoughtJournal[0];
  expect(entry.entry_type).toBe('cbt_standard');
  expect(entry.situation).toContain(marker);
  expect(entry.automatic_thoughts).toContain(fields.automatic_thoughts);
  expect(entry.evidence_for).toContain(fields.evidence_for);
  expect(entry.evidence_against).toContain(fields.evidence_against);
  expect(entry.balanced_thought).toContain(fields.balanced_thought);
  expect(entry.emotions).toEqual(['Anxious', 'Sad', 'Fearful', 'מתח קל ליד Alex']);
  expect(entry.emotion_ratings.anxiety).toBe(6);
  expect(entry.emotion_intensity).toBeUndefined();
  expect(entry.outcome_emotion_intensity).toBeUndefined();
  expect(entry.homework_tasks).toEqual([revised]);
});

test('past practice is preserved through duration edits and does not carry over to another task', async ({ page }) => {
  const { prepareChatStage2, openStage2Conversation } = await import('../helpers/chatStage2');
  const state = await prepareChatStage2(page, { language: 'he', width: 320 });
  state.conversation.messages[0].content = 'NOTE-7281: ליד Alex הרגשתי חרדה, וביצעתי נשימה מאוזנת במשך 3 דקות.';
  await page.route('**/functions/extractThoughtWorkData', route => route.fulfill({ json: { success: true, data: {
    situation: 'להיות ליד Alex.', homework: [{ task: 'נשימה מאוזנת', duration_minutes: 3, user_committed: true }]
  } } }));
  await openStage2Conversation(page, 320);
  await page.getByTestId('chat-refresh-menu').click();
  await page.getByTestId('chat-review-thought').click();
  const panel = page.getByTestId('thought-review');
  const status = panel.locator('[name=practice-status-0]');
  await expect(panel.locator('[name=situation]')).toHaveValue('NOTE-7281: להיות ליד Alex.');
  await expect(status).toHaveAccessibleName('מצב התרגול');
  await expect(status).toHaveValue('completed');
  await panel.locator('[name=duration-0]').fill('4');
  await expect(status).toHaveValue('completed');
  await panel.locator('[name=task-1]').fill('הליכה');
  const extra = panel.locator('[name=practice-status-1]');
  await expect(extra).toHaveValue('unconfirmed');
  await extra.selectOption('committed');
  await panel.locator('[name=task-1]').fill('הרפיה');
  await expect(extra).toHaveValue('unconfirmed');
  expect(state.db.ThoughtJournal).toHaveLength(0);
  await panel.getByTestId('thought-confirm').click();
  await expect.poll(() => state.db.ThoughtJournal.length).toBe(1);
  expect(state.db.ThoughtJournal[0].homework_tasks).toEqual([
    { task: 'נשימה מאוזנת', duration_minutes: 4, completed: true, user_committed: false },
    { task: 'הרפיה', user_committed: false }
  ]);
});

test('reopen a saved practice without an automatic thought and edit only the balanced perspective', async ({ page }) => {
  const state = await prepareJournalStage4(page, { language: 'he', populated: false });
  const copy = journalCopy('he');
  const practice = { task: 'נשימה', duration_minutes: 3, user_committed: false, completed: false };
  const situation = 'NOTE-8492: ליד Alex';
  state.db.ThoughtJournal.push({
    id: 'review-optional', created_date: new Date().toISOString(), entry_type: 'cbt_standard',
    situation, emotions: ['Anxious'], emotion_ratings: { anxiety: 6 }, homework_tasks: [practice],
  });
  await page.goto('/Journal');
  const card = page.getByTestId('journal-entry-card');
  await expect(card).toContainText(situation);
  const more = card.getByRole('button', { name: 'עוד פעולות' });
  if (await more.isVisible()) {
    await more.click();
    await page.getByRole('menuitem', { name: /^עריכת/ }).click();
  } else {
    await card.getByRole('button', { name: /^עריכת/ }).click();
  }
  const form = page.getByTestId('journal-record-form');
  const next = form.getByRole('button', { name: copy.common.continue, exact: true });
  await expect(form.locator('[data-journal-field=automatic_thoughts] .ql-editor')).toHaveText('');
  await expect(next).toBeEnabled();
  const scene = form.locator('[data-journal-field=situation] .ql-editor');
  await scene.fill(' ');
  await expect(next).toBeDisabled();
  await scene.fill(situation);
  await next.click();
  await expect(form).toContainText('חרדה 6 מתוך 10');
  await next.click();
  await next.click();
  await expect(form).toContainText('ללא התחייבות');
  await expect(form).toContainText('3 דקות');
  await form.locator('.ql-editor').fill('אוכל להתקדם בהדרגה');
  await next.click();
  await form.getByRole('button', { name: copy.form.save_entry, exact: true }).click();
  await expect(form.getByRole('heading', { name: copy.form.saved_title, exact: true })).toBeVisible();
  expect(state.db.ThoughtJournal).toHaveLength(1);
  expect(state.db.ThoughtJournal[0].automatic_thoughts).toBeUndefined();
  expect(state.db.ThoughtJournal[0].homework_tasks).toEqual([practice]);
  expect(state.db.ThoughtJournal[0].balanced_thought).toContain('אוכל להתקדם בהדרגה');
  await page.reload();
  await expect(card).toHaveCount(1);
  await card.getByRole('button', { name: copy.cards.show_full }).click();
  await expect(card).toContainText('אוכל להתקדם בהדרגה');
  await expect(card).toContainText('ללא התחייבות');
});

test('manual entry and previously populated thoughts still require visible text', async ({ page }) => {
  const state = await prepareJournalStage4(page, { language: 'he' });
  const form = page.getByTestId('journal-record-form');
  const next = form.getByRole('button', { name: journalCopy('he').common.continue, exact: true });
  const thought = form.locator('[data-journal-field=automatic_thoughts] .ql-editor');
  await page.goto('/Journal');
  await page.getByRole('button', { name: 'רשומה חדשה', exact: true }).click();
  await form.locator('[data-journal-field=situation] .ql-editor').fill('הודעת בדיקה');
  await expect(next).toBeDisabled();
  await thought.fill('מחשבה לדוגמה');
  await expect(next).toBeEnabled();
  await page.goto('/Journal?entry=journal-qa');
  const card = page.getByTestId('journal-entry-card');
  const more = card.getByRole('button', { name: 'עוד פעולות' });
  await expect(card).toHaveCount(1);
  if (await more.isVisible()) {
    await more.click();
    await page.getByRole('menuitem', { name: /^עריכת/ }).click();
  } else {
    await card.getByRole('button', { name: /^עריכת/ }).click();
  }
  await expect(thought).toContainText('QA automatic thought');
  await expect(next).toBeEnabled();
  await thought.fill('');
  await expect(next).toBeDisabled();
  expect(state.writes.filter(write => write.entity === 'ThoughtJournal')).toHaveLength(0);
});

test('keep the short original Hebrew scene searchable when extraction transliterates the name', async ({ page }) => {
  const { prepareChatStage2, openStage2Conversation } = await import('../helpers/chatStage2');
  const width = page.viewportSize()!.width;
  const state = await prepareChatStage2(page, { language: 'he', width });
  const original = 'NOTE-598214: ליד Alex';
  state.conversation.messages[0].content = original + ' הרגשתי חרדה 6 מתוך 10. הוצע לי לתרגל נשימה במשך 3 דקות. עדיין לא החלטתי.';
  const task = { task: 'תרגול נשימה', duration_minutes: 3, user_committed: false };
  await page.route('**/functions/extractThoughtWorkData', route => route.fulfill({ json: { success: true, data: {
    situation: 'ליד אלכס.', homework: [task], emotion_ratings: { anxiety: 6 }, emotions: ['Anxious']
  } } }));
  await openStage2Conversation(page, width);
  await page.getByTestId('chat-refresh-menu').click();
  await page.getByTestId('chat-review-thought').click();
  const panel = page.getByTestId('thought-review');
  await expect(panel.locator('[name=situation]')).toHaveValue(original);
  await expect(panel.locator('[name=practice-status-0]')).toHaveValue('unconfirmed');
  await panel.getByTestId('thought-confirm').click();
  await expect.poll(() => state.db.ThoughtJournal.length).toBe(1);
  expect(state.db.ThoughtJournal[0]).toMatchObject({ situation: original, homework_tasks: [task] });
  // Supply the two server-owned fields omitted by the chat-only fixture.
  state.db.ThoughtJournal[0].created_by_id ??= 'test-user-123';
  state.db.ThoughtJournal[0].created_date ??= new Date().toISOString();
  await page.goto('/Journal');
  await page.reload();
  await page.getByTestId('journal-search').fill('NOTE-598214');
  await expect(page.getByTestId('journal-entry-card')).toHaveCount(1);
  await expect(page.getByTestId('journal-entry-card')).toContainText(original);
});

test('review and persist overall intensity separately from zero anxiety', async ({ page }, info) => {
  const { prepareChatStage2, openStage2Conversation } = await import('../helpers/chatStage2');
  const width = page.viewportSize()!.width;
  const state = await prepareChatStage2(page, { language: 'he', width });
  state.conversation.messages[0].content = 'הרגשתי חרדה 0 מתוך 10. עוצמת הרגש 3 מתוך 10.';
  await page.route('**/functions/extractThoughtWorkData', route => route.fulfill({ json: { success: true, data: {
    situation: 'בדיקת דירוגים', emotions: ['Anxious'], emotion_intensity: 9
  } } }));
  await openStage2Conversation(page, width);
  await page.getByTestId('chat-refresh-menu').click();
  await page.getByTestId('chat-review-thought').click();
  const panel = page.getByTestId('thought-review');
  const score = panel.locator('[name=emotion_intensity]');
  await expect(score).toHaveValue('3');
  await expect(score).toHaveAccessibleName(/עוצמת הרגש הכללית/);
  await expect(panel.locator('[name=anxiety]')).toHaveValue('0');
  await score.fill('11');
  await panel.getByTestId('thought-confirm').click();
  expect(state.db.ThoughtJournal).toHaveLength(0);
  await score.fill('4');
  await panel.getByTestId('thought-confirm').click();
  await expect.poll(() => state.db.ThoughtJournal.length).toBe(1);
  const row = state.db.ThoughtJournal[0];
  expect(row).toMatchObject({ emotion_intensity: 4, emotion_ratings: { anxiety: 0 } });
  row.created_by_id ??= 'test-user-123';
  row.created_date ??= new Date().toISOString();
  await page.goto('/Journal');
  await page.reload();
  const card = page.getByTestId('journal-entry-card');
  await expect(card).toHaveCount(1);
  await expect(card).toContainText('חרדה 0 מתוך 10');
  await expect(card).toContainText('עוצמה התחלתית: 4/10');
  const text = await downloadedJournalText(page, card, info);
  expect(text).toContain('חרדה 0 מתוך 10');
  expect(text).toContain('4/10');
  await assertPathWidth(page);
});

test('a clear follow-up correction overrides a score without accepting a suggested thought', async ({ page }) => {
  const { prepareChatStage2, openStage2Conversation } = await import('../helpers/chatStage2');
  const width = page.viewportSize()!.width;
  const state = await prepareChatStage2(page, { language: 'he', width });
  const [member, reply] = state.conversation.messages;
  member.content = 'עמדתי בתחנה עם Alex.';
  state.conversation.messages.push(
    { ...member, id: 'rate', content: 'עוצמת הרגש 8/10.' },
    { ...member, id: 'amend', content: 'תיקון, עוצמת הרגש הייתה 4 מתוך 10.' },
    { ...reply, id: 'end', content: 'אפשר לעבור על הפרטים.' });
  await page.route('**/functions/extractThoughtWorkData', route => route.fulfill({ json: { success: true, data: {
    situation: 'עמדתי בתחנה עם Alex', automatic_thoughts: 'לא אצליח', emotion_intensity: 10
  } } }));
  await openStage2Conversation(page, width);
  await page.getByTestId('chat-refresh-menu').click();
  await page.getByTestId('chat-review-thought').click();
  const panel = page.getByTestId('thought-review');
  await expect(panel.locator('[name=emotion_intensity]')).toHaveValue('4');
  await expect(panel.locator('[name=automatic_thoughts]')).toHaveValue('');
  expect(state.db.ThoughtJournal).toHaveLength(0);
  await panel.getByTestId('thought-confirm').click();
  await expect.poll(() => state.db.ThoughtJournal.length).toBe(1);
  expect(state.db.ThoughtJournal[0].emotion_intensity).toBe(4);
  expect(state.db.ThoughtJournal[0].automatic_thoughts).toBeFalsy();
});

test('a withdrawn commitment never reaches a saved journal task', async ({ page }) => {
  const { prepareChatStage2, openStage2Conversation } = await import('../helpers/chatStage2');
  const width = page.viewportSize()!.width;
  const state = await prepareChatStage2(page, { language: 'he', width });
  state.conversation.messages[0].content = 'הסכמתי לתרגל נשימה. בעצם לא.';
  await page.route('**/functions/extractThoughtWorkData', route => route.fulfill({ json: { success: true, data: {
    situation: 'תרגול', homework: [{task:'לתרגל נשימה', user_committed:true}]
  } } }));
  await openStage2Conversation(page, width);
  await page.getByTestId('chat-refresh-menu').click();
  await page.getByTestId('chat-review-thought').click();
  const panel = page.getByTestId('thought-review');
  await expect(panel.locator('[name=task-0]')).toHaveValue('');
  await expect(panel.locator('[name=practice-status-0]')).toHaveCount(0);
  await panel.getByTestId('thought-confirm').click();
  await expect.poll(() => state.db.ThoughtJournal.length).toBe(1);
  expect(state.db.ThoughtJournal[0].homework_tasks || []).toEqual([]);
});
