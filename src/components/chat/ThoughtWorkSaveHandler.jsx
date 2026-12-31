import { useTranslation } from 'react-i18next';
import { useState, useRef, useLayoutEffect, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import ThoughtRecordReview from './ThoughtRecordReview';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Card } from '@/components/ui/card';
import { CheckCircle, Loader2, AlertCircle } from 'lucide-react';

import { normalizeAppLocale } from '@/components/i18n/appLocale';
import { thoughtReviewDraft } from '@/lib/thoughtReviewDraft';
import { thoughtWorkSave } from '@/lib/thoughtWorkWrite';
import { getRuntimeRecoveryCopy } from '@/lib/runtimeRecoveryCopy';

export default function ThoughtWorkSaveHandler({
  ownerId, conversationId, conversationMessages, operation, review = false, returnFocusRef, onSaveComplete, onCancel
}) {
  const { t, i18n } = useTranslation();
  const [status, setStatus] = useState('idle');
  const [draft, setDraft] = useState(null);
  const queryClient = useQueryClient();
  const active = useRef(false);
  const locked = useRef(false);
  const timer = useRef(null);
  const [offer] = useState(() => thoughtWorkSave({
    ownerId, conversationId, operation, messages: conversationMessages,
    extract: input => base44.functions.invoke('extractThoughtWorkData', {
      ...input, locale: normalizeAppLocale(i18n.language, 'en')
    }),
    journal: base44.entities.ThoughtJournal, active: () => active.current
  }));
  useLayoutEffect(() => {
    active.current = true;
    return () => { active.current = false; clearTimeout(timer.current); };
  }, []);

  async function prepare() {
    if (locked.current) return;
    if (offer.unconfirmed() && operation?.reviewed) {
      setDraft(operation.reviewed);
      setStatus('error');
      return;
    }
    locked.current = true;
    setStatus('extracting');
    try {
      const record = await offer.preview();
      if (!active.current) return;
      setDraft(thoughtReviewDraft(record, conversationMessages, normalizeAppLocale(i18n.language, 'en')));
      setStatus('review');
    } catch {
      if (!active.current) return;
      // Recover only explicitly labelled fields on a failed extraction. Keep retry manual.
      setDraft(thoughtReviewDraft({}, conversationMessages, normalizeAppLocale(i18n.language, 'en')));
      setStatus('manual');
    } finally {
      locked.current = false;
    }
  }
  useEffect(() => { if (review) void prepare(); }, [review]);

  async function handleSave(approved) {
    if (locked.current) return;
    locked.current = true;
    try {
      // In-memory only, so a lost response can be checked after closing the dialog.
      if (operation) operation.reviewed = approved;
      const data = await offer.run(setStatus, approved);
      if (operation) delete operation.reviewed;
      if (!active.current) return;
      setStatus('success');
      for (const key of ['thoughtJournals', 'memberActivity', 'journalCount']) {
        void queryClient.invalidateQueries({ queryKey: [key] });
      }
      timer.current = setTimeout(() => onSaveComplete?.(data), 1500);
    } catch {
      locked.current = false;
      if (active.current) setStatus('error');
    }
  }

  function dismiss() {
    if (status === 'saving') return;
    if (status === 'success') {
      clearTimeout(timer.current);
      onSaveComplete?.();
    } else onCancel?.();
  }
  if (status === 'idle') return review ? null : (
    <Card className="min-w-0 rounded-[28px] border border-border/70 bg-card p-4 text-foreground" data-testid="chat-thought-save">
      <p className="mb-4 text-sm leading-relaxed">{t('chat_stage2.save_prompt')}</p>
      <div className="flex flex-wrap gap-2">
        <Button onClick={prepare} className="h-auto min-h-11 whitespace-normal">{t('chat_stage2.review_action')}</Button>
        <Button onClick={onCancel} variant="outline" className="h-auto min-h-11 whitespace-normal">{t('common.cancel')}</Button>
      </div>
    </Card>
  );
  return (
    <Dialog open onOpenChange={open => { if (!open) dismiss(); }}>
      <DialogContent data-testid="thought-review" dir={i18n.dir()} closeLabel={t('common.cancel')}
        onCloseAutoFocus={event => {
          if (!returnFocusRef?.current?.isConnected) return;
          event.preventDefault();
          returnFocusRef.current.focus({ preventScroll: true });
        }}
        className="max-h-[85dvh] overflow-y-auto overscroll-contain text-start">
        <DialogTitle className="pe-10">{t('chat_stage2.review_action')}</DialogTitle>
        <DialogDescription>{t('chat_stage2.review_hint')}</DialogDescription>
        {status === 'extracting' && <p role="status"><Loader2 aria-hidden className="inline h-5 w-5 animate-spin" /> {t('chat_stage2.extracting')}</p>}
        {status === 'success' && <p role="status"><CheckCircle aria-hidden className="inline h-5 w-5" /> {t('chat_stage2.saved')}</p>}
        {status === 'manual' && <div>
          <p role="alert">{t('chat_stage2.review_error')}</p>
          <Button className="min-h-11" variant="outline" onClick={prepare}>{t('common.retry')}</Button>
        </div>}
        {draft && status !== 'success' && status !== 'extracting' &&
          <ThoughtRecordReview messages={conversationMessages} draft={draft} saving={status === 'saving'} locked={offer.unconfirmed()}
            failed={status === 'error'} onEdit={() => { if (status !== 'review') setStatus('review'); }}
            onCancel={dismiss} onSave={handleSave} />}
        {status === 'error' && <div role="alert" className="flex items-start gap-3 text-red-700 dark:text-red-300">
          <AlertCircle aria-hidden className="h-5 w-5 shrink-0" />
          <p className="text-sm">{offer.unconfirmed() ? getRuntimeRecoveryCopy(i18n.language).saveUnconfirmed : t('chat_stage2.save_error')}</p>
        </div>}
      </DialogContent>
    </Dialog>
  );
}
