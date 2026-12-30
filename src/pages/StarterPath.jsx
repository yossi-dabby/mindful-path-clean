import { ux } from '@/lib/uxCopy';
import { useConfirmAction } from '@/components/ui/ConfirmAction';
import { patchPractice } from '@/lib/practiceReturn';
import { practiceCompleted } from '@/components/practice/PracticeReminder';
import { normalizeAppLocale } from '@/components/i18n/appLocale';
import { useLocalDay } from '@/lib/LocalDayProvider';
import { starterLanguageInstruction, localizedExercise, localizedTakeaway, savedTakeaways } from '@/lib/starterPathLanguage';
import { useMemberOptions } from '@/hooks/useMemberOptions';
import { localCalendarDate } from '@/lib/localCalendarDate';
import { useAuth } from '@/lib/AuthContext';
import { withTimeout } from '@/lib/promiseTimeout';
import { readStarterPath, startStarterPath, starterPathNeedsSetup, starterPathProgress, normalizeStarterPreferences } from '@/lib/starterPathLifecycle';
import BotanicalAccent from '@/components/brand/BotanicalAccent';
import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ArrowLeft, Sparkles, CheckCircle2, Loader2, RotateCcw, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { createPageUrl } from '../utils';
import CoraWeek from '../components/starterpath/CoraWeek.jsx';
import { coraDay } from '../components/starterpath/coraWeek.js';
import PersonalizationSetup from '../components/starterpath/PersonalizationSetup';
import { getStage11Copy } from '../components/i18n/stage11UiCopy.js';
import { getScrollContainer } from '@/lib/scrollContainer';

const DAY_STRUCTURE = [
{
  day: 1,
  goal: "Help the user understand the connection between thoughts and emotions",
  exerciseType: "awareness_reflection",
  title: "Understanding Your Mind",
  description: "Explore how your thoughts influence your emotions"
},
{
  day: 2,
  goal: "Identify automatic thoughts in daily situations",
  exerciseType: "thought_identification",
  title: "Catching Automatic Thoughts",
  description: "Notice the thoughts that pop up automatically"
},
{
  day: 3,
  goal: "Recognize a common cognitive distortion",
  exerciseType: "pattern_recognition",
  title: "Spotting Thinking Patterns",
  description: "Identify thinking traps that affect your mood"
},
{
  day: 4,
  goal: "Create a pause between trigger and reaction",
  exerciseType: "response_delay",
  title: "The Power of Pause",
  description: "Learn to create space before responding"
},
{
  day: 5,
  goal: "Generate a balanced alternative thought",
  exerciseType: "cognitive_restructuring",
  title: "Building Balanced Thoughts",
  description: "Transform unhelpful thoughts into realistic ones"
},
{
  day: 6,
  goal: "Apply a new response in a real-life situation",
  exerciseType: "behavioral_experiment",
  title: "Testing New Approaches",
  description: "Try out a new way of responding"
},
{
  day: 7,
  goal: "Consolidate learning and prepare for ongoing daily use",
  exerciseType: "review_integration",
  title: "Your Journey Forward",
  description: "Review your progress and plan ahead"
}];


export default function StarterPath() {
  const navigate = useNavigate();
  const confirmAction = useConfirmAction();
  const { personal: personalizationAllowed } = useMemberOptions();
  const { t, i18n } = useTranslation();
  const locale = normalizeAppLocale(i18n.resolvedLanguage || i18n.language, 'en');
  const copy = getStage11Copy(locale);
  const languageInstruction = starterLanguageInstruction(locale);
  const today = useLocalDay();
  const [draft, setDraft] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const { user, isAuthenticated } = useAuth();
  const ownerId = isAuthenticated ? user?.id : null;
  const pathKey = ['starterPath', ownerId];
  const mounted = useRef(false);
  const ownerRef = useRef(ownerId);
  ownerRef.current = ownerId;
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const completionHeading = useRef(null);
  const queryClient = useQueryClient();

  // Fetching progress must not set local component state. A cached null
  // still represents a new user who can start, even after navigating away.
  const pathQuery = useQuery({
    queryKey: pathKey,
    queryFn: () => readStarterPath(base44.entities.StarterPath, user.email),
    enabled: Boolean(ownerId),
    refetchOnMount: 'always',
    retry: false,
  });
  const starterPath = pathQuery.data;
  const { day, completedDays, finishedToday } = starterPathProgress(starterPath, today);
  const currentDay = day || 1;
  const complete = Boolean(starterPath?.completed || finishedToday);
  const activity = JSON.stringify([ownerId, starterPath?.id, currentDay]);
  const editing = draft?.activity === activity && draft.open;
  const userResponse = editing ? draft.text : '';
  const dayStructure = DAY_STRUCTURE[currentDay - 1];
  const skipped = starterPath?.personalization?.concerns?.length === 0 && starterPath?.personalization?.goals?.length === 0;
  const personal = personalizationAllowed && !skipped;
  const [setupFor, setSetupFor] = useState(null);
  const userPreferences = personal ? normalizeStarterPreferences(starterPath?.personalization || user?.starter_path_preferences) : {};

  const { data: userContext, isFetching: contextFetching } = useQuery({
    queryKey: ['starterPathContext', ownerId],
    enabled: Boolean(personal && ownerId && day && !complete),
    queryFn: async () => {
      const [recentMoods, recentJournals] = await Promise.all([
        withTimeout(base44.entities.MoodEntry.filter({ created_by_id: user.id }, '-created_date', 7), 10_000),
        withTimeout(base44.entities.ThoughtJournal.filter({ created_by_id: user.id }, '-created_date', 5), 10_000),
      ]);
      return { recentMoods, recentJournals };
    },
    initialData: { recentMoods: [], recentJournals: [] },
    retry: false,
  });

  // Store the selections on the owner-protected path itself, not on an
  // undeclared User field. A single confirmed write starts the path.
  const preferencesMutation = useMutation({
    mutationFn: async value => {
      const personalization = normalizeStarterPreferences(value);
      if (!skipped || !ownerId || ownerRef.current !== ownerId || !personalization.concerns.length || !personalization.goals.length) throw new Error('INVALID_SETUP');
      return base44.entities.StarterPath.update(starterPath.id, { personalization });
    },
    onSuccess: updated => {
      if (!mounted.current || ownerRef.current !== ownerId) return;
      queryClient.setQueryData(pathKey, previous => ({ ...previous, personalization: updated.personalization }));
      setSetupFor(null);
      queryClient.invalidateQueries({ queryKey: pathKey });
    },
  });
  const startMutation = useMutation({
    mutationFn: preferences => startStarterPath(
      base44.entities.StarterPath, user, preferences,
      () => mounted.current && ownerRef.current === ownerId
    ),
    onSuccess: (path) => {
      if (!mounted.current || ownerRef.current !== ownerId) return;
      setDraft(null);
      queryClient.setQueryData(pathKey, path);
      queryClient.invalidateQueries({ queryKey: pathKey });
    },
  });
  
  // A late result from a previous locale, day or account cannot replace
  // the current exercise. Keep generated material only while it is in use.
  const exercise = useQuery({
    queryKey: ['starterExercise', activity, locale, personal, attempt],
    enabled: Boolean(ownerId && day && !complete && !pathQuery.isFetching && !pathQuery.isError && !contextFetching),
    retry: false,
    retryOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    staleTime: Infinity,
    gcTime: 0,
    queryFn: async () => {
      const { recentMoods, recentJournals } = personal ? userContext : { recentMoods: [], recentJournals: [] };

      // Build context string
      let contextStr = "User context:\n";
      if (recentMoods.length > 0) {
        contextStr += `Recent moods: ${recentMoods.slice(0, 3).map((m) =>
        `${m.mood}${m.emotions ? ` (${m.emotions.join(', ')})` : ''}`
        ).join('; ')}\n`;
      }
      if (recentJournals.length > 0) {
        contextStr += `Recent journal themes: ${recentJournals.slice(0, 2).map((j) =>
        j.automatic_thoughts || j.situation
        ).filter(Boolean).join('; ')}\n`;
      }
      if (!recentMoods.length && !recentJournals.length) {
        contextStr += "No previous data available - generate general but helpful content.\n";
      }

      // Add personalization
      if (userPreferences?.concerns?.length > 0) {
        contextStr += `Primary concerns: ${userPreferences.concerns.join(', ')}\n`;
      }
      if (userPreferences?.goals?.length > 0) {
        contextStr += `User goals: ${userPreferences.goals.join('; ')}\n`;
      }

      const prompt = `${languageInstruction}
You are a CBT therapist creating a personalized guided exercise for Day ${currentDay} of a 7-day program.

${contextStr}

Day ${currentDay} Goal: ${dayStructure.goal}
Exercise Type: ${dayStructure.exerciseType}

${userPreferences?.concerns || userPreferences?.goals ? 'IMPORTANT: Tailor this exercise to address the user\'s specific concerns and goals.' : ''}

Generate a brief, personalized exercise in JSON format:
{
  "introduction": "2-3 sentences explaining today's focus in a warm, supportive tone",
  "main_prompt": "One clear question or task for the user (must be specific and actionable, under 10 minutes)",
  "guidance": "1-2 sentences of helpful context or tips",
  "example": "A brief relevant example if helpful (optional, keep very short)"
}

RULES:
- Be specific and clinical, not generic or motivational
- Reference their actual experiences if data is available
- Keep total content under 200 words
- Use simple, clear language
- No bullet points or formatting, just clear sentences
- Make it feel personal and directly relevant
- ${languageInstruction}`;

      const result = await withTimeout(base44.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: {
          type: "object",
          properties: {
            introduction: { type: "string" },
            main_prompt: { type: "string" },
            guidance: { type: "string" },
            example: { type: "string" }
          },
          required: ["introduction", "main_prompt", "guidance"]
        }
      }), 30_000);

      return localizedExercise(result, locale, currentDay);
    },
  });
  const generatedContent = exercise.data;

  const takeaways = savedTakeaways(starterPath?.day_exercises, completedDays);
  const earlier = Object.entries(takeaways).filter(([day]) => Number(day) < currentDay);
  const history = earlier.length > 0 && (
    <details key={starterPath.id} className="mb-5 rounded-2xl border border-border bg-card px-4 text-start text-foreground"
      data-testid="starter-takeaway-history">
      <summary className="cursor-pointer py-4 font-semibold text-foreground">{t('starter_path.previous_takeaways')} <bdi className="rounded-full bg-secondary px-2 py-1 text-foreground">{earlier.length}</bdi></summary>
      <ol className="space-y-3 pb-4">
        {earlier.map(([day, entry]) => (
          <li key={day}>
            <p className="text-sm font-medium text-primary">{t('starter_path.premium.day_label', { day })}</p>
            <p dir="auto" lang={entry.locale} className="break-words">{entry.text}</p>
          </li>
        ))}
      </ol>
    </details>
  );

  // Complete day mutation
  const completeDayMutation = useMutation({
    mutationFn: async () => {
      if (!day || complete || !userResponse.trim()) throw new Error('STARTER_DAY_UNAVAILABLE');

      // Generate takeaway with AI
      const takeawayPrompt = `Based on this CBT exercise response, generate ONE clear, actionable takeaway (1 sentence):

Exercise goal: ${dayStructure.goal}
User response: ${userResponse}

Generate a concise insight or action the user can apply today.
${languageInstruction}`;

      const takeawayResult = await withTimeout(base44.integrations.Core.InvokeLLM({
        prompt: takeawayPrompt
      }), 30_000);
      if (!mounted.current || ownerRef.current !== ownerId) throw new Error('AUTH_REQUIRED');

      const savedDate = localCalendarDate();
      const text = localizedTakeaway(takeawayResult, locale, currentDay);
      const updates = {
        current_day: currentDay < 7 ? currentDay + 1 : currentDay,
        last_completed_date: savedDate,
        completed: currentDay === 7,
        completed_date: currentDay === 7 ? savedDate : undefined,
        day_exercises: {
          ...starterPath?.day_exercises,
          [currentDay]: userResponse,
          takeaways: { ...takeaways, [currentDay]: { locale, text } }
        }
      };

      const saved = await base44.entities.StarterPath.update(starterPath.id, updates);
      if (saved?.id !== starterPath.id || (saved.created_by && saved.created_by !== user.email) ||
          saved.current_day !== updates.current_day ||
          saved.last_completed_date !== savedDate || saved.day_exercises?.[currentDay] !== userResponse) {
        throw new Error('STARTER_DAY_SAVE_UNCONFIRMED');
      }
      return { saved, activity, ownerId, takeaway: { locale, text } };
    },
    onSuccess: ({ saved, ownerId: savedOwner }) => {
      if (!mounted.current || ownerRef.current !== savedOwner) return;
      practiceCompleted(ownerId, 'starter');
      setDraft(null);
      queryClient.setQueryData(pathKey, saved);
      queryClient.invalidateQueries({ queryKey: pathKey });
    }
  });
  const result = completeDayMutation.data;
  const justCompleted = result?.activity === activity;
  const stored = takeaways[currentDay];
  // A server that acknowledged the answer but omitted the takeaway must not
  // prompt a second completion. Keep the sentence visible for this visit.
  const takeaway = justCompleted ? result.takeaway : stored;
  const unconfirmed = justCompleted && (stored?.text !== takeaway.text || stored?.locale !== takeaway.locale);

  const managePathMutation = useMutation({
    mutationFn: async (action) => {
      if (!starterPath?.id) return;
      if (action === 'restart') {
        await base44.entities.StarterPath.update(starterPath.id, {
          current_day: 1,
          started_date: localCalendarDate(),
          completed: false,
          last_completed_date: null,
          completed_date: null,
          day_exercises: {}
        });
        return;
      }
      await base44.entities.StarterPath.delete(starterPath.id);
    },
    onSuccess: (_data, action) => {
      try { patchPractice(ownerId, { starterDays: [] }); } catch { /* Device storage unavailable. */ }
      setDraft(null);
      completeDayMutation.reset();
      setAttempt(previous => previous + 1);
      startMutation.reset();
      if (action === 'remove') queryClient.setQueryData(pathKey, null);
      queryClient.invalidateQueries({ queryKey: pathKey });
    }
  });

  const managementError = managePathMutation.isError && (
    <p role="alert" className="mt-3 text-sm text-destructive">{copy.starter.actionError}</p>
  );

  const handleRestartPath = () => {
    confirmAction(copy.starter.restartConfirm, t('starter_path.clear_takeaways'), () => managePathMutation.mutate('restart'), 'reset');
  };

  const handleRemovePath = () => {
    confirmAction(copy.starter.removeConfirm, t('starter_path.clear_takeaways'), () => managePathMutation.mutate('remove'), 'remove');
  };

  useEffect(() => {
    if (complete) {
      getScrollContainer().scrollTop = 0;
      completionHeading.current?.focus({ preventScroll: true });
    }
  }, [complete]);

  const backToPath = <Link className="inline-flex min-h-11 items-center rounded-xl px-4 py-2 text-primary" to={createPageUrl('MyPath')}>{t('my_path.title')}</Link>;
  if (pathQuery.isError || (starterPath && !starterPathNeedsSetup(starterPath) && !day)) {
    return <div className="mx-auto max-w-xl space-y-3 p-6 text-foreground" data-testid="starter-path-load-error">
      <p role="alert">{t('starter_path.premium.load_error')}</p>
      <Button onClick={() => pathQuery.refetch()} disabled={pathQuery.isFetching}>{t('tools_stage5.retry')}</Button>
      {backToPath}
    </div>;
  }
  if (ownerId && !pathQuery.isPending && !pathQuery.isFetching && starterPathNeedsSetup(starterPath)) {
    return <PersonalizationSetup allowSkip onComplete={preferences => startMutation.mutate(preferences)}
      initialPreferences={userPreferences} isPending={startMutation.isPending}
      error={startMutation.isError ? t('starter_path.premium.start_error') : ''}
      backLink={backToPath} welcome={<CoraWeek index={0} />} />;
  }
  if (skipped && setupFor === activity) {
    return <PersonalizationSetup onComplete={value => preferencesMutation.mutate(value)}
      isPending={preferencesMutation.isPending} error={preferencesMutation.isError ? t('starter_path.premium.start_error') : ''}
      backLink={<Button variant="outline" disabled={preferencesMutation.isPending} onClick={() => setSetupFor(null)}>{t('goals.form.cancel')}</Button>} />;
  }
  if (!complete && exercise.isError) {
    return <div className="mx-auto max-w-xl space-y-3 p-6 text-foreground" data-testid="starter-path-generation-error">
      {history}
      <p role="alert">{t('starter_path.premium.exercise_error')}</p>
      <Button onClick={() => exercise.refetch()}>{t('tools_stage5.retry')}</Button>
      {backToPath}
    </div>;
  }

  if (!starterPath || pathQuery.isPending || (!complete && !generatedContent)) {
    return (
      <div className="min-h-dvh flex items-center justify-center" data-testid="starter-path-loading">
        <div className="text-center" role="status">
          <Loader2 className="w-8 h-8 mx-auto mb-4 animate-spin" style={{ color: 'rgb(var(--calm))' }} strokeWidth={2} />
          <p style={{ color: 'rgb(var(--theme-muted))' }}>{t('starter_path.loading')}</p>
          {backToPath}
        </div>
      </div>);

  }

  if (complete) {
    const completedDay = currentDay;
    return (
      <div className="min-h-[calc(100dvh-var(--mobile-header-height,60px)-var(--mobile-bottom-nav-height,76px))] md:min-h-dvh flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-2xl">
          
          <Card data-testid="starter-path-completion" className="border border-border bg-card/95 shadow-lg">
            <CardContent className="p-4 sm:p-10 text-center">
              <motion.div
                animate={{ scale: [1, 1.15, 1] }}
                transition={{ duration: 2, repeat: Infinity, ease: [0.2, 0.8, 0.2, 1] }}
                className="hidden min-[350px]:inline-flex w-10 h-10 sm:w-20 sm:h-20 items-center justify-center mb-2 sm:mb-6 rounded-2xl bg-primary/10">
                
                <CheckCircle2 className="w-8 h-8 sm:w-10 sm:h-10 text-primary" strokeWidth={2} />
              </motion.div>
              <h2 ref={completionHeading} tabIndex={-1} className="text-xl sm:text-2xl font-semibold mb-3 text-foreground">
                {t('starter_path.day_complete', { day: completedDay })}
              </h2>
              <div className="mx-auto mb-2 sm:mb-4 max-w-sm text-foreground" data-testid="starter-completed-count">
                <p>{t('starter_path.premium.progress_label', { completed: completedDays })}</p>
                <progress className="block mt-1 h-2 w-full accent-primary" max={7} value={completedDays}
                  aria-label={t('starter_path.premium.progress_label', { completed: completedDays })} />
              </div>
              {takeaway &&
              <div className="mb-2 sm:mb-6 p-3 sm:p-4 rounded-2xl bg-secondary/70 border border-border">
                  <p className="text-sm font-medium mb-2 text-primary">
                    {starterPath.last_completed_date === today
                      ? t('starter_path.todays_takeaway')
                      : t('starter_path.day_takeaway', { day: completedDay })}
                  </p>
                  <p className="text-foreground break-words" dir="auto" lang={takeaway.locale} data-testid="starter-takeaway">
                    {takeaway.text}
                  </p>
                  {completedDay < 7 && <p className="mt-3 text-sm text-foreground">{ux(locale, 'history')}</p>}
                </div>
              }
              {unconfirmed && (
                <p role="alert" className="mb-4 text-foreground">{t('starter_path.takeaway_unconfirmed')}</p>
              )}
              {history}
              <p className="mb-4 sm:mb-6 text-muted-foreground">
                {completedDay === 7 ?
                t('starter_path.completed_all') :
                t('starter_path.come_back_tomorrow', { day: completedDay + 1 })}
              </p>
              {completedDay === 7 && <CoraWeek index={8} />}
              {finishedToday && !justCompleted && <CoraWeek index={coraDay(starterPath, today)} />}
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Button type="button" className="min-h-12 rounded-full px-3 sm:px-7"
                  onClick={() => navigate(createPageUrl('Home'))}>
                  {t('starter_path.return_home')}
                </Button>
                <details className="max-w-full open:w-full scroll-mb-[var(--mobile-bottom-nav-height,76px)] md:scroll-mb-0"
                  open={!!starterPath.completed} data-testid="starter-manage"
                  onToggle={event => {
                    if (event.currentTarget.open && !starterPath.completed) {
                      event.currentTarget.scrollIntoView({ block: 'nearest' });
                    }
                  }}>
                  <summary className="mx-auto min-h-12 w-fit cursor-pointer rounded-xl px-2 py-3 text-sm font-medium text-primary underline">
                    {t('starter_path.manage')}
                  </summary>
                  <div className="mt-2 flex flex-wrap justify-center gap-2">
                    <Button variant="outline" onClick={handleRestartPath} disabled={managePathMutation.isPending || completeDayMutation.isPending}>{copy.starter.restart}</Button>
                    <Button variant="outline" onClick={handleRemovePath} disabled={managePathMutation.isPending || completeDayMutation.isPending}>{copy.starter.remove}</Button>
                  </div>
                </details>
              </div>
              {managementError}
            </CardContent>
          </Card>
        </motion.div>
      </div>);

  }

  return (
    <div data-testid="starter-path-page" className="min-h-dvh p-4">
            <div className="max-w-3xl mx-auto py-8">
        {/* Header */}
        <div className="mb-6">
          <Link to={createPageUrl('Home')}>
            <Button variant="ghost" className="mb-4">
              <ArrowLeft className="w-4 h-4 mr-2" strokeWidth={2} />
              {t('starter_path.back_to_home')}
            </Button>
          </Link>
          <div className="flex min-w-0 flex-col items-start justify-between gap-4 sm:flex-row">
            <div className="min-w-0 flex-1">
              <div className="botanical-title-row"><h1 className="min-w-0 break-words text-2xl sm:text-3xl font-semibold mb-2" style={{ color: 'rgb(var(--text))' }}>
                {t('starter_path.day_of_7', { day: currentDay })}: {t(`starter_path.day_structure.${currentDay}.title`, { defaultValue: dayStructure.title })}
              </h1><BotanicalAccent variant="route" className="botanical-title-art" /></div>
              <p style={{ color: 'rgb(var(--theme-muted))' }}>{t(`starter_path.day_structure.${currentDay}.description`, { defaultValue: dayStructure.description })}</p>
            </div>
            <div className="shrink-0 text-start sm:text-end">
              <p className="text-sm font-medium" style={{ color: 'rgb(var(--calm))' }}>
                {t('starter_path.day_of_7', { day: currentDay })}
              </p>
              <div className="flex gap-1.5 mt-2" role="progressbar" aria-valuemin={0} aria-valuemax={7}
                aria-valuenow={completedDays} aria-label={t('starter_path.premium.progress_label', { completed: completedDays })}>
                {[1, 2, 3, 4, 5, 6, 7].map(d => (
                  <span key={d} className={`size-2.5 rounded-full ${d <= completedDays ? 'bg-primary' :
                    d === currentDay ? 'border-2 border-primary bg-card' : 'bg-border'}`} />
                ))}
              </div>
            </div>
          </div>
          {managementError}
          <div className="mt-4 flex flex-wrap gap-2">
            {skipped && personalizationAllowed && !editing && <Button variant="outline" onClick={() => setSetupFor(activity)}>{t('personalization.title_step1')}</Button>}
            <Button type="button" variant="outline" onClick={handleRestartPath} disabled={managePathMutation.isPending || completeDayMutation.isPending} className="min-h-11 rounded-xl border-border bg-[hsl(var(--card)/0.97)] text-primary">
              <RotateCcw className="me-2 h-4 w-4" />
              {copy.starter.restart}
            </Button>
            <Button type="button" variant="outline" onClick={handleRemovePath} disabled={managePathMutation.isPending || completeDayMutation.isPending} className="min-h-11 rounded-xl border-red-200 bg-[hsl(var(--card)/0.97)] text-red-700 hover:bg-red-50" mobileLabelKey="delete">
              <Trash2 className="me-2 h-4 w-4" />
              {copy.starter.remove}
            </Button>
          </div>
        </div>

        {history}
        <AnimatePresence mode="wait">
          {/* Introduction Step */}
          {!editing &&
          <motion.div
            key="intro"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}>
            
              <Card className="border-0 shadow-soft mb-6" style={{
              borderRadius: 'var(--r-xl)',
              backgroundColor: 'rgb(var(--surface))'
            }}>
                <CardContent className="p-8">
                  <div className="flex items-start gap-4 mb-6">
                    <div className="w-12 h-12 flex items-center justify-center flex-shrink-0" style={{
                    borderRadius: 'var(--r-md)',
                    backgroundColor: 'rgb(var(--calm) / 0.15)'
                  }}>
                      <Sparkles className="w-6 h-6 icon-default" style={{ color: 'rgb(var(--calm))' }} strokeWidth={2} />
                    </div>
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold mb-3" style={{ color: 'rgb(var(--text))' }}>
                        {t('starter_path.todays_focus')}
                      </h3>
                      <p className="mb-4 leading-relaxed" style={{ color: 'rgb(var(--text))' }}>
                        {generatedContent?.introduction}
                      </p>
                      {generatedContent?.guidance &&
                    <p className="text-sm leading-relaxed" style={{ color: 'rgb(var(--theme-muted))' }}>
                          {generatedContent.guidance}
                        </p>
                    }
                    </div>
                  </div>

                  <CoraWeek index={coraDay(starterPath, today)} />
                  <Button
                  onClick={() => setDraft({ activity, text: draft?.activity === activity ? draft.text : '', open: true })}
                  data-testid="starter-path-begin"
                  className="w-full transition-calm text-primary-foreground px-7 py-6"
                  style={{
                    borderRadius: '9999px',
                    backgroundColor: 'hsl(var(--primary))',
                    boxShadow: '0 3px 10px rgba(38, 166, 154, 0.2), 0 1px 3px rgba(0,0,0,0.08)'
                  }}>
                  
                    {t('starter_path.begin_exercise')}
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          }

          {/* Exercise Step */}
          {editing &&
          <motion.div
            key="exercise"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}>
            
              <Card className="border-0 shadow-soft mb-6" style={{
              borderRadius: 'var(--r-xl)',
              backgroundColor: 'rgb(var(--surface))'
            }}>
                <CardContent className="p-8">
                  <h3 className="text-lg font-semibold mb-4" style={{ color: 'rgb(var(--text))' }}>
                    {generatedContent?.main_prompt}
                  </h3>

                  {generatedContent?.example &&
                    <div data-testid="starter-path-example" className="mb-4 rounded-2xl border border-border bg-secondary/70 p-4 shadow-sm">
                      <p className="text-sm leading-6 text-primary">
                        {generatedContent.example}
                      </p>
                    </div>
                  }

                  <Textarea
                  disabled={completeDayMutation.isPending}
                  value={userResponse}
                  onChange={(e) => setDraft({ activity, text: e.target.value, open: true })}
                  placeholder={t('starter_path.reflect_placeholder')}
                  rows={6}
                  className="mb-4"
                  style={{
                    borderRadius: 'var(--r-md)',
                    borderColor: 'rgb(var(--theme-border))'
                  }} />
                

                  {completeDayMutation.isError && <p role="alert" className="mb-3 text-sm text-destructive">{copy.starter.actionError}</p>}
                  <div className="flex gap-3">
                    <Button
                    variant="outline"
                    disabled={completeDayMutation.isPending}
                    onClick={() => setDraft({ ...draft, open: false })}
                    className="flex-1"
                    style={{ borderRadius: 'var(--r-md)' }}>
                    
                      {t('starter_path.back_button')}
                    </Button>
                    <Button
                    onClick={() => completeDayMutation.mutate()}
                    disabled={!userResponse.trim() || completeDayMutation.isPending || managePathMutation.isPending}
                    className="flex-1 transition-calm text-primary-foreground px-6 py-5"
                    style={{
                      borderRadius: '9999px',
                      backgroundColor: 'hsl(var(--primary))',
                      boxShadow: '0 2px 8px rgba(38, 166, 154, 0.2), 0 1px 3px rgba(0,0,0,0.06)',
                      opacity: !userResponse.trim() ? 0.5 : 1
                    }}>
                    
                      {completeDayMutation.isPending ? t('starter_path.completing') : t('starter_path.complete_day', { day: currentDay })}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          }
        </AnimatePresence>
      </div>
    </div>);

}
