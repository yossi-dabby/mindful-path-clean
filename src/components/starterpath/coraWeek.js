import { normalizeAppLocale } from '../i18n/appLocale.js';
import { tutorialCatalog } from '../video/tutorials.js';
import { starterPathDay } from '../../lib/starterPathLifecycle.js';
import { localCalendarDate } from '../../lib/localCalendarDate.js';

// W00 and W08 bookend the seven daily activities. Neither advances the path.
const lessons = [null, 1, 2, 3, 4, 5, 7, 8, null];
const labels = {
  en: ['Week one with Cora', 'A week in small moments', 'How do I feel right now?', 'What happened just before?', 'A moment in two sentences', 'A thought or a fact?', 'Ask for a tip for a busy day', 'A small plan for tomorrow', 'What will I keep next week?', 'One yellow flower'],
  he: ['שבוע ראשון עם קורה', 'שבעה ימים, רגע אחד ביום', 'איך אני מרגיש עכשיו?', 'מה קרה לפני כן?', 'לתת לרגע מקום ביומן', 'להפריד בין מה שקרה למחשבה', 'לבקש רעיון שמתאים ליום עמוס', 'לקבוע צעד קטן למחר', 'לבחור מה לקחת לשבוע הבא', 'פרח צהוב אחד'],
  es: ['Primera semana con Cora', 'Un momento al día', '¿Cómo me siento ahora?', '¿Qué pasó justo antes?', 'Un momento en dos frases', '¿Un pensamiento o un hecho?', 'Pedir ideas para un día ajetreado', 'Un pequeño plan para mañana', '¿Qué quiero repetir la próxima semana?', 'Una flor amarilla'],
  fr: ['Première semaine avec Cora', 'Un moment par jour', 'Comment je me sens maintenant ?', 'Que s’est-il passé juste avant ?', 'Un moment en deux phrases', 'Une pensée ou un fait ?', 'Demander une idée pour une journée chargée', 'Un petit pas pour demain', 'Que garder pour la semaine prochaine ?', 'Une fleur jaune'],
  de: ['Woche eins mit Cora', 'Jeden Tag ein Augenblick', 'Wie fühle ich mich gerade?', 'Was war kurz davor?', 'Ein Moment in zwei Sätzen', 'Gedanke oder Tatsache?', 'Eine Idee für einen vollen Tag finden', 'Ein kleiner Schritt für morgen', 'Was nehme ich in die nächste Woche mit?', 'Eine gelbe Blume'],
  it: ['Prima settimana con Cora', 'Un momento al giorno', 'Come mi sento adesso?', 'Cos’è successo poco prima?', 'Un momento in due frasi', 'Un pensiero o un fatto?', 'Chiedere un’idea per una giornata piena', 'Un piccolo passo per domani', 'Cosa porto nella prossima settimana?', 'Un fiore giallo'],
  pt: ['Primeira semana com Cora', 'Um momento por dia', 'Como me sinto agora?', 'O que aconteceu logo antes?', 'Um momento em duas frases', 'Um pensamento ou um fato?', 'Pedir uma ideia para um dia corrido', 'Um pequeno passo para amanhã', 'O que levar para a próxima semana?', 'Uma flor amarela'],
};

export function coraDay(path, today = localCalendarDate()) {
  const day = starterPathDay(path);
  if (!day) return null;
  if (path.completed) return day === 7 ? 8 : null;
  // The existing exercise advances current_day immediately on save.
  return day > 1 && path.last_completed_date === today ? day - 1 : day;
}

export function coraLesson(index, language) {
  if (!Number.isInteger(index) || index < 0 || index >= lessons.length) return null;
  const locale = normalizeAppLocale(language, 'en');
  const titles = labels[locale];
  const lesson = lessons[index] && tutorialCatalog(locale).tutorials[lessons[index] - 1];
  return {
    id: 'W0' + index, locale, series: titles[0], title: titles[index + 1],
    page: lesson?.action.page, tool: lesson?.tool,
  };
}
