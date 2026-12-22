import { isPracticeEligible } from '../../../lib/selfPracticeAccess';
import { newJournalWrite, saveJournalEntry } from '../../../lib/journalWrite';
import { sanitizeJournalRichText } from '../../journal/journalRichText';

function journalText(value) {
  // The summary is plain text. Only paragraphs we add may become markup.
  const escaped = value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  return sanitizeJournalRichText(escaped.split('\n').map(line => '<p>' + line + '</p>').join(''));
}

// A fresh instance belongs to exactly one mounted exercise and account.
// No writes on opening a panel. Keep request metadata only, never the draft.
export function practiceSession({ userId, email, checkAccess, entities, refresh }) {
  let active = true;
  let busy = false;
  let journalOperation;
  const saved = new Set();

  async function allowed() {
    if (!active || !userId) return false;
    try {
      const status = await checkAccess({ action: 'status' }, userId);
      return active && isPracticeEligible(status, userId);
    } catch {
      return false;
    }
  }

  async function save(kind, draft) {
    const text = draft.trim();
    if (!active || !text || !['journal', 'goal'].includes(kind) || busy || saved.has(kind)) return 'blocked';
    busy = true;
    try {
      if (!(await allowed()) || !active) return 'unavailable';
      let result;
      if (kind === 'journal') {
        if (!email) return 'unavailable';
        journalOperation ??= newJournalWrite();
        result = await saveJournalEntry(entities.ThoughtJournal, {
          ownerEmail: email,
          operation: journalOperation,
          data: { entry_type: 'custom', template_id: 'mindful-path-self-practice', situation: journalText(text) },
          persist: operation => { journalOperation = operation; },
        });
      } else {
        result = await entities.Goal.create({ title: text, category: 'behavioral', progress: 0, status: 'active' });
      }
      if (!result?.id) throw new Error('Unconfirmed save');
      saved.add(kind);
      refresh(kind);
      return 'saved';
    } catch (error) {
      const status = Number(error?.status ?? error?.response?.status);
      if ([400, 401, 403, 422, 429].includes(status)) return 'fail';
      // A goal has no idempotency key. Never blindly repeat an ambiguous creation.
      if (kind === 'goal') saved.add(kind);
      return 'unknown';
    } finally {
      busy = false;
    }
  }

  return { allowed, save, close: () => { active = false; } };
}
