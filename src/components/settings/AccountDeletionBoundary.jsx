import { useEffect, useRef, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { getAccountDeletionReceipt, subscribeAccountDeletionReceipt } from '@/lib/accountDeletionReceipt';
import { performLogout } from '@/lib/platform';
import { getDeletionResultCopy } from '@/lib/deletionResultCopy';

export default function AccountDeletionBoundary({ children }) {
  const receipt = useSyncExternalStore(subscribeAccountDeletionReceipt, getAccountDeletionReceipt, () => null);
  const { i18n } = useTranslation();
  const heading = useRef(null);
  useEffect(() => { if (receipt) heading.current?.focus(); }, [receipt]);
  if (!receipt) return children;
  const copy = getDeletionResultCopy(i18n.resolvedLanguage || i18n.language);
  return (
    <main className="flex min-h-dvh items-center justify-center bg-background p-6 text-foreground" dir={i18n.dir()} data-testid="account-deletion-result">
      <section className="w-full max-w-lg space-y-4 rounded-2xl border border-border bg-card p-6" aria-labelledby="deletion-result-title">
        <h1 id="deletion-result-title" ref={heading} tabIndex={-1} className="text-xl font-semibold">{copy.title}</h1>
        <p>{copy.account}</p>
        {receipt.filesPending && <p>{copy.files}</p>}
        {receipt.providerRequestId && <p>{copy.providerQueued}</p>}
        {!receipt.providerConfirmed && <p>{copy.provider}</p>}
        {receipt.providerRequestId && <p>{copy.providerReference}: <code className="break-all" dir="ltr">{receipt.providerRequestId}</code></p>}
        {receipt.requestId && <p>{copy.reference}: <code className="break-all" dir="ltr">{receipt.requestId}</code></p>}
        <a className="block min-h-11 text-primary underline" href="mailto:contact@mindful-path.me">contact@mindful-path.me</a>
        <button type="button" onClick={performLogout} className="min-h-11 rounded-xl bg-primary px-5 py-2 text-primary-foreground">{copy.done}</button>
      </section>
    </main>
  );
}
