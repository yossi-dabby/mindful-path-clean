import { expect, it } from 'vitest';
import { alignRiverCaption, inlineCaption } from '../../src/components/video/captionTime';

class Cue {
  constructor(startTime, endTime, text) { Object.assign(this, { startTime, endTime, text }); }
}

function fixture(text) {
  const cues = [new Cue(83, 85, 'previous'), new Cue(88.06, 91.868, text), new Cue(92, 94, 'next')];
  return {
    cues,
    addCue(cue) { cues.push(cue); cues.sort((a, b) => a.startTime - b.startTime); },
    removeCue(cue) { cues.splice(cues.indexOf(cue), 1); }
  };
}

const english = 'Down by the river,\na puppy trots past with a stick.';
const hebrew = '\u200fליד הנהר חולף בריצה\n\u200fגור כלבים עם מקל בפה.';

it.each([['en', english], ['he', hebrew]])('keeps phrase boundaries on the media clock in %s', (language, text) => {
  const track = fixture(text);
  const [first, second] = text.split('\n');
  alignRiverCaption(track, 'MP01', language, Cue);
  alignRiverCaption(track, 'MP01', language, Cue);
  expect(track.cues).toHaveLength(4);
  for (const [time, expected] of [[84, 'previous'], [88.059, ''], [88.06, first], [89.439, first],
    [89.44, second], [91.868, ''], [93, 'next'], [90, second], [88.5, first]]) {
    expect(inlineCaption(track.cues, time)).toBe(expected);
  }
});

it('leaves other films, translations, revised text and new timings intact', () => {
  for (const [film, locale, text, start] of [['MP02', 'en', english, 88.06], ['MP01', 'fr', english, 88.06],
    ['MP01', 'en', 'different', 88.06], ['MP01', 'he', hebrew, 88.1]]) {
    const track = fixture(text);
    track.cues[1].startTime = start;
    alignRiverCaption(track, film, locale, Cue);
    expect(inlineCaption(track.cues, 90)).toBe(text);
  }
});

it('rolls back a partial insertion in a restricted webview', () => {
  const track = fixture(english);
  const insert = track.addCue;
  track.addCue = cue => {
    if (track.cues.length > 3) throw Error('restricted');
    insert(cue);
  };
  alignRiverCaption(track, 'MP01', 'en', Cue);
  expect(track.cues).toHaveLength(3);
  expect(inlineCaption(track.cues, 89)).toBe(english);
});

it.each(['Down by the river, a puppy trots past.', '\u200eDown by the river,\r\na puppy trots past.\u200e'])(
  'keeps the shorter English source intact across paused seeks and repeated loads: %s', text => {
    const track = fixture(text);
    alignRiverCaption(track, 'MP01', 'en', Cue);
    alignRiverCaption(track, 'MP01', 'en', Cue);
    expect(track.cues).toHaveLength(4);
    for (const time of [88.06, 89.439, 89.44, 91.867, 88.5, 90]) {
      expect(inlineCaption(track.cues, time)).toBe(time < 89.44 ? 'Down by the river,' : 'a puppy trots past.');
    }
    expect(inlineCaption(track.cues, 91.868)).toBe('');
  }
);
