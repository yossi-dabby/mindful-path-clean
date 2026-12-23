import { normalizeAppLocale } from './appLocale.js';

const labels = {
  "en": {
    "method": "Technique",
    "focus": "Focus",
    "duration": "Duration",
    "started": "Started on",
    "resume": "Continue last conversation"
  },
  "he": {
    "method": "שיטת התרגול",
    "focus": "מוקד המסע",
    "duration": "משך",
    "started": "תאריך התחלה",
    "resume": "המשך השיחה האחרונה"
  },
  "es": {
    "method": "Técnica",
    "focus": "Tema",
    "duration": "Duración",
    "started": "Fecha de inicio",
    "resume": "Continuar la última conversación"
  },
  "fr": {
    "method": "Technique",
    "focus": "Thème",
    "duration": "Durée",
    "started": "Début",
    "resume": "Reprendre la dernière conversation"
  },
  "de": {
    "method": "Methode",
    "focus": "Schwerpunkt",
    "duration": "Dauer",
    "started": "Beginn",
    "resume": "Letztes Gespräch fortsetzen"
  },
  "it": {
    "method": "Tecnica",
    "focus": "Tema",
    "duration": "Durata",
    "started": "Data di inizio",
    "resume": "Riprendi l’ultima conversazione"
  },
  "pt": {
    "method": "Técnica",
    "focus": "Foco",
    "duration": "Duração",
    "started": "Data de início",
    "resume": "Retomar a última conversa"
  }
};

export function memberLabels(language) {
  return labels[normalizeAppLocale(language, 'en')];
}
