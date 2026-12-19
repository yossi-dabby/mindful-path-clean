// Only use the server status validated by requestAccountAccess. The separate
// reviewer flag controls professional forms, never these self-guided exercises.
export function isPracticeEligible(status, userId) {
  return !!userId && status?.user_id === userId && status.eligible === true &&
    status.adult_status === 'confirmed' && status.deletion_pending !== true;
}
