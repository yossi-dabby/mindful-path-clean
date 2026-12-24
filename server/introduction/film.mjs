import { readFileSync } from 'node:fs';
import { filmCopy } from './film-copy.mjs';

// Only these release-owned assets are served from server/public-media.
// Keeping the films outside dist also keeps them out of native builds.
export const hasIntroFilm = (path, lang) => path === '/' && Object.hasOwn(filmCopy, lang);

// Preserve the original public anchors. Playback speed is baked into the media.
const films = [
  ['what-is-mindful-path', '1:03'],
  ['thought-journal', '1:15'],
  ['friend', '1:03'],
  ['app-tour', '1:16'],
  ['watch', '1:28'],
].map(([id, duration], index) => ({
  id, duration, base: '/film/info-0' + (index + 1) + '-en-v3',
}));

const subtitlePath = (base, lang) => base.replace('-en-v3', '-' + lang + '-v3') + '.vtt';
const subtitleLanguages = Object.keys(filmCopy).filter(lang => lang !== 'en');

export const FILM_ASSETS = Object.freeze(films.flatMap(({ base }) => [
  base + '.mp4', base + '.webp', base + '.vtt',
  ...subtitleLanguages.map(lang => subtitlePath(base, lang)),
]));

// The first number of a translated cue ID is the transcript paragraph.
// Read the release-owned WebVTT files once, so the accessible transcript
// and the subtitles stay in sync without client scripts or request-time I/O.
function readTranscript(path) {
  const source = readFileSync(new URL('../public-media' + path, import.meta.url), 'utf8');
  const paragraphs = [];
  for (const block of source.trim().split(/\r?\n\r?\n/).slice(1)) {
    const [id, , ...lines] = block.split(/\r?\n/);
    const index = Number(id.split('.')[0]) - 1;
    (paragraphs[index] ??= []).push(lines.join(' '));
  }
  return paragraphs.map(lines => lines.join(' '));
}

const escapeText = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

function renderFilm({ id, base, duration }, index, lang) {
  const nested = index === 2 || index === 3;
  const heading = nested ? 'h3' : 'h2';
  const copy = filmCopy[lang];
  const [title, summary] = copy.films[index];
  const label = '<bdi dir="ltr">0' + (index + 1) + ' / 05 · ' + duration + '</bdi>';
  const path = subtitlePath(base, lang);
  const transcript = readTranscript(path);
  const localTrack = lang === 'en' ? '' :
    `<track kind="subtitles" src="${path}" srclang="${lang}" label="${copy.language}" default>`;
  const accessibleLabel = lang === 'en' ? copy.read + ' for ' + title : copy.read + ' · ' + title;
  return `
<section id="${id}" class="${nested ? '' : 'wrap '}intro-film" aria-labelledby="${id}-title">
  <div>
    <p class="eyebrow">${label}</p>
    <${heading} id="${id}-title">${title}</${heading}>
    <p>${summary}</p>
    ${copy.audio ? '<p class="film-language">' + copy.audio + '</p>' : ''}
  </div>
  <div class="film-player">
    <video controls playsinline preload="none" width="1920" height="1080" poster="${base}.webp" aria-labelledby="${id}-title">
      <source src="${base}.mp4" type="video/mp4">
      ${localTrack}
      <track kind="captions" src="${base}.vtt" srclang="en" label="English">
      ${copy.fallback}
    </video>
    <details>
      <summary aria-label="${escapeText(accessibleLabel)}">${copy.read}</summary>
      ${transcript.map(line => '<p>' + escapeText(line) + '</p>').join('\n      ')}
    </details>
  </div>
</section>`;
}

export const homeFilms = Object.fromEntries(Object.keys(filmCopy).map(lang => {
  const [intro, thoughts, friend, appTour, short] = films.map((film, index) => renderFilm(film, index, lang));
  const links = films.map(({ id, duration }, i) => ({
    id, text: escapeText(filmCopy[lang].films[i][0]) + ' · <bdi dir="ltr">' + duration + '</bdi>',
  }));
  return [lang, { intro, thoughts, friend, appTour, short, links }];
}));

export const FILM_CSS = `
.film-links{display:flex;gap:0 22px;flex-wrap:wrap;margin-top:10px}
.film-link{gap:8px;font-size:15px;max-width:100%}
.film-link svg{width:20px;height:20px;flex:none}
.film-links .film-link{white-space:normal;overflow-wrap:anywhere}
#tools .intro-film{margin-top:32px}
.intro-film{display:grid;grid-template-columns:minmax(0,4fr) minmax(0,7fr);gap:clamp(24px,5vw,76px);align-items:center;border-top:1px solid var(--line);padding:clamp(28px,4vw,58px) 0}
.intro-film h2,.intro-film h3{margin:0 0 16px}
.intro-film h3{font:540 clamp(28px,2.8vw,40px)/1.13 Georgia,serif;letter-spacing:-.04em}
.intro-film p:not(.eyebrow){color:var(--muted);margin:0 0 12px}
.intro-film .film-language{font-size:14px;font-weight:600}
.intro-film video{display:block;width:100%;height:auto;aspect-ratio:16/9;background:var(--deep);border-radius:clamp(12px,2vw,26px);box-shadow:0 8px 32px #223d3920}
.intro-film video:focus,.intro-film video:focus-within{outline:3px solid #2f7968;outline-offset:4px}
.intro-film summary{cursor:pointer;font-weight:650;color:#285e4f;padding:10px 0;margin:6px 0 0;max-width:100%;width:fit-content}
.intro-film details[open] summary{margin-bottom:6px}
.intro-film:has(details[open]){align-items:start}
@media(max-width:840px){.intro-film{grid-template-columns:minmax(0,1fr);gap:16px}}
`;
