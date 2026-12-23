import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useMemberOptions } from '@/hooks/useMemberOptions';
import { experienceCopy } from '../i18n/experienceCopy';
import { Button } from '../ui/button';
import { getHumanSupportCopy } from '@/lib/humanSupportDirectory';

// Stop at the route boundary, before mounting components with automatic
// generation, history queries, or agent subscriptions. Manual tools stay open.
export default function FeatureAvailability({ page, children }) {
  const { ai, personal } = useMemberOptions();
  const { i18n } = useTranslation();
  const feed = page === 'PersonalizedFeed';
  if ((!feed && !['Chat', 'Coach', 'StarterPath', 'TherapistTraining'].includes(page)) ||
      (ai && (!feed || personal))) return children;
  const copy = experienceCopy(i18n.language);
  return (
    <section className="mx-auto my-8 max-w-lg space-y-4 rounded-3xl border bg-card p-6" data-testid="feature-paused">
      <h1 className="text-xl font-bold">{!ai ? copy.off : copy.feedOff}</h1>
      <p>{!ai ? copy.aiHint : copy.personalHint}</p>
      <div className="flex flex-wrap gap-3">
        <Button asChild><Link to="/Settings#settings-notifications">{copy.settings}</Link></Button>
        {page === 'Chat' && <Button variant="outline" asChild><Link to="/contact">{getHumanSupportCopy(i18n.language).buttonLabel}</Link></Button>}
      </div>
    </section>
  );
}
