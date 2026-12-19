import React, { useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BookOpen, Clock, Footprints, LayoutGrid, Leaf, ListOrdered, Route } from 'lucide-react';
import { practiceLocale } from '../practiceReviewPack';
import PracticePilot from '../problemSolving/ProblemSolvingPilot';
import { Landscape } from '../problemSolving/ExerciseDialog';
import { problemSolvingCopy } from '../problemSolving/copy';
import { practiceEntry, practiceSearch } from './practiceEntry';
import { libraryCopy } from './libraryCopy';
import garden from './garden.webp';
import collection from './collection.webp';
import ui from '../problemSolving/practice.module.css';
import shelf from './library.module.css';

const artwork = {
  solve: { scene: 'fork', duration: '3–5', Icon: Route },
  start: { scene: 'fork', image: garden, duration: '2–4', Icon: Footprints },
  time: { scene: 'fork', image: collection, duration: '3–5', Icon: BookOpen },
  enjoy: { scene: 'end', image: collection, duration: '2–3', Icon: BookOpen },
  listen: { scene: 'day', image: collection, duration: '3–5', Icon: BookOpen },
  values: { scene: 'eve', image: collection, duration: '2–4', Icon: BookOpen },
};

function Card({ card, copy, common, search }) {
  const { image, scene, duration, Icon } = artwork[card.id];
  const featured = card.id === 'start';
  const label = featured ? common.start : card.questions ? copy.preview : copy.open;
  return (
    <article className={shelf.card} data-topic={card.id}>
      <div className={shelf.banner}>
        <Landscape scene={scene} image={image} />
        <span className={shelf.clock}><Clock aria-hidden="true" /><bdi dir="ltr">{duration}</bdi> {copy.minutes}</span>
        {featured && <span className={shelf.badge}>{copy.badge}</span>}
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

function Preview({ card, copy }) {
  const { image, scene } = artwork[card.id];
  return (
    <article className={ui.cover} data-testid="practice-preview">
      <Landscape scene={scene} image={image} />
      <div className={ui.intro}>
        <div className={ui.kicker}><BookOpen aria-hidden="true" />{copy.preview}</div>
        <h2>{card.title}</h2>
        <p>{card.goal}</p>
        <div className={ui.plan}><strong>{copy.example}</strong><p>{card.example}</p></div>
        <details>
          <summary>{copy.steps}</summary>
          <ol className={shelf.questions}>{card.questions.map(q => <li key={q}>{q}</li>)}</ol>
        </details>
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
  const root = useRef(null);
  useEffect(() => {
    root.current?.focus({ preventScroll: true });
    root.current?.scrollIntoView?.({ block: 'start' });
  }, [topic]);

  if (!copy || !user?.id) return null;
  const isTask = selected?.id === 'start';
  return (
    <section ref={root} className={ui.root + ' ' + shelf.library} tabIndex={-1} lang={language} dir={language === 'he' ? 'rtl' : 'ltr'}
      aria-label={entry.title} data-testid="self-practice-library">
      {!selected ? (
        <>
          {backButton}
          <header className={shelf.header}>
            <h1><Leaf aria-hidden="true" />{entry.title}<Leaf aria-hidden="true" /></h1>
            <p>{entry.intro}</p>
          </header>
          <div className={shelf.grid}>
            {copy.cards.map(card => <Card key={card.id} {...{ card, copy, common, search }} />)}
          </div>
        </>
      ) : (
        <>
          <button type="button" className={shelf.back} onClick={() => state?.fromPracticeLibrary
            ? navigate(-1) : navigate({ search: practiceSearch('library', search) }, { replace: true })}>
            <LayoutGrid aria-hidden="true" />{copy.back}
          </button>
          {selected.questions ? <Preview key={selected.id} card={selected} copy={copy} /> : (
            <PracticePilot key={selected.id} user={user} locale={language}
              task={isTask ? { ...copy.start, heading: selected.title, one: selected.title, two: '',
                duration: artwork.start.duration, minutes: copy.minutes } : undefined}
              image={isTask ? garden : undefined} />
          )}
        </>
      )}
    </section>
  );
}
