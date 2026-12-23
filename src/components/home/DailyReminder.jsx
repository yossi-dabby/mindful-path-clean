import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocalDay } from '@/lib/LocalDayProvider';
import { useAuth } from '@/lib/AuthContext';
import { reminderDue, memberOptions } from '@/lib/memberOptions';
import { experienceCopy } from '../i18n/experienceCopy';
import { Button } from '../ui/button';

export default function DailyReminder({ onStart }) {
  const { user } = useAuth();
  const day = useLocalDay();
  const options = memberOptions(user?.preferences);
  const { t, i18n } = useTranslation();
  const copy = experienceCopy(i18n.language);
  const key = 'mp:daily-dismissed:' + user.id;
  const [dismissed, setDismissed] = useState(() => {
    try { return localStorage.getItem(key); } catch { return null; }
  });
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    if (!options.daily || dismissed === day) return;
    const update = () => setNow(new Date());
    update();
    const timer = setInterval(update, 30000);
    document.addEventListener('visibilitychange', update);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', update);
    };
  }, [options.daily, day, dismissed]);
  if (dismissed === day || !reminderDue(options, now)) return null;
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border bg-card p-4" data-testid="daily-reminder">
      <strong>{t('settings.notifications.daily_title')} · <bdi>{options.time}</bdi></strong>
      <Button onClick={onStart}>{copy.check}</Button>
      <Button variant="ghost" onClick={() => {
        setDismissed(day);
        try { localStorage.setItem(key, day); } catch { /* In-memory dismissal still works. */ }
      }}>{copy.dismiss}</Button>
    </div>
  );
}
