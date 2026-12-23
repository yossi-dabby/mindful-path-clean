import React from 'react';
import { useTranslation } from 'react-i18next';
import { CalendarDays, Footprints, Gauge } from 'lucide-react';
import { getAppFormattingLocale } from '../i18n/appLocale';
import { memberLabels } from '../i18n/memberLabels';
import { localCalendarDate } from '@/lib/localCalendarDate';

export default function JourneyFacts({ journey, progress }) {
  const { t, i18n } = useTranslation();
  const copy = memberLabels(i18n.language);
  const stepCount = Array.isArray(journey.steps) ? journey.steps.length : 0;
  const start = progress?.started_date;
  const day = new Date(start + 'T12:00:00');
  const started = start && localCalendarDate(day) === start;
  const categoryLabel = t('journeys.categories.' + journey.category, {
    defaultValue: t('journeys.categories.other'),
  });
  const difficultyLabel = t('journeys.difficulties.' + journey.difficulty, {
    defaultValue: t('journeys.difficulties.beginner'),
  });

  return (
    <section className="mt-4 space-y-3 text-sm" aria-label={t('journeys.card.details_aria')} data-testid="journey-facts">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="rounded-xl bg-secondary px-3 py-1 text-foreground">{copy.focus} · <strong>{categoryLabel}</strong></span>
        {started && <span>{copy.started} · <time dateTime={start}>
          {day.toLocaleDateString(getAppFormattingLocale(i18n.language), { dateStyle: 'medium' })}
        </time></span>}
      </div>
      <div className="grid grid-cols-3 gap-2">
        <div className="min-w-0 rounded-2xl border border-border bg-[hsl(var(--card)/0.97)] px-2 py-3 text-center">
          <CalendarDays className="mx-auto h-4 w-4 text-primary" aria-hidden="true" />
          <strong className="mt-1 block break-words text-sm text-primary">{journey.duration_days || '–'} {t('journeys.card.days')}</strong>
          <span className="block break-words text-xs font-medium text-muted-foreground">{copy.duration}</span>
        </div>
        <div className="min-w-0 rounded-2xl border border-border bg-[hsl(var(--card)/0.97)] px-2 py-3 text-center">
          <Footprints className="mx-auto h-4 w-4 text-primary" aria-hidden="true" />
          <strong className="mt-1 block break-words text-sm text-primary">{stepCount}</strong>
          <span className="block break-words text-xs font-medium text-muted-foreground">{t('journeys.card.steps')}</span>
        </div>
        <div className="min-w-0 rounded-2xl border border-border bg-[hsl(var(--card)/0.97)] px-2 py-3 text-center">
          <Gauge className="mx-auto h-4 w-4 text-primary" aria-hidden="true" />
          <strong className="mt-1 block break-words text-xs text-primary">{difficultyLabel}</strong>
          <span className="block break-words text-xs font-medium text-muted-foreground">{t('journeys.card.level')}</span>
        </div>
      </div>
    </section>
  );
}
