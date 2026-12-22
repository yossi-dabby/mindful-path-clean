import React from 'react';
import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { isGoalDateOverdue } from './goalDatePresentation';
import { goalTimeline } from '@/lib/goalProgress';

export default function GoalProgressChart({ goal }) {
  const { t, i18n } = useTranslation();
  const formatter = new Intl.DateTimeFormat(i18n.resolvedLanguage || i18n.language, { month: 'short', day: 'numeric', year: 'numeric' });
  const progressData = goalTimeline(goal).map(point => ({ ...point, label: formatter.format(point.date) }));
  const completed = goal.milestones.filter(step => step.completed).length;
  const target = goal.target_date && new Date(goal.target_date.slice(0, 10) + 'T12:00:00');

  return (
    <Card className="border-border/80 shadow-md">
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center justify-between gap-3 text-lg">
          {t('progress_ui.goals.progress')}
          <span className="text-primary">{goal.progress}%</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {progressData.length > 1 ? (
          <div className="h-56 min-w-0" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={progressData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} minTickGap={24} />
                <YAxis domain={[0, 100]} unit="%" width={44} tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', borderRadius: 12 }} />
                <Area type="stepAfter" dataKey="progress" name={t('progress_ui.goals.progress')} unit="%"
                  stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.12} dot />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : <p className="text-sm text-muted-foreground">{t('progress_ui.goals.no_trend')}</p>}
        {goal.milestones.length > 0 && (
          <p className="rounded-xl bg-secondary/70 p-3 text-sm text-foreground">
            {t('progress_ui.goals.milestones')} <bdi>{completed}/{goal.milestones.length}</bdi>
          </p>
        )}
        {target && Number.isFinite(target.getTime()) && (
          <p className="text-sm text-foreground">
            {t('goals.form.target_date')} · {formatter.format(target)}
            {isGoalDateOverdue(goal.target_date) && goal.progress < 100 && <> · {t('progress_ui.goals.overdue')}</>}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
