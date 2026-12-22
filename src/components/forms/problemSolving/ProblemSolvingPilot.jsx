import { RestoreDraft } from '../../ui/ReloadDraft';
import { reloadSlot } from '../../../lib/reloadDraft';
import React, { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useLocation } from 'react-router-dom';
import { BookOpen, Clock, Leaf, ListOrdered } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { requestAccountAccess } from '@/lib/accountAccess';
import { emitInvalidation } from '@/components/utils/crossTabSync';
import { practiceLocale } from '../practiceReviewPack';
import { problemSolvingCopy } from './copy';
import { practiceSession } from './practiceSave';
import ExerciseDialog, { Landscape } from './ExerciseDialog';
import ui from './practice.module.css';

// The parent checks adult eligibility and remounts this boundary on account changes.
export default function PracticePilot({ user, locale, task, image }) {
  const language = practiceLocale(locale);
  const copy = task ? { ...problemSolvingCopy[language], ...task } : problemSolvingCopy[language];
  const id = task?.guideId || (task ? 'start-task' : 'problem-solving');
  const slot = React.useMemo(() => reloadSlot(user?.id, 'practice:' + id + ':' + language), [user?.id, id, language]);
  const { hash } = useLocation();
  const query = useQueryClient();
  const current = useRef(null);
  const cover = useRef(null);
  const [exercise, setExercise] = useState(null);
  const [state, setState] = useState('idle');

  useEffect(() => {
    // Future lesson links can point at this one card without entering any answers.
    if (hash === '#problem-solving') {
      cover.current?.focus({ preventScroll: true });
      cover.current?.scrollIntoView({ block: 'start' });
    }
  }, [hash]);

  function clear() {
    current.current?.close();
    current.current = null;
    setExercise(null);
    setState('idle');
  }

  useEffect(() => {
    window.addEventListener('pagehide', clear);
    return () => {
      current.current?.close();
      current.current = null;
      window.removeEventListener('pagehide', clear);
    };
  }, []);

  if (!copy || !user?.id) return null;

  async function start(example, restored = null) {
    if (current.current) return;
    const session = practiceSession({
      userId: user.id,
      email: user.email,
      checkAccess: requestAccountAccess,
      entities: base44.entities,
      refresh(kind) {
        const keys = kind === 'goal'
          ? [['allGoals'], ['recentGoals'], ['activeGoals'], ['goals']]
          : [['thoughtJournals'], ['journalCount']];
        keys.push(['memberActivity']);
        keys.forEach(queryKey => query.invalidateQueries({ queryKey }));
        emitInvalidation(keys);
      },
    });
    current.current = session;
    setState('busy');
    const granted = await session.allowed();
    if (current.current !== session) return;
    if (!granted) {
      session.close();
      current.current = null;
      setState('unavailable');
      return;
    }
    setState('idle');
    setExercise({ session, example, restored, slot: example ? null : slot });
  }

  const busy = state === 'busy';
  const dir = language === 'he' ? 'rtl' : 'ltr';
  return (
    <section className={ui.root} id={id} ref={cover} tabIndex={-1}
      lang={language} dir={dir} aria-label={copy.heading} data-testid={id + '-pilot'}>
      <div className={ui.cover}>
        <Landscape scene={task?.scene || 'fork'} image={image} />
        <div className={ui.intro}>
          <div className={ui.kicker}><Leaf aria-hidden="true" />{copy.app}{!task && ' · ' + copy.heading}</div>
          <h2>{copy.one}{copy.two && <> <span>{copy.two}</span></>}</h2>
          <p>{copy.sub}</p>
          <div className={ui.meta}>
            <span>
              <Clock aria-hidden="true" />
              {task ? <bdi><bdi dir="ltr">{task.duration}</bdi> {task.minutes}</bdi> : <bdi>{copy.time}</bdi>}
            </span>
            <span><ListOrdered aria-hidden="true" />{copy.total}</span>
          </div>
          {!exercise && <RestoreDraft slot={slot} language={language} disabled={busy} restore={value => start(false, value)} />}
          <button type="button" className={ui.primary} disabled={busy} aria-busy={busy} onClick={() => start(false)}>
            {copy.start}
          </button>
          <button type="button" className={ui.secondary} disabled={busy} onClick={() => start(true)}>
            <BookOpen aria-hidden="true" />{copy.demo}
          </button>
          {task && <small>{copy.example12}</small>}
          {state === 'unavailable' && <p role="alert" className={ui.error}>{copy.unavailable}</p>}
        </div>
      </div>
      {exercise && <ExerciseDialog {...exercise} task={!!task} image={image} language={language} copy={copy} onExit={clear} />}
    </section>
  );
}
