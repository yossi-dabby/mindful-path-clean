import { describe, expect, it, vi } from 'vitest';
import { startStarterPath, readStarterPath, starterPathNeedsSetup, starterPathDay, validateStarterExercise } from '../../src/lib/starterPathLifecycle.js';

const preferences = { concerns: ['stress'], goals: ['Synthetic goal'] };
let next = 0;
function fixture(initial = []) {
  const rows = [...initial];
  const entity = {
    list: vi.fn(async () => rows),
    create: vi.fn(async data => { const row = { id: 'new', ...data }; rows.push(row); return row; }),
    update: vi.fn(async (id, data) => Object.assign(rows.find(row => row.id === id), data)),
  };
  const owner = 'synthetic-' + (++next);
  return { entity, rows, start: (isCurrent) => startStarterPath(entity, owner, preferences, isCurrent) };
}

describe('starter path first-run lifecycle', () => {
  it('starts and saves personalization together without a User profile write', async () => {
    const f = fixture();
    const path = await f.start();
    expect(path).toMatchObject({ current_day: 1, completed: false, personalization: preferences });
    expect(await readStarterPath(f.entity)).toEqual(path);
    expect(starterPathNeedsSetup(path)).toBe(false);
  });
  it('coalesces a rapid repeated start', async () => {
    const f = fixture();
    await Promise.all([f.start(), f.start(), f.start()]);
    expect(f.entity.create).toHaveBeenCalledTimes(1);
  });
  it('does not start if loading existing paths failed', async () => {
    const f = fixture();
    f.entity.list.mockRejectedValueOnce(new Error('offline'));
    await expect(f.start()).rejects.toThrow('offline');
    expect(f.entity.create).not.toHaveBeenCalled();
    await expect(f.start()).resolves.toHaveProperty('id');
  });
  it('can retry a definitively rejected start', async () => {
    const f = fixture();
    f.entity.create.mockRejectedValueOnce({ status: 403 });
    await expect(f.start()).rejects.toEqual({ status: 403 });
    await expect(f.start()).resolves.toHaveProperty('id');
    expect(f.entity.create).toHaveBeenCalledTimes(2);
  });
  it('reconciles a create whose acknowledgement was lost', async () => {
    const f = fixture();
    const create = f.entity.create.getMockImplementation();
    f.entity.create.mockImplementationOnce(async data => { await create(data); throw new Error('lost'); });
    await expect(f.start()).rejects.toThrow('lost');
    await expect(f.start()).resolves.toHaveProperty('id');
    expect(f.entity.create).toHaveBeenCalledTimes(1);
  });
  it('does not blindly repeat an uncertain create with no visible record', async () => {
    const f = fixture();
    f.entity.create.mockRejectedValueOnce(new Error('unknown'));
    await expect(f.start()).rejects.toThrow('unknown');
    await expect(f.start()).rejects.toThrow('STARTER_PATH_SAVE_UNCONFIRMED');
    expect(f.entity.create).toHaveBeenCalledTimes(1);
  });
  it('reuses an existing started path without overwriting progress', async () => {
    const f = fixture([{ id: 'old', current_day: 4, day_exercises: { 1: 'saved' } }]);
    expect(await f.start()).toMatchObject({ current_day: 4 });
    expect(f.entity.update).not.toHaveBeenCalled();
    expect(f.entity.create).not.toHaveBeenCalled();
  });
  it('starts an existing unstarted row rather than creating a duplicate', async () => {
    const f = fixture([{ id: 'old', current_day: 0 }]);
    expect(await f.start()).toMatchObject({ id: 'old', current_day: 1 });
    expect(f.entity.create).not.toHaveBeenCalled();
  });
  it('does not issue a write after account switch or unmount', async () => {
    const f = fixture();
    let current = true;
    f.entity.list.mockImplementationOnce(async () => { current = false; return []; });
    await expect(f.start(() => current)).rejects.toThrow('AUTH_REQUIRED');
    expect(f.entity.create).not.toHaveBeenCalled();
  });
  it('distinguishes missing and invalid path days and malformed AI exercise output', () => {
    expect(starterPathNeedsSetup(null)).toBe(true);
    expect(starterPathDay({ current_day: 8 })).toBeNull();
    expect(starterPathDay({ current_day: 3 })).toBe(3);
    expect(() => validateStarterExercise({ introduction: 'only intro' })).toThrow();
    expect(validateStarterExercise({ introduction: 'intro', main_prompt: 'task', guidance: 'guide' })).toBeTruthy();
  });
});
