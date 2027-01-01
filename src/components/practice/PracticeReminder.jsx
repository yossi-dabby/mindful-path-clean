import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { Bell } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/lib/AuthContext';
import { base44 } from '@/api/base44Client';
import { appParams } from '@/lib/app-params';
import { useLocalDay } from '@/lib/LocalDayProvider';
import { localCalendarDate } from '@/lib/localCalendarDate';
import { isQueryCacheOwner } from '@/lib/query-client';
import { memberOptions, reminderDue, validTime } from '@/lib/memberOptions';
import { withTimeout } from '@/lib/promiseTimeout';
import { practiceCopy } from '@/lib/practiceCopy';
import { activeHomePractice, availablePractice, nativePractice, practiceChannel, saveDevice, sendPracticeTest } from '@/lib/practiceDevice';
import {
  activePractice, changed, dayOffset, exclusivePractice, hasPracticeConflict,
  isFirstPractice, patchPractice, readPractice, recordReturn, practiceMilestone, practiceOptOut, showGentleCopy,
} from '@/lib/practiceReturn';

// No trial enrollment unless a build explicitly enables it. Never change
// the time, frequency or text of a phone notification for an experiment.
function trialEnabled(user) {
  return import.meta.env.VITE_PRACTICE_RETURN_TRIAL === 'true' && !window.__DISABLE_ANALYTICS__ &&
    memberOptions(user.preferences).personal && !nativePractice();
}

const completion = 'mindfulpath:practice-completed';
export function practiceCompleted(id, source = 'exercise') {
  if (id) window.dispatchEvent(new CustomEvent(completion, { detail: { id, source } }));
}

function emit(action, decision = 'undecided') {
  if (!appParams.appId || window.__DISABLE_ANALYTICS__) return;
  try {
    Promise.resolve(base44.analytics.track({
      eventName: 'practice_reminder_' + action,
      properties: { channel: nativePractice() ? 'device' : 'home', decision },
    })).catch(() => {});
  } catch { /* Measurement is optional. */ }
}

function subscribePractice(update) {
  window.addEventListener(changed, update);
  window.addEventListener('storage', update);
  return () => {
    window.removeEventListener(changed, update);
    window.removeEventListener('storage', update);
  };
}

export function usePracticeState(id) {
  const [, refresh] = useState(0);
  useEffect(() => subscribePractice(() => refresh(value => value + 1)), []);
  return readPractice(id);
}

export function useActiveHomePractice(id) {
  return useSyncExternalStore(subscribePractice, () => activeHomePractice(id));
}

export function HomePracticeNotice({ id }) {
  const { i18n } = useTranslation();
  return (
    <p id={id} role="alert" className="rounded-xl border border-border bg-card p-3 text-sm font-medium text-foreground">
      {practiceCopy(i18n.resolvedLanguage || i18n.language).homeDuplicate}
    </p>
  );
}

function ReminderForm({ user, finish = null }) {
  const { i18n } = useTranslation();
  const copy = practiceCopy(i18n.resolvedLanguage || i18n.language);
  const id = user.id;
  const { time } = usePracticeState(id);
  const [value, setValue] = useState(time || '09:00');
  const [status, setStatus] = useState('');
  const saving = useRef(false);
  const busy = status === 'busy';
  const enabled = validTime(time);

  async function preview() {
    if (saving.current || !isQueryCacheOwner(id)) return;
    saving.current = true;
    setStatus('busy');
    try {
      setStatus(await exclusivePractice(() => sendPracticeTest(id, copy.testBody, isQueryCacheOwner)));
    } catch { setStatus('testError'); }
    finally { saving.current = false; }
  }

  async function save(next) {
    if (saving.current || !isQueryCacheOwner(id)) return;
    saving.current = true;
    setStatus('busy');
    try {
      const result = await exclusivePractice(async () => {
        if (next && ((finish && activePractice(id)) || await withTimeout(hasPracticeConflict(base44, id, practiceChannel()), 10000))) return 'duplicate';
        const active = activePractice(id);
        const saved = await saveDevice(id, next, copy.body, isQueryCacheOwner);
        if (saved === 'saved' && active && !next && isQueryCacheOwner(id) && memberOptions(user.preferences).personal) {
          try { practiceOptOut(id, emit); } catch { /* Optional measurement cannot change a successful save. */ }
        }
        return saved;
      });
      if (result === 'saved' && finish) finish('accepted');
      // Announce the persisted schedule itself, including after a reload or a cross-tab change.
      setStatus(result === 'saved' ? '' : result);
    } catch { setStatus('error'); }
    finally { saving.current = false; }
  }
  const info = nativePractice() ? copy.phone : copy.web;
  const fields = (
    <div className="space-y-4">
      {finish ? <DialogDescription>{info}</DialogDescription> :
        <p className="text-sm text-muted-foreground">{info}</p>}
      {!finish && !nativePractice() && <p className="text-sm text-muted-foreground">{copy.channels}</p>}
      {!finish && (
        <div role="status" aria-atomic="true" className="space-y-2 text-sm">
          <p className="font-semibold" data-testid={enabled && nativePractice() ? 'practice-phone-scheduled' : undefined}>
            {enabled ? (
              <span className="inline-flex max-w-full flex-wrap items-baseline gap-x-2">
                <span>{nativePractice() ? copy.phoneActive : copy.webActive}</span>{' '}
                <bdi dir="ltr" className="shrink-0 tabular-nums">{time}</bdi>
              </span>
            ) : copy.inactive}
          </p>
          {status === 'tested' && <p>{copy.tested}</p>}
        </div>
      )}
      <label className="flex flex-wrap items-center justify-between gap-2 text-sm font-medium">
        {nativePractice() ? copy.phoneTime : copy.time}
        <Input id={finish ? 'offer-practice-time' : 'settings-practice-time'} type="time" dir="auto" style={{ direction: 'ltr' }} className="min-h-11 w-36 max-w-full" value={value}
          disabled={busy} onChange={event => { setValue(event.target.value); setStatus(''); }} />
      </label>
      {status && !busy && status !== 'tested' && <p className="text-sm" role="alert">{copy[status]}</p>}
      <div className="flex flex-wrap gap-2">
        <Button type="button" className="min-h-11 h-auto whitespace-normal" disabled={busy || !validTime(value)}
          onClick={() => save(value)}>{enabled ? copy.edit : copy.save}</Button>
        {(finish || enabled) && <Button type="button" variant="outline" className="min-h-11 h-auto whitespace-normal"
          disabled={busy} onClick={() => finish ? finish('declined') : save(null)}>{finish ? copy.skip : copy.off}</Button>}
      </div>
      {!finish && nativePractice() && (
        <Button type="button" variant="outline" className="min-h-11 h-auto w-full whitespace-normal"
          disabled={busy} onClick={preview}>{copy.testButton}</Button>
      )}
    </div>
  );
  return finish ? (
    <Dialog open onOpenChange={open => { if (!open && !saving.current) finish('declined'); }}>
      <DialogContent dir={i18n.dir()} closeLabel={copy.skip} className="z-[10001] max-h-[90dvh] overflow-y-auto text-start">
        <DialogTitle className="pe-10 leading-snug">{copy.offer}</DialogTitle>
        {fields}
      </DialogContent>
    </Dialog>
  ) : (
    <section className="my-4 space-y-3 rounded-3xl border border-border bg-card p-5 text-foreground" data-testid="practice-settings">
      <h3 className="flex items-center gap-2 font-bold"><Bell className="h-5 w-5" aria-hidden />{nativePractice() ? copy.phoneTitle : copy.title}</h3>
      {fields}
    </section>
  );
}

export function PracticeSettings({ user }) {
  return user?.id && availablePractice() ? <ReminderForm key={user.id} user={user} /> : null;
}

export function PracticeHost() {
  const { user, isAuthenticated } = useAuth();
  return user?.id && isAuthenticated ? <AccountOffer key={user.id} user={user} /> : null;
}

const opened = new Set();
function AccountOffer({ user }) {
  const id = user.id;
  const [waiting, setWaiting] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    let live = true;
    const foreground = event => {
      if (document.hidden || event?.detail?.isActive === false) return;
      exclusivePractice(() => {
        if (!live || !isQueryCacheOwner(id)) return;
        if (memberOptions(user.preferences).personal && (!opened.has(id) || event)) {
          const previous = readPractice(id);
          if (!previous.returning) patchPractice(id, previous.visited ? { returning: true } : { visited: true });
          opened.add(id);
        }
        const state = readPractice(id);
        if (state.starterDays?.length && dayOffset(state.first) >= 14) patchPractice(id, { starterDays: [] });
        recordReturn(id, emit);
      }).catch(() => {});
    };
    const check = event => {
      if (event.detail.id !== id || !isQueryCacheOwner(id)) return;
      const day = localCalendarDate();
      exclusivePractice(async () => {
        if (!live || !isQueryCacheOwner(id)) return;
        const state = readPractice(id);
        if (state.time && state.dismissed !== day) patchPractice(id, { dismissed: day });
        const starter = event.detail.source === 'starter';
        if (starter && state.first && dayOffset(state.first, day) >= 0 && dayOffset(state.first, day) < 7) {
          patchPractice(id, { starterDays: [...new Set([...(state.starterDays || []), day])] });
        }
        const eligible = memberOptions(user.preferences).personal &&
          (starter || event.detail.source === 'exercise');
        if (state.first || state.offered) {
          if (eligible) practiceMilestone(id, emit, day);
          return;
        }
        const first = await withTimeout(isFirstPractice(base44.entities, user, event.detail.source), 10000);
        if (!first || !live || !isQueryCacheOwner(id)) return;
        patchPractice(id, { first: day, starterDays: starter ? [day] : [] });
        if (eligible) {
          try { practiceMilestone(id, emit, day, { enroll: true, trial: trialEnabled(user) }); }
          catch { /* Keep the reminder offer independent of optional metrics. */ }
        }
        if (!state.time && !state.configured && availablePractice() && !await withTimeout(hasPracticeConflict(base44, id, practiceChannel()), 10000) &&
            live && isQueryCacheOwner(id)) setWaiting(true);
      }).catch(() => {}); // Never block a completed exercise on a secondary read.
    };
    foreground();
    window.addEventListener(completion, check);
    window.addEventListener('mindfulpath:native-app-state', foreground);
    document.addEventListener('visibilitychange', foreground);
    return () => {
      live = false;
      window.removeEventListener(completion, check);
      window.removeEventListener('mindfulpath:native-app-state', foreground);
      document.removeEventListener('visibilitychange', foreground);
    };
  }, [id, user]);

  // Wait for exercise, breathing and reflection dialogs to finish restoring focus.
  useEffect(() => {
    if (!waiting) return;
    let live = true;
    const tryShow = () => {
      if (document.hidden || document.querySelector('[role="dialog"],[role="alertdialog"]')) return;
      exclusivePractice(() => {
        if (!live || !isQueryCacheOwner(id) || document.hidden || document.querySelector('[role="dialog"],[role="alertdialog"]')) return;
        setWaiting(false);
        const state = readPractice(id);
        if (state.offered || state.time || state.configured || state.first !== localCalendarDate()) return;
        patchPractice(id, { offered: true });
        emit('offered');
        setOpen(true);
      }).catch(() => {});
    };
    const observer = new MutationObserver(tryShow);
    observer.observe(document.body, { subtree: true, childList: true });
    document.addEventListener('visibilitychange', tryShow);
    tryShow();
    return () => {
      live = false;
      observer.disconnect();
      document.removeEventListener('visibilitychange', tryShow);
    };
  }, [waiting, id]);

  function finish(decision) {
    setOpen(false);
    if (!isQueryCacheOwner(id)) return;
    try { patchPractice(id, { decision }); } catch { return; }
    emit(decision, decision);
  }
  return open ? <ReminderForm user={user} finish={finish} /> : null;
}

export function HomePracticeReminder({ user }) {
  const { i18n } = useTranslation();
  const copy = practiceCopy(i18n.resolvedLanguage || i18n.language);
  const state = usePracticeState(user.id);
  const { time, dismissed } = state;
  const today = useLocalDay();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    if (!time || nativePractice()) return;
    const tick = () => setNow(new Date());
    const timer = setInterval(tick, 30000);
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', tick); };
  }, [time]);
  if (nativePractice() || !isQueryCacheOwner(user.id) ||
      dismissed === today || !reminderDue({ daily: true, time }, now)) return null;
  const dismiss = () => {
    try { patchPractice(user.id, { dismissed: today }); } catch { /* Private storage may be unavailable. */ }
  };
  return (
    <aside className="mb-4 flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-card p-4" data-testid="practice-due">
      <Bell className="h-5 w-5" aria-hidden /><span className="flex-1">{showGentleCopy(state, today, trialEnabled(user)) ? copy.gentle : copy.body}</span>
      <Button asChild><Link to="/Exercises" onClick={dismiss}>{copy.start}</Link></Button>
      <Button variant="ghost" onClick={dismiss}>{copy.skip}</Button>
    </aside>
  );
}
