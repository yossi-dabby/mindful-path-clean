import React, { useEffect, useRef, useState } from 'react';
import { alignRiverCaption, inlineCaption } from './captionTime';
import { pauseVideoOnBackground } from '../../lib/videoLifecycle';
import { usePlayerScreen } from './playerScreen';
import './playerScreen.css';
import { LoaderCircle, Maximize, Minimize } from 'lucide-react';
import { videoLibraryCopy } from '../i18n/videoLibraryCopy';
import { captionPreference, availableCaptions, openPilot, pilotLabels, rememberCaption, resetCaption } from './pilot';

function Loading({ children }) {
  return <p className="flex items-center justify-center gap-2 p-3 text-sm" role="status">
    <LoaderCircle aria-hidden="true" size={18} className="motion-safe:animate-spin" />{children}
  </p>;
}

export default function PilotPlayer({ locale, viewerId, open = openPilot, item, poster, onTime, resume = 0 }) {
  const ui = pilotLabels(locale);
  const portrait = Boolean(item?.topic);
  const captions = availableCaptions(item?.id);
  const [selection, setSelection] = useState(() => captionPreference(viewerId, null, item?.id));
  // Empty string is an explicit Off. Only an absent preference follows the UI.
  const language = selection ?? ui.initial;
  const [waiting, setWaiting] = useState(true);
  const [trackLoading, setTrackLoading] = useState(false);
  const [trackAttempt, setTrackAttempt] = useState(0);
  const restoring = useRef(null);
  const position = useRef(null);
  const [source, setSource] = useState(null);
  const [cue, setCue] = useState('');
  const [error, setError] = useState(false);
  const [subError, setSubError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const videoRef = useRef(null);
  const screen = usePlayerScreen(videoRef);
  const ScreenIcon = screen.full ? Minimize : Maximize;
  const checkpoint = useRef(onTime);
  checkpoint.current = onTime;
  const [buffered, setBuffered] = useState(false);
  const [ready, setReady] = useState(null);
  const started = useRef(performance.now());

  useEffect(() => {
    setWaiting(true);
    const controller = new AbortController();
    const onFailure = () => {
      if (controller.signal.aborted) return;
      controller.abort();
      setReady(null);
      setSource(null);
      setBuffered(true);
    };
    open(controller.signal, { buffered, onFailure }).then(result => {
      if (!controller.signal.aborted) setSource(result);
    }).catch(() => {
      if (!controller.signal.aborted) {
        controller.abort();
        setError(true);
      }
    });
    return () => controller.abort();
  }, [attempt, open, buffered]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const stop = pauseVideoOnBackground(video, window, document);
    return () => {
      // The element may be detached before React receives its final pause event.
      if (!video.paused && !video.seeking) checkpoint.current?.(video, 'pause');
      // A route change can detach the element before a paused seek finishes.
      if (video.paused && video.seeking && !video.ended &&
          (restoring.current === null || Math.abs(video.currentTime - restoring.current) >= 0.01)) {
        checkpoint.current?.(video, 'seek');
      }
      stop();
    };
  }, [source, error]);

  useEffect(() => {
    const video = videoRef.current;
    setSubError(false);
    setCue('');
    setTrackLoading(Boolean(video && language && source));
    if (!video || !language || !source) return;
    let active = true;
    const element = document.createElement('track');
    element.kind = 'subtitles';
    element.srclang = language;
    element.label = captions[language];
    // Use the same clock on desktop, tablet and phone. A delayed cuechange
    // can only trigger a fresh lookup, never replace it with stale activeCues.
    let nativeFull = false;
    const refreshCue = () => {
      if (!active || element.track.mode !== 'hidden') return;
      setCue(video.ended ? '' : inlineCaption(element.track.cues, video.currentTime));
    };
    const clockEvents = ['loadedmetadata', 'seeking', 'seeked', 'timeupdate', 'play', 'pause', 'ended'];
    const sync = () => {
      if (!active) return;
      const inline = !nativeFull &&
        document.fullscreenElement !== video && !video.webkitDisplayingFullscreen;
      element.track.mode = inline ? 'hidden' : 'showing';
      if (inline) refreshCue();
      else setCue('');
    };
    const enter = () => { nativeFull = true; sync(); };
    const leave = () => { nativeFull = false; sync(); };
    video.addEventListener('webkitbeginfullscreen', enter);
    video.addEventListener('webkitendfullscreen', leave);
    document.addEventListener('fullscreenchange', sync);
    element.track.oncuechange = refreshCue;
    for (const event of clockEvents) video.addEventListener(event, refreshCue);
    const fail = () => {
      if (!active) return;
      setTrackLoading(false);
      setSubError(true);
    };
    element.onload = () => {
      if (!active) return;
      alignRiverCaption(element.track, item?.id, language);
      // Native fullscreen hides our external caption band. Reserve the lower
      // part of the portrait frame for the original burned-in English text.
      if (portrait) {
        for (const entry of Array.from(element.track.cues || [])) {
          if ('snapToLines' in entry && entry.line === 'auto') {
            entry.snapToLines = false;
            entry.line = 8;
          }
        }
      }
      setTrackLoading(false);
      sync();
    };
    element.onerror = fail;
    Promise.resolve().then(() => source.track(language)).then(url => {
      if (!active) return;
      element.src = url;
      video.appendChild(element);
      sync();
    }).catch(fail);
    return () => {
      active = false;
      document.removeEventListener('fullscreenchange', sync);
      video.removeEventListener('webkitbeginfullscreen', enter);
      video.removeEventListener('webkitendfullscreen', leave);
      for (const event of clockEvents) video.removeEventListener(event, refreshCue);
      element.track.oncuechange = null;
      element.track.mode = 'disabled';
      element.remove();
    };
  }, [language, source, error, trackAttempt, portrait, captions, item?.id]);

  const retry = () => {
    started.current = performance.now();
    setReady(null);
    setBuffered(false);
    setSource(null);
    setError(false);
    setAttempt(value => value + 1);
  };
  if (error) return <div role="alert" className="p-5 text-center">{ui.error} <button className="min-h-11 px-3 underline" onClick={retry}>{ui.retry}</button></div>;
  if (!source) return <Loading>{ui.loading}</Loading>;
  return (
    <div ref={screen.container} className="mp-pilot overflow-hidden rounded-2xl bg-card text-foreground shadow-sm">
      <video aria-label={item?.title || ui.title} poster={poster}
        onLoadedMetadata={event => {
          const video = event.currentTarget;
          // Change the initial speed only. Captions and resume use the original media timeline.
          const rate = item?.playbackRate ?? 1;
          video.defaultPlaybackRate = rate;
          if (rate !== 1 && 'preservesPitch' in video) video.preservesPitch = true;
          video.playbackRate = rate;
          if (video.preload === 'metadata' && video.paused) setWaiting(false);
          const fraction = position.current ?? resume;
          restoring.current = null;
          if (fraction > 0 && fraction < 1 && Number.isFinite(video.duration)) {
            restoring.current = video.duration * fraction;
            video.currentTime = restoring.current;
          }
        }}
        onTimeUpdate={event => {
          const video = event.currentTarget;
          if (!video.duration || !Number.isFinite(video.duration) || video.seeking) return;
          position.current = video.currentTime / video.duration;
          if (!video.paused) onTime?.(video, 'tick');
        }}
        onPause={event => onTime?.(event.currentTarget, 'pause')}
        onEnded={event => onTime?.(event.currentTarget, 'end')} ref={videoRef} controls playsInline preload={source.progressive || buffered ? 'auto' : 'metadata'}
        onWaiting={() => setWaiting(true)}
        onPlaying={() => setWaiting(false)}
        onLoadedData={() => setWaiting(false)}
        onSeeked={event => {
          setWaiting(false);
          const video = event.currentTarget;
          const target = restoring.current;
          restoring.current = null;
          // Loading a saved position must not rewrite watch history.
          if (target !== null && Math.abs(video.currentTime - target) < 0.01) return;
          if (video.paused && !video.ended && !video.seeking) onTime?.(video, 'seek');
        }}
        onCanPlay={() => {
          setWaiting(false);
          const seconds = ((performance.now() - started.current) / 1000).toFixed(1);
          setReady(value => value ?? seconds);
        }}
        crossOrigin={source.stream ? 'use-credentials' : undefined} src={source.video}
        onError={() => {
          if (!source.progressive) return setError(true);
          setReady(null);
          setSource(null);
          setBuffered(true);
        }} style={{ display: 'block', width: '100%', objectFit: 'contain', aspectRatio: portrait ? '9/16' : '16/9',
          maxHeight: portrait && language ? 'clamp(9rem, calc(100dvh - 10rem), 64dvh)' : '70dvh', background: '#071c21' }} />
      {waiting && <Loading>{ui.loading}</Loading>}
      {language && <div dir={language === 'he' ? 'rtl' : 'ltr'} lang={language}
        className="mp-caption grid min-h-[5.5rem] items-center bg-[#0c282c] px-3 py-2 text-center text-base leading-6 text-white"
        style={{ textWrap: 'balance', overflowWrap: 'anywhere' }}>{cue}</div>}
      <div className="mp-controls flex flex-wrap items-center justify-between gap-3 p-4">
        <span className="text-sm">{ui.audio}</span>
        {import.meta.env.VITE_MP01_DIAGNOSTICS === '1' && ready !== null &&
          <output dir="ltr" className="text-xs tabular-nums">{source.progressive ? 'Stream' : 'Full'} · {ready} s</output>}
        <label className="flex max-w-full flex-wrap items-center gap-3">{ui.label}
          <select value={language} onChange={e => {
            rememberCaption(viewerId, e.target.value, item?.id);
            setSelection(e.target.value);
          }}
            className="min-h-11 rounded-xl border border-border bg-background px-3 text-base">
            <option value="">{ui.off}</option>
            {Object.entries(captions).map(([code, label]) => <option key={code} lang={code} value={code}>{label}</option>)}
          </select>
        </label>
        <button type="button" data-testid="player-screen" onClick={screen.toggle}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border px-3 text-sm">
          <ScreenIcon aria-hidden="true" size={18} />{screen.full ? ui.collapse : ui.expand}
        </button>
        {selection !== null && <button type="button" onClick={() => {
          resetCaption(viewerId);
          setSelection(null);
        }} className="min-h-11 text-sm underline underline-offset-4">{ui.reset}</button>}
      </div>
      {screen.blocked && <p role="status" className="p-3 text-center text-sm">{ui.unavailable}</p>}
      {trackLoading && <Loading>{(videoLibraryCopy[locale] || videoLibraryCopy.en).trackLoading}</Loading>}
      {subError && <div className="p-4" role="alert">{ui.trackError} <button className="min-h-11 px-3 underline" onClick={() => setTrackAttempt(value => value + 1)}>{ui.retry}</button></div>}
    </div>
  );
}
