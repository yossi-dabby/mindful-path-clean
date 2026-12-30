import { ux } from '@/lib/uxCopy';
import { practiceCompleted } from '@/components/practice/PracticeReminder';
import { catalogEvidence } from '@/lib/catalogEvidence';
import { useMemberOptions } from '@/hooks/useMemberOptions';
import { emitInvalidation } from '@/components/utils/crossTabSync';
import { useToast } from '@/components/ui/use-toast';
import { saveBreathingSession } from '@/lib/exerciseProgress';
import LibraryPageHeader from '@/components/ui/LibraryPageHeader';
import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { practiceExerciseId } from '@/components/forms/practiceReviewPack';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Wind, Anchor, Brain, TrendingUp, Sparkles, Heart, Search, Star, Moon, Users, Zap, ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { createPageUrl } from '../utils';
import ExerciseDetail from '../components/exercises/ExerciseDetail';
import ExerciseLibrary from '../components/exercises/ExerciseLibrary';
import AiExerciseRecommendations from '../components/exercises/AiExerciseRecommendations';
import AiExerciseCoaching from '../components/exercises/AiExerciseCoaching';
import QuickStartPanel from '../components/exercises/QuickStartPanel';
import InteractiveBreathingTool from '../components/exercises/InteractiveBreathingTool';
import PullToRefresh from '../components/utils/PullToRefresh';
import { mergeExercises, validateExercisesTaxonomy } from '../components/exercises/exercisesData';
import { localizeExerciseCollection, matchesExerciseSearch } from '../components/exercises/exerciseLocalization';
import { getExercisePlanner } from '../components/exercises/exercisePlanner';
import { getCurrentAppLocale } from '../components/i18n/appLocale';
import { useAuth } from '@/lib/AuthContext';
import { useCrossTabInvalidation } from '@/components/utils/useCrossTabInvalidation';
import { loadExerciseLibrary, saveLibraryCompletion, saveLibraryFavorite } from '@/lib/exerciseLibrary';

const categoryIcons = {
  breathing: Wind,
  grounding: Anchor,
  cognitive_restructuring: Brain,
  behavioral_activation: TrendingUp,
  mindfulness: Sparkles,
  exposure: Heart,
  sleep: Moon,
  relationships: Users,
  stress_management: Zap
};

const categoryColors = {
  breathing: 'bg-secondary/70 text-primary border border-border',
  grounding: 'bg-emerald-100 text-emerald-700 border border-emerald-200',
  cognitive_restructuring: 'bg-cyan-100 text-cyan-700 border border-cyan-200',
  behavioral_activation: 'bg-amber-100 text-amber-700 border border-amber-200',
  mindfulness: 'bg-sky-100 text-sky-700 border border-sky-200',
  exposure: 'bg-rose-100 text-rose-700 border border-rose-200',
  sleep: 'bg-indigo-100 text-indigo-700 border border-indigo-200',
  relationships: 'bg-secondary/70 text-primary border border-border',
  stress_management: 'bg-orange-100 text-orange-700 border border-orange-200'
};

export default function Exercises() {
  const { ai, personal } = useMemberOptions();
  const { t, i18n } = useTranslation();
  const appLocale = getCurrentAppLocale(i18n);
  const navigate = useNavigate();
  const location = useLocation();
  const initialPracticeId = useRef(location.state?.videoExperiment === true
    ? 'local-behavioral-experiment' : practiceExerciseId(location.state?.practiceTopic));
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedExercise, setSelectedExercise] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [showCoaching, setShowCoaching] = useState(false);
  const [showBreathingTool, setShowBreathingTool] = useState(false);
  const queryClient = useQueryClient();
  const tabsListRef = useRef(null);
  const categoryScrollerRef = useRef(null);

  const { toast } = useToast();
  const { user, isAuthenticated } = useAuth();
  const enabled = Boolean(isAuthenticated && user?.id);
  useCrossTabInvalidation(enabled);
  const library = useQuery({
    // Other pages cache raw API rows at ['exercises']. They must never
    // overwrite a member's merged library or consume its private state.
    queryKey: ['exercises', 'library', user?.id],
    enabled,
    queryFn: ({ signal, queryKey }) => loadExerciseLibrary(
      base44.entities, user.id, mergeExercises, signal, queryClient.getQueryData(queryKey)
    ),
    retry: 1,
    staleTime: query => query.state.data?.partial || query.state.data?.stale ? 0 : 30_000,
  });

  useEffect(() => {
    const tabsList = tabsListRef.current;
    if (!tabsList) return undefined;

    let frameId;
    const keepActiveCategoryVisible = () => {
      cancelAnimationFrame(frameId);
      frameId = requestAnimationFrame(() => {
        const activeTab = tabsList.querySelector('[data-state="active"]');
        const scroller = categoryScrollerRef.current;
        if (!activeTab || !scroller) return;

        const centeredOffset = activeTab.offsetLeft - ((scroller.clientWidth - activeTab.offsetWidth) / 2);
        scroller.scrollTo({ left: Math.max(0, centeredOffset), behavior: 'auto' });
      });
    };

    keepActiveCategoryVisible();
    const resizeTarget = categoryScrollerRef.current;
    const resizeObserver = typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(keepActiveCategoryVisible)
      : null;
    if (resizeTarget) resizeObserver?.observe(resizeTarget);
    window.addEventListener('resize', keepActiveCategoryVisible);

    return () => {
      cancelAnimationFrame(frameId);
      resizeObserver?.disconnect();
      window.removeEventListener('resize', keepActiveCategoryVisible);
    };
  }, [selectedCategory, appLocale, library.isPending, library.isError]);

  const exercises = useMemo(() => {
    const collator = new Intl.Collator(appLocale, { numeric: true, sensitivity: 'base' });
    const title = row => getExercisePlanner(row, appLocale)?.title || row.title || '';
    return localizeExerciseCollection(library.data?.rows, appLocale).sort((a, b) =>
      collator.compare(title(a), title(b)) || String(a.libraryId).localeCompare(String(b.libraryId), 'en'));
  }, [library.data, appLocale]);

  useEffect(() => {
    if (!library.data) return;
    const resolve = id => exercises.find(item => item.aliasIds.includes(id));
    const target = initialPracticeId.current && resolve(initialPracticeId.current);
    initialPracticeId.current = null;
    setSelectedExercise(current => target || (current && resolve(current.libraryId || current.id)) || null);
  }, [exercises, library.data]);

  useEffect(() => {
    if (import.meta.env.DEV && exercises.length) validateExercisesTaxonomy(exercises);
  }, [exercises]);

  const refreshLibrary = () => {
    emitInvalidation([['exercises']]);
    return queryClient.invalidateQueries({ queryKey: ['exercises'] });
  };

  const completeMutation = useMutation({
    mutationFn: ({ exercise, duration }) =>
      saveLibraryCompletion(base44.entities.UserExerciseProgress, user.id, exercise.id, duration),
    onSuccess: () => practiceCompleted(user.id),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['memberActivity'] });
      emitInvalidation([['memberActivity']]);
      return refreshLibrary();
    }
  });

  const toggleFavoriteMutation = useMutation({
    mutationFn: exercise => saveLibraryFavorite(base44.entities.UserExerciseProgress, user.id, exercise),
    onError: () => toast({ variant: 'destructive', title: t('progress_ui.activity.save_error') }),
    onSettled: refreshLibrary,
  });

  const filteredExercises = exercises.filter(exercise => {
    const matchesCategory = selectedCategory === 'all' || exercise.categories.includes(selectedCategory);
    return matchesCategory && (!showFavoritesOnly || exercise.favorite)
      && matchesExerciseSearch(exercise, searchQuery, getExercisePlanner(exercise, appLocale)?.title);
  });

  const categories = [
  { value: 'all', label: t('exercises.categories.all') },
  { value: 'grounding', label: t('exercises.categories.grounding') },
  { value: 'cognitive_restructuring', label: t('exercises.categories.cognitive') },
  { value: 'behavioral_activation', label: t('exercises.categories.behavioral') },
  { value: 'mindfulness', label: t('exercises.categories.mindfulness') },
  { value: 'exposure', label: t('exercises.categories.exposure') },
  { value: 'sleep', label: t('exercises.categories.sleep') },
  { value: 'relationships', label: t('exercises.categories.relationships') },
  { value: 'stress_management', label: t('exercises.categories.stress') }];

  const resetFilters = useCallback(() => {
    setShowFavoritesOnly(false);
    setSearchQuery('');
    setSelectedCategory('all');
  }, []);

  const saveSession = useMutation({
    mutationFn: session => saveBreathingSession(base44.entities.UserExerciseProgress, session),
    onSuccess: () => {
      practiceCompleted(user.id);
      queryClient.invalidateQueries({ queryKey: ['memberActivity'] });
      emitInvalidation([['memberActivity']]);
    },
    onError: () => toast({ variant: 'destructive', title: t('progress_ui.activity.save_error') })
  });

  const closeBreathingTool = useCallback(() => {
    setShowBreathingTool(false);
  }, []);


  if (library.isError && !library.data) {
    return (
      <div className="p-6 text-center space-y-3" role="alert">
        <p>{t('progress_ui.common.load_error')}</p>
        <Button onClick={() => library.refetch()}>{t('common.retry')}</Button>
      </div>
    );
  }

  if (!enabled || library.isPending) {
    return (
      <div className="min-h-dvh flex items-center justify-center p-4">
        <div className="w-full max-w-2xl text-center space-y-2">
          <p className="text-sm font-medium text-muted-foreground">{t('exercises.loading')}</p>
        </div>
      </div>);

  }

  return (
    <PullToRefresh queryKeys={['exercises']}>
      <div className="min-h-dvh w-full bg-transparent">
        <div className="mx-auto pb-32 p-4 md:p-8 md:pb-24 max-w-6xl w-full">
      <LibraryPageHeader title={t('exercises.page_title')} subtitle={ux(i18n.language, 'exercise')} onBack={() => navigate('/')} backLabel={t('exercises.go_back_aria')}>
        <Button aria-haspopup="dialog" onClick={event => {
          event.currentTarget.focus({ preventScroll: true });
          setShowBreathingTool(true);
        }} className="h-auto min-h-11 whitespace-normal"><Wind className="h-4 w-4" />{t('progress_ui.activity.breathing')}</Button>
        {ai && <Button variant="outline" onClick={() => setShowCoaching(true)} className="h-auto whitespace-normal"><Sparkles className="h-4 w-4" />{t('exercises.ai_plan')}</Button>}
        <Button variant={showFavoritesOnly ? 'secondary' : 'outline'} aria-pressed={showFavoritesOnly} onClick={() => setShowFavoritesOnly(!showFavoritesOnly)} className="h-auto whitespace-normal"><Star className="h-4 w-4" />{t('exercises.favorites')}{showFavoritesOnly && ` (${exercises.filter((e) => e.favorite).length})`}</Button>
      </LibraryPageHeader>

        {(library.data?.partial || library.data?.stale || library.isError) && (
        <div role="status" className="mb-4 flex flex-wrap items-center gap-3 rounded-xl bg-card p-3">
          <span>{t(library.isError || library.data?.stale ? 'progress_ui.common.load_error' : 'exercises.partial_catalog')}</span>
          <Button variant="outline" disabled={library.isFetching} onClick={() => library.refetch()}>{t('common.retry')}</Button>
        </div>
      )}
      {/* Search Bar */}
      <div className="mb-5">
        <div className="relative">
          <Search className="text-primary lucide lucide-search absolute left-3 rtl:left-auto rtl:right-3 top-1/2 -translate-y-1/2 w-5 h-5" />
          <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label={t('exercises.search_placeholder')}
                placeholder={t('exercises.search_placeholder')} className="bg-secondary/70 text-foreground px-8 py-1 font-normal tracking-[0.001em] leading-6 rounded-[var(--radius-control)] flex h-9 w-full border border-input/90 shadow-[var(--shadow-sm)] transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 rtl:pl-3 rtl:pr-10"

                style={{ borderRadius: '28px' }} />

        </div>
      </div>

      {/* Category Filter */}
      <div className="relative mb-7">
        <div
              ref={categoryScrollerRef}
              dir="ltr"
              id="exercises_category_switcher"
              className="overflow-x-auto px-6 lg:px-0"
              style={{ overscrollBehaviorX: 'contain', scrollbarWidth: 'thin' }}>

        <Tabs activationMode="manual" value={selectedCategory} onValueChange={setSelectedCategory}>
          <TabsList ref={tabsListRef} className="inline-flex w-max min-w-full">
            {categories.map((cat) =>
                <TabsTrigger
                  key={cat.value}
                  value={cat.value} className="text-primary px-3 py-1 text-sm font-medium tracking-[0.003em] rounded-[calc(var(--radius-control)-2px)] inline-flex items-center justify-center min-h-[44px] md:min-h-0 ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-1 disabled:pointer-events-none disabled:opacity-45 hover:bg-secondary/65 hover:text-foreground data-[state=active]:border data-[state=active]:border-primary/12 data-[state=active]:bg-[hsl(var(--card)/0.96)] data-[state=active]:text-primary data-[state=active]:shadow-[var(--shadow-sm)] whitespace-nowrap">


                {cat.label}
              </TabsTrigger>
                )}
          </TabsList>
        </Tabs>
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-1 left-0 z-10 flex w-7 items-center justify-start bg-gradient-to-r from-teal-100 via-teal-100/90 to-transparent lg:hidden">
          <ChevronLeft className="h-4 w-4 text-primary" />
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-1 right-0 z-10 flex w-7 items-center justify-end bg-gradient-to-l from-teal-100 via-teal-100/90 to-transparent lg:hidden">
          <ChevronRight className="h-4 w-4 text-primary" />
        </div>
      </div>

      {/* Quick Start Panel */}
      {!showFavoritesOnly && !searchQuery && selectedCategory === 'all' &&
          <QuickStartPanel
            exercises={exercises}
            onSelectExercise={setSelectedExercise} />

          }

      {/* AI Recommendations */}
      {ai && personal && !showFavoritesOnly && !searchQuery && selectedCategory === 'all' &&
          <div className="mb-6">
          <AiExerciseRecommendations
              exercises={exercises}
              onSelectExercise={setSelectedExercise} />

        </div>
          }

      <h2 className="mb-4 text-lg font-semibold text-foreground" data-testid="exercise-grid-count" {...catalogEvidence(library.isError || library.data?.stale ? 'stale' : library.data?.partial ? 'local' : 'merged', appLocale,
          exercises.map(row => [row.libraryId || row.id, getExercisePlanner(row, appLocale)?.title || row.title]))}>
        {t('exercises.page_title')} <bdi>({filteredExercises.length}/{exercises.length})</bdi>
      </h2>
      {/* Exercises Grid */}
      {filteredExercises.length === 0 ?
          <Card className="surface-secondary rounded-[var(--radius-card)] border-border/70 shadow-[var(--shadow-md)]">
          <CardContent className="p-12 text-center">
            <div className="bg-primary text-primary-foreground mb-4 mx-auto rounded-full w-20 h-20 flex items-center justify-center shadow-[var(--shadow-sm)]">
              <Sparkles className="w-10 h-10" />
            </div>
            <h2 className="text-foreground mb-2 text-2xl font-semibold">
              {showFavoritesOnly ? t('exercises.empty_state.favorites_title') : t('exercises.empty_state.no_results_title')}
            </h2>
            <p className="text-primary text-lg font-medium">
              {showFavoritesOnly ?
                t('exercises.empty_state.favorites_message') :
                searchQuery ?
                t('exercises.empty_state.search_message') :
                t('exercises.empty_state.no_exercises_message')}
            </p>
            <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-2.5">
              {(showFavoritesOnly || searchQuery || selectedCategory !== 'all') && (
                <Button variant="outline" onClick={resetFilters} className="w-full sm:w-auto">
                  {t('exercises.categories.all')}
                </Button>
              )}
              <Link to={createPageUrl('Videos')} className="w-full sm:w-auto">
                <Button variant="outline" className="w-full sm:w-auto">
                  {t('quick_actions.video_library.title')}
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card> :

          <ExerciseLibrary
            exercises={filteredExercises}
            categoryIcons={categoryIcons}
            categoryColors={categoryColors}
            onSelectExercise={setSelectedExercise}
            onToggleFavorite={(exercise) => { if (!toggleFavoriteMutation.isPending) toggleFavoriteMutation.mutate(exercise); }} />

          }

        {/* Exercise Detail Modal */}
        {selectedExercise &&
          <ExerciseDetail
            key={selectedExercise.libraryId || selectedExercise.id}
            exercise={selectedExercise}
            onClose={() => setSelectedExercise(null)}
            onComplete={(duration) => completeMutation.mutateAsync({ exercise: selectedExercise, duration })}
            favoritePending={toggleFavoriteMutation.isPending}
            favoriteError={toggleFavoriteMutation.isError}
            onToggleFavorite={(exercise) => { if (!toggleFavoriteMutation.isPending) toggleFavoriteMutation.mutate(exercise); }} />

          }

        {/* AI Exercise Coaching */}
        {ai && showCoaching &&
          <AiExerciseCoaching
            exercises={exercises}
            onClose={() => setShowCoaching(false)}
            onSelectExercise={(exercise) => setSelectedExercise(exercise)} />

          }

        {/* Interactive Breathing Tool */}
        {showBreathingTool &&
          <InteractiveBreathingTool
            onClose={closeBreathingTool}
            onSessionComplete={saveSession.mutate}
            onComplete={closeBreathingTool} />

          }
        </div>
      </div>
    </PullToRefresh>);

}
