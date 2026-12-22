import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Bookmark, ChevronRight, Clapperboard, Clock, LayoutGrid, List, Play, Plus, Search, Sprout } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/lib/AuthContext';
import { createPageUrl } from '@/utils';
import BotanicalAccent from '@/components/brand/BotanicalAccent';
import CreatePlaylistModal from '@/components/playlists/CreatePlaylistModal';
import AddToPlaylistModal from '@/components/playlists/AddToPlaylistModal';
import PullToRefresh from '@/components/utils/PullToRefresh';
import VideoThumbnail from '@/components/video/VideoThumbnail';
import { isPilotAdmin, pilotLabels } from '@/components/video/pilot';
import { matches, stamp, suggested, two } from '@/components/video/catalog';
import { useBookmarks, useCatalog, useCovers, useLibraryState } from '@/components/video/useLibrary';
import { Save, SavedError, Track, Watched } from '@/components/video/LibraryControls';
import css from '@/components/video/library.module.css';

const seasons = [1, 2, 3];
const library = query => createPageUrl('Videos', query);
const movie = id => createPageUrl('VideoPlayer', 'film=' + id);

function SeriesCard({ n, rows, ui, state, cover }) {
  const count = rows.filter(v => state.get(v.id)?.completed).length;
  const current = suggested(rows, state);
  const watching = state.get(current.id)?.progress;
  return <Link className={css.card} to={library('series=' + n)}>
    <span className={css.cover}><img src={cover} alt="" />
      <span className={css.badge}>{ui.season} {two(n)}</span></span>
    <span className={css.cardText}>
      <strong>{ui.covers[n - 1]}</strong>
      <span className={css.small}><Clapperboard size={15} />{ui.duration}</span>
      <span className={css.bottom}>
        <span className={css.grow}>{count === 7 ? <Watched ui={ui} /> : count ? <bdi>{count} / 7</bdi>
          : watching ? ui.episode + ' ' + two(current.number) : ui.ready}
          <span className={css.blocks}>{rows.map(row => <Track key={row.id}
            progress={state.get(row.id)?.completed ? 100 : state.get(row.id)?.progress} />)}</span>
        </span>
        <ChevronRight className={css.arrow} />
      </span>
    </span>
  </Link>;
}

function Row({ item, ui, state, bookmarks, user, add, from, locale }) {
  const current = state.get(item.id);
  const cover = useCovers(user.id, item.series);
  return <article className={css.row} data-film={item.id}>
    <Link className={css.item} to={movie(item.id)} state={{ from }}>
      {item.series ? <span className={css.thumb}><img loading="lazy" src={cover(item.number)} alt="" />
        <bdi>{stamp(item.duration)}</bdi></span> : <span className={css.icon}><Play /></span>}
      <span className={css.grow}>
        <span className={css.small}>{item.series
          ? ui.season + ' ' + two(item.series) + ' · ' + ui.episode + ' ' + two(item.number)
          : <><bdi>{stamp(item.duration)}</bdi> · {pilotLabels(locale).audio}</>}</span>
        <strong>{item.title}</strong>
        {current?.completed ? <Watched ui={ui} /> : current?.progress > 0 &&
          <><bdi>{stamp(current.progress * item.duration / 100)}</bdi><Track progress={current.progress} /></>}
      </span>
    </Link>
    <Save item={item} bookmarks={bookmarks} />
    <Save item={item} add={add} />
  </article>;
}

function VideoLibrary({ user, preview }) {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const [search, setSearch] = useState('');
  const [create, setCreate] = useState(false);
  const [selected, setSelected] = useState(null);
  const catalog = useCatalog();
  const { ui, episodes, originals, items, locale } = catalog;
  const { state, history, videos, extras } = useLibraryState(user, catalog);
  const bookmarks = useBookmarks(user, ui.mine);
  const cover = useCovers(user.id, 0);
  const season = Number(params.get('series'));
  const series = seasons.includes(season) ? season : 0;
  const view = params.get('view');
  const archive = view === 'more', saved = view === 'saved', list = view === 'episodes';
  const term = search.trim();
  const home = !term && !series && !archive && !saved;
  const group = series ? episodes.filter(ep => ep.series === series) : episodes;
  const active = suggested(group, state);
  const picture = useCovers(user.id, active.number > 1 && !series && home ? active.series : null);
  const current = state.get(active.id);
  const playing = current?.progress && !current.completed;
  const filtered = term ? items.filter(v => matches(v, term, ui))
    : saved ? items.filter(v => bookmarks.saved.has(v.id)) : archive ? originals : group;
  const pilot = pilotLabels(locale);
  const filter = Number(params.get('filter'));
  const from = series ? 'series=' + series : list && seasons.includes(filter)
    ? 'view=episodes&filter=' + filter : saved || archive || list ? 'view=' + view : '';
  const show = home && list && seasons.includes(filter) ? filtered.filter(v => v.series === filter) : filtered;
  const otherVideos = home || term ? extras.filter(row => !term || matches(row, term, ui)) : [];
  const waitingForVideos = (home || term) && videos.isLoading;
  const heading = term ? ui.results : saved ? ui.mine : archive ? ui.more : series || list ? ui.episodes : ui.our;
  function row(item) {
    return <Row key={item.id} {...{ item, ui, state, bookmarks, user, from, locale }} add={setSelected} />;
  }
  return <PullToRefresh queryKeys={['videos', 'allVideoProgress', 'videoBookmarks', 'videoCovers']}>
    <div className={css.root} dir={locale === 'he' ? 'rtl' : 'ltr'} lang={locale}>
      <header className={css.top} data-testid="library-page-header">
        <h1>{ui.title}<BotanicalAccent className="botanical-title-art" /></h1>
        <label className={css.search}><Search size={17} />
          <input type="search" value={search} onChange={event => setSearch(event.target.value)}
            aria-label={t('tools_stage5.search_videos')} placeholder={t('tools_stage5.search_videos')} /></label>
        <Link className={css.saved} aria-label={ui.mine} to={library(saved ? '' : 'view=saved')} onClick={() => setSearch('')}>
          <Bookmark size={18} fill={saved ? 'currentColor' : 'none'} /><span>{ui.mine}</span></Link>
        <div className={css.lists}>
          <Link className={css.link} to={createPageUrl('Playlists')}><List size={17} />{t('videos.my_playlists')}</Link>
          <button className={css.link} onClick={() => setCreate(true)}><Plus size={16} />{t('videos.new_button')}</button>
        </div>
      </header>
      {!home && <Link className={css.link} onClick={() => setSearch('')} to={library()}>
        <ChevronRight className={css.back} />{t('video_player.back_to_library')}</Link>}
      <SavedError bookmarks={bookmarks} />
      {waitingForVideos && <p role="status">{t('videos.loading')}</p>}
      {[history, videos].map((result, i) => result.isError && <p role="alert" key={i}>
        {t('tools_stage5.load_error')} <button className={css.link} onClick={() => result.refetch()}>{t('tools_stage5.retry')}</button></p>)}
      {(home || (series && !term)) && <section className={css.hero}>
        <div className={css.art}>
          <img alt="" src={series ? cover('cover' + series) : active.number === 1 ? cover('hero0') : picture(active.number)} />
          <span className={css.badge}>{ui.season} {two(active.series)}</span>
        </div>
        <div className={css.intro}>
          <div className={css.kicker}>{playing ? <Clock size={17} /> : <Sprout size={17} />}
            {series ? ui.duration : (playing ? ui.continue : current?.completed ? ui.again : active.number === 1 ? ui.start : ui.next)
              + ' · ' + ui.episode + ' ' + two(active.number)}</div>
          <h2>{series ? ui.covers[series - 1] : active.title}</h2>
          <p>{series ? ui.stories[series - 1] : active.story}</p>
          {!!playing && <div className={css.bottom}><Track progress={playing} />
            <bdi dir="ltr">{stamp(playing * 1.8)} / 03:00</bdi></div>}
          <div className={css.actions}>
            <Link className={css.primary} to={movie(active.id)} state={{ from }}>
              <Play size={17} fill="currentColor" />{playing ? ui.continue : current?.completed ? ui.again : ui.play}</Link>
            {!series && <Save item={active} bookmarks={bookmarks} />}
          </div>
        </div>
      </section>}
      <div className={css.head}>
        <h2>{heading}</h2><small>{home ? ui.total : show.length + otherVideos.length}</small>
        {home && <div className={css.switcher}>
          <Link aria-current={!list ? 'page' : undefined} to={library()}><LayoutGrid size={15} />{ui.series}</Link>
          <Link aria-current={list ? 'page' : undefined} to={library('view=episodes')}><List size={16} />{ui.episodes}</Link>
        </div>}
      </div>
      {home && list && <div className={css.filters}>{[0, ...seasons].map(n =>
        <Link key={n} aria-current={filter === n ? 'page' : undefined} to={library('view=episodes&filter=' + n)}>
          {n ? ui.season + ' ' + two(n) : ui.all}</Link>)}</div>}
      {home && !list ? <div className={css.cards}>{seasons.map(n => <SeriesCard key={n} n={n}
        rows={episodes.filter(v => v.series === n)} ui={ui} state={state} cover={cover('cover' + n)} />)}</div>
        : <div className={css.rows}>{show.map(row)}
          {!show.length && !otherVideos.length && !waitingForVideos && !(term && videos.isError) &&
            <p role="status">{saved && !term ? bookmarks.disabled ? t('videos.loading') : ui.empty
              : t('tools_stage5.no_matches')}</p>}
        </div>}
      {home && <Link className={css.more} to={library('view=more')}>
        <Clapperboard /><span className={css.grow}><strong>{ui.more}</strong><br />{ui.english}</span>
        <ChevronRight className={css.arrow} /></Link>}
      {archive && !term && <p className={css.small}>{ui.english}</p>}
      {home && preview && <Link className={css.link} to={createPageUrl('VideoPlayer', 'pilot=mp01')}>
        <Play size={16} />{pilot.preview} · 01 · {pilot.title}</Link>}
      {/* Respect separately configured Base44 videos without duplicating migrated films. */}
      {otherVideos.map(video =>
        <div className={css.row} key={video.id}>
          <Link className={css.item} to={createPageUrl('VideoPlayer', new URLSearchParams({
            videoId: video.id, title: video.title, videoUrl: video.videoUrl }).toString())}>
            <span className={css.thumb}><VideoThumbnail video={video} /></span>{video.title}</Link>
          <Save item={video} add={setSelected} />
        </div>)}
      <CreatePlaylistModal isOpen={create} onClose={() => setCreate(false)} />
      <AddToPlaylistModal isOpen={!!selected} onClose={() => setSelected(null)} video={selected} />
    </div>
  </PullToRefresh>;
}

export default function Videos() {
  const auth = useAuth();
  if (!auth.isAuthenticated || !auth.user?.id || !auth.user.email || auth.user.mp_account_deletion_pending) return null;
  return <VideoLibrary key={auth.user.id} user={auth.user} preview={isPilotAdmin(auth)} />;
}
