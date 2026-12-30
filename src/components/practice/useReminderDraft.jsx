import React, { useRef, useState } from 'react';
import * as AlertDialog from '@radix-ui/react-alert-dialog';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { normalizeAppLocale } from '@/components/i18n/appLocale';
import { practiceText } from '@/lib/practiceCopy';

// Each opening has its own baseline, including presets and existing reminders.
// Edits use immutable updates, so reverting a value also clears its dirty state.
export function useReminderDraft() {
  const baseline = useRef(null);
  const [draft, setDraft] = useState(null);
  const changed = draft && Object.keys(draft).some(key => (draft[key] ?? '') !== (baseline.current[key] ?? ''));
  const { requestExit, confirmation } = useDraftExit(changed);

  function begin(value) {
    baseline.current = value;
    setDraft(value);
  }

  return { draft, begin, setDraft, requestExit, confirmation };
}

export function useDraftExit(changed) {
  const { i18n } = useTranslation();
  const copy = practiceText[normalizeAppLocale(i18n.resolvedLanguage || i18n.language, 'en')];
  const [pending, setPending] = useState(null);

  function requestExit(exit, focus = document.activeElement) {
    if (pending) return;
    if (changed) setPending({ exit, focus });
    else exit();
  }

  const confirmation = pending && (
    <AlertDialog.Root open onOpenChange={open => { if (!open) setPending(null); }}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-[10010] bg-black/50" />
        <AlertDialog.Content dir={i18n.dir()}
          className="fixed left-1/2 top-1/2 z-[10011] max-h-[90dvh] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-border bg-card p-5 text-start text-foreground shadow-xl"
          onKeyDown={event => {
            // Focus can enter the alert before Radix registers its top layer.
            if (event.key !== 'Escape') return;
            event.preventDefault();
            event.stopPropagation();
            setPending(null);
          }}
          onCloseAutoFocus={event => {
            event.preventDefault();
            if (pending.focus?.isConnected) pending.focus.focus({ preventScroll: true });
          }}>
          <AlertDialog.Title className="text-lg font-semibold">{copy.unsaved}</AlertDialog.Title>
          <AlertDialog.Description className="mt-2 text-sm text-muted-foreground">{copy.leaveQuestion}</AlertDialog.Description>
          <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <AlertDialog.Cancel asChild>
              <Button className="flex-1">{copy.keepEditing}</Button>
            </AlertDialog.Cancel>
            <AlertDialog.Action asChild onClick={pending.exit}>
              <Button variant="outline" className="flex-1">{copy.discard}</Button>
            </AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
  return { requestExit, confirmation };
}
