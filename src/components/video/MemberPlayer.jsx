import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { ChevronRight } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAccountAccess } from '@/lib/accountAccess';
import { isQueryCacheOwner } from '@/lib/query-client';
import { saveVideoProgress, videoPercent } from '@/lib/videoProgress';
import { createPageUrl } from '@/utils';
import { getScrollContainer } from '@/lib/scrollContainer';
import BotanicalAccent from '../brand/BotanicalAccent';
import AddToPlaylistModal from '../playlists/AddToPlaylistModal';
import { numberLabel, playhead, two } from './catalog';
import { useBookmarks, useCatalog, useLibraryState, useCovers } from './useLibrary';
import { Save, SavedError } from './LibraryControls';
import PilotPlayer from './PilotPlayer';
import { showAppLink } from './preview';
import { AppPlayerLink } from './PreviewPlayer';
import { openLibrary } from './pilot';
import css from './library.module.css';

function useCheckpoint(user, id) {
  const client = useQueryClient();
  const [failed, setFailed] = useState(null);
  const last = useRef(0);
  const submit = useCallback(async request => {
    const current = () => isQueryCacheOwner(user.id);
    try {
      const row = await saveVideoProgress(base44.entities.VideoProgress,
        { ownerEmail: user.email, videoId: id, ...request, isCurrent: current });
      if (!row || !current()) return;
      setFailed(null);
      client.invalidateQueries({ queryKey: ['allVideoProgress'], refetchType: 'none' });
      if (row.created_by === user.email && row.video_id === id) {
        client.setQueryData(['allVideoProgress', user.id], (rows = []) => [row, ...rows.filter(r => r.id !== row.id)]);
      } else {
        client.invalidateQueries({ queryKey: ['allVideoProgress', user.id] });
      }
      client.invalidateQueries({ queryKey: ['videoProgress', user.id, id] });
    } catch {
      if (current()) setFailed(request);
    }
  }, [client, user.email, user.id, id]);
  const onTime = (video, kind) => {
    const progress = kind === 'end' ? 100 : videoPercent(video.currentTime, video.duration);
    if (progress === null || (kind === 'tick' && Math.abs(progress - last.current) < 5)) return;
    if (kind !== 'end' && ((video.seeking && kind !== 'seek') || video.ended || video.readyState === 0)) return;
    last.current = progress;
    submit({
      progress, completed: kind === 'end', pausedSeek: kind === 'seek',
      resumeFraction: kind === 'end' ? 0 : Math.min(1, Math.max(0, video.currentTime / video.duration)),
    });
  };
  return { failed, onTime, retry: () => submit(failed) };
}

const actions = {
  MoodTracker: 'mood_tracker.page_title', Goals: 'goals.title', Home: 'home_practice.checkin_title',
  Tools: 'tools_hub.title', Resources: 'resources.page_title', Exercises: 'tools_hub.exercises',
  ExperientialGames: 'mind_games.games.worry_time.title', Journal: 'journal.title_default', ThoughtCoach: 'thought_coach.title',
  GoalCoach: 'goal_coach_wizard.title', StarterPath: 'video_library.starter' };

function PracticeAction({ item, ui, locale }) {
  const { t } = useTranslation();
  const { canPractice } = useAccountAccess();
  const { page, practice } = item.action;
  const [title, setTitle] = useState(null);
  useEffect(() => {
    let active = true;
    if (practice && canPractice) {
      import('../forms/selfPractice/libraryCopy').then(({ libraryCopy }) => {
        if (active) setTitle(libraryCopy[locale].cards.find(card => card.id === practice)?.title);
      }).catch(() => {});
    }
    return () => { active = false; };
  }, [practice, canPractice, locale]);
  if (practice && (!canPractice || !title)) return null;
  return <aside className={css.practice}>
    <BotanicalAccent className="botanical-title-art" />
    <h2>{ui.practice}</h2>{item.step && <p>{item.step}</p>}
    <Link className={css.primary} state={page === 'Exercises' && !item.tutorial ? { videoExperiment: true } : page === 'Home' ? { videoCheckIn: true } : undefined}
      to={createPageUrl(page, practice ? 'practice=' + practice : page === 'ExperientialGames' ? 'game=worry-time' : undefined)}>
      {item.tool || (practice ? title : t(actions[page]))}<ChevronRight className={css.arrow} /></Link>
  </aside>;
}

export default function MemberPlayer({ id, user }) {
  const { t } = useTranslation();
  const { state: navigation } = useLocation();
  const catalog = useCatalog();
  const { ui, byId, locale } = catalog;
  const item = byId.get(id);
  const { state, history } = useLibraryState(user, catalog);
  const bookmarks = useBookmarks(user, ui.mine);
  const poster = useCovers(user.id, item?.tutorial ? 10 : item?.series);
  const checkpoint = useCheckpoint(user, id);
  const open = useCallback((signal, options) => openLibrary(signal, id, { ...options, viewerId: user.id }), [id, user.id]);
  const [add, setAdd] = useState(false);
  const from = /^(series=[1-8]|view=(tutorials|saved|more(?:&topic=[1-3])?|episodes(?:&filter=[1-8])?))$/.test(navigation?.from) ? navigation.from : '';
  const back = <Link className={css.link} to={createPageUrl('Videos', from)}>
    <ChevronRight className={css.back} />{t('video_player.back_to_library')}</Link>;
  useEffect(() => { getScrollContainer().scrollTop = 0; }, [id]);
  if (!item) return <div className={css.root}>{back}<p role="alert">{t('video_player.no_video')}</p></div>;
  const topic = Number(new URLSearchParams(from).get('topic'));
  const queue = item.tutorial ? catalog.guide.tutorials : item.series ? catalog.episodes : topic === item.topic
    ? catalog.originals.filter(film => film.topic === topic) : catalog.originals;
  const index = queue.indexOf(item);
  const related = byId.get(item.related);
  const adjacent = offset => {
    const other = queue[index + offset];
    if (!other) return <span />;
    return <Link className={css.link} to={createPageUrl('VideoPlayer', 'film=' + other.id)} state={{ from }}>
      {offset < 0 && <ChevronRight className={css.back} />}{item.number ? offset < 0 ? ui.prev : ui.next : other.title}
      {offset > 0 && <ChevronRight className={css.arrow} />}</Link>;
  };
  const record = state.get(id);
  return <div className={css.root} dir={locale === 'he' ? 'rtl' : 'ltr'} lang={locale}>
    <div className={css.nav}>
      {back}
      {item.tutorial && from !== 'view=tutorials' &&
        <Link className={css.link} to={createPageUrl('Videos', 'view=tutorials')}>{item.collection}</Link>}
      {item.series && <Link className={css.link}
        to={createPageUrl('Videos', 'series=' + item.series)}>{ui.season} {two(item.series)}</Link>}
    </div>
    {showAppLink(window.location.origin) && <AppPlayerLink id={id} viewerId={user.id} locale={locale} />}
    <div className={item.number ? css.player : css.vertical}>
      <div>
        {history.isLoading ? <p role="status">{t('videos.loading')}</p> :
          <PilotPlayer viewerId={user.id} item={item} open={open} locale={locale} poster={item.tutorial ? poster(item.id) : item.series ? poster(item.number) : undefined}
            resume={playhead(item, record).fraction} onTime={checkpoint.onTime} />}
        <header className={css.movieTitle} data-testid="library-page-header">
          <div className={css.grow}>
            {item.number && <span className={css.kicker}>{numberLabel(item, ui)}</span>}
            <h1>{item.title}</h1>
          </div>
          <Save item={item} bookmarks={bookmarks} /><Save item={item} add={() => setAdd(true)} />
        </header>
        {record?.completed && <p className={css.small}>{t('video_player.completed')}</p>}
        <SavedError bookmarks={bookmarks} />
        {(checkpoint.failed || history.isError) && <p role="alert">{t('tools_stage5.video_progress_error')}
          <button className={css.link} onClick={checkpoint.failed ? checkpoint.retry : () => history.refetch()}>
            {t('tools_stage5.retry')}</button></p>}
      </div>
      <div>
        {item.number && <PracticeAction item={item} ui={ui} locale={locale} />}
        <Link className={css.more} to={createPageUrl('VideoPlayer', 'film=' + related.id)} state={{ from }}>
          <span className={css.grow}>
            <span className={css.kicker}>{item.series ? ui.explore + ' · ' + ui.subtitleLanguages : ui.related}</span>
            <strong>{related.title}</strong>
          </span>
          <ChevronRight className={css.arrow} />
        </Link>
      </div>
    </div>
    <nav className={css.nav}>{adjacent(-1)}{adjacent(1)}</nav>
    <AddToPlaylistModal isOpen={add} onClose={() => setAdd(false)} video={item} />
  </div>;
}
