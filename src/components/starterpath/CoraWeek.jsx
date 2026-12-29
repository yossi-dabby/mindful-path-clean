import React, { useCallback, useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, CirclePlay, Sprout } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/lib/AuthContext';
import { createPageUrl } from '@/utils';
import { openLibrary } from '../video/pilot';
import PilotPlayer from '../video/PilotPlayer';
import { coraLesson } from './coraWeek.js';

function Lesson({ viewerId, item }) {
  const [expanded, setExpanded] = useState(false);
  const panel = useId();
  const open = useCallback((signal, options) => openLibrary(signal, item.id, { ...options, viewerId }), [viewerId, item.id]);
  return <section className="my-4 rounded-2xl border border-border bg-secondary/40 text-start text-foreground" data-testid="cora-week">
    <button type="button" className="flex w-full items-center gap-3 rounded-2xl p-4 text-start focus-visible:ring-2 focus-visible:ring-primary"
      aria-expanded={expanded} aria-controls={panel} onClick={() => setExpanded(value => !value)}>
      <CirclePlay className="size-8 shrink-0 text-primary" aria-hidden="true" />
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-medium text-muted-foreground">{item.series}</span>
        <span className="block font-semibold">{item.title}</span>
      </span>
      <ChevronDown aria-hidden="true" className={expanded ? 'rotate-180' : ''} />
    </button>
    <div id={panel} hidden={!expanded}>
      {expanded && <div className="px-2 pb-2">
        <PilotPlayer open={open} viewerId={viewerId} locale={item.locale} item={item} />
        {item.page && <Link to={createPageUrl(item.page)} state={item.page === 'Home' ? { videoCheckIn: true } : undefined}
          className="mt-2 flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-primary-foreground">
          <Sprout size={18} aria-hidden="true" />{item.tool}
        </Link>}
      </div>}
    </div>
  </section>;
}

export default function CoraWeek({ index }) {
  const { user, isAuthenticated } = useAuth();
  const { i18n } = useTranslation();
  const item = coraLesson(index, i18n.resolvedLanguage || i18n.language);
  if (!item || !isAuthenticated || !user?.id || !user.email || user.mp_account_deletion_pending) return null;
  return <Lesson key={user.id + ':' + item.id} viewerId={user.id} item={item} />;
}
