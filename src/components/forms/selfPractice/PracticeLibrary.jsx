import { ux } from '@/lib/uxCopy';
import { catalogEvidence } from '@/lib/catalogEvidence';
import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlarmClock, CheckCircle2, Clock, Clock3, Cloud, Compass, Footprints, Hand, Heart, HeartHandshake, Layers, LayoutGrid, Leaf, Lightbulb, ListOrdered, MessageCircle, MessageCircleQuestion, Moon, Pause, Pencil, RefreshCw, RotateCcw, Route, Smartphone, Smile, Sprout, Star, TreeDeciduous, Umbrella, Waypoints } from 'lucide-react';
import { practiceLocale } from '../practiceReviewPack';
import PracticePilot from '../problemSolving/ProblemSolvingPilot';
import { Landscape } from '../problemSolving/ExerciseDialog';
import { problemSolvingCopy } from '../problemSolving/copy';
import { practiceEntry, practiceSearch } from './practiceEntry';
import { libraryCopy } from './libraryCopy';
import { groups, groupLabels } from './topicGroups';
import { guideCopy } from './guides';
import routines from './routines.webp';
import balance from './balance.webp';
import garden from './garden.webp';
import collection from './collection.webp';
import ui from '../problemSolving/practice.module.css';
import shelf from './library.module.css';

const artwork = {
  solve: { scene: 'fork', duration: '3–5', Icon: Route },
  start: { scene: 'fork', image: garden, duration: '2–4', Icon: Footprints },
  time: { scene: 'fork', image: collection, duration: '3–5', Icon: Clock3 },
  enjoy: { scene: 'end', image: collection, duration: '2–3', Icon: Heart },
  listen: { scene: 'day', image: collection, duration: '3–5', Icon: MessageCircleQuestion },
  values: { scene: 'eve', image: collection, duration: '2–4', Icon: Star },
  cue: { scene: 'fork', image: routines, duration: '2–3', Icon: AlarmClock },
  adjust: { scene: 'end', image: routines, duration: '3–4', Icon: Waypoints },
  routine: { scene: 'day', image: routines, duration: '2–4', Icon: Sprout },
  direction: { scene: 'eve', image: routines, duration: '3–4', Icon: Compass },
  strengths: { scene: 'fork', image: balance, duration: '3–5', Icon: TreeDeciduous },
  screen: { scene: 'end', image: balance, duration: '2–4', Icon: Smartphone },
  alternatives: { scene: 'day', image: balance, duration: '2–4', Icon: Pencil },
  balance: { scene: 'eve', image: balance, duration: '3–4', Icon: RefreshCw },
  enough: { scene: 'end', image: garden, duration: '3–5', Icon: CheckCircle2 },
  kindness: { scene: 'day', image: garden, duration: '3–5', Icon: HeartHandshake },
  control: { scene: 'day', duration: '3–5', Icon: Cloud },
  repair: { scene: 'eve', image: garden, duration: '3–5', Icon: RotateCcw },
  request: { scene: 'end', duration: '3–5', Icon: MessageCircle },
  decline: { scene: 'fork', image: balance, duration: '3–5', Icon: Hand },
  pause: { scene: 'eve', duration: '3–5', Icon: Pause },
  feedback: { scene: 'day', image: collection, duration: '3–5', Icon: Lightbulb },
  feelings: { scene: 'day', image: garden, duration: '3–5', Icon: Smile },
  overload: { scene: 'end', image: routines, duration: '3–5', Icon: Layers },
  disappointment: { scene: 'day', duration: '3–5', Icon: Umbrella },
  winddown: { scene: 'eve', image: balance, duration: '3–5', Icon: Moon },
};

function Card({ card, copy, common, search }) {
  const { image, scene, duration, Icon } = artwork[card.id];
  const featured = card.id === 'start';
  const label = featured ? common.start : copy.open;
  return (
    <article className={shelf.card} data-topic={card.id}>
      <div className={shelf.banner}>
        <Landscape scene={scene} image={image} />
        <span className={shelf.clock}><Clock aria-hidden="true" /><bdi dir="ltr">{duration}</bdi> {copy.minutes}</span>
        {groups.emotions.includes(card.id) && <span className={shelf.badge}>{copy.badge}</span>}
      </div>
      <div className={shelf.description}>
        <h2>{card.title}</h2>
        <p>{card.goal}</p>
        <div className={shelf.foot}>
          <Link className={featured ? ui.primary : ui.secondary}
            to={{ search: practiceSearch(card.id, search) }} state={{ fromPracticeLibrary: true }}
            aria-label={label + ' · ' + card.title}>
            <Icon aria-hidden="true" />{label}
          </Link>
          <small><ListOrdered aria-hidden="true" />{common.total}</small>
        </div>
      </div>
    </article>
  );
}

// Only the topic travels in the URL. Changing topic or account unmounts the session.
export default function PracticeLibrary({ user, locale, topic, backButton }) {
  const { search, state } = useLocation();
  const navigate = useNavigate();
  const language = practiceLocale(locale);
  const copy = libraryCopy[language];
  const entry = practiceEntry[language];
  const common = problemSolvingCopy[language];
  const selected = copy?.cards.find(card => topic === card.id);
  const [group, setGroup] = useState('all');
  const root = useRef(null);
  useEffect(() => {
    root.current?.focus({ preventScroll: true });
    root.current?.scrollIntoView?.({ block: 'start' });
  }, [topic]);

  if (!copy || !user?.id) return null;
  const visible = copy.cards.filter(card => !groups[group] || groups[group].includes(card.id));
  const art = selected && artwork[selected.id];
  const promptSet = selected?.steps ? guideCopy(selected, copy.start)
    : selected?.id === 'start' ? { ...copy.start, heading: selected.title, one: selected.title, two: '' }
    : null;
  return (
    <section ref={root} className={ui.root + ' ' + shelf.library} tabIndex={-1} lang={language} dir={language === 'he' ? 'rtl' : 'ltr'}
      aria-label={entry.title} data-testid="self-practice-library" {...catalogEvidence('practice', language, copy.cards.map(card => [card.id, card.title]))}>
      {!selected ? (
        <>
          {backButton}
          <header className={shelf.header}>
            <h1><Leaf aria-hidden="true" />{entry.title}<Leaf aria-hidden="true" /></h1>
            <p>{ux(language, 'practice')}</p>
          </header>
          <div className={shelf.filters} role="group" aria-label={entry.title}>
            {Object.keys(groups).map(key => (
              <button type="button" key={key} aria-pressed={key === group} onClick={() => setGroup(key)}>
                {groupLabels[language][key]} <bdi>{groups[key]?.length ?? copy.cards.length}</bdi>
              </button>
            ))}
          </div>
          <div className={shelf.grid}>
            {visible.map(card => <Card key={card.id} {...{ card, copy, common, search }} />)}
          </div>
        </>
      ) : (
        <>
          <button type="button" className={shelf.back} onClick={() => state?.fromPracticeLibrary
            ? navigate(-1) : navigate({ search: practiceSearch('library', search) }, { replace: true })}>
            <LayoutGrid aria-hidden="true" />{copy.back}
          </button>
          <PracticePilot key={selected.id + language} user={user} locale={language}
            task={promptSet ? { ...promptSet, reflection: copy.reflection, duration: art.duration, minutes: copy.minutes, scene: art.scene } : undefined}
            image={art.image} />
        </>
      )}
    </section>
  );
}
