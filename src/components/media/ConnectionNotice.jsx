import React, { useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { mediaLabel } from '../../lib/mediaCopy.js';

export const offlineNow = () => typeof navigator !== 'undefined' && navigator.onLine === false;
function subscribe(listener) {
  window.addEventListener('online', listener);
  window.addEventListener('offline', listener);
  return () => {
    window.removeEventListener('online', listener);
    window.removeEventListener('offline', listener);
  };
}
export const useOffline = () => useSyncExternalStore(subscribe, offlineNow, () => false);

export default function ConnectionNotice() {
  const { i18n } = useTranslation();
  return <p role="status" data-testid="offline-draft" className="mx-2 my-1 rounded-lg bg-accent px-3 py-2 text-sm text-accent-foreground">
    {mediaLabel(i18n.language, 'draft')}
  </p>;
}
