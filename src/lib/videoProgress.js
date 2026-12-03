// Serialize same-account/video writes in this JS session, including reopened
// players. Provider reads and updates are not an atomic compare-and-swap.
const pending = new Map();
const uncertain = new Set();
const clamp = value => Number.isFinite(value) ? Math.max(0, Math.min(100, Math.floor(value))) : 0;
export function videoPercent(currentTime, duration) {
  if (!Number.isFinite(currentTime) || !Number.isFinite(duration) || duration <= 0) return null;
  return clamp(currentTime / duration * 100);
}
export async function readVideoProgress(entity, ownerEmail, videoId) {
  if (!ownerEmail || !videoId) return null;
  const rows = await entity.filter({ created_by: ownerEmail, video_id: videoId }, '-updated_date', 100);
  if (!Array.isArray(rows) || rows.length >= 100 || rows.some(row =>
    !row?.id || row.created_by !== ownerEmail || row.video_id !== videoId
  )) throw new Error('Video progress is unavailable');
  // Old duplicate records can exist. Read the greatest confirmed progress
  // without deleting or merging unrelated records.
  return rows.reduce((best, row) => !best ||
    (row.completed === true && best.completed !== true) ||
    (Boolean(row.completed) === Boolean(best.completed) && clamp(row.progress) > clamp(best.progress))
      ? row : best, null);
}
export function saveVideoProgress(entity, { ownerEmail, videoId, progress, completed, isCurrent = () => true }) {
  if (!ownerEmail || !videoId) return Promise.reject(new Error('Video account is unavailable'));
  const key = JSON.stringify([ownerEmail, videoId]);
  const job = (pending.get(key) || Promise.resolve()).catch(() => {}).then(async () => {
    if (!isCurrent()) return null;
    const current = await readVideoProgress(entity, ownerEmail, videoId);
    if (!isCurrent()) return null;
    const value = Math.max(clamp(current?.progress), clamp(progress));
    const done = current?.completed === true || completed === true || value >= 95;
    if (current) {
      uncertain.delete(key);
      if (clamp(current.progress) >= value && Boolean(current.completed) === done) return current;
      return entity.update(current.id, { progress: value, completed: done, last_watched_at: new Date().toISOString() });
    }
    // Never blindly repeat a create whose response might have been lost.
    if (uncertain.has(key)) throw new Error('Video progress save is unconfirmed');
    uncertain.add(key);
    try {
      const result = await entity.create({ video_id: videoId, progress: value, completed: done, last_watched_at: new Date().toISOString() });
      if (!result?.id) throw new Error('Video progress save is unconfirmed');
      uncertain.delete(key);
      return result;
    } catch (error) {
      if ([400, 401, 403, 422, 429].includes(Number(error?.status ?? error?.response?.status))) uncertain.delete(key);
      throw error;
    }
  });
  pending.set(key, job);
  job.finally(() => { if (pending.get(key) === job) pending.delete(key); }).catch(() => {});
  return job;
}
