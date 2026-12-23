import React, { useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getEmergencyResources, readStoredEmergencyRegion } from '@/lib/emergencyResources';
import PremiumDialog from '@/components/ui/PremiumDialog';
import InlineRiskPanel, { getCrisisUiCopy, RiskPanelDismiss } from './InlineRiskPanel';

const measureViewport = () => {
  const viewport = window.visualViewport;
  const normalScale = !viewport || Math.abs(viewport.scale - 1) < 0.01;
  return {
    height: Math.round((normalScale && viewport?.height) || window.innerHeight),
    top: Math.max(0, Math.round((normalScale && viewport?.offsetTop) || 0)),
  };
};

// A portal makes emergency support independent of chat history, animation
// stacking contexts, message scrolling, and the normal composer.
export default function CrisisSupportDialog({ onDismiss, returnFocusTo }) {
  const { i18n } = useTranslation();
  const copy = getCrisisUiCopy(i18n.resolvedLanguage || i18n.language);
  const topRef = useRef(null);
  const [viewport, setViewport] = useState(measureViewport);
  useLayoutEffect(() => {
    const update = () => setViewport(measureViewport());
    const visual = window.visualViewport;
    window.addEventListener('resize', update);
    visual?.addEventListener('resize', update);
    visual?.addEventListener('scroll', update);
    update();
    return () => {
      window.removeEventListener('resize', update);
      visual?.removeEventListener('resize', update);
      visual?.removeEventListener('scroll', update);
    };
  }, []);

  return (
    <PremiumDialog label={copy.title} onClose={onDismiss} returnFocusTo={returnFocusTo}
      layer={10001} localEscape data-testid="crisis-support-dialog"
      aria-describedby="crisis-dialog-notice"
      className="crisis-support-dialog"
      style={{ '--crisis-visible-height': viewport.height + 'px', '--crisis-visible-top': viewport.top + 'px' }}
      onInteractOutside={(event) => event.preventDefault()}
      onOpenAutoFocus={(event) => {
        event.preventDefault();
        topRef.current?.focus({ preventScroll: true });
      }}>
      <div ref={topRef} tabIndex={-1} data-testid="crisis-dialog-focus" className="crisis-resource-scroll mx-auto w-full max-w-2xl min-w-0 outline-none">
        <p id="crisis-dialog-notice" data-testid="risk-message-blocked-notice" role="alert" className="mb-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-900">
          {copy.blockedNotice}
        </p>
        <p data-testid="emergency-immediate-guidance" className="mb-2 px-2 text-sm font-semibold text-foreground">{copy.genericGuidance}</p>
        <InlineRiskPanel showDismiss={false} showBlockedNotice={false} showImmediateGuidance={false} />
      </div>
      <div className="mx-auto w-full max-w-2xl min-w-0 pt-2 text-center">
        <RiskPanelDismiss onDismiss={onDismiss} />
      </div>
    </PremiumDialog>
  );
}

export function CrisisComposerNotice() {
  const { i18n } = useTranslation();
  const copy = getCrisisUiCopy(i18n.resolvedLanguage || i18n.language);
  return <p data-testid="crisis-composer-notice" role="status" className="mb-1 rounded-lg border border-red-200 bg-red-50 px-2 py-1 text-sm font-semibold text-red-900">{copy.pausedNotice}</p>;
}


// This short follow-up is local UI only. Never insert it into a conversation,
// analytics, or a draft. Only use a region selected by the person.
export function SupportReminder({ onClose }) {
  const { i18n, t } = useTranslation();
  const copy = getCrisisUiCopy(i18n.resolvedLanguage || i18n.language);
  const region = readStoredEmergencyRegion();
  const contacts = getEmergencyResources(region);
  return (
    <aside data-testid="chat-local-support" aria-label={copy.title}
      className="mx-auto flex max-h-[25dvh] max-w-5xl items-start gap-2 overflow-y-auto rounded-xl bg-secondary px-3 text-sm text-foreground">
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3">
        {contacts ? <>
          <strong>{copy.resourcesFor} {region}</strong>
          {[...contacts.emergency, contacts.hotline].map(contact =>
            <a key={contact.href} href={contact.href} className="inline-flex min-h-11 items-center gap-1 underline">
              <span dir="auto">{contact.name}</span><bdi dir="ltr">{contact.number}</bdi>
            </a>)}
        </> : <a href="https://findahelpline.com/" rel="noopener noreferrer" target="_blank"
          className="inline-flex min-h-11 items-center underline">{copy.worldwideHelpDirectory}</a>}
      </div>
      <button type="button" className="min-h-11 min-w-11 font-semibold" onClick={onClose}>{t('common.close')}</button>
    </aside>
  );
}
