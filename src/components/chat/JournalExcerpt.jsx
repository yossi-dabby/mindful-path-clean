import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import * as Dialog from '@radix-ui/react-dialog';
import { useAuth } from '@/lib/AuthContext';
import { base44 } from '@/api/base44Client';
import { newJournalWrite, saveJournalEntry } from '@/lib/journalWrite';
import { getRuntimeRecoveryCopy } from '@/lib/runtimeRecoveryCopy';
import { ux } from '@/lib/uxCopy';
import { Button } from '@/components/ui/button';

function paragraph(text) {
  const element = document.createElement('p');
  element.textContent = text;
  return '<p>' + element.innerHTML.replace(/\r?\n/g, '<br>') + '</p>';
}

// Only the visible text of a single member message enters this editor.
// No conversation context, attachments, auto-extraction or background draft.
export default function JournalExcerpt({ text }) {
  const { user, isAuthenticated } = useAuth();
  const owner = isAuthenticated && user?.id;
  return owner ? <ExcerptEditor key={owner} owner={owner} text={text} /> : null;
}

function ExcerptEditor({ owner, text }) {
  const { t, i18n } = useTranslation();
  const query = useQueryClient();
  const operation = useRef(null);
  const locked = useRef(false);
  const [draft, setDraft] = useState(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  async function save() {
    if (!draft?.trim() || locked.current || draft.length > 4000) return;
    locked.current = true;
    setPending(true);
    setError('');
    try {
      await saveJournalEntry(base44.entities.ThoughtJournal, {
        ownerId: owner, operation: operation.current,
        data: { entry_type: 'custom', situation: paragraph(draft.trim()) },
        persist: next => { operation.current = next; },
      });
      setSaved(true);
      setDraft(null);
      for (const key of ['thoughtJournals', 'memberActivity', 'journalCount']) {
        void query.invalidateQueries({ queryKey: [key] });
      }
    } catch {
      setError(operation.current?.state === 'unconfirmed'
        ? getRuntimeRecoveryCopy(i18n.language).saveUnconfirmed : t('journal_ui.form.save_error'));
    } finally {
      locked.current = false;
      setPending(false);
    }
  }

  if (saved) return <span role="status" className="py-2 text-sm text-foreground">{t('journal_ui.form.saved_title')}</span>;
  return (
    <Dialog.Root open={draft !== null} onOpenChange={open => {
      if (locked.current) return;
      if (open && !operation.current) operation.current = newJournalWrite();
      setDraft(open ? text : null);
      if (operation.current?.state !== 'unconfirmed') setError('');
    }}>
      <Dialog.Trigger asChild>
        <Button type="button" size="sm" variant="ghost" className="h-auto min-h-11 max-w-full whitespace-normal text-start text-foreground" data-testid="journal-excerpt-open">
          {ux(i18n.language, 'journal')}
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[10010] bg-black/50" />
        <Dialog.Content dir={i18n.dir()} className="fixed top-1/2 left-1/2 z-[10011] w-[min(32rem,94vw)] max-h-[90dvh] -translate-x-1/2 -translate-y-1/2 overflow-auto rounded-2xl bg-card p-5 text-foreground shadow-xl">
          <Dialog.Title className="text-lg font-semibold">{ux(i18n.language, 'journal')}</Dialog.Title>
          <Dialog.Description className="my-3 text-sm">{ux(i18n.language, 'excerpt')}</Dialog.Description>
          <textarea dir="auto" value={draft ?? ''} maxLength={4000} aria-label={ux(i18n.language, 'journal')}
            disabled={pending} className="w-full rounded-xl border bg-background p-3" rows={6}
            onChange={event => setDraft(event.target.value)} />
          {error && <p role="alert">{error}</p>}
          <div className="mt-3 flex flex-wrap justify-end gap-2">
            <Dialog.Close asChild><Button variant="outline" disabled={pending}>{t('goals.form.cancel')}</Button></Dialog.Close>
            <Button type="button" data-testid="journal-excerpt-save" onClick={save} disabled={pending || !draft?.trim() || draft.length > 4000}>
              {pending ? t('journal_ui.common.saving') : t('journal_ui.form.save_entry')}
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
