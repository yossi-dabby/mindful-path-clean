// Only these release-owned assets are served from server/public-media.
// Keeping the films outside dist also keeps them out of native builds.
export const hasIntroFilm = (path, lang) => path === '/' && lang === 'en';

// v2 plays at 1.25 times the original pace at normal player speed.
// New filenames keep cached audio, frames and captions from different releases apart.
const overview = {
  id: 'what-is-mindful-path',
  base: '/film/what-is-mindful-path-en-v2',
  label: 'Introduction · 1:11',
  title: 'What is Mindful Path?',
  summary: 'How does a comment about one slide turn into “I’m terrible at this”? See how Mindful Path helps you separate what happened from what you thought it meant, then choose a next step.',
  transcript: [
    'Ever let one comment change your whole day? After a presentation, a colleague says, “There were a lot of numbers on that first slide.” By lunchtime, you’re thinking, “I’m terrible at this.”',
    'Mindful Path is a self-help app for adults. It gives you a place to slow down, understand your reactions, and choose what to do next. It’s based on ideas from cognitive behavioral therapy, or CBT.',
    'The way you interpret a situation can influence how you feel, and how you respond. Maybe you feel embarrassed and put the slides away.',
    'In the Thought Journal, you can separate what your colleague said from what you told yourself. What else could that comment mean? Maybe one slide was hard to follow.',
    'Here’s one thing to try. Keep two numbers on the opening slide, and save the rest for questions.',
    'Some days, a quick mood check-in is enough. Other days, you might want a guided exercise, a question to think about, or a small goal to work toward.',
    'Over time, you can look back at your entries, notice patterns, and decide what works for you.',
    'Mindful Path is for personal practice. It doesn’t replace professional care. Open Mindful Path. Start with one moment from your day.',
  ],
};

const tour = {
  id: 'app-tour',
  base: '/film/app-tour-en-v2',
  label: 'Video tour · 1:53',
  title: 'Take a tour of the app',
  summary: 'Follow someone preparing for a presentation. Try a mood check-in, see how the Thought Coach works and follow a guided exercise from the first question to a goal you can save.',
  transcript: [
    'Welcome to Mindful Path. Let’s take a tour, starting with a busy morning. You’ve got a presentation tomorrow. Where do you begin?',
    'Start with a mood check-in. Choose how you’re feeling, note your energy, and add a few words about what’s happening. Today, you might write, “Nervous about tomorrow.”',
    'Next, open the Thought Journal. Write down the situation, then the thought that came with it. “Everyone will find my talk confusing.” The Thought Coach can help you explore a different interpretation.',
    'Want a question to get you started? In an AI conversation, try asking, “What could I check before I assume the worst?” AI can make mistakes, so decide for yourself what fits.',
    'Now, open Tools and choose the self-guided practice library. There are 26 short exercises across six topics. Let’s look at communication and choose, “What can I learn from criticism?”',
    'Open the example, or use your own words. Four questions take you from the feedback you heard, to a change you might want to try.',
    'Here’s a plan for today. “I’ll keep two numbers on my first slide and move the rest to the end.”',
    'You can save that step to Goals, keep the whole exercise in your journal, or print a copy. The Goal Coach helps you break a bigger task into smaller steps. You could start by opening the slides after lunch and choosing those two numbers.',
    'Need a pause? Try a guided breathing exercise. If you prefer to learn by doing, explore the interactive games. You can also watch a video, or browse resources by topic.',
    'For more structure, try the seven-day starter path. Each day has a theme, from noticing automatic thoughts to trying a different response. You can also explore other journeys and return to your progress.',
    'At the end of the week, open Progress. Look back at your moods, activities, and goals. What did you learn about the way you prepare for a busy day?',
    'You can use Mindful Path in seven languages. Choose one tool that fits your day, and give it a try.',
  ],
};

const example = {
  id: 'watch',
  base: '/film/a-moment-to-pause-en-v2',
  label: 'Everyday example · 0:34',
  title: 'A moment to pause',
  summary: 'A friend hasn’t replied. Did you say something wrong? See how a quick check-in and the Thought Journal can help you consider another possibility.',
  transcript: [
    'You sent a message hours ago. Still no reply. And now you’re wondering, “Did I say something wrong?”',
    'Mindful Path gives you a moment to pause. Start with a quick check-in. How are you feeling right now?',
    'In the Thought Journal, write down what happened and the story you’re telling yourself. What else might be true? Maybe your friend just had a busy day.',
    'Then choose one of 26 guided exercises, like “What am I feeling right now?” Try an example, or use your own words. You choose what to save.',
    'Open Mindful Path and try one exercise today.',
  ],
};

export const FILM_ASSETS = Object.freeze(
  [overview, tour, example].flatMap(({ base }) => ['.mp4', '.webp', '.vtt'].map(ext => base + ext))
);

// All text is static editorial copy. The English home page works without scripts.
function renderFilm({ id, base, label, title, summary, transcript }, nested = false) {
  const heading = nested ? 'h3' : 'h2';
  return `
<section id="${id}" class="${nested ? '' : 'wrap '}intro-film" aria-labelledby="${id}-title">
  <div>
    <p class="eyebrow">${label}</p>
    <${heading} id="${id}-title">${title}</${heading}>
    <p>${summary}</p>
  </div>
  <div class="film-player">
    <video controls playsinline preload="none" width="1920" height="1080" poster="${base}.webp" aria-labelledby="${id}-title">
      <source src="${base}.mp4" type="video/mp4">
      <track kind="captions" src="${base}.vtt" srclang="en" label="English">
      Read the transcript for the full video text.
    </video>
    <details>
      <summary aria-label="Read the transcript for ${title}">Read the transcript</summary>
      ${transcript.map(line => '<p>' + line + '</p>').join('\n      ')}
    </details>
  </div>
</section>`;
}

export const OVERVIEW_FILM = renderFilm(overview);
export const TOUR_FILM = renderFilm(tour, true);
export const EXAMPLE_FILM = renderFilm(example);

export const FILM_CSS = `
.film-links{display:flex;gap:0 22px;flex-wrap:wrap;margin-top:10px}
.film-link{gap:8px;font-size:15px;max-width:100%}
.film-link svg{width:20px;height:20px;flex:none}
.purpose-card .film-link{margin-top:12px}
.intro-film{display:grid;grid-template-columns:minmax(0,4fr) minmax(0,7fr);gap:clamp(24px,5vw,76px);align-items:center;border-top:1px solid var(--line);padding:clamp(28px,4vw,58px) 0}
.intro-film h2,.intro-film h3{margin:0 0 16px}
.intro-film h3{font:540 clamp(28px,2.8vw,40px)/1.13 Georgia,serif;letter-spacing:-.04em}
.intro-film p:not(.eyebrow){color:var(--muted);margin:0 0 12px}
.intro-film video{display:block;width:100%;height:auto;aspect-ratio:16/9;background:var(--deep);border-radius:clamp(12px,2vw,26px);box-shadow:0 8px 32px #223d3920}
.intro-film video:focus,.intro-film video:focus-within{outline:3px solid #2f7968;outline-offset:4px}
.intro-film summary{cursor:pointer;font-weight:650;color:#285e4f;padding:10px 0;margin:6px 0 0;max-width:100%;width:fit-content}
.intro-film details[open] summary{margin-bottom:6px}
.intro-film:has(details[open]){align-items:start}
@media(max-width:840px){.intro-film{grid-template-columns:minmax(0,1fr);gap:16px}}
`;
