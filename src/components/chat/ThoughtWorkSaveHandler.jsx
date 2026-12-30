import { useTranslation } from 'react-i18next';
import React, { useState, useRef, useLayoutEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { CheckCircle, Loader2, AlertCircle } from 'lucide-react';

import { thoughtWorkSave } from '@/lib/thoughtWorkWrite';
import { getRuntimeRecoveryCopy } from '@/lib/runtimeRecoveryCopy';

export default function ThoughtWorkSaveHandler({
  ownerId, conversationId, conversationMessages, operation, onSaveComplete, onCancel
}) {
  const { t, i18n } = useTranslation();
  const [status, setStatus] = useState('idle');
  const queryClient = useQueryClient();
  const active = useRef(false);
  const locked = useRef(false);
  const timer = useRef(null);
  const [offer] = useState(() => thoughtWorkSave({
    ownerId, conversationId, operation, messages: conversationMessages,
    extract: input => base44.functions.invoke('extractThoughtWorkData', input),
    journal: base44.entities.ThoughtJournal, active: () => active.current
  }));
  useLayoutEffect(() => {
    active.current = true;
    return () => { active.current = false; clearTimeout(timer.current); };
  }, []);

  async function handleSave() {
    if (locked.current) return;
    locked.current = true;
    try {
      const data = await offer.run(setStatus);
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

  const busy = status === 'extracting' || status === 'saving';
  return (
    <Card className="min-w-0 rounded-[28px] border border-border/70 bg-card p-4 text-foreground shadow-[var(--shadow-md)] sm:p-5" data-testid="chat-thought-save">
      {status === 'idle' && <p className="mb-4 text-sm leading-relaxed">{t('chat_stage2.save_prompt')}</p>}
      {busy && <div role="status" className="flex items-start gap-3"><Loader2 className="h-5 w-5 shrink-0 animate-spin text-primary" /><p className="text-sm leading-relaxed text-muted-foreground">{t(status === 'extracting' ? 'chat_stage2.extracting' : 'chat_stage2.saving')}</p></div>}
      {status === 'success' && <div role="status" className="flex items-start gap-3"><CheckCircle className="h-5 w-5 shrink-0 text-primary" /><p className="text-sm font-medium leading-relaxed">{t('chat_stage2.saved')}</p></div>}
      {status === 'error' && <div role="alert" className="mb-3 flex items-start gap-3"><AlertCircle className="h-5 w-5 shrink-0 text-red-700 dark:text-red-300" /><p className="text-sm leading-relaxed">{offer.unconfirmed() ? getRuntimeRecoveryCopy(i18n.language).saveUnconfirmed : t('chat_stage2.save_error')}</p></div>}
      {(status === 'idle' || status === 'error') && <div className="flex flex-wrap gap-2">
        <Button onClick={handleSave} disabled={busy} className="h-auto min-h-11 whitespace-normal">{t(status === 'error' ? 'common.retry' : 'chat_stage2.save_action')}</Button>
        <Button onClick={onCancel} variant="outline" className="h-auto min-h-11 whitespace-normal">{t('common.cancel')}</Button>
      </div>}
    </Card>
  );
}
