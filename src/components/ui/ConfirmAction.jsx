import React, { createContext, useContext, useRef, useState } from 'react';
import * as AlertDialog from '@radix-ui/react-alert-dialog';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { ux } from '@/lib/uxCopy';

const ConfirmContext = createContext(null);

export function useConfirmAction() {
  return useContext(ConfirmContext);
}

export function ConfirmActionProvider({ children }) {
  const [pending, setPending] = useState(null);
  const { t, i18n } = useTranslation();
  const trigger = useRef(null);
  const parentDialog = useRef(null);
  const confirmed = useRef(false);
  const request = (title, item, action, verb = 'remove') => {
    trigger.current = document.activeElement;
    parentDialog.current = trigger.current?.closest('[role="dialog"]');
    confirmed.current = false;
    setPending({ title, item, action, verb });
  };
  return (
    <ConfirmContext.Provider value={request}>
      {children}
      <AlertDialog.Root open={!!pending} onOpenChange={open => { if (!open) setPending(null); }}>
        <AlertDialog.Portal>
          <AlertDialog.Overlay className="fixed inset-0 z-[10010] bg-black/50" />
          <AlertDialog.Content dir={i18n.dir()} onCloseAutoFocus={event => {
            const target = confirmed.current && parentDialog.current?.isConnected
              ? parentDialog.current.querySelector('button:not(:disabled)') : trigger.current;
            if (target?.isConnected) { event.preventDefault(); target.focus(); }
          }} className="fixed top-1/2 left-1/2 z-[10011] w-[min(28rem,92vw)] max-h-[90dvh] -translate-x-1/2 -translate-y-1/2 overflow-auto rounded-2xl bg-card p-5 text-foreground shadow-xl [overflow-wrap:anywhere]">
            <AlertDialog.Title className="text-lg font-semibold">{pending?.title}</AlertDialog.Title>
            <AlertDialog.Description className="my-4 text-sm text-foreground">
              <bdi className="mb-2 block font-medium">{pending?.item}</bdi>
              {ux(i18n.language, 'irreversible')}
            </AlertDialog.Description>
            <div className="flex flex-wrap justify-end gap-3">
              <AlertDialog.Cancel asChild>
                <Button variant="outline" data-testid="cancel-action">{t('goals.form.cancel')}</Button>
              </AlertDialog.Cancel>
              <AlertDialog.Action asChild onClick={() => {
                if (!pending || confirmed.current) return;
                confirmed.current = true;
                pending.action();
              }}>
                <Button variant="destructive" data-testid="confirm-action">{ux(i18n.language, pending?.verb || 'remove')}</Button>
              </AlertDialog.Action>
            </div>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </ConfirmContext.Provider>
  );
}
