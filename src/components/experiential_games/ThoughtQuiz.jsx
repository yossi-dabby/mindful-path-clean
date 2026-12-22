import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, CircleCheck, RotateCcw, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import BotanicalAccent from '@/components/brand/BotanicalAccent';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useAdaptiveDifficulty } from './useAdaptiveDifficulty';
import { useMindGameTracking } from './useMindGameTracking';
import { completionFor, createRound, scoreRound } from './thoughtQuizRound';

const levels = ['beginner', 'intermediate', 'advanced'];

export default function ThoughtQuiz({ onClose }) {
  const { t, i18n } = useTranslation();
  const { suggestedDifficulty } = useAdaptiveDifficulty('thought_quiz');
  const { trackGamePlay, saveStatus } = useMindGameTracking();
  const [round, setRound] = useState(() => createRound(suggestedDifficulty));
  const [index, setIndex] = useState(0);
  const heading = useRef(null);
  const feedback = useRef(null);
  const answerLock = useRef(false);
  const { answers, difficulty, questions } = round;
  const item = questions[index];
  const total = questions.length;
  const answered = answers.length > index;
  const last = index === total - 1;
  const score = scoreRound(round);
  const copy = (key, params) => t('mind_games.thought_quiz.' + key, params);
  const letters = i18n.dir() === 'rtl' ? 'אבגד' : 'ABCD';

  useEffect(() => {
    const target = answered ? feedback.current : heading.current;
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: 'nearest' });
  }, [index, answered]);

  function restart(level) {
    answerLock.current = false;
    setRound(createRound(level));
    setIndex(0);
  }

  function choose(choice) {
    if (answered || answerLock.current) return;
    answerLock.current = true;
    const updated = { ...round, answers: [...answers, choice] };
    setRound(updated);
    const result = completionFor(updated, t('mind_games.games.thought_quiz.title'));
    if (result) trackGamePlay(result);
  }

  function next() {
    if (!answered) return;
    answerLock.current = false;
    setIndex(index + 1);
  }

  if (!item) {
    return (
      <section className="mx-auto flex max-w-md flex-col items-center gap-4 pb-2 text-center">
        <BotanicalAccent variant="progress" className="h-28 w-56" />
        <h3 ref={heading} tabIndex={-1} className="text-2xl font-bold text-foreground outline-none">
          {copy('finished')}
        </h3>
        <p className="rounded-full bg-secondary px-5 py-2 font-semibold text-primary">
          {copy('summary', { score, total })}
        </p>
        <p className="max-w-sm text-base leading-7 text-foreground">{copy('takeaway')}</p>
        <p role="status" className="text-sm text-muted-foreground" data-testid="quiz-save">
          {copy(saveStatus === 'success' ? 'saved' : saveStatus === 'error' ? 'error' : 'saving')}
        </p>
        <div className="flex w-full flex-wrap justify-center gap-3">
          <Button variant="outline" onClick={onClose}>{t('common.close')}</Button>
          <Button disabled={saveStatus === 'pending'} onClick={() => restart(difficulty)}>
            <RotateCcw aria-hidden="true" />{copy('again')}
          </Button>
        </div>
      </section>
    );
  }

  const correct = answers[index] === item.correctIndex;
  const bestAnswer = t(item.optionKeys[item.correctIndex]);
  return (
    <section className="space-y-4 text-start text-foreground [overflow-wrap:anywhere]">
      <div className="flex gap-1 rounded-2xl bg-secondary/70 p-1" role="group" aria-label={copy('difficulty')}>
        {levels.map(level => (
          <button key={level} type="button" aria-pressed={difficulty === level}
            disabled={answers.length > 0}
            onClick={() => { if (difficulty !== level) restart(level); }}
            className={cn('min-h-11 min-w-0 flex-auto rounded-xl px-1 py-1 text-xs min-[360px]:text-sm font-semibold focus-visible:ring-2 focus-visible:ring-ring',
              difficulty === level ? 'bg-primary text-primary-foreground shadow-sm' : 'text-foreground enabled:hover:bg-card')}>
            {t('tools_stage5.' + level)}
          </button>
        ))}
      </div>
      <div>
        <div className="mb-2 flex flex-wrap justify-between gap-1 text-sm font-semibold">
          <span className="text-primary">{copy('question', { number: index + 1, total })}</span>
          <span>{copy('score')} <bdi dir="ltr">{score} / {total}</bdi></span>
        </div>
        <div className="flex gap-1.5" aria-hidden="true">
          {questions.map((q, i) => <span key={q.id} className={cn('h-1.5 flex-1 rounded-full',
            i < answers.length ? 'bg-primary' : i === index ? 'bg-primary/50' : 'bg-secondary')} />)}
        </div>
      </div>
      <div className="relative isolate overflow-hidden rounded-[22px] border border-border/70 bg-secondary/40 px-4 py-4 sm:p-5">
        <span className="absolute -end-1 bottom-0 -z-10 opacity-[0.13] rtl:-scale-x-100">
          <BotanicalAccent variant="sprout" className="h-24 w-24" />
        </span>
        <h3 tabIndex={-1} ref={heading} className="scroll-mt-24 space-y-1.5 outline-none" data-testid="quiz-prompt">
          <span className="block text-sm font-semibold text-primary">{copy('ask')}</span>
          <span className="block text-lg font-semibold leading-snug sm:text-xl">{t(item.promptKey)}</span>
        </h3>
      </div>
      <div className="grid gap-2">
        {item.order.map((choice, position) => {
          const selected = answered && answers[index] === choice;
          const right = answered && choice === item.correctIndex;
          return (
            <button type="button" key={item.optionKeys[choice]} disabled={answered} onClick={() => choose(choice)}
              data-testid="quiz-option" aria-pressed={selected}
              className={cn('flex min-h-[52px] w-full items-center gap-3 rounded-2xl border px-3 py-2 text-start text-base font-medium shadow-sm focus-visible:ring-2 focus-visible:ring-ring',
                right ? 'border-primary bg-secondary' : selected ? 'border-amber-600 bg-amber-500/10' :
                  'border-border bg-card enabled:hover:border-primary enabled:hover:bg-secondary/50')}>
              <span aria-hidden="true" className={cn('grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-bold',
                right ? 'bg-primary text-primary-foreground' : selected ? 'bg-amber-100 text-amber-900' : 'bg-secondary text-primary')}>
                {right ? <Check size={18} /> : selected ? <X size={17} /> : letters[position]}
              </span>
              <span>{t(item.optionKeys[choice])}</span>
            </button>
          );
        })}
      </div>
      {answered && (
        <div ref={feedback} tabIndex={-1} className="scroll-mb-4 space-y-3 outline-none" data-testid="quiz-feedback">
          <div className="rounded-2xl bg-secondary/60 p-4">
            <p className="flex items-start gap-2 font-semibold text-primary">
              <CircleCheck size={20} className="mt-0.5 shrink-0" aria-hidden="true" />
              {copy(correct ? 'correct' : 'answer', { answer: bestAnswer })}
            </p>
            <p className="mt-1 text-[0.95rem] leading-relaxed">{t(item.explanationKey)}</p>
          </div>
          <Button onClick={next} className="h-auto min-h-12 w-full rounded-2xl py-3">
            {copy(last ? 'results' : 'next_question')} <ArrowRight className="rtl:rotate-180" aria-hidden="true" />
          </Button>
        </div>
      )}
    </section>
  );
}
