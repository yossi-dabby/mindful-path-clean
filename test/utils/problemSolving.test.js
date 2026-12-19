// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { practiceLocales } from '../../src/components/forms/practiceReviewPack';
import { problemSolvingCopy as copies } from '../../src/components/forms/problemSolving/copy';
import { answers, editAnswer, validateStep } from '../../src/components/forms/problemSolving/exercise';
import { practiceSession } from '../../src/components/forms/problemSolving/practiceSave';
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
  const checkAccess = vi.fn(async () => ({ user_id: 'one', forms_review_allowed: true }));
  const refresh = vi.fn();
  const session = practiceSession({ userId: 'one', email: 'one@example.invalid', entities, checkAccess, refresh });
  return { entities, session, checkAccess, refresh };
}

describe('problem-solving exercise', () => {
  let host, root, stub;
  const buttons = () => Array.from(host.querySelectorAll('button'));
  const press = async label => {
    const button = buttons().find(el => el.textContent === label);
    expect(button, label).toBeTruthy();
    await act(async () => button.click());
  };
  async function mount(language, example = true) {
    await act(async () => root.render(React.createElement(MemoryRouter, {
      future: { v7_startTransition: true, v7_relativeSplatPath: true },
    }, React.createElement(ExerciseDialog, {
      language, example, copy: copies[language], session: stub.session, onExit: vi.fn(),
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
      entry_type: 'custom', client_request_id: expect.any(String),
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

  it('blocks closed, revoked and wrong-user requests, including late authorization', async () => {
    const { session, checkAccess, entities } = stub;
    checkAccess.mockResolvedValueOnce({ user_id: 'two', forms_review_allowed: true })
      .mockResolvedValueOnce({ user_id: 'one', forms_review_allowed: false });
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
    expect(journal.update).toHaveBeenCalledWith('r', { entry_type: 'custom', situation: '<p>B</p>' });
    expect(journal.create).toHaveBeenCalledTimes(1);
    expect(await stub.session.save('journal', 'B')).toBe('blocked');
  });
});
