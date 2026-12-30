import { ux } from '@/lib/uxCopy';
import { Link } from 'react-router-dom';
import { compareMoodDays } from '@/lib/compareMoodDays';
import { practiceTime, practiceLabels } from '@/components/i18n/practiceLabels';
import { serverInstant } from '@/lib/serverTime';
import { localCalendarDate } from '@/lib/localCalendarDate';
import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, TrendingDown, Target, Gamepad2, NotebookPen, BookOpen, Dumbbell, Award, Sparkles, Flame, Zap } from 'lucide-react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { format, subDays, startOfDay } from 'date-fns';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';

const COLORS = ['#26A69A', '#9F7AEA', '#F6AD55', '#4299E1', '#ED8936', '#38B2AC'];
const MOOD_VALUES = { very_low: 1, low: 2, okay: 3, good: 4, excellent: 5 };

export default function EnhancedProgressDashboard({ activity, moodEntries = [], exercises = [], goals = [] }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage || i18n.language || 'en';
  const dateFormatter = useMemo(() => new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric' }), [locale]);

  const { userPoints, streaks, badges, totals } = activity;
  const overallStreak = streaks.find(item => item.streak_type === 'overall');
  const earnedBadges = badges.filter(badge => badge.earned);

  // Calculate mood trends (last 30 days)
  const moodTrendData = useMemo(() => {
    const last30Days = Array.from({ length: 30 }, (_, i) => {
      const date = startOfDay(subDays(new Date(), 29 - i));
      const dateStr = format(date, 'yyyy-MM-dd');
      const dayMoods = moodEntries.filter((m) => m?.date === dateStr && Number.isFinite(MOOD_VALUES[m.mood]));

      return {
        date: dateFormatter.format(date),
        mood: dayMoods.length > 0 ?
        dayMoods.reduce((sum, m) => sum + MOOD_VALUES[m.mood], 0) / dayMoods.length :
        null
      };
    });
    return last30Days.filter((d) => d.mood !== null);
  }, [moodEntries, dateFormatter]);

  // Calculate exercise completion frequency
  const exerciseFrequencyData = useMemo(() => {
    const categoryStats = exercises.reduce((acc, ex) => {
      const category = ex.category || 'other';
      if (!acc[category]) {
        acc[category] = { name: t(`progress_ui.categories.${category}`, { defaultValue: category.replace(/_/g, ' ') }), count: 0, totalTime: 0 };
      }
      acc[category].count += ex.completed_count || 0;
      acc[category].totalTime += ex.total_time_practiced || 0;
      return acc;
    }, {});
    return Object.values(categoryStats);
  }, [exercises, t]);

  // Calculate journal consistency (last 30 days)
  const journalConsistencyData = useMemo(() => {
    const counts = new Map();
    for (const entry of activity.journals) {
      const day = localCalendarDate(serverInstant(entry.created_date));
      if (day) counts.set(day, (counts.get(day) || 0) + 1);
    }
    return Array.from({ length: 30 }, (_, i) => {
      const date = startOfDay(subDays(new Date(), 29 - i));
      return {
        date: dateFormatter.format(date),
        entries: counts.get(localCalendarDate(date)) || 0,
      };
    });
  }, [activity.journals, dateFormatter]);

  // Goal progress distribution
  const goalProgressData = useMemo(() => {
    return goals.map((g) => ({
      name: String(g.title || '').slice(0, 20) + (g.title?.length > 20 ? '...' : ''),
      progress: g.progress || 0
    })).slice(0, 5);
  }, [goals]);

  // Calculate key metrics
  const metrics = useMemo(() => {
    const avgMood = moodTrendData.length > 0 ?
    (moodTrendData.reduce((sum, d) => sum + d.mood, 0) / moodTrendData.length).toFixed(1) :
    '—';

    const totalExercises = totals.exercise;
    const totalExerciseTime = exercises.reduce((sum, e) => sum + (e.total_time_practiced || 0), 0);
    const journalCount = totals.journal;
    const completedGoals = goals.filter((g) => g.status === 'completed').length;
    const activeGoals = goals.filter((g) => g.status === 'active').length;

    // Compare two equally sized sets of recorded days, never an average with itself.
    const moodTrend = compareMoodDays(moodTrendData);

    return {
      avgMood,
      moodTrend,
      totalExercises,
      totalExerciseTime,
      journalCount,
      completedGoals,
      activeGoals
    };
  }, [moodTrendData, exercises, totals.exercise, totals.journal, goals]);

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Gamification Summary Banner */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="surface-primary rounded-[var(--radius-card)] p-4 sm:p-5 border-border/80">

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <motion.div
              animate={{ scale: [1, 1.1, 1], rotate: [0, 5, -5, 0] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl flex items-center justify-center"
              style={{ background: 'linear-gradient(145deg, #F6AD55 0%, #ED8936 100%)' }}>

              <Flame className="w-6 h-6 sm:w-7 sm:h-7 text-white" />
            </motion.div>
            <div>
              <p className="text-muted-foreground text-xs font-medium sm:text-sm">{t('progress.dashboard.current_streak')}</p>
              <p className="text-2xl sm:text-3xl font-bold text-foreground">
                <span data-testid="overview-streak">{overallStreak.current_streak}</span> {t(overallStreak.current_streak === 1 ? 'progress_ui.common.day' : 'progress.dashboard.days')}
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-3 sm:gap-6">
            <div className="text-center">
              <div className="flex items-center gap-1 justify-center">
                <Zap className="w-4 h-4" style={{ color: '#F6AD55' }} />
                <span className="text-lg sm:text-xl font-bold text-foreground" data-testid="overview-points">{userPoints.total_points}</span>
              </div>
              <p className="text-muted-foreground text-sm font-medium break-words">{t('progress.dashboard.points')}</p>
            </div>
            <div className="text-center min-w-0">
              <div className="flex items-center gap-1 justify-center">
                <Award className="w-4 h-4 text-accent" />
                <span className="text-lg sm:text-xl font-bold text-foreground" data-testid="overview-badges">{earnedBadges.length}</span>
              </div>
              <p className="text-muted-foreground text-sm font-medium break-words">{t('progress.dashboard.badges')}</p>
            </div>
            <div className="text-center min-w-0">
              <div className="flex items-center gap-1 justify-center">
                <Sparkles className="w-4 h-4 text-foreground" />
                <span className="text-lg sm:text-xl font-bold whitespace-nowrap text-foreground">{userPoints.level}</span>
              </div>
              <p className="text-muted-foreground text-sm font-medium break-words">{t('progress.dashboard.level')}</p>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Key Metrics Grid */}
      <div className="garden-metric-grid text-foreground rounded-2xl grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        <Card className="rounded-[var(--radius-card)] border-border/80">
          <CardContent className="bg-card p-4 text-center rounded-2xl sm:p-6">
            <div className="flex items-center justify-center mb-2">
              {metrics.moodTrend === 'improving' ?
              <TrendingUp className="w-5 h-5 sm:w-6 sm:h-6 text-green-600" /> :
              metrics.moodTrend === 'declining' ?
              <TrendingDown className="w-5 h-5 sm:w-6 sm:h-6 text-orange-600" /> :

              <Sparkles className="w-5 h-5 sm:w-6 sm:h-6 text-foreground" />
              }
            </div>
            <p className="text-foreground text-2xl font-bold sm:text-3xl">{metrics.avgMood}</p>
            <p className="text-foreground mt-1 text-xs sm:text-sm">{t('progress.dashboard.avg_mood')}</p>
            {metrics.moodTrend ? <Badge className="bg-secondary/86 text-foreground mt-2 px-2.5 py-1 text-xs font-medium tracking-[0.01em] rounded-[var(--radius-chip)] inline-flex items-center border transition-colors focus:outline-none focus:ring-1 focus:ring-ring focus:ring-offset-1 border-border/60" variant="secondary">{t(`progress.dashboard.trend_${metrics.moodTrend}`)}</Badge> :
              <div className="mt-2 text-xs text-foreground" data-testid="mood-trend-pending">
                <p>{ux(locale, 'trend')}</p>
                <Link className="inline-flex min-h-11 items-center underline" to="/MoodTracker">{t('mood_tracker.log_mood')}</Link>
              </div>}
          </CardContent>
        </Card>

        <Card className="bg-card text-card-foreground rounded-2xl border shadow-[var(--shadow-md)] backdrop-blur-[10px] border-border/80">
          <CardContent className="p-4 text-center rounded-2xl sm:p-6">
            <Dumbbell className="text-foreground mb-2 mx-auto lucide lucide-dumbbell w-5 h-5 sm:w-6 sm:h-6" />
            <p className="text-foreground text-2xl font-bold sm:text-3xl" data-testid="exercise-count">{metrics.totalExercises}</p>
            <p className="text-foreground mt-1 text-xs sm:text-sm">{t('progress.tabs.exercises')}</p>
            <p className="mt-1 text-sm text-foreground" data-testid="exercise-time" dir="auto">
              {practiceTime({ total_time_practiced: metrics.totalExerciseTime, completed_count: metrics.totalExercises }, locale, t('common.minutes_short'))}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-card text-card-foreground rounded-2xl border shadow-[var(--shadow-md)] backdrop-blur-[10px] border-border/80">
          <CardContent className="p-4 text-center rounded-2xl sm:p-6">
            <BookOpen className="text-foreground mb-2 mx-auto lucide lucide-book-open w-5 h-5 sm:w-6 sm:h-6" />
            <p className="text-foreground text-2xl font-bold sm:text-3xl" data-testid="journal-count">{metrics.journalCount}</p>
            <p className="text-foreground mt-1 text-xs sm:text-sm">{t('home.journal_entries')}</p>
          </CardContent>
        </Card>

        <Card className="bg-card text-card-foreground rounded-2xl border shadow-[var(--shadow-md)] backdrop-blur-[10px] border-border/80">
          <CardContent className="bg-card p-4 text-center rounded sm:p-6">
            <Target className="text-foreground mb-2 mx-auto lucide lucide-target w-5 h-5 sm:w-6 sm:h-6" />
            <p className="text-foreground text-2xl font-bold sm:text-3xl" data-testid="goal-count">{metrics.completedGoals}</p>
            <p className="text-foreground mt-1 text-xs sm:text-sm">{t('progress.dashboard.goals_achieved')}</p>
            <p className="text-foreground mt-1 text-xs">{metrics.activeGoals} {t('progress.dashboard.active')}</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        {[[Gamepad2, 'games'], [NotebookPen, 'practices']].map(([Icon, key]) => (
          <Card key={key} className="rounded-[var(--radius-card)] border-border/80">
            <CardContent className="flex h-full flex-col items-center justify-center gap-1 p-4 text-center sm:flex-row sm:gap-3">
              <Icon className="h-5 w-5 shrink-0 text-foreground" aria-hidden="true" />
              <strong className="text-2xl text-foreground" data-testid={`${key}-count`}>{totals[key]}</strong>
              <span className="text-sm text-foreground">{t(`progress_ui.activity.${key}`)}</span>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="space-y-1 text-sm text-muted-foreground">
        {metrics.totalExercises > 0 && <p>{practiceLabels(locale).timing}</p>}
        {totals.journal > totals.practices && <p>{practiceLabels(locale).history}</p>}
      </div>

      {/* Mood Trend Chart */}
      <Card className="border border-border/80 bg-card shadow-[var(--shadow-md)]">
        <CardHeader>
          <CardTitle className="text-foreground text-base font-semibold tracking-[-0.012em] flex items-center gap-2 sm:text-lg">
            <Sparkles aria-hidden="true" className="text-foreground w-5 h-5" />
            {t('progress.dashboard.charts.mood_trends')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={moodTrendData} className="recharts-surface">
              <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 10 }}
                interval={Math.floor(moodTrendData.length / 6)} />

              <YAxis domain={[0, 10]} tick={{ fontSize: 10 }} />
              <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', color: 'hsl(var(--foreground))', border: '1px solid hsl(var(--border))', borderRadius: 12 }} />
              <Line
                type="monotone"
                dataKey="mood"
                stroke="#26A69A"
                strokeWidth={3}
                dot={{ fill: '#26A69A', r: 4 }} />

            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Two-column layout for remaining charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        {/* Exercise Frequency */}
        <Card className="border border-border/80 bg-card shadow-[var(--shadow-md)]">
          <CardHeader>
            <CardTitle className="text-foreground text-base font-semibold tracking-[-0.012em] flex items-center gap-2 sm:text-lg">
              <Dumbbell className="text-foreground lucide lucide-dumbbell w-5 h-5" />
              {t('progress.dashboard.charts.exercise_by_category')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={exerciseFrequencyData} className="recharts-surface">
                <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} angle={-45} textAnchor="end" height={80} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', color: 'hsl(var(--foreground))', border: '1px solid hsl(var(--border))', borderRadius: 12 }} />
                <Bar dataKey="count" fill="#68B39B" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Journal Consistency */}
        <Card className="border border-border/80 bg-card shadow-[var(--shadow-md)]">
          <CardHeader className="bg-card p-6 flex flex-col space-y-1.5">
            <CardTitle className="text-foreground text-base font-semibold tracking-[-0.012em] flex items-center gap-2 sm:text-lg">
              <BookOpen className="text-foreground lucide lucide-book-open w-5 h-5" />
              {t('progress.dashboard.charts.journal_consistency')}
            </CardTitle>
          </CardHeader>
          <CardContent className="bg-card pt-0 p-6">
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={journalConsistencyData}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 10 }}
                  interval={Math.floor(journalConsistencyData.length / 6)} />

                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', color: 'hsl(var(--foreground))', border: '1px solid hsl(var(--border))', borderRadius: 12 }} />
                <Bar dataKey="entries" fill="#E6B86E" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Goal Progress */}
      {goalProgressData.length > 0 &&
      <Card className="border border-border/80 bg-card shadow-[var(--shadow-md)]">
          <CardHeader>
            <CardTitle className="text-foreground text-base font-semibold tracking-[-0.012em] flex items-center gap-2 sm:text-lg">
              <Target className="text-foreground lucide lucide-target w-5 h-5" />
              {t('progress.dashboard.charts.goal_progress')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {goalProgressData.map((goal, index) =>
            <div key={index}>
                  <div className="flex items-center justify-between mb-1 gap-2">
                    <span className="text-sm font-medium break-words flex-1 min-w-0 text-foreground/85">{goal.name}</span>
                    <span className="text-sm font-bold text-foreground">{goal.progress}%</span>
                  </div>
                  <div className="w-full bg-secondary rounded-full h-2">
                    <div
                  className="h-2 rounded-full transition-all"
                  style={{
                    width: `${goal.progress}%`,
                    background: COLORS[index % COLORS.length]
                  }} />

                  </div>
                </div>
            )}
            </div>
          </CardContent>
        </Card>
      }
    </div>);

}
