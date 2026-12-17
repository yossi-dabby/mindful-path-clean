import React, { useEffect, useRef, useState } from 'react';
import { BookOpenCheck, MessageCircle, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { requestAccountAccess } from '@/lib/accountAccess';
import { createPageUrl } from '@/utils';
import { practiceLinks, practiceLocale, readPracticeReview } from './practiceReviewPack';

function ReviewSheet({ sheet, labels }) {
  const { t } = useTranslation();
  const links = practiceLinks(sheet.id);
  if (!links) return null;
  return (
    <details className="rounded-2xl border border-border bg-background p-4">
      <summary className="cursor-pointer font-semibold text-foreground">{sheet.title}</summary>
      <p className="mt-3">{sheet.goal}</p>
      <div className="my-4 rounded-xl bg-secondary/70 p-4">
        <strong>{labels.example}</strong>
        <p className="mt-1">{sheet.example}</p>
      </div>
      <p className="text-sm text-muted-foreground">{labels.instruction}</p>
      <ol className="my-4 list-decimal space-y-3 ps-6">
        {sheet.questions.map((question) => <li key={question}>{question}</li>)}
      </ol>
      <div className="rounded-xl border border-border p-3 text-sm">
        <strong>{t('practice_review.ending')}</strong>
        <p>{sheet.cta}</p>
      </div>
      <div className="mt-3 flex flex-wrap gap-3">
        <Link className="inline-flex min-h-11 items-center rounded-xl bg-primary px-4 py-2 font-medium text-primary-foreground"
          to={createPageUrl(links.page)} state={links.state}>{sheet.tool}</Link>
        <Link className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border px-4 py-2 text-primary"
          to={createPageUrl(links.agent)}>
          <MessageCircle className="size-4" aria-hidden="true" />
          {t(links.agent === 'Chat' ? 'chat.title' : 'coach.title')}
        </Link>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">{t('practice_review.no_sharing')}</p>
    </details>
  );
}

// Mounted only inside the existing adult forms-review boundary, keyed by user.
export default function PracticeReview({ userId, locale }) {
  const { t } = useTranslation();
  const language = practiceLocale(locale);
  const [pack, setPack] = useState(null);
  const [state, setState] = useState('idle');
  const generation = useRef(0);
  const input = useRef(null);
  const group = pack?.[language];

  useEffect(() => {
    function clear() {
      generation.current++;
      setPack(null);
      setState('idle');
    }
    window.addEventListener('pagehide', clear);
    return () => {
      generation.current++;
      window.removeEventListener('pagehide', clear);
    };
  }, []);

  async function choose(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const id = ++generation.current;
    setPack(null);
    setState('busy');
    try {
      // Revalidate current entitlement. Neither the file nor its name is transmitted.
      const status = await requestAccountAccess({ action: 'status' }, userId);
      if (generation.current !== id) return;
      if (!status.forms_review_allowed) throw new Error('REVIEW_REQUIRED');
      const languages = await readPracticeReview(file);
      if (generation.current !== id) return;
      setPack(languages);
      setState('ready');
    } catch {
      if (generation.current === id) setState('error');
    }
  }

  if (!language || !userId) return null;
  return (
    <section aria-label={t('practice_review.title')} lang={language} dir={language === 'he' ? 'rtl' : 'ltr'}
      className="mb-6 rounded-3xl border border-border bg-card p-4 text-foreground md:p-6">
      <h2 className="flex items-center gap-2 text-lg font-semibold">
        <BookOpenCheck className="size-5 shrink-0 text-primary" aria-hidden="true" />
        {t('practice_review.title')}
      </h2>
      {!group && (
        <>
          <p className="my-3 text-sm text-muted-foreground">{t('practice_review.hint')}</p>
          <input type="file" ref={input} hidden accept=".html,text/html" onChange={choose} />
          <button type="button" aria-busy={state === 'busy'} disabled={state === 'busy'} onClick={() => input.current?.click()}
            className="min-h-11 rounded-xl border border-border px-4 py-2 font-semibold text-primary disabled:opacity-60">
            {t(state === 'busy' ? 'account_access.loading' : 'practice_review.choose')}
          </button>
          {state === 'error' && <p role="alert" className="mt-3">{t('practice_review.error')}</p>}
        </>
      )}
      {group && (
        <>
          <div className="my-3 flex flex-wrap items-center justify-between gap-2 text-sm">
            <strong>{group.labels.draft}</strong>
            <button type="button" className="inline-flex min-h-11 items-center gap-1 text-primary"
              onClick={() => { setPack(null); setState('idle'); }}>
              <X className="size-4" aria-hidden="true" />{t('practice_review.close')}
            </button>
          </div>
          <div key={language} className="space-y-3">
            {group.sheets.map(sheet => <ReviewSheet key={sheet.id} sheet={sheet} labels={group.labels} />)}
          </div>
        </>
      )}
    </section>
  );
}
