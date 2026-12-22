import { KeepDraft } from '../../ui/ReloadDraft';
import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, Check, Copy, MessageCircle, Pencil, Printer, Target, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import PremiumDialog from '../../ui/PremiumDialog';
import { practiceLinks } from '../practiceReviewPack';
import { createPageUrl } from '../../../utils';
import * as problemSolving from './exercise';
import * as guideExercise from '../selfPractice/guides/guideExercise';
import * as taskStart from '../selfPractice/taskStart';
import paths from './paths.webp';
import ui from './practice.module.css';

export function Landscape({ scene, mini = false, image = paths }) {
  return (
    <div className={mini ? ui.thumbnail : ui.art} aria-hidden="true">
      <div className={ui.picture} data-scene={scene}><img src={image} alt="" /></div>
    </div>
  );
}

function Field({ name, label, form, wide = false, limit = 120, required = false, placeholder, hideLabel = false }) {
  const Input = wide ? 'textarea' : 'input';
  const invalid = form.error?.[0] === name;
  return (
    <label className={ui.field}>
      <span className={hideLabel ? 'sr-only' : undefined}>{label}</span>
      <Input name={name} autoComplete="off" spellCheck={false} dir="auto" maxLength={limit}
        required={required} placeholder={placeholder}
        value={form.data[name]} onChange={e => form.change(name, e.target.value)}
        aria-invalid={invalid} aria-describedby={invalid ? 'practice-error' : undefined} />
    </label>
  );
}

function Comparison({ form, copy, choose }) {
  return (
    <div className={ui.pair} role="group" aria-label={copy.q3}>
      {[0, 1].map(i => {
        const title = i ? form.data.b : form.data.a;
        return (
          <div className={ui.option} data-chosen={form.choice === i} key={i}>
            <button type="button" name={'choice' + i} aria-pressed={form.choice === i}
              aria-label={copy.choose + ' · ' + title} onClick={() => choose(i)}
              aria-describedby={form.error ? 'practice-error' : undefined}>
              <Landscape scene={i ? 'eve' : 'day'} mini />
              <span className={ui.radio}>{form.choice === i && <Check aria-hidden="true" />}</span>
              <bdi>{title}</bdi>
            </button>
            <Field name={'p' + i} label={copy.plus} form={form} />
            <Field name={'m' + i} label={copy.minus} form={form} />
          </div>
        );
      })}
    </div>
  );
}

function ProblemFields({ step, form, copy, action, choose }) {
  const { data, choice } = form;
  const selected = choice === 0 ? data.a : data.b;
  return (
    <>
      {step === 1 && (
        <>
          <Field name="problem" label={copy.desired} form={form} wide limit={310} />
          <Field name="date" label={copy.when} form={form} />
        </>
      )}
      {step === 2 && (
        <>
          <div className={ui.plan}><small>{copy.desired}</small><p dir="auto">{data.problem}</p></div>
          <Field name="a" label={copy.first} form={form} limit={74} />
          <Field name="b" label={copy.second} form={form} limit={74} />
        </>
      )}
      {step === 3 && <Comparison form={form} copy={copy} choose={choose} />}
      {step === 4 && (
        <>
          <div className={ui.plan}><small>{copy.selected}</small><p dir="auto">{selected}</p></div>
          <Field name={action} label={copy.action} form={form} wide limit={260} />
          <Field name="check" label={copy.check} form={form} limit={140} />
        </>
      )}
    </>
  );
}

function TaskFields({ step, form, copy }) {
  const name = ['task', 'action', 'prep', 'when'][step - 1];
  return (
    <>
      <Field name={name} label={copy[name]} form={form} required={step !== 3} hideLabel={step === 4} wide
        limit={step === 4 ? 120 : 200} placeholder={copy.hint + ' · ' + copy['example' + step]} />
      {step === 4 && (
        <Field name="backup" label={copy.small} form={form} wide limit={200}
          placeholder={copy.hint + ' · ' + copy.example5} />
      )}
    </>
  );
}

function GuideField({ step, form, copy, exampleMode }) {
  const [question, example] = copy.prompts[step - 1];
  return (
    <>
      {exampleMode
        ? step === 1 && <p>{copy.example12}</p>
        : <p>{copy.hint} · {example}</p>}
      <Field name={guideExercise.fields[step - 1]} label={question} form={form}
        required hideLabel wide limit={200} />
    </>
  );
}

function Review({ rows }) {
  return (
    <dl className={ui.recap}>
      {rows.map(([label, value], i) => (
        <div key={i}><dt>{label}</dt><dd dir="auto">{value}</dd></div>
      ))}
    </dl>
  );
}

export default function ExerciseDialog({ slot, restored, language, copy, example, session, onExit, task = false, image }) {
  const guided = !!copy.guideId;
  const exercise = guided ? guideExercise : task ? taskStart : problemSolving;
  const { answers, draftFor, editAnswer, recap, validateStep } = exercise;
  const [step, setStep] = useState(restored?.step || 1);
  const [edits, setEdits] = useState(restored?.edits || {});
  const [choice, setChoice] = useState(example ? 0 : restored?.choice ?? -1);
  const [requestId] = useState(() => slot && (restored?.requestId || crypto.randomUUID()));
  const snapshot = React.useMemo(() => ({ edits, step, choice, requestId }), [edits, step, choice, requestId]);
  const [submitted, setSubmitted] = useState(false);
  const leave = () => { slot?.clear(requestId); onExit(); };
  const [error, setError] = useState(null);
  const [panel, setPanel] = useState('');
  const [draft, setDraft] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState({});
  const heading = useRef(null);
  const editor = useRef(null);
  const lock = useRef(false);
  const mounted = useRef(true);
  const data = answers(example, edits, copy);
  const action = task ? 'action' : 'action' + choice;
  const comparison = !task && step === 3;
  const summary = step === 5;
  const rows = summary ? recap(copy, data, choice) : [];
  const title = panel ? copy[panel] : summary ? copy.summary
    : guided ? copy.prompts[step - 1][0] : copy['q' + step];

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    heading.current?.closest('[role="dialog"]')?.scrollTo?.(0, 0);
  }, [step, panel]);

  function change(name, value) {
    setEdits(previous => editAnswer(previous, name, value));
    if (name === (choice === 0 ? 'a' : 'b') || (name === 'problem' && !value.trim())) setChoice(-1);
    setError(null);
  }
  function go(next) {
    setStep(next);
    setNotice('');
    setError(null);
  }
  function forward() {
    const invalid = validateStep(step, data, choice, language);
    if (invalid) {
      setError(invalid);
      heading.current?.closest('article')?.querySelector('[name="' + invalid[0] + '"]')?.focus();
    } else go(step + 1);
  }
  function show(kind) {
    setPanel(kind);
    setNotice('');
    setDraft(['journal', 'chat', 'goal'].includes(kind) ? draftFor(kind, copy, data, choice) : '');
  }
  function close() {
    if (!lock.current) show(panel ? '' : 'reset');
  }
  async function confirm() {
    if (lock.current || !draft.trim()) return;
    lock.current = true;
    setBusy(true);
    setNotice('');
    try {
      if (panel === 'chat') {
        await navigator.clipboard.writeText(draft.trim());
        if (mounted.current) setNotice('copied');
        return;
      }
      slot?.clear(requestId);
      setSubmitted(true);
      const result = await session.save(panel, draft);
      if (!mounted.current) return;
      if (result === 'saved' || (panel === 'goal' && result === 'unknown')) {
        setOutcome(previous => ({ ...previous, [panel]: result }));
        show('');
      } else if (result === 'unavailable') {
        // The account or entitlement may have changed since the first screen.
        setEdits({});
        show('unavailable');
      } else setNotice(result === 'unknown' ? 'unknown' : 'fail');
    } catch {
      if (!mounted.current) return;
      if (panel === 'chat') {
        editor.current?.focus();
        editor.current?.select();
        setNotice('copyerror');
      } else setNotice('fail');
    } finally {
      lock.current = false;
      if (mounted.current) setBusy(false);
    }
  }

  function print() {
    try { window.print(); } catch { setNotice('noPrint'); }
  }

  const form = { data, choice, change, error };
  const hint = step === 1 ? copy.example1 : step === 2 ? copy.example3 + ' / ' + copy.example4
    : step === 4 ? copy['example' + (9 + choice)] + ' ' + copy.example11 : '';
  const scene = task ? ['fork', 'end', 'day', 'eve', 'eve'][step - 1]
    : summary ? 'end' : step === 1 ? 'day' : step === 2 ? 'fork' : choice ? 'eve' : 'end';
  const actions = [
    ['goal', Target, 'savedGoal'], ['journal', BookOpen, 'savedJournal'], ['chat', MessageCircle],
  ];

  return (
    <PremiumDialog label={copy.heading} className={ui.overlay}
      onClose={panel === 'unavailable' ? leave : close} localEscape>
      <div className={ui.root} lang={language} dir={language === 'he' ? 'rtl' : 'ltr'}>
        <article className={panel || comparison ? ui.single : ui.frame}>
          {!panel && !comparison && <Landscape scene={guided ? copy.scene : scene} image={image} />}
          <div className={ui.content}>
            {!panel && (
              <>
                {!summary && <progress className={ui.progress} value={step} max="4" aria-label={copy.heading} />}
                <div className={ui.row}>
                  <strong>{summary ? copy.heading : copy.step.replace('#', String(step))}{task && example && ' · ' + copy.hint}</strong>
                  <button type="button" className={ui.link} onClick={close}><X aria-hidden="true" />{copy.stop}</button>
                </div>
              </>
            )}
            {task && !panel && !summary && step > 1 && (
              <div className={ui.plan}>
                <small>{guided ? copy.prompts[step - 2][0] : copy.task}</small>
                <p dir="auto">{guided ? data[guideExercise.fields[step - 2]] : data.task}</p>
              </div>
            )}
            <h2 ref={heading} tabIndex={-1}>{summary && !panel && <Check aria-hidden="true" />}{title}</h2>
            {!panel && !summary && (
              <>
                {!guided && <p>{copy['help' + step]}{example && step === 1 ? ' ' + copy.example12 : ''}</p>}
                {guided ? <GuideField step={step} form={form} copy={copy} exampleMode={example} />
                  : task ? <TaskFields step={step} form={form} copy={copy} /> : (
                  <ProblemFields step={step} form={form} copy={copy} action={action}
                    choose={i => { setChoice(i); setError(null); }} />
                )}
                {!task && hint && <details key={step}><summary>{copy.hint}</summary><p>{hint}</p></details>}
                {error && <p id="practice-error" role="alert" className={ui.error}>{copy[error[1]]}</p>}
                <div className={ui.row}>
                  <button type="button" className={ui.link} onClick={() => step === 1 ? close() : go(step - 1)}>{copy.back}</button>
                  {task && !guided && step === 3 && (
                    <button type="button" className={ui.link} onClick={() => { change('prep', ''); go(4); }}>{copy.skip}</button>
                  )}
                  <button type="button" className={ui.primary} onClick={forward}>{step === 4 ? copy.finish : copy.next}</button>
                </div>
                {step === 1 && <small>{copy.private}</small>}
              </>
            )}
            {!panel && summary && (
              <>
                {example && copy.exampleNote && Object.keys(edits).length === 0 && <p>{copy.exampleNote}</p>}
                {!copy.exampleNote && <p>{copy.success}</p>}
                <div className={ui.plan}>
                  <strong dir="auto">{data[action]}</strong>
                  {task && !guided && <p dir="auto">{data.when}</p>}
                  {task && !guided && data.backup.trim() && <p>{copy.backup} · <bdi>{data.backup}</bdi></p>}
                  {data.check && <p dir="auto">{data.check}</p>}
                </div>
                {copy.exampleNote && <p><small>{copy.reflection}</small><br />{copy.success}</p>}
                <details><summary>{copy.recap}</summary><Review rows={rows} /></details>
                {actions.map(([kind, Icon, saved]) => (
                  <button key={kind} type="button" className={ui.action} disabled={!!outcome[kind]} onClick={() => show(kind)}>
                    {outcome[kind] === 'saved' ? <Check aria-hidden="true" /> : <Icon aria-hidden="true" />}
                    {outcome[kind] === 'unknown' ? copy.unknown : outcome[kind] ? copy[saved] : copy[kind]}
                  </button>
                ))}
                <button type="button" className={ui.action} onClick={print}><Printer aria-hidden="true" />{copy.print}</button>
                <button type="button" className={ui.secondary} onClick={() => go(task ? 1 : 4)}><Pencil aria-hidden="true" />{copy.edit}</button>
                <small>{copy.private}</small>
                <div className={ui.print}><h2>Mindful Path · {copy.heading}</h2><Review rows={rows} /></div>
              </>
            )}
            {slot && !submitted && !example && <div hidden={!!panel}>
              <KeepDraft slot={slot} language={language} restored={restored} value={snapshot} />
            </div>}
            {panel === 'reset' && (
              <>
                <p>{copy.resetbody}</p>
                <button type="button" className={ui.primary} onClick={() => show('')}>{copy.resume}</button>
                <button type="button" className={ui.secondary} onClick={leave}>{copy.stop}</button>
              </>
            )}
            {panel === 'unavailable' && <button type="button" className={ui.primary} onClick={leave}>{copy.stop}</button>}
            {['chat', 'goal', 'journal'].includes(panel) && (
              <>
                <p>{panel === 'chat' ? copy.share : copy.selecttext}</p>
                <textarea ref={editor} aria-label={copy[panel]} autoComplete="off" spellCheck={false} dir="auto"
                  disabled={busy} rows={panel === 'journal' ? 9 : 4} maxLength={panel === 'journal' ? 4200 : 420}
                  value={draft} onChange={e => { setDraft(e.target.value); setNotice(''); }} />
                <p>{panel === 'chat' ? copy.paste : copy.confirm}</p>
                <button type="button" className={ui.primary} aria-busy={busy} disabled={busy || !draft.trim()} onClick={confirm}>
                  {panel === 'chat' && <Copy aria-hidden="true" />}{panel === 'chat' ? copy.copy : copy.save}
                </button>
                {panel === 'chat' && (
                  <Link className={ui.action} to={createPageUrl(practiceLinks(task ? 'start' : 'solve').agent)}>
                    <MessageCircle aria-hidden="true" />{copy.openChat}
                  </Link>
                )}
                <button type="button" className={ui.secondary} disabled={busy} onClick={close}>{copy.cancel}</button>
              </>
            )}
            {notice && <p role="status" className={notice === 'copied' ? ui.kicker : ui.error}>{copy[notice]}</p>}
          </div>
        </article>
      </div>
    </PremiumDialog>
  );
}
