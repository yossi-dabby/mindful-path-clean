import React from 'react';
import AnalyticsPanel from './AnalyticsPanel';

export default function AnalyticsMoodSummary({ analytics, copy, t, locale }) {
  const bestDays = analytics.bestDays.map(day => new Date(Date.UTC(2024, 0, 7 + day, 12)).toLocaleDateString(locale, { weekday: 'short', timeZone: 'UTC' })).join(', ');
  const items = [
    { label: t('advanced_analytics.label_avg_mood'), value: analytics.averageMood?.toFixed(1) ?? '—', note: copy.averageNote },
    { label: t('advanced_analytics.label_best_day'), value: bestDays || '—', note: bestDays ? copy.bestNote : copy.noBest },
    { label: copy.days, value: `${analytics.recordedDays}/30`, note: copy.daysNote },
  ];
  return <div className="grid grid-cols-1 min-[1100px]:grid-cols-3 gap-4">
    {items.map(item => <AnalyticsPanel key={item.label} title={item.label}>
      <p className="text-3xl font-bold text-primary break-words">{item.value}</p>
      <p className="text-sm text-muted-foreground mt-2">{item.note}</p>
    </AnalyticsPanel>)}
  </div>;
}
