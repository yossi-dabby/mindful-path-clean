import { toolMatches } from '@/lib/dailyNavigation';
import { ux } from '@/lib/uxCopy';
import { catalogEvidence } from '@/lib/catalogEvidence';
import BotanicalAccent from '@/components/brand/BotanicalAccent';
import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Heart, BookOpenCheck, Brain, ChevronRight, Dumbbell, Gamepad2, Library, PlaySquare, Route, Sprout, Target } from 'lucide-react';
import { createPageUrl } from '../utils';
import { Card } from '@/components/ui/card';
import { THERAPEUTIC_FORMS_CONTENT_AVAILABLE, getTherapeuticFormsAvailabilityCopy } from '@/data/therapeuticForms/availability.js';
import { hasFormsForTools } from '@/data/therapeuticForms/libraryVisibility.js';
import { useAccountAccess } from '@/lib/accountAccess';
import { practiceLocale } from '@/components/forms/practiceReviewPack';
import { practiceEntry, practiceSearch } from '@/components/forms/selfPractice/practiceEntry';
import { cn } from '@/lib/utils';

export default function Tools() {
  const { t, i18n } = useTranslation();
  const { canPractice, canReviewForms } = useAccountAccess();
  const language = i18n.resolvedLanguage || i18n.language;
  const [query, setQuery] = React.useState('');
  const entry = canPractice && practiceEntry[practiceLocale(language)];
  const showForms = hasFormsForTools(language, canReviewForms);
  const pendingForms = THERAPEUTIC_FORMS_CONTENT_AVAILABLE ? null : getTherapeuticFormsAvailabilityCopy(language);
  const isRtl = i18n.dir() === 'rtl';
  const Arrow = isRtl ? ({ className }) => <ChevronRight className={cn(className, 'rotate-180')} /> : ChevronRight;
  const items = [
  { key: 'exercises', description: ux(language, 'exercise'), path: 'Exercises', Icon: Dumbbell, art: 'progress' },
  { key: 'journeys', description: ux(language, 'journey'), path: 'Journeys', Icon: Route, art: 'route' },
  { key: 'week', description: ux(language, 'week'), path: 'StarterPath', titleKey: 'starter_path.card_title', Icon: Sprout, art: 'leaves' },
  ...(entry ? [{ key: 'practice', path: 'TherapeuticForms', search: practiceSearch(), Icon: Sprout, art: 'leaves', entry, description: pendingForms?.practiceIntro || ux(language, 'practice') }] : []),
  ...(showForms ? [{ key: 'forms', path: 'TherapeuticForms', Icon: BookOpenCheck, art: 'sprout', description: pendingForms?.reviewDescription }] : []),
  { key: 'videos', path: 'Videos', Icon: PlaySquare, art: 'leaves' },
  { key: 'games', path: 'ExperientialGames', Icon: Gamepad2, art: 'sprout' },
  { key: 'mood', path: 'MoodTracker', Icon: Heart, art: 'leaves', titleKey: 'mood_tracker.page_title', description: t('mood_tracker.page_subtitle') },
  { key: 'resources', path: 'Resources', Icon: Library, art: 'leaves' },
  { key: 'thought', path: 'ThoughtCoach', Icon: Brain, art: 'progress', titleKey: 'thought_coach.title', fromTools: true },
  { key: 'goal', path: 'GoalCoach', Icon: Target, art: 'route', titleKey: 'goal_coach_wizard.title', fromTools: true }];


  const visible = items.filter(item => toolMatches(query,
    item.entry?.title || t(item.titleKey || `tools_hub.${item.key}`),
    item.description || item.entry?.intro || t(`tools_hub.descriptions.${item.key}`)));
  return (
    <main {...catalogEvidence('tools', language,
      items.map(item => [item.key, item.entry?.title || t(item.titleKey || `tools_hub.${item.key}`)]))} className="page-container mx-auto min-h-[100dvh] max-w-5xl px-4 pb-28 pt-6" dir={isRtl ? 'rtl' : 'ltr'}>
      <header className="botanical-hero rounded-[32px] border border-border/60 bg-card/95 p-6 shadow-[var(--shadow-md)]">
        <BotanicalAccent variant="leaves" className="botanical-hero-art" />
        <div className="botanical-hero-copy">
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.14em] text-primary">{t('daily_path.eyebrow')}</p>
          <h1 className="mt-1 text-3xl font-bold text-foreground">{t('tools_hub.title')}</h1>
          <p className="mb-0 mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">{t('tools_hub.subtitle')}</p>
        </div>
      </header>
      <label className="mt-4 block text-sm font-semibold text-foreground">
        {ux(language, 'findTool')}
        <input className="mt-1 block min-h-11 w-full rounded-xl border border-input bg-background px-3 text-base font-normal focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
          type="search" value={query} autoComplete="off" onChange={event => setQuery(event.target.value)} />
      </label>
      <p role="status" className="mt-2 text-sm text-foreground">{!visible.length ? ux(language, 'noTools') : ''}</p>
      <section className="botanical-tools-grid mt-5" aria-label={t('tools_hub.title')}>
        {visible.map(({ key, path, Icon, art, titleKey, fromTools, search, description, entry: practice }) =>
        <Link key={key} to={createPageUrl(path) + (search || '')} state={fromTools ? { fromTools: true } : undefined} className="botanical-tool-link group" aria-labelledby={`tool-${key}`} aria-describedby={description ? `tool-info-${key}` : undefined}>
            <Card className="botanical-tool-card" data-tool={key}>
              <span className="botanical-tool-art" aria-hidden="true">
                <BotanicalAccent variant={art} />
              </span>
              <div className="botanical-tool-heading">
                <span className="botanical-tool-icon" aria-hidden="true"><Icon strokeWidth={1.4} /></span>
                <h2 id={`tool-${key}`} className="botanical-tool-title">{practice?.title || t(titleKey || `tools_hub.${key}`)}</h2>
              </div>
              <p id={`tool-info-${key}`} className="botanical-tool-description">{description || practice?.intro || t(`tools_hub.descriptions.${key}`)}</p>
              <span className="botanical-open">{t('tools_hub.open')}<Arrow className="h-4 w-4" /></span>
            </Card>
          </Link>
        )}
      </section>
    </main>);

}