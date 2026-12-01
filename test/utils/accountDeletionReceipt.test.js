import { beforeEach, describe, expect, it, vi } from 'vitest';

describe('account deletion receipt', () => {
  beforeEach(() => vi.resetModules());
  it('does not claim success for partial or ambiguous responses', async () => {
    const store = await import('../../src/lib/accountDeletionReceipt.js');
    const listener = vi.fn();
    const unsubscribe = store.subscribeAccountDeletionReceipt(listener);
    for (const response of [null, {}, { success: true }, { accountDeleted: true }, { success: false, accountDeleted: true }]) {
      expect(() => store.presentAccountDeletionReceipt(response)).toThrow();
    }
    expect(listener).not.toHaveBeenCalled();
    expect(store.getAccountDeletionReceipt()).toBeNull();
    unsubscribe();
  });
  it('shows only safe follow-up metadata and does not infer provider erasure', async () => {
    const store = await import('../../src/lib/accountDeletionReceipt.js');
    const listener = vi.fn();
    const unsubscribe = store.subscribeAccountDeletionReceipt(listener);
    expect(store.presentAccountDeletionReceipt({ success: true, accountDeleted: true, fileDeletionPending: true, fileDeletionRequestId: 'qa-123', email: 'synthetic@example.test', deletedByEntity: { private: 12 } })).toBe(true);
    expect(store.getAccountDeletionReceipt()).toEqual({ filesPending: true, requestId: 'qa-123', providerConfirmed: false });
    expect(listener).toHaveBeenCalledOnce();
    unsubscribe();
  });
  it('falls back to sign-out without a mounted receipt view', async () => {
    const store = await import('../../src/lib/accountDeletionReceipt.js');
    expect(store.presentAccountDeletionReceipt({ success: true, accountDeleted: true })).toBe(false);
    expect(store.getAccountDeletionReceipt()).toBeNull();
  });
});
