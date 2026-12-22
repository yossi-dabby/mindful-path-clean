// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { practiceLocales } from '../../src/components/forms/practiceReviewPack';
import { problemSolvingCopy as copies } from '../../src/components/forms/problemSolving/copy';
import { answers, editAnswer, validateStep } from '../../src/components/forms/problemSolving/exercise';
import { practiceSession } from '../../src/components/forms/problemSolving/practiceSave';
import { libraryCopy } from '../../src/components/forms/selfPractice/libraryCopy';
import { practiceEntry, practiceSearch } from '../../src/components/forms/selfPractice/practiceEntry';
import { guideCopy, guideIds } from '../../src/components/forms/selfPractice/guides/index.js';
import { groups, groupLabels } from '../../src/components/forms/selfPractice/topicGroups';
import ExerciseDialog from '../../src/components/forms/problemSolving/ExerciseDialog';

vi.mock('../../src/components/ui/PremiumDialog', () => ({
  default: ({ children }) => React.createElement('div', { role: 'dialog' }, children),
}));

function fixtures() {
  const entities = {
    Goal: { create: vi.fn(async () => ({ id: 'goal1' })) },
    ThoughtJournal: {
      create: vi.fn(async () => ({ id: 'record1' })), filter: vi.fn(), update: vi.fn(),
    },
  };
  const checkAccess = vi.fn(async () => ({
    user_id: 'one', eligible: true, adult_status: 'confirmed', forms_review_allowed: false,
  }));
  const refresh = vi.fn();
  const session = practiceSession({ userId: 'one', email: 'one@example.invalid', entities, checkAccess, refresh });
  return { entities, session, checkAccess, refresh };
}

function taskCopy(language) {
  const library = libraryCopy[language];
  return { ...copies[language], ...library.start, heading: library.cards[1].title };
}

describe('self-guided exercises', () => {
  let host, root, stub;
  const buttons = () => Array.from(host.querySelectorAll('button'));
  const press = async label => {
    const button = buttons().find(el => el.textContent === label);
    expect(button, label).toBeTruthy();
    await act(async () => button.click());
  };
  async function mount(language, example = true, task = false, guide = null) {
    const copy = guide ? { ...copies[language], ...guideCopy(guide, libraryCopy[language].start) }
      : task ? taskCopy(language) : copies[language];
    await act(async () => root.render(React.createElement(MemoryRouter, {
      future: { v7_startTransition: true, v7_relativeSplatPath: true },
    }, React.createElement(ExerciseDialog, {
      language, example, task, copy, session: stub.session, onExit: vi.fn(),
    }))));
  }
  async function fill(field, value) {
    const el = host.querySelector(field);
    const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value').set;
    await act(async () => {
      setter.call(el, value);
      el.dispatchEvent(new Event('input', { bubbles: true }));
    });
  }
  beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
    stub = fixtures();
  });
  afterEach(async () => {
    await act(async () => root.unmount());
    host.remove();
    vi.unstubAllGlobals();
  });

  it.each(practiceLocales)('presents twenty-six interactive topics in %s', language => {
    const library = libraryCopy[language];
    expect(Object.values(practiceEntry[language]).every(text => text.trim())).toBe(true);
    expect(library.cards.map(card => card.id)).toEqual(['solve', 'start', ...guideIds]);
    expect(library.cards).toHaveLength(26);
    expect(new Set(library.cards.map(card => card.title)).size).toBe(26);
    expect(Object.keys(groupLabels[language])).toEqual(Object.keys(groups));
    expect(Object.values(groups).filter(Boolean).flat().sort()).toEqual(library.cards.map(card => card.id).sort());
    expect(library.cards[0].title).toBe([copies[language].one, copies[language].two].join(' '));
    for (const card of library.cards) {
      expect(card.title.trim()).toBeTruthy();
      expect(card.goal.trim()).toBeTruthy();
      expect(card.questions).toBeUndefined();
      if (guideIds.includes(card.id)) expect(card.steps).toHaveLength(4);
      if (['time', 'enjoy', 'listen', 'values', ...groups.thoughts, ...groups.communication, ...groups.emotions].includes(card.id)) {
        expect(card.summary.trim()).toBeTruthy();
        expect(card.success.trim()).toBeTruthy();
      }
    }
    expect(library.reflection.trim()).toBeTruthy();
    expect(groups.thoughts).toEqual(['enough', 'kindness', 'control', 'repair']);
    expect(groups.communication).toEqual(['request', 'decline', 'pause', 'feedback']);
    expect(library.cards.slice(18, 22).map(card => card.id)).toEqual(groups.communication);
    expect(groups.emotions).toEqual(['feelings', 'overload', 'disappointment', 'winddown']);
    expect(library.cards.slice(22).map(card => card.id)).toEqual(groups.emotions);
    for (const card of library.cards.slice(14)) {
      expect(card.exampleNote.trim()).toBeTruthy();
      expect(card.tip.trim()).toBeTruthy();
      expect(guideCopy(card, library.start).sub).toContain(card.tip);
    }
    expect(Object.keys(library.start)).toEqual(Object.keys(libraryCopy.he.start));
    expect(Object.values(library.start).every(text => text.trim())).toBe(true);
    expect(practiceSearch('start', '?language=' + language + '&practice=library'))
      .toBe('?language=' + language + '&practice=start');
  });

  const cases = practiceLocales.flatMap(lang => guideIds.map(id => [lang, id]));
  it.each(cases)('runs the four editable steps and reviews all three drafts in %s for %s', async (lang, id) => {
    const { start, cards } = libraryCopy[lang];
    const card = cards.find(entry => entry.id === id);
    const copy = { ...copies[lang], ...guideCopy(card, start) };
    expect(card.steps).toHaveLength(4);
    expect(new Set(card.steps.map(([question]) => question)).size).toBe(4);
    await mount(lang, true, true, card);
    for (const [i, [question, example]] of card.steps.entries()) {
      expect(question.trim()).toBeTruthy();
      expect(example.trim()).toBeTruthy();
      expect(example.length).toBeLessThanOrEqual(200);
      expect(host.querySelector('h2').textContent).toBe(question);
      expect(host.querySelector('progress').value).toBe(i + 1);
      expect(host.querySelector('textarea').value).toBe(example);
      await press(i === 3 ? copy.finish : copy.next);
    }
    expect(host.querySelector('h2').textContent).toBe(copy.summary);
    if ([...groups.thoughts, ...groups.communication, ...groups.emotions].includes(id)) {
      expect(host.textContent).toContain(card.exampleNote);
      expect(host.textContent).toContain(card.success);
    }
    const action = card.steps[3][1];
    await press(copy.chat);
    expect(host.querySelector('textarea').value).toBe([copy.subtitle, action].join('\n'));
    expect(host.querySelector('a').getAttribute('href')).toBe('/Coach');
    await press(copy.cancel);
    await press(copy.journal);
    const draft = host.querySelector('textarea').value;
    expect(draft).toContain(card.title);
    if (card.exampleNote) expect(draft).not.toContain(card.exampleNote);
    for (const text of card.steps.flat()) expect(draft).toContain(text);
    await press(copy.cancel);
    await press(copy.goal);
    expect(host.querySelector('textarea').value).toBe(action);
    expect(stub.checkAccess).not.toHaveBeenCalled();
    expect(stub.entities.ThoughtJournal.create).not.toHaveBeenCalled();
    expect(stub.entities.Goal.create).not.toHaveBeenCalled();
  });

  it('clears dependent samples, validates blanks and only saves confirmed edits', async () => {
    const { start, cards } = libraryCopy.he;
    const card = cards.find(entry => entry.id === 'cue');
    const copy = { ...copies.he, ...guideCopy(card, start) };
    await mount('he', true, true, card);
    await fill('textarea', 'QA focus');
    await press(copy.next);
    for (const value of ['QA context', 'QA resource', 'QA action']) {
      expect(host.querySelector('textarea').value).toBe('');
      await press(value === 'QA action' ? copy.finish : copy.next);
      expect(host.querySelector('[role=alert]').textContent).toBe(copy.required);
      expect(document.activeElement).toBe(host.querySelector('textarea'));
      await fill('textarea', value);
      await press(value === 'QA action' ? copy.finish : copy.next);
    }
    await press(copy.edit);
    expect(host.querySelector('textarea').value).toBe('QA focus');
    await fill('textarea', 'new focus');
    for (let i = 0; i < 3; i++) await press(copy.next);
    await press(copy.finish);
    await press(copy.journal);
    const draft = host.querySelector('textarea').value;
    for (const value of ['new focus', 'QA context', 'QA resource', 'QA action']) expect(draft).toContain(value);
    for (const [, sample] of card.steps) expect(draft).not.toContain(sample);
    await fill('textarea', 'One <edited> note');
    await press(copy.save);
    await press(copy.goal);
    await fill('textarea', 'One goal');
    await press(copy.save);
    expect(stub.entities.ThoughtJournal.create).toHaveBeenCalledWith(expect.objectContaining({
      situation: '<p>One &lt;edited&gt; note</p>',
    }));
    expect(stub.entities.Goal.create).toHaveBeenCalledWith(expect.objectContaining({ title: 'One goal' }));
    expect(stub.refresh.mock.calls).toEqual([['journal'], ['goal']]);
  });

  it.each(practiceLocales)('completes the task example and reviews drafts in %s', async language => {
    const copy = taskCopy(language);
    await mount(language, true, true);
    expect(host.querySelector('[lang]').dir).toBe(language === 'he' ? 'rtl' : 'ltr');
    for (const step of [1, 2, 3, 4]) {
      expect(host.querySelector('progress').value).toBe(step);
      expect(host.querySelector('h2').textContent).toBe(copy['q' + step]);
      expect(host.querySelector('textarea').value).toBe(copy['example' + step]);
      await press(step === 4 ? copy.finish : copy.next);
    }
    expect(host.textContent).toContain(copy.example5);
    await press(copy.journal);
    const draft = host.querySelector('textarea').value;
    for (let i = 1; i <= 5; i++) expect(draft).toContain(copy['example' + i]);
    await press(copy.cancel);
    await press(copy.chat);
    expect(host.querySelector('a').getAttribute('href')).toBe('/Coach');
    expect(host.querySelector('textarea').value).toBe([copy.subtitle, copy.example2, copy.example4].join('\n'));
    await press(copy.cancel);
    await press(copy.goal);
    expect(host.querySelector('textarea').value).toBe(copy.example2.replace(/\.$/, '') + ' · ' + copy.example4);
    expect(stub.checkAccess).not.toHaveBeenCalled();
    expect(stub.entities.ThoughtJournal.create).not.toHaveBeenCalled();
    expect(stub.entities.Goal.create).not.toHaveBeenCalled();
  });

  it('requires a task, action and time, allows skipping prep and saves only confirmed edits', async () => {
    const copy = taskCopy('en');
    await mount('en', false, true);
    for (const [field, value] of [['task', 'Private task'], ['action', 'Open my notes']]) {
      await fill('textarea', '  ');
      await press(copy.next);
      expect(document.activeElement.name).toBe(field);
      expect(host.querySelector('[role=alert]').textContent).toBe(copy.required);
      await fill('textarea', value);
      await press(copy.next);
    }
    await fill('textarea', 'Do not keep');
    await press(copy.skip);
    await press(copy.finish);
    expect(document.activeElement.name).toBe('when');
    await fill('[name=when]', 'This evening');
    await press(copy.back);
    expect(host.querySelector('[name=prep]').value).toBe('');
    await press(copy.next);
    await press(copy.finish);
    await press(copy.edit);
    expect(host.querySelector('[name=task]').value).toBe('Private task');
    for (let i = 0; i < 3; i++) await press(copy.next);
    await press(copy.finish);
    await press(copy.journal);
    const draft = host.querySelector('textarea').value;
    expect(draft).toContain('Private task');
    expect(draft).not.toContain('Do not keep');
    expect(draft).not.toContain(copy.backup);
    await fill('textarea', 'Only <my> choice');
    await press(copy.save);
    expect(stub.entities.ThoughtJournal.create).toHaveBeenCalledWith(expect.objectContaining({
      entry_type: 'custom', situation: '<p>Only &lt;my&gt; choice</p>',
    }));
    await press(copy.goal);
    expect(host.querySelector('textarea').value).toBe('Open my notes · This evening');
    await fill('textarea', 'My edited plan');
    await press(copy.save);
    expect(stub.entities.Goal.create).toHaveBeenCalledWith(expect.objectContaining({ title: 'My edited plan' }));
    expect(stub.refresh.mock.calls).toEqual([['journal'], ['goal']]);
    for (const label of [copy.savedGoal, copy.savedJournal]) {
      expect(buttons().find(b => b.textContent === label).disabled).toBe(true);
    }
  });

  it('keeps task edits across locales, drops stale examples and clears on access loss', async () => {
    const copy = taskCopy('fr');
    await mount('he', true, true);
    await mount('en', true, true);
    expect(host.querySelector('textarea').value).toBe(taskCopy('en').example1);
    await fill('textarea', 'Personal task');
    await mount('fr', true, true);
    expect(host.querySelector('textarea').value).toBe('Personal task');
    await press(copy.next);
    expect(host.querySelector('textarea').value).toBe('');
    await fill('textarea', 'Read one line');
    await press(copy.next);
    await press(copy.skip);
    expect(host.querySelector('[name=when]').value).toBe('');
    expect(host.querySelector('[name=backup]').value).toBe('');
    await fill('[name=when]', 'Tomorrow');
    await press(copy.finish);
    await press(copy.goal);
    stub.checkAccess.mockResolvedValueOnce({ user_id: 'one', eligible: false, adult_status: 'pending' });
    await press(copy.save);
    expect(host.querySelector('h2').textContent).toBe(copy.unavailable);
    expect(host.textContent).not.toContain('Read one line');
    expect(host.querySelector('textarea')).toBeNull();
    expect(stub.entities.Goal.create).not.toHaveBeenCalled();
  });

  it.each(practiceLocales)('renders all steps and selects the second path in %s', async language => {
    const copy = copies[language];
    expect(Object.keys(copy)).toEqual(Object.keys(copies.he));
    expect(Object.values(copy).every(val => !!val.trim())).toBe(true);
    await mount(language);
    expect(host.querySelector('[lang]').dir).toBe(language === 'he' ? 'rtl' : 'ltr');
    await press(copy.next);
    await press(copy.next);
    await press(copy.example4);
    expect(host.querySelector('[name=choice1]').getAttribute('aria-pressed')).toBe('true');
    await press(copy.next);
    expect(host.querySelector('textarea').value).toBe(copy.example10);
    await press(copy.finish);
    await press(copy.journal);
    expect(host.querySelector('textarea').value).toContain(copy.example10);
    await press(copy.cancel);
    await press(copy.chat);
    const draft = host.querySelector('textarea').value;
    expect(draft).toBe(copy.subtitle + '\n' + copy.example10);
    expect(host.querySelector('a').getAttribute('href')).toBe('/Chat');
    expect(stub.checkAccess).not.toHaveBeenCalled();
    expect(stub.entities.ThoughtJournal.create).not.toHaveBeenCalled();
    expect(stub.entities.Goal.create).not.toHaveBeenCalled();
  });

  it('requires a real choice and preserves edits across back, language and branch changes', async () => {
    const en = copies.en;
    await mount('he', false);
    await press(copies.he.next);
    expect(document.activeElement.name).toBe('problem');
    await fill('textarea', 'My own practice');
    await mount('en', false);
    expect(host.querySelector('textarea').value).toBe('My own practice');
    await press(en.next);
    await fill('[name=a]', 'First');
    await fill('[name=b]', '  FIRST ');
    await press(en.next);
    expect(host.querySelector('[role=alert]').textContent).toBe(en.different);
    await fill('[name=b]', 'Second');
    await press(en.next);
    await press(en.next);
    expect(host.querySelector('[role=alert]').textContent).toBe(en.missing);
    await press('First');
    await press(en.next);
    await press(en.finish);
    expect(host.querySelector('[role=alert]').textContent).toBe(en.acterror);
    await fill('textarea', 'First action');
    await press(en.back);
    await press('Second');
    await press(en.next);
    expect(host.querySelector('textarea').value).toBe('');
    await fill('textarea', 'Second action');
    await press(en.finish);
    await press(en.edit);
    await press(en.back);
    await press('First');
    await press(en.next);
    expect(host.querySelector('textarea').value).toBe('First action');
    await press(en.finish);
    await press(en.goal);
    await fill('textarea', 'Only this');
    expect(stub.entities.Goal.create).not.toHaveBeenCalled();
    await press(en.save);
    expect(stub.entities.Goal.create).toHaveBeenCalledWith({
      title: 'Only this', category: 'behavioral', progress: 0, status: 'active',
    });
    expect(buttons().find(b => b.textContent === en.savedGoal).disabled).toBe(true);
    await press(en.journal);
    await fill('textarea', 'Private <strong>literal</strong>');
    await press(en.save);
    expect(stub.entities.ThoughtJournal.create).toHaveBeenCalledWith({
      situation: '<p>Private &lt;strong&gt;literal&lt;/strong&gt;</p>',
      entry_type: 'custom', template_id: 'mindful-path-self-practice', client_request_id: expect.any(String),
    });
    expect(stub.refresh.mock.calls).toEqual([['goal'], ['journal']]);
  });

  it('drops stale example material but not edited answers', () => {
    const edits = editAnswer({ p0: 'Mine' }, 'a', 'New idea');
    const data = answers(true, edits, copies.en);
    expect([data.p0, data.m0, data.action0, data.check]).toEqual(['Mine', '', '', '']);
    expect(data.action1).toBe(copies.en.example10);
    expect(validateStep(4, data, 0, 'en')[1]).toBe('acterror');
    expect(answers(true, editAnswer({}, 'date', 'Today'), copies.he).action0).toBe('');
  });

  it.each([false, true])('allows confirmed adults independently of forms review (%s)', async reviewer => {
    const { session, checkAccess, entities } = stub;
    checkAccess.mockResolvedValue({ user_id: 'one', eligible: true, adult_status: 'confirmed', forms_review_allowed: reviewer });
    expect(await session.allowed()).toBe(true);
    expect(entities.Goal.create).not.toHaveBeenCalled();
    expect(await session.save('goal', 'My action')).toBe('saved');
    expect(await session.save('journal', 'My notes')).toBe('saved');
    expect(checkAccess).toHaveBeenCalledTimes(3);
  });

  it.each([
    { adult_status: 'pending', eligible: false },
    { adult_status: 'declined', eligible: false },
    { adult_status: 'pending', eligible: true },
    { adult_status: 'confirmed', eligible: false },
    { adult_status: 'confirmed', eligible: true, deletion_pending: true },
    { adult_status: 'confirmed', eligible: true, user_id: 'two' },
    {},
  ])('fails closed before starting or writing even with a reviewer flag, %j', async status => {
    const { session, checkAccess, entities } = stub;
    checkAccess.mockResolvedValue({ user_id: 'one', forms_review_allowed: true, ...status });
    expect(await session.allowed()).toBe(false);
    expect(await session.save('goal', 'X')).toBe('unavailable');
    expect(await session.save('journal', 'Y')).toBe('unavailable');
    expect(entities.Goal.create).not.toHaveBeenCalled();
    expect(entities.ThoughtJournal.create).not.toHaveBeenCalled();
  });

  it('blocks closed, revoked and wrong-user requests, including late authorization', async () => {
    const { session, checkAccess, entities } = stub;
    checkAccess.mockResolvedValueOnce({ user_id: 'two', eligible: true, adult_status: 'confirmed', forms_review_allowed: true })
      .mockResolvedValueOnce({ user_id: 'one', eligible: false, adult_status: 'declined' });
    expect(await session.save('goal', 'X')).toBe('unavailable');
    expect(await session.save('journal', 'Y')).toBe('unavailable');
    const late = session.save('goal', 'X');
    session.close();
    expect(await late).toBe('unavailable');
    expect(await session.save('journal', 'Y')).toBe('blocked');
    expect(entities.Goal.create).not.toHaveBeenCalled();
    expect(entities.ThoughtJournal.create).not.toHaveBeenCalled();
    expect(checkAccess.mock.calls).toEqual(Array(3).fill([{ action: 'status' }, 'one']));
  });

  it('does not double-submit or blindly repeat an unconfirmed goal', async () => {
    stub.entities.Goal.create.mockRejectedValueOnce(new Error('lost response'));
    const first = stub.session.save('goal', 'X');
    expect(await stub.session.save('goal', 'X')).toBe('blocked');
    expect(await first).toBe('unknown');
    expect(await stub.session.save('goal', 'X')).toBe('blocked');
    expect(stub.entities.Goal.create).toHaveBeenCalledTimes(1);
    expect(stub.refresh).not.toHaveBeenCalled();
  });

  it('uses the journal request ID to recover a lost response without a second create', async () => {
    const journal = stub.entities.ThoughtJournal;
    journal.create.mockRejectedValueOnce(new Error('lost response'));
    expect(await stub.session.save('journal', 'A')).toBe('unknown');
    const requestId = journal.create.mock.calls[0][0].client_request_id;
    journal.filter.mockResolvedValueOnce([{ id: 'r', client_request_id: requestId, created_by: 'one@example.invalid' }]);
    journal.update.mockResolvedValueOnce({ id: 'r' });
    expect(await stub.session.save('journal', 'B')).toBe('saved');
    expect(journal.filter).toHaveBeenCalledWith({ created_by: 'one@example.invalid', client_request_id: requestId });
    expect(journal.update).toHaveBeenCalledWith('r', { entry_type: 'custom', template_id: 'mindful-path-self-practice', situation: '<p>B</p>' });
    expect(journal.create).toHaveBeenCalledTimes(1);
    expect(await stub.session.save('journal', 'B')).toBe('blocked');
  });
});
