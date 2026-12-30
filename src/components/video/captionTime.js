// The browser can deliver cuechange late (or only on the next play after
// seeking while paused). The inline band follows the movie's media clock.
// TextTrackCueList is ordered by startTime and can contain overlapping cues.
export function inlineCaption(cues, seconds) {
  if (!cues || !Number.isFinite(seconds)) return '';
  const lines = [];
  for (let i = 0; i < cues.length; i++) {
    const cue = cues[i];
    if (cue.startTime > seconds) break;
    if (seconds < cue.endTime && cue.text) lines.push(cue.text);
  }
  return lines.join(' ');
}
