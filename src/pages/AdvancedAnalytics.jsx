import BotanicalAccent from '@/components/brand/BotanicalAccent';
import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { readOwnedSubscription } from '@/lib/subscriptionOwner';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Activity, Brain, Target, Download, ArrowLeft } from 'lucide-react';
import { paddleWeb, callBilling } from '@/components/paddle/paddleClient';
import PremiumBadge from '@/components/subscription/PremiumBadge';
import PremiumPaywall from '@/components/subscription/PremiumPaywall';
import { isPremiumSubscription } from '@/components/subscription/subscriptionReadiness';
import { CreemTestStatus } from '@/components/subscription/CreemTestRenewal';
import { useCreemTestMembership } from '@/components/subscription/useCreemTestAccess.js';
import { confirmWebCheckoutFromCurrentUrl } from '@/components/subscription/webBilling';
import AnalyticsPanel from '@/components/analytics/AnalyticsPanel';
import AnalyticsChart from '@/components/analytics/AnalyticsChart';
import AnalyticsMoodSummary from '@/components/analytics/AnalyticsMoodSummary';
import AnalyticsEmotionalShift from '@/components/analytics/AnalyticsEmotionalShift';
import usePersonalAnalytics from '@/components/analytics/usePersonalAnalytics';
import { getAnalyticsCopy } from '@/components/analytics/analyticsCopy';
import { analyticsWindow, calculatePersonalAnalytics, personalAnalyticsCsv } from '@/lib/personalAnalytics';

export default function AdvancedAnalytics() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const [showPaywall, setShowPaywall] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const locale = i18n.resolvedLanguage || i18n.language || 'en';
  const copy = getAnalyticsCopy(locale);
  const windowRange = analyticsWindow(now);
  const subscriptionQuery = useQuery({
    queryKey: ['analyticsSubscription', user?.id], enabled: Boolean(user?.id),
    queryFn: () => readOwnedSubscription(base44.entities.Subscription, user.id),
    staleTime: 30000, refetchInterval: 30000, refetchOnWindowFocus: true,
  });
  const paddleStatus = useQuery({
    queryKey: ['paddle', 'access', user?.id], enabled: paddleWeb && Boolean(user?.id),
    queryFn: () => callBilling('status'), retry: false, refetchInterval: 30000, refetchOnWindowFocus: true,
  });
  const membership = useCreemTestMembership(user?.id, now.getTime());
  const testPremium = membership.active;
  const isPremium = testPremium || (!subscriptionQuery.isError && isPremiumSubscription(subscriptionQuery.data, now.getTime())) ||
    (paddleWeb && !paddleStatus.isError && paddleStatus.data?.analytics === true);
  const dataQuery = usePersonalAnalytics(user, windowRange, isPremium);
  const analytics = useMemo(() => calculatePersonalAnalytics({ ...dataQuery.data, window: windowRange }), [dataQuery.data, windowRange.start, windowRange.end]);
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    let active = true;
    confirmWebCheckoutFromCurrentUrl().then(result => {
      if (active && result?.active) subscriptionQuery.refetch();
    }).catch(() => {}); // Preserve return parameters for a safe retry.
    return () => { active = false; };
  }, [subscriptionQuery.refetch]);
  const hasData = analytics.moodTrends.length || analytics.distortionData.length || analytics.shift.count || analytics.exerciseChartData.length;
  const exportData = () => {
    if (!isPremium || dataQuery.isError || dataQuery.isFetching || !hasData) return;
    const url = URL.createObjectURL(new Blob([personalAnalyticsCsv(analytics)], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url; link.download = `mindful-path-summary-${windowRange.end}.csv`;
    document.body.appendChild(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const panel = { unlocked: isPremium, onUnlock: () => paddleWeb ? window.location.assign('/plans') : setShowPaywall(true), unlockLabel: t('advanced_analytics.go_premium') };
  const busy = subscriptionQuery.isPending || (isPremium && dataQuery.isPending);
  const error = subscriptionQuery.isError || (isPremium && dataQuery.isError);
  const chartProps = { empty: copy.empty, locale };
  const categoryKeys = { cognitive_restructuring: 'cognitive', behavioral_activation: 'behavioral', stress_management: 'stress' };
  const categories = analytics.exerciseChartData.map(item => ({ ...item, name: item.name === 'other' ? copy.other : t(`exercises.categories.${categoryKeys[item.name] || item.name}`, { defaultValue: item.name.replaceAll('_', ' ') }) }));
  return <div className="min-h-dvh pb-20 md:pb-8">
    <div className="max-w-7xl mx-auto px-4 md:px-8 py-4 md:py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => window.history.back()} className="md:hidden shrink-0" aria-label={t('advanced_analytics.go_back_aria')}><ArrowLeft className="w-5 h-5" /></Button>
            <div className="botanical-title-row min-w-0"><h1 className="text-2xl md:text-4xl font-semibold">{t('advanced_analytics.title')}</h1><BotanicalAccent variant="leaves" className="botanical-title-art" /></div>
            <PremiumBadge locked={!isPremium} compact />
          </div>
          <p className="text-sm text-muted-foreground mt-3">{copy.savedOnly}</p>
        </div>
        {isPremium && <Button variant="outline" onClick={exportData} disabled={error || dataQuery.isFetching || !hasData} className="gap-2 self-start h-auto min-h-11 whitespace-normal max-w-full"><Download className="w-4 h-4 shrink-0" />{copy.export}</Button>}
      </div>
      {(membership.checking || membership.unavailable) && !isPremium
        ? <CreemTestStatus membership={membership} locale={locale.split('-')[0]} />
        : busy ? <p role="status">{copy.loading}</p> : error ? <div role="alert" className="space-y-3"><p>{copy.error}</p><Button onClick={() => { subscriptionQuery.refetch(); if (isPremium) dataQuery.refetch(); }}>{copy.retry}</Button></div> : <>
        {isPremium && <div className="text-sm text-muted-foreground space-y-2"><p>{copy.scope}</p>{dataQuery.data?.capped && <p role="status">{copy.limit}</p>}</div>}
        <Tabs defaultValue="mood" className="space-y-4">
          <TabsList className="w-full h-auto flex-wrap gap-1">
            <TabsTrigger value="mood" className="flex-1 gap-2"><Activity className="w-4 h-4" />{t('advanced_analytics.tab_mood')}</TabsTrigger>
            <TabsTrigger value="patterns" className="flex-1 gap-2"><Brain className="w-4 h-4" />{t('advanced_analytics.tab_patterns')}</TabsTrigger>
            <TabsTrigger value="progress" className="flex-1 gap-2"><Target className="w-4 h-4" />{t('advanced_analytics.tab_exercise')}</TabsTrigger>
          </TabsList>
          <TabsContent value="mood" className="space-y-4">
            <AnalyticsPanel title={copy.chart} {...panel}><AnalyticsChart {...chartProps} type="mood" data={analytics.moodTrends} moodLabel={t('advanced_analytics.line_mood')} energyLabel={t('advanced_analytics.line_energy')} /></AnalyticsPanel>
            {isPremium && <AnalyticsMoodSummary analytics={analytics} copy={copy} t={t} locale={locale} />}
          </TabsContent>
          <TabsContent value="patterns" className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <AnalyticsPanel title={t('advanced_analytics.chart_thought_patterns')} {...panel}><AnalyticsChart {...chartProps} data={analytics.distortionData} /></AnalyticsPanel>
            <AnalyticsPanel title={t('advanced_analytics.chart_emotional_shift')} {...panel}><AnalyticsEmotionalShift shift={analytics.shift} copy={copy} /></AnalyticsPanel>
          </TabsContent>
          <TabsContent value="progress">
            <AnalyticsPanel title={t('advanced_analytics.chart_exercise_completion')} {...panel}><AnalyticsChart {...chartProps} data={categories} /></AnalyticsPanel>
          </TabsContent>
        </Tabs>
      </>}
      {showPaywall && <PremiumPaywall onClose={() => setShowPaywall(false)} onSuccess={() => subscriptionQuery.refetch()} />}
    </div>
  </div>;
}
