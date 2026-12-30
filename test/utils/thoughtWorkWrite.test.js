import { describe, expect, it, vi } from 'vitest';
import { thoughtWorkSave } from '../../src/lib/thoughtWorkWrite.js';

function fixture() {
  const data = { situation: 'A situation', emotions: ['sad'], emotion_ratings: { anxiety: 2 } };
  const extract = vi.fn(async () => ({ data: { success: true, data } }));
  const journal = { create: vi.fn(async row => ({ ...row, id: 'a' })), filter: vi.fn(), update: vi.fn() };
  const active = vi.fn(() => true);
  const offer = thoughtWorkSave({ ownerId: 'owner', conversationId: 'chat', extract, journal, active });
  return { offer, extract, journal, active, data, save: () => offer.run(() => {}) };
}

describe('A single thought work save offer', () => {
  it.each([503, 504])('reconciles a lost %s acknowledgement with the original owner and operation', async status => {
    const { save, journal, extract } = fixture();
    journal.create.mockRejectedValueOnce({ status });
    await expect(save()).rejects.toMatchObject({ status });
    const req = journal.create.mock.calls[0][0].client_request_id;
    expect(req).toBeTruthy();
    journal.filter.mockResolvedValueOnce([{ id: 'wrong', created_by_id: 'other', client_request_id: req }]);
    await expect(save()).rejects.toMatchObject({ code: 'JOURNAL_SAVE_UNCONFIRMED' });
    journal.filter.mockResolvedValueOnce([{ id: 'saved', created_by_id: 'owner', client_request_id: req }]);
    await save();
    expect(journal.filter).toHaveBeenCalledWith({ created_by_id: 'owner', client_request_id: req });
    expect(extract).toHaveBeenCalledTimes(1);
    expect(journal.create).toHaveBeenCalledTimes(1);
    expect(journal.update).not.toHaveBeenCalled();
  });
  it('stops on incomplete extraction and allows recovery without writing placeholders', async () => {
    const { save, journal, extract } = fixture();
    extract.mockResolvedValueOnce({ data: { success: false } }).mockResolvedValueOnce({ data: { success: true, data: { situation: ' ' } } });
    await expect(save()).rejects.toThrow();
    await expect(save()).rejects.toThrow();
    expect(journal.create).not.toHaveBeenCalled();
    await Promise.all([save(), save()]);
    expect(journal.create).toHaveBeenCalledTimes(1);
  });
  it.each([0, 2])('keeps anxiety %s separate from global intensity', async anxiety => {
    const { save, journal, data } = fixture();
    data.emotion_ratings.anxiety = anxiety;
    await save();
    const row = journal.create.mock.calls[0][0];
    expect(row.emotion_ratings.anxiety).toBe(anxiety);
    expect(row).not.toHaveProperty('emotion_intensity');
  });
  it('does not start a write if the user leaves during extraction', async () => {
    const { save, journal, active } = fixture();
    const result = save();
    active.mockReturnValue(false);
    await expect(result).rejects.toThrow();
    expect(journal.create).not.toHaveBeenCalled();
  });
});

it('prepares one editable draft without creating a journal entry and commits only approved text', async () => {
  const { offer, extract, journal } = fixture();
  const [draft] = await Promise.all([offer.preview(), offer.preview()]);
  expect(extract).toHaveBeenCalledTimes(1);
  expect(journal.create).not.toHaveBeenCalled();
  const save = () => offer.run(() => {}, { ...draft, situation: 'My revision' });
  await Promise.all([save(), save()]);
  expect(journal.create).toHaveBeenCalledTimes(1);
  expect(journal.create.mock.calls[0][0].situation).toBe('My revision');
  expect(extract).toHaveBeenCalledTimes(1);
});

it('supports manual entry after extraction fails without saving blank drafts', async () => {
  const { offer, extract, journal } = fixture();
  extract.mockRejectedValueOnce(new Error('offline'));
  await expect(offer.preview()).rejects.toThrow();
  await expect(offer.run(() => {}, { situation: '  ' })).rejects.toThrow();
  expect(journal.create).not.toHaveBeenCalled();
  await offer.run(() => {}, { situation: 'Entered manually' });
  expect(journal.create).toHaveBeenCalledTimes(1);
  expect(extract).toHaveBeenCalledTimes(1);
});
