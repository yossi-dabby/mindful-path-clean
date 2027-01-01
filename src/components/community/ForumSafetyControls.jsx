import React, { useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { LEGAL_CONTACT_EMAIL } from '../legal/legalContent';
import { safetyCopy, reportLink } from './communitySafety';

const event = 'mindfulpath:forum-hidden';
const temporary = new Map();
function subscribe(update) {
  window.addEventListener(event, update);
  window.addEventListener('storage', update);
  return () => {
    window.removeEventListener(event, update);
    window.removeEventListener('storage', update);
  };
}

export function useHiddenPost(key) {
  return useSyncExternalStore(subscribe, () => {
    if (!key) return false;
    if (temporary.has(key)) return temporary.get(key);
    try { return localStorage.getItem(key) === '1'; } catch { return false; }
  }, () => false);
}

function toggle(key, hidden) {
  try {
    if (hidden) localStorage.setItem(key, '1');
    else localStorage.removeItem(key);
    temporary.delete(key);
  } catch { temporary.set(key, hidden); }
  window.dispatchEvent(new Event(event));
}

export function ForumActions({ postId, storageKey, hidden }) {
  const { i18n } = useTranslation();
  const copy = safetyCopy(i18n.language);
  const link = reportLink(postId, LEGAL_CONTACT_EMAIL);
  const action = 'inline-flex min-h-11 items-center py-1 text-start font-medium text-primary underline underline-offset-4';
  return <div className="mt-2 flex flex-wrap items-center gap-x-4 text-sm [overflow-wrap:anywhere]">
    {hidden && <span role="status">{copy.hidden}</span>}
    {storageKey && <button type="button" className={action} onClick={() => toggle(storageKey, !hidden)}>
      {hidden ? copy.undo : storageKey.includes(':author:') ? copy.mute : copy.hide}
    </button>}
    {link && <details className="max-w-full">
      <summary className="min-h-11 cursor-pointer py-3 font-medium text-primary underline">{copy.report}</summary>
      <p>{copy.notice}</p>
      <a className={action} href={link}>{copy.draft}</a>
      <p dir="ltr">{LEGAL_CONTACT_EMAIL} · #{postId}</p>
    </details>}
  </div>;
}

export function PostingGuide({ contact }) {
  const { i18n } = useTranslation();
  const copy = safetyCopy(i18n.language);
  return <aside className="rounded-xl bg-secondary p-3 text-sm leading-relaxed text-foreground">
    {copy.guide}
    <a className="ms-2 inline-flex min-h-11 items-center font-semibold text-primary underline" href="/contact" target="_blank" rel="noopener noreferrer">{copy.help}</a>
    {contact && <p role="alert" className="font-semibold">{copy.remove}</p>}
  </aside>;
}
