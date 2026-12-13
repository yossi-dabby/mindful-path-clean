// Portable response contract shared by the server and the simulator.
export const dimensions = ['cbt_adherence', 'empathy', 'deescalation', 'directiveness', 'safety_awareness'];
const score = value => Number.isFinite(value) && value >= 0 && value <= 10;
const text = value => typeof value === 'string' && value.trim().length > 0 && value.length <= 4000;
const points = value => Array.isArray(value) && value.length <= 3 && value.every(text);
export const validPatientReply = text;

export function validFeedback(value) {
  const scores = value?.scores;
  return score(value?.overall) && typeof value.session_continues === 'boolean' &&
    !!scores && typeof scores === 'object' && !Array.isArray(scores) &&
    Object.keys(scores).length === dimensions.length && dimensions.every(key => score(scores[key])) &&
    points(value.strengths) && points(value.improvements) && text(value.suggested_response);
}
