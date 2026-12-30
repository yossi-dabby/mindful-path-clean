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
import { matches, numberLabel, playhead, stamp, suggested, two } from '@/components/video/catalog';
import { useBookmarks, useCatalog, useCovers, useLibraryState } from '@/components/video/useLibrary';
import { Save, SavedError, Track, Watched } from '@/components/video/LibraryControls';
import balance from '@/components/forms/selfPractice/balance.webp';
import css from '@/components/video/library.module.css';

const topics = [1, 2, 3];
const seasons = [1, 2, 3, 4, 5, 6, 7, 8];

function seriesTime(ui, rows) {
  return ui.duration.split(' · ')[0] + ' · ' + stamp(rows.reduce((sum, row) => sum + row.duration, 0));
}
const library = query => createPageUrl('Videos', query);
const movie = id => createPageUrl('VideoPlayer', 'film=' + id);

// Reuse one existing watercolor sheet. No media is opened to render thumbnails.
function TopicArt({ topic, film }) {
  const corner = ['left bottom', 'right top', 'left top', 'right bottom'];
  const position = corner[film ? (Number(film.slice(2)) - 1) % 4 : topic - 1];
  return <span className={css.paint} aria-hidden="true">
    <img loading="lazy" src={balance} alt="" style={{ objectPosition: position, transformOrigin: position }} />
  </span>;
}

function PendingProgress() {
  return <span className={css.pendingProgress} aria-hidden="true" />;
}

function CollectionCard({ n, rows, ui, state, cover, topic = false, pending }) {
  const count = rows.filter(v => state.get(v.id)?.completed).length;
  const current = suggested(rows, state);
  const { percent, elapsed } = playhead(current, state.get(current.id));
  const label = topic ? ui.topics[n - 1] : ui.covers[n - 1];
  return <Link className={css.card} aria-busy={pending} to={library(topic ? 'view=more&topic=' + n : 'series=' + n)}>
    <span className={css.cover}>{topic ? <TopicArt topic={n} /> : <img src={cover} alt="" />}
      <span className={css.badge}>{topic ? rows.length + ' ' + ui.videos : ui.season + ' ' + two(n)}</span></span>
    <span className={css.cardText}>
      <strong>{label}</strong>
      <span className={css.small}><Clapperboard size={15} />{topic
        ? <>{ui.subtitleLanguages} · <bdi>{stamp(rows.reduce((sum, v) => sum + v.duration, 0))}</bdi></> : seriesTime(ui, rows)}</span>
      <span className={css.bottom}>
        <span className={css.grow}>{pending ? <PendingProgress /> : <>
          {count === rows.length ? <Watched ui={ui} /> : percent > 0
          ? <>{topic ? ui.continue : numberLabel(current, ui)} · <bdi>{elapsed}</bdi></>
          : count ? <bdi>{count} / {rows.length}</bdi> : ui.ready}
          <span className={css.blocks}>{rows.map(row => <Track key={row.id}
            progress={state.get(row.id)?.completed ? 100 : state.get(row.id)?.progress} />)}</span>
        </>}</span>
        <ChevronRight className={css.arrow} />
      </span>
    </span>
  </Link>;
}

function Row({ item, ui, state, bookmarks, user, add, from, pending }) {
  const current = state.get(item.id);
  const cover = useCovers(user.id, item.tutorial ? 10 : item.series);
  const { percent, elapsed } = playhead(item, current);
  return <article className={css.row} data-film={item.id} aria-busy={pending}>
    <Link className={css.item} to={movie(item.id)} state={{ from }}>
      <span className={css.thumb}>{item.number ? <img loading="lazy" src={cover(item.tutorial ? item.id : item.number)} alt="" />
        : <TopicArt film={item.id} />}<bdi>{stamp(item.duration)}</bdi></span>
      <span className={css.grow}>
        <span className={css.small}>{item.number
          ? (item.collection || ui.season + ' ' + two(item.series)) + ' · ' + numberLabel(item, ui)
          : ui.topics[item.topic - 1] + ' · ' + ui.subtitleLanguages}</span>
        <strong>{item.title}</strong>
        {pending ? <PendingProgress /> : current?.completed ? <Watched ui={ui} /> : percent > 0 &&
          <><bdi>{elapsed}</bdi><Track progress={percent} /></>}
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
  const { ui, episodes, originals, items, locale, guide } = catalog;
  const { state, history, videos, extras } = useLibraryState(user, catalog);
  const bookmarks = useBookmarks(user, ui.mine);
  const season = Number(params.get('series'));
  const series = seasons.includes(season) ? season : 0;
  const view = params.get('view');
  const tutorials = view === 'tutorials' && !series;
  const archive = view === 'more', saved = view === 'saved', list = view === 'episodes';
  const requested = Number(params.get('topic'));
  const topic = archive && topics.includes(requested) ? requested : null;
  const term = search.trim();
  const home = !term && !series && !archive && !saved && !tutorials;
  const guideArt = useCovers(user.id, home && !list ? 10 : null);
  const group = tutorials ? guide.tutorials : series ? episodes.filter(ep => ep.series === series) : episodes;
  const resume = suggested(home && !list ? items : group, state);
  const active = resume.number || state.get(resume.id)?.progress > 0 ? resume : suggested(group, state);
  const cover = useCovers(user.id, (home && (!list || active.number === 1)) || (series && !term) ? 0 : null);
  // Keep covers0 intact for older app builds.
  const additional = useCovers(user.id, (home && !list) || (series > 3 && !term) ? 9 : null);
  const seasonArt = n => (n > 3 ? additional : cover)('cover' + n);
  const picture = useCovers(user.id, !active.tutorial && active.number > 1 && !series && home ? active.series : null);
  const heroCover = active.tutorial ? guideArt(active.id) : series ? seasonArt(series)
    : active.number === 1 ? cover('hero0') : picture(active.number);
  const current = state.get(active.id);
  const { percent: playing, elapsed } = playhead(active, current);
  const topicRows = n => originals.filter(film => film.topic === n);
  const filtered = term ? items.filter(v => matches(v, term, ui))
    : saved ? items.filter(v => bookmarks.saved.has(v.id)) : archive ? (topic ? topicRows(topic) : originals) : group;
  const pilot = pilotLabels(locale);
  const filter = Number(params.get('filter'));
  const from = tutorials ? 'view=tutorials' : topic ? 'view=more&topic=' + topic : series ? 'series=' + series : list && seasons.includes(filter)
    ? 'view=episodes&filter=' + filter : saved || archive || list ? 'view=' + view : '';
  const show = home && list && seasons.includes(filter) ? filtered.filter(v => v.series === filter) : filtered;
  const otherVideos = home || term ? extras.filter(row => !term || matches(row, term, ui)) : [];
  const waitingForVideos = (home || term) && videos.isLoading;
  // An empty cache is not an empty viewing history. Keep direct navigation
  // available, but never offer the first film as a provisional resume target.
  const pending = history.isLoading;
  const pendingOriginals = pending || videos.isLoading;
  const showHero = home || (Boolean(series) && !term);
  const pendingHero = pending || (home && !list && videos.isLoading);
  const heading = term ? ui.results : tutorials ? guide.title : saved ? ui.mine
    : archive ? (topic ? ui.topics[topic - 1] : ui.more) : series || list ? ui.episodes : ui.our;
  function row(item) {
    return <Row key={item.id} pending={item.topic ? pendingOriginals : pending} {...{ item, ui, state, bookmarks, user, from }} add={setSelected} />;
  }
  return <PullToRefresh queryKeys={['videos', 'allVideoProgress', 'videoBookmarks', 'videoCovers']}>
    <div className={css.root} dir={locale === 'he' ? 'rtl' : 'ltr'} lang={locale}>
      <header className={css.top} data-testid="library-page-header">
        <h1>{t('quick_actions.video_library.title')}<BotanicalAccent className="botanical-title-art" /></h1>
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
      {waitingForVideos && !(showHero && pendingHero) && <p role="status">{t('videos.loading')}</p>}
      {[history, videos].map((result, i) => result.isError && <p role="alert" key={i}>
        {t('tools_stage5.load_error')} <button className={css.link} onClick={() => result.refetch()}>{t('tools_stage5.retry')}</button></p>)}
      {showHero && pendingHero && <section className={css.hero} aria-busy="true">
        <div className={css.art} aria-hidden="true"><img src={series ? seasonArt(series) : balance} alt="" /></div>
        <div className={css.intro}><p role="status">{t('videos.loading')}</p><PendingProgress /></div>
      </section>}
      {showHero && !pendingHero && !history.isLoadingError && <section className={css.hero}>
        <div className={css.art}>
          {active.topic ? <TopicArt film={active.id} /> : <img alt="" src={heroCover} />}
          <span className={css.badge}>{active.topic ? ui.subtitleLanguages : active.collection || ui.season + ' ' + two(active.series)}</span>
        </div>
        <div className={css.intro}>
          <div className={css.kicker}>{playing ? <Clock size={17} /> : <Sprout size={17} />}
            {series ? seriesTime(ui, group) : active.topic ? ui.topics[active.topic - 1] : (playing ? ui.continue : current?.completed ? ui.again : active.number === 1 ? ui.start : ui.next)
              + ' · ' + numberLabel(active, ui)}</div>
          <h2>{series ? ui.covers[series - 1] : active.title}</h2>
          <p>{series ? ui.stories[series - 1] : active.topic ? ui.more : active.story}</p>
          {playing > 0 && <div className={css.bottom}><Track progress={playing} />
            <bdi dir="ltr">{elapsed} / {stamp(active.duration)}</bdi></div>}
          <div className={css.actions}>
            <Link className={css.primary} to={movie(active.id)} state={{ from }}>
              <Play size={17} fill="currentColor" />{playing ? ui.continue : current?.completed ? ui.again : ui.play}</Link>
            {!series && <Save item={active} bookmarks={bookmarks} />}
          </div>
        </div>
      </section>}
      {home && !list && <Link className={css.guide} to={library('view=tutorials')}>
        <img src={guideArt('intro')} alt="" />
        <span className={css.grow}>
          <strong>{guide.title}</strong>
          <span>{guide.summary}</span>
          <span className={css.small}><Clock size={14} /><bdi>{stamp(guide.tutorials.reduce((sum, film) => sum + film.duration, 0))}</bdi>
            {!pending && <bdi>{guide.tutorials.filter(film => state.get(film.id)?.completed).length} / {guide.tutorials.length}</bdi>}
          </span>
        </span>
        <ChevronRight className={css.arrow} />
      </Link>}
      <div className={css.head}>
        <h2>{heading}</h2><small>{home ? ui.total : show.length + otherVideos.length + (archive && !term ? ' ' + ui.videos : '')}</small>
        {home && <div className={css.switcher}>
          <Link aria-current={!list ? 'page' : undefined} to={library()}><LayoutGrid size={15} />{ui.series}</Link>
          <Link aria-current={list ? 'page' : undefined} to={library('view=episodes')}><List size={16} />{ui.episodes}</Link>
        </div>}
      </div>
      {archive && !term && <div className={css.filters}>
        <Link aria-current={!topic ? 'page' : undefined} to={library('view=more')}>{ui.seeAll}</Link>
        {topics.map(n => <Link key={n} aria-current={topic === n ? 'page' : undefined}
          to={library('view=more&topic=' + n)}>{ui.topics[n - 1]}</Link>)}
      </div>}
      {home && list && <div className={css.filters}>{[0, ...seasons].map(n =>
        <Link key={n} aria-current={filter === n ? 'page' : undefined} to={library('view=episodes&filter=' + n)}>
          {n ? ui.season + ' ' + two(n) : ui.all}</Link>)}</div>}
      {home && !list ? <div className={css.cards}>{seasons.map(n => <CollectionCard key={n} n={n}
        rows={episodes.filter(v => v.series === n)} pending={pending} ui={ui} state={state} cover={seasonArt(n)} />)}</div>
        : <div className={css.rows}>{show.map(row)}
          {!show.length && !otherVideos.length && !waitingForVideos && !(term && videos.isError) &&
            <p role="status">{saved && !term ? bookmarks.disabled ? t('videos.loading') : ui.empty
              : t('tools_stage5.no_matches')}</p>}
        </div>}
      {home && <section>
        <div className={css.head}><h2>{ui.more}</h2>
          <Link className={css.link} to={library('view=more')}>{ui.seeAll}<ChevronRight className={css.arrow} /></Link>
        </div>
        <div className={css.cards}>{topics.map(n => <CollectionCard key={n} topic n={n}
          rows={topicRows(n)} pending={pendingOriginals} state={state} ui={ui} />)}</div>
      </section>}
      {home && preview && <Link className={css.link} to={createPageUrl('VideoPlayer', 'pilot=mp01')}>
        <Play size={16} />{pilot.preview} · 01 · {pilot.title}</Link>}
      {/* Respect separately configured Base44 videos without duplicating migrated films. */}
      {otherVideos.map(video =>
        <div className={css.row} key={video.id}>
          <Link className={css.item} to={createPageUrl('VideoPlayer', new URLSearchParams({
            videoId: video.id }).toString())}>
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
