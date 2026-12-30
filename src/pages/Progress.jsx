import { readMoodWindow } from '@/lib/memberActivity';
import { useLocalDay } from '@/lib/LocalDayProvider';
import VerifiedHistory from '@/components/progress/VerifiedHistory';
import { useActivityProgress } from '@/components/progress/useActivityProgress';
import { BREATHING_EXERCISES } from '@/components/exercises/breathingExercisesData';
import { LOCAL_EXERCISES } from '@/components/exercises/exercisesData';
import { localizeExercise } from '@/components/exercises/exerciseLocalization';
import BotanicalAccent from '@/components/brand/BotanicalAccent';
import React, { useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { TrendingUp, Calendar, Activity, Trophy, AlertCircle, Loader2, LayoutDashboard, Target, Dumbbell, HeartPulse } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import EnhancedMoodChart from '../components/progress/EnhancedMoodChart';
import InsightsPanel from '../components/progress/InsightsPanel';
import ExerciseTracker from '../components/progress/ExerciseTracker';
import CorrelationInsights from '../components/progress/CorrelationInsights';
import GoalsProgressTracker from '../components/progress/GoalsProgressTracker';
import HealthDashboard from '../components/health/HealthDashboard';
import EnhancedProgressDashboard from '../components/progress/EnhancedProgressDashboard';
import ProgressDataPanel from '../components/progress/ProgressDataPanel';
import GamificationHub from '../components/gamification/GamificationHub';
import PullToRefresh from '../components/utils/PullToRefresh';

const queryKeys = ['memberActivity', 'moodEntries', 'thoughtJournals', 'goals', 'exercises', 'healthMetrics', 'userStreaks', 'userPoints', 'userBadges'];

export default function Progress() {
  const { t, i18n } = useTranslation();
  const { user, isAuthenticated } = useAuth();
  const userId = isAuthenticated ? user?.id : null;
  const [timeRange, setTimeRange] = useState('7');
  const [activeTab, setActiveTab] = useState('overview');

  const activity = useActivityProgress();
  const { goals } = activity;
  // Detail views and the opt-in export keep their recent records separate
  // from the all-time metadata used to compute points and activity counts.
  const owner = { created_by_id: userId };
  const enabled = Boolean(userId);
  const today = useLocalDay();
  const moodsQuery = useQuery({
    queryKey: ['moodEntries', 'progress', userId], enabled,
    queryFn: () => base44.entities.MoodEntry.filter(owner, '-date', 30),
  });
  const journalsQuery = useQuery({
    queryKey: ['thoughtJournals', 'progress', userId], enabled,
    queryFn: () => base44.entities.ThoughtJournal.filter(owner, '-created_date', 30),
  });
  const exercisesQuery = useQuery({
    queryKey: ['exercises', 'progress', userId], enabled,
    queryFn: () => base44.entities.Exercise.list(),
  });
  const recentMoods = Array.isArray(moodsQuery.data) ? moodsQuery.data : [];
  // Keep the 30-record export unchanged. If that list could be truncated, fetch
  // only the chart fields for every check-in inside the actual 30-day window.
  const needsWindow = recentMoods.length >= 30;
  const windowQuery = useQuery({
    queryKey: ['moodEntries', 'trend', userId, today], enabled: enabled && needsWindow,
    queryFn: ({ signal }) => readMoodWindow(base44.entities.MoodEntry, userId, today, signal),
  });
  const moodEntries = needsWindow ? (windowQuery.data || []) : recentMoods;
  const journalEntries = Array.isArray(journalsQuery.data) ? journalsQuery.data : [];
  const exercises = useMemo(() => {
    const catalog = Array.isArray(exercisesQuery.data) ? exercisesQuery.data : [];
    const byId = new Map([...LOCAL_EXERCISES, ...catalog].map(item => [item.id, item]));
    for (const item of BREATHING_EXERCISES) {
      byId.set(`breathing-${item.id}`, { title: t(item.nameKey), category: 'breathing' });
    }
    return activity.exercises.map(record => {
      const item = byId.get(record.id);
      const label = item && !record.id.startsWith('breathing-') ? localizeExercise(item, i18n.language) : item;
      return { title: label?.title || t('progress_ui.categories.other'), category: label?.category || 'other', ...record };
    });
  }, [activity.exercises, exercisesQuery.data, t, i18n.language]);
  const isLoading = (needsWindow && windowQuery.isLoading) || moodsQuery.isLoading || journalsQuery.isLoading || activity.isLoading || exercisesQuery.isLoading;
  const isError = (needsWindow && windowQuery.isError) || moodsQuery.isError || journalsQuery.isError || activity.isError || exercisesQuery.isError;

  const filteredMoodEntries = useMemo(() => {
    const cutoff = new Date(today + 'T12:00:00');
    cutoff.setHours(0, 0, 0, 0);
    cutoff.setDate(cutoff.getDate() - Number(timeRange) + 1);
    return moodEntries.filter((entry) => {
      if (!entry?.date) return false;
      const date = new Date(`${entry.date}T12:00:00`);
      return !Number.isNaN(date.getTime()) && date >= cutoff && entry.date <= today;
    });
  }, [moodEntries, timeRange, today]);

  const retryAll = () => Promise.all([needsWindow && windowQuery.refetch(), moodsQuery.refetch(), journalsQuery.refetch(), activity.refetch(), exercisesQuery.refetch()]);
  const tabClass = 'min-h-11 min-w-0 whitespace-normal rounded-xl px-2 py-2 text-xs sm:text-sm leading-tight text-muted-foreground data-[state=active]:bg-card data-[state=active]:text-primary data-[state=active]:shadow-sm';

  return (
    <PullToRefresh queryKeys={queryKeys}>
      <main className="mx-auto min-h-[100dvh] w-full max-w-7xl p-3 pb-28 sm:p-5 sm:pb-28 lg:p-8 lg:pb-24" data-testid="progress-page">
        <header className="mb-5 mt-2 sm:mb-7">
          <div className="flex items-start gap-3">
            <Button variant="ghost" size="icon" onClick={() => window.history.back()} className="min-h-11 min-w-11 shrink-0 rounded-full" aria-label={t('common.go_back_aria')}>
              <svg className="rtl:scale-x-[-1]" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6" /></svg>
            </Button>
            <div className="min-w-0"><div className="botanical-title-row"><h1 className="text-2xl sm:text-3xl lg:text-4xl font-semibold break-words text-foreground">{t('progress.page_title')}</h1><BotanicalAccent variant="leaves" className="botanical-title-art" /></div><p className="mt-1 rounded-lg bg-card px-2 py-1 text-sm sm:text-base text-foreground break-words">{t('progress.page_subtitle_full')}</p></div>
          </div>
        </header>

        {isLoading ? <div className="flex min-h-[320px] items-center justify-center gap-2 text-muted-foreground" aria-live="polite"><Loader2 className="h-5 w-5 animate-spin" />{t('progress_ui.common.loading')}</div> :
        isError ? <div className="rounded-2xl border border-destructive/30 bg-card p-6 text-center shadow-sm"><AlertCircle className="mx-auto mb-3 h-9 w-9 text-destructive" /><p className="mb-4 text-foreground">{t('progress_ui.common.load_error')}</p><Button variant="outline" onClick={retryAll}>{t('progress_ui.common.retry')}</Button></div> :
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="garden-progress-tabs mb-5 grid h-auto w-full grid-cols-2 gap-1 rounded-2xl bg-secondary/70 p-1 min-[480px]:grid-cols-3 sm:grid-cols-6" aria-label={t('progress.page_title')}>
            <TabsTrigger value="overview" className={tabClass}><LayoutDashboard className="h-4 w-4 shrink-0" />{t('progress.tabs.overview')}</TabsTrigger>
            <TabsTrigger value="achievements" className={tabClass}><Trophy className="h-4 w-4 shrink-0" />{t('progress.tabs.achievements')}</TabsTrigger>
            <TabsTrigger value="mood" className={tabClass}><TrendingUp className="h-4 w-4 shrink-0" />{t('progress.tabs.mood')}</TabsTrigger>
            <TabsTrigger value="goals" className={tabClass}><Target className="h-4 w-4 shrink-0" />{t('progress.tabs.goals')}</TabsTrigger>
            <TabsTrigger value="exercises" className={tabClass}><Dumbbell className="h-4 w-4 shrink-0" />{t('progress.tabs.exercises')}</TabsTrigger>
            <TabsTrigger value="health" className={tabClass}><HeartPulse className="h-4 w-4 shrink-0" />{t('progress.tabs.health')}</TabsTrigger>
          </TabsList>

          <TabsContent value="overview"><VerifiedHistory key={userId} userId={userId} /><EnhancedProgressDashboard activity={activity} moodEntries={moodEntries} goals={goals} exercises={exercises} /></TabsContent>
          <TabsContent value="achievements"><GamificationHub activity={activity} /></TabsContent>
          <TabsContent value="mood"><Card className="border border-border/80 bg-card shadow-[var(--shadow-md)] overflow-hidden"><CardHeader className="p-4 sm:p-6"><div className="flex flex-col md:flex-row md:items-center justify-between gap-4"><CardTitle className="flex items-center gap-2 text-foreground"><TrendingUp className="h-5 w-5 text-primary" />{t('mood_tracker.mood_trends')}</CardTitle><Tabs value={timeRange} onValueChange={setTimeRange}><TabsList className="grid h-auto grid-cols-3"><TabsTrigger value="7" className="min-h-11 text-xs sm:text-sm">{t('mood_tracker.time_range.7_days')}</TabsTrigger><TabsTrigger value="14" className="min-h-11 text-xs sm:text-sm">{t('mood_tracker.time_range.14_days')}</TabsTrigger><TabsTrigger value="30" className="min-h-11 text-xs sm:text-sm">{t('mood_tracker.time_range.30_days')}</TabsTrigger></TabsList></Tabs></div></CardHeader><CardContent className="p-4 sm:p-6">{filteredMoodEntries.length === 0 ? <div className="flex min-h-64 items-center justify-center"><div className="text-center"><Calendar className="mx-auto mb-3 h-12 w-12 text-primary/30" /><p className="text-muted-foreground">{t('mood_tracker.no_data')}</p><p className="mt-1 text-sm text-muted-foreground/80">{t('mood_tracker.no_data_subtitle')}</p></div></div> : <EnhancedMoodChart data={filteredMoodEntries} />}</CardContent></Card></TabsContent>
          <TabsContent value="goals"><GoalsProgressTracker goals={goals} /></TabsContent>
          <TabsContent value="exercises"><ExerciseTracker exercises={exercises} /></TabsContent>
          <TabsContent value="health"><Card className="border border-border/80 bg-card shadow-[var(--shadow-md)] overflow-hidden"><CardHeader className="p-4 sm:p-6"><CardTitle className="flex items-center gap-2 text-foreground"><Activity className="h-5 w-5 text-primary" />{t('progress.health_wellness')}</CardTitle></CardHeader><CardContent className="p-4 sm:p-6"><HealthDashboard /></CardContent></Card></TabsContent>
        </Tabs>}

        {!isLoading && !isError && userId && <ProgressDataPanel totals={activity.totals} points={activity.userPoints.total_points} key={userId} userId={userId} moodEntries={recentMoods} journalEntries={journalEntries} goals={goals} exercises={exercises} />}

        {!isLoading && !isError && <section className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2" aria-label={t('progress_ui.insights.title')}><InsightsPanel consecutiveCheckInDays={activity.streaks.find(item => item.streak_type === 'mood_check').current_streak} moodEntries={filteredMoodEntries} journalEntries={journalEntries} /><CorrelationInsights moodEntries={moodEntries} journalEntries={journalEntries} exercises={exercises} /></section>}
      </main>
    </PullToRefresh>
  );
}
