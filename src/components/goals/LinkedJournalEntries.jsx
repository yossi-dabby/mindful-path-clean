import { formatServerTime } from '@/lib/serverTime';
import { useAuth } from '@/lib/AuthContext';
import { useTranslation } from 'react-i18next';
import { journalLabels } from '../i18n/journalUiTranslations';
import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { BookOpen, Calendar, TrendingDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { sanitizeJournalRichText } from '../journal/journalRichText';

// Helper to strip HTML tags
const stripHtml = (html) => {
  if (!html) return '';
  const tmp = document.createElement('div');
  tmp.innerHTML = sanitizeJournalRichText(html);
  return tmp.textContent || tmp.innerText || '';
};

export default function LinkedJournalEntries({ goalId }) {
  const { user, isAuthenticated } = useAuth();
  const ownerId = isAuthenticated ? user?.id : null;
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage || i18n.language;
  const { data: entries = [], isPending, isError, refetch } = useQuery({
    queryKey: ['linkedJournalEntries', ownerId, goalId],
    enabled: Boolean(ownerId && goalId),
    queryFn: async () => {
      const rows = await base44.entities.ThoughtJournal.filter(
        { created_by_id: ownerId, linked_goal_id: goalId }, '-created_date'
      );
      return rows.filter(row => row.created_by_id === ownerId && row.linked_goal_id === goalId);
    },
  });

  if (!ownerId || !goalId) return null;
  if (isPending) return <p role="status">{t('journal_ui.common.loading')}</p>;
  if (isError) return (
    <div role="alert">
      <p>{t('journal_ui.main.load_error')}</p>
      <button type="button" className="underline" onClick={() => refetch()}>{t('journal_ui.common.retry')}</button>
    </div>
  );

  if (entries.length === 0) {
    return (
      <Card className="border border-border/70 bg-card shadow-[var(--shadow-md)]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <BookOpen className="w-4 h-4" />
            {t('journal_ui.goal.entries')}
          </CardTitle>
        </CardHeader>
        <CardContent className="text-center py-8">
          <p className="text-sm text-muted-foreground">
            {t('journal_ui.goal.empty')}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            {t('journal_ui.form.goal_help')}
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border border-border/70 bg-card shadow-[var(--shadow-md)]">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <BookOpen className="w-4 h-4" />
          {t('journal_ui.goal.entries')} ({entries.length})
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {entries.map((entry) => {
          const emotions = journalLabels(entry.emotions, locale);
          const hasIntensity = Number.isFinite(entry.emotion_intensity) && Number.isFinite(entry.outcome_emotion_intensity);
          const intensityChange = entry.emotion_intensity - entry.outcome_emotion_intensity;
          const improvement = intensityChange > 0;
          
          return (
            <div
              key={entry.id}
              className="p-3 rounded-lg border border-border hover:border-purple-300 hover:bg-secondary/70 transition-all"
            >
              <div className="flex items-start justify-between mb-2">
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  {formatServerTime(entry.created_date, locale, { dateStyle: 'medium' })}
                </p>
                {hasIntensity && (
                  <div className={cn(
                    'px-2 py-0.5 rounded-full text-xs font-medium flex items-center gap-1',
                    improvement ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-muted-foreground'
                  )}>
                    {improvement && <TrendingDown className="w-3 h-3" />}
                    <bdi dir="ltr">{entry.emotion_intensity} → {entry.outcome_emotion_intensity}</bdi>
                  </div>
                )}
              </div>
              
              <p className="text-sm text-foreground line-clamp-2 mb-2">
                {stripHtml(entry.situation)}
              </p>
              
              <div className="flex flex-wrap gap-1">
                {emotions.slice(0, 3).map((emotion) => (
                  <Badge key={emotion} variant="secondary" className="text-xs bg-purple-100 text-purple-700">
                    {emotion}
                  </Badge>
                ))}
                {emotions.length > 3 && (
                  <Badge variant="secondary" className="text-xs bg-gray-100 text-muted-foreground">
                    +{emotions.length - 3}
                  </Badge>
                )}
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}