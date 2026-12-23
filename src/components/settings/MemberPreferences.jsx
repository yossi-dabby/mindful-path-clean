import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../ui/button';
import { Switch } from '../ui/switch';
import { memberOptions, validTime, localPhotoKey } from '@/lib/memberOptions';
import { experienceCopy } from '../i18n/experienceCopy';
import { isQueryCacheOwner } from '@/lib/query-client';

export function PhotoControl({ userId, photo, setPhoto }) {
  const { i18n } = useTranslation();
  const copy = experienceCopy(i18n.language);
  const input = useRef(null);
  const [state, setState] = useState('');
  const busy = state === 'reading';
  const save = async (file) => {
    if (busy || !userId) return;
    setState('reading');
    let bitmap;
    try {
      let next = null;
      if (file) {
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5242880) throw new Error();
        bitmap = await createImageBitmap(file);
        const side = Math.min(bitmap.width, bitmap.height);
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 160;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, 160, 160);
        ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, 160, 160);
        next = canvas.toDataURL('image/jpeg', 0.86);
      }
      if (!input.current || !isQueryCacheOwner(userId)) return;
      if (next) localStorage.setItem(localPhotoKey(userId), next);
      else localStorage.removeItem(localPhotoKey(userId));
      setPhoto(next);
      setState('saved');
    } catch {
      setState('error');
    } finally { bitmap?.close(); }
  };
  return (
    <div className="mt-6 space-y-2 border-t border-border pt-5">
      <p className="text-sm font-semibold">{copy.photo}</p>
      <div className="flex flex-wrap items-center gap-2">
        {photo && <img src={photo} alt={copy.photo} className="h-14 w-14 rounded-full" />}
        <input hidden type="file" accept="image/png,image/jpeg,image/webp" ref={input}
          data-testid="member-photo" aria-label={copy.choose} onChange={event => {
            const file = event.target.files?.[0];
            event.target.value = '';
            if (file) void save(file);
          }} />
        <Button disabled={busy} variant="outline" onClick={() => input.current?.click()}>{copy.choose}</Button>
        {photo && <Button disabled={busy} variant="ghost" data-testid="remove-photo" onClick={() => save(null)}>{copy.remove}</Button>}
      </div>
      {state === 'error' && <p role="alert">{copy.photoError}</p>}
      {state === 'saved' && <p role="status">{copy.saved}</p>}
    </div>
  );
}

export function MemberPreferences({ preferences, save, disabled }) {
  const { i18n } = useTranslation();
  const copy = experienceCopy(i18n.language);
  const options = memberOptions(preferences);
  const [time, setTime] = useState(options.time);
  const [result, setResult] = useState('');
  const pending = useRef(false);
  const change = async (key, value) => {
    if (pending.current || disabled) return;
    pending.current = true;
    setResult('');
    try {
      await save({ [key]: value });
      setResult('saved');
    } catch {
      setResult('error');
    } finally { pending.current = false; }
  };
  return (
    <section className="mb-5 space-y-4 rounded-3xl border border-border bg-card p-5 text-foreground" aria-labelledby="preferences-title">
      <h2 id="preferences-title" className="text-lg font-bold">{copy.heading}</h2>
      {[
        ['aiEnabled', 'ai'],
        ['personalizedRecommendations', 'personal'],
        ['reduceMotion', 'motion']
      ].map(([name, key]) => (
        <div key={name} className="flex items-center justify-between gap-4 border-b border-border pb-4">
          <div>
            <label className="font-semibold" htmlFor={name}>{copy[key]}</label>
            <p id={name + '-hint'} className="mt-1 text-sm text-muted-foreground">{key === 'personal' && !options.personal ? copy.feedOff
              : key === 'personal' && !options.ai ? copy.off
              : key === 'motion' && options.motion ? copy.motionOn : copy[key + 'Hint']}</p>
          </div>
          <Switch id={name} aria-describedby={name + '-hint'} aria-label={copy[key]} disabled={disabled}
            checked={options[key]} onCheckedChange={value => change(name, value)} />
        </div>
      ))}
      <label className="block font-semibold" htmlFor="daily-reminder-time">{copy.time}</label>
      <div className="flex flex-wrap gap-3">
        <input type="time" id="daily-reminder-time" dir="auto" style={{ direction: 'ltr' }} value={time} disabled={disabled}
          aria-describedby="time-hint" className="min-h-11 rounded-xl border bg-background px-3"
          onChange={event => { setTime(event.target.value); setResult(''); }} />
        <Button variant="outline" data-testid="save-time" disabled={disabled || !validTime(time) || options.time === time}
          onClick={() => change('reminderTime', time)}>{copy.save}</Button>
      </div>
      <p id="time-hint" className="text-sm text-muted-foreground">{copy.timeHint}</p>
      {result && <p role={result === 'error' ? 'alert' : 'status'}>{copy[result]}</p>}
    </section>
  );
}
