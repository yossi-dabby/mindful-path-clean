// These files are served from server/public-media so the film stays out of native builds.
const base = '/film/a-moment-to-pause-en-v1';
export const FILM_ASSETS = Object.freeze([base + '.mp4', base + '.webp', base + '.vtt']);
export const hasIntroFilm = (path, lang) => path === '/' && lang === 'en';

export const INTRO_FILM = `
<section id="watch" class="wrap intro-film" aria-labelledby="film-title">
  <div>
    <p class="eyebrow">Inside Mindful Path · 43 seconds</p>
    <h2 id="film-title">A moment to pause</h2>
    <p>A friend hasn’t replied. Did you say something wrong? See how a quick check-in and the Thought Journal can help you consider another possibility.</p>
    <details>
      <summary>Read the transcript</summary>
      <p>You sent a message hours ago. Still no reply. And now you’re wondering, “Did I say something wrong?”</p>
      <p>Mindful Path gives you a moment to pause. Start with a quick check-in. How are you feeling right now?</p>
      <p>In the Thought Journal, write down what happened and the story you’re telling yourself. What else might be true? Maybe your friend just had a busy day.</p>
      <p>Then choose one of 26 guided exercises, like “What am I feeling right now?” Try an example, or use your own words. You choose what to save.</p>
      <p>Open Mindful Path and try one exercise today.</p>
    </details>
  </div>
  <video controls playsinline preload="none" width="1920" height="1080" poster="${base}.webp" aria-labelledby="film-title">
    <source src="${base}.mp4" type="video/mp4">
    <track kind="captions" src="${base}.vtt" srclang="en" label="English">
    Read the transcript for the full video text.
  </video>
</section>`;

export const FILM_CSS = `
.film-link{gap:8px;font-size:15px;margin-top:10px}
.film-link svg{width:20px;height:20px;flex:none}
.intro-film{display:grid;grid-template-columns:minmax(0,4fr) minmax(0,7fr);gap:clamp(24px,5vw,76px);align-items:center;border-top:1px solid var(--line);padding:clamp(28px,4vw,58px) 0}
.intro-film h2{margin:0 0 16px}
.intro-film p:not(.eyebrow){color:var(--muted);margin:0 0 12px}
.intro-film video{display:block;width:100%;height:auto;aspect-ratio:16/9;background:var(--deep);border-radius:clamp(12px,2vw,26px);box-shadow:0 8px 32px #223d3920}
.intro-film video:focus,.intro-film video:focus-within{outline:3px solid #2f7968;outline-offset:4px}
.intro-film summary{cursor:pointer;font-weight:650;color:#285e4f;padding:10px 0}
.intro-film details[open] summary{margin-bottom:6px}
.intro-film:has(details[open]){align-items:start}
@media(max-width:840px){.intro-film{grid-template-columns:minmax(0,1fr);gap:16px}}
`;
