import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Compass, Sprout, X } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useLocalDay } from '@/lib/LocalDayProvider';
import { isQueryCacheOwner } from '@/lib/query-client';
import { readMemberRows } from '@/lib/memberActivity';
import { patchPractice } from '@/lib/practiceReturn';
import { firstWeekSummary, resumeJourney } from '@/lib/practiceSummary';
import { localizeJourneys } from '@/components/journeys/journeyContentLocalization';
import { usePracticeState } from './PracticeReminder';

const text = {
  he: ['ממשיכים מאיפה שעצרנו', 'השבוע הראשון שלך', 'ימי תרגול', 'דקות שנמדדו', 'כל רגע שהקדשת לעצמך נחשב.'],
  en: ['Pick up where you left off', 'Your first week', 'Practice days', 'Minutes recorded', 'Every moment you made for yourself counts.'],
  es: ['Continúa donde lo dejaste', 'Tu primera semana', 'Días de práctica', 'Minutos registrados', 'Cada momento que te dedicas cuenta.'],
  fr: ['Reprendre là où vous en étiez', 'Votre première semaine', 'Jours de pratique', 'Minutes enregistrées', 'Chaque moment pour vous compte.'],
  de: ['Mach da weiter, wo du aufgehört hast', 'Deine erste Woche', 'Übungstage', 'Erfasste Minuten', 'Jeder Moment für dich zählt.'],
  it: ['Riprendi da dove hai lasciato', 'La tua prima settimana', 'Giorni di pratica', 'Minuti registrati', 'Ogni momento per te conta.'],
  pt: ['Continue de onde parou', 'Sua primeira semana', 'Dias de prática', 'Minutos registrados', 'Cada momento para você conta.'],
};

async function progressForHome(id, signal) {
  const rows = await readMemberRows(base44.entities.UserJourneyProgress, id,
    ['journey_id', 'status', 'updated_date', 'started_date', 'total_steps', 'completed_steps'], signal);
  // Home needs indices, never private reflections or a cached translated title.
  return rows.map(row => ({
    ...row, completed_steps: Array.isArray(row.completed_steps)
      ? row.completed_steps.map(step => ({ step_index: step?.step_index })) : [],
  }));
}

function ResumeCard({ id, label, locale }) {
  const { t } = useTranslation();
  const progress = useQuery({
    queryKey: ['journey_progress', 'resume', id],
    queryFn: ({ signal }) => progressForHome(id, signal),
    retry: false,
  });
  const catalog = useQuery({
    queryKey: ['journeys'],
    queryFn: () => base44.entities.Journey.filter({ is_active: true }),
    enabled: Boolean(progress.data?.some(row => row.status === 'in_progress')),
    retry: false,
  });
  if (!progress.isSuccess || !catalog.isSuccess || !isQueryCacheOwner(id)) return null;
  const journey = resumeJourney(progress.data, localizeJourneys(catalog.data, locale), id);
  if (!journey) return null;
  return (
    <Link data-testid="resume-journey" to="/Journeys"
      state={{ resumeJourneyId: journey.id, resumeProgressId: journey.progressId }}
      className="mb-5 block space-y-3 rounded-3xl border border-border bg-card p-5 text-foreground shadow-sm hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring">
      <span className="flex items-center gap-2 text-sm font-semibold text-primary">
        <Compass className="h-5 w-5 shrink-0" aria-hidden />{label}
      </span>
      <h2 className="text-lg font-bold [overflow-wrap:anywhere]">{journey.title}</h2>
      <div className="flex items-center gap-3">
        <div role="progressbar" aria-label={t('journeys.card.progress')} aria-valuenow={journey.percent}
          aria-valuemin={0} aria-valuemax={100} className="h-2 flex-1 overflow-hidden rounded-full bg-secondary">
          <div className="h-full rounded-full bg-primary" style={{ width: journey.percent + '%' }} />
        </div>
        <bdi className="text-sm font-medium">{journey.percent}%</bdi>
      </div>
      <span className="flex items-center gap-2 font-medium">{t('journeys.card.continue_journey')}
        <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden />
      </span>
    </Link>
  );
}

export function PracticeHome({ user, exercises }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage || i18n.language;
  const [resume, week, days, minutes, encouragement] = text[locale.split('-')[0]] || text.en;
  const state = usePracticeState(user.id);
  const today = useLocalDay();
  const [hidden, setHidden] = useState(false);
  if (!isQueryCacheOwner(user.id)) return null;
  const summary = !hidden && !state.weekClosed && exercises.isSuccess && !exercises.isFetching
    ? firstWeekSummary(exercises.data, state.first, today, state.starterDays) : null;
  function dismiss() {
    setHidden(true);
    try { patchPractice(user.id, { weekClosed: true, starterDays: [] }); } catch { /* Dismiss for this visit. */ }
  }
  return (
    <>
      {state.returning && <ResumeCard id={user.id} locale={locale} label={resume} />}
      {summary && (
        <section data-testid="first-week" className="mb-5 space-y-3 rounded-3xl border border-border bg-secondary/60 p-5 text-foreground">
          <div className="flex items-center gap-2">
            <Sprout className="h-5 w-5 text-primary" aria-hidden />
            <h2 className="flex-1 font-bold">{week}</h2>
            <button type="button" onClick={dismiss} aria-label={t('common.close')} className="grid h-11 w-11 place-items-center rounded-full hover:bg-card">
              <X aria-hidden className="h-5 w-5" />
            </button>
          </div>
          <dl className="flex flex-wrap gap-x-8 gap-y-2 text-sm">
            <div><dt>{days}</dt><dd className="text-xl font-bold">{summary.days}</dd></div>
            {summary.minutes > 0 && <div><dt>{minutes}</dt><dd className="text-xl font-bold">{summary.minutes}</dd></div>}
          </dl>
          <p className="text-sm">{encouragement}</p>
        </section>
      )}
    </>
  );
}
