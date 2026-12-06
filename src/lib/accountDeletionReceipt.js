let receipt = null;
const listeners = new Set();
export const getAccountDeletionReceipt = () => receipt;
export function subscribeAccountDeletionReceipt(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
export function presentAccountDeletionReceipt(result) {
  if (result?.success !== true || result.accountDeleted !== true) {
    throw new Error('Account deletion was not confirmed.');
  }
  if (!listeners.size) return false;
  receipt = {
    filesPending: result.fileDeletionPending === true,
    requestId: /^[a-zA-Z0-9_-]{1,100}$/.test(result.fileDeletionRequestId || '') ? result.fileDeletionRequestId : null,
    providerConfirmed: result.providerConversationErasure === 'confirmed',
    providerRequestId: /^[a-zA-Z0-9_-]{1,100}$/.test(result.providerErasureRequestId || '') ? result.providerErasureRequestId : null,
  };
  listeners.forEach(listener => listener());
  return true;
}
