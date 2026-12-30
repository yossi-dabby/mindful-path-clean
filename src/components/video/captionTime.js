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

// MP01's original two-line cue announces the second phrase before it is spoken.
// Refine the loaded track itself so native fullscreen and inline playback agree.
// Only the reviewed versions qualify. A revised source track takes precedence.
export function alignRiverCaption(track, film, language, Cue = globalThis.VTTCue) {
  if (film !== 'MP01' || !['he', 'en'].includes(language) || !Cue) return;
  const lines = language === 'he'
    ? ['ליד הנהר חולף בריצה', 'גור כלבים עם מקל בפה.']
    : ['Down by the river,', 'a puppy trots past with a stick.'];
  const original = Array.from(track.cues || []).find(cue =>
    cue.startTime === 88.06 && cue.endTime === 91.868 &&
    cue.text?.replace(/\u200f/g, '').trim().split(/\s+/).join(' ') === lines.join(' '));
  if (!original) return;
  const mark = language === 'he' ? '\u200f' : '';
  const splitAt = 89.44;
  const added = [];
  try {
    const first = new Cue(original.startTime, splitAt, mark + lines[0]);
    const second = new Cue(splitAt, original.endTime, mark + lines[1]);
    for (const cue of [first, second]) {
      track.addCue(cue);
      added.push(cue);
    }
    track.removeCue(original);
  } catch {
    // Read-only and partially supported tracks retain the source subtitle.
    for (const cue of added) {
      try { track.removeCue(cue); } catch { /* The track may have detached. */ }
    }
  }
}
