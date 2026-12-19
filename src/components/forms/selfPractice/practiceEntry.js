export const practiceEntry = {
  "he": {
    "title": "ספריית התרגול העצמי",
    "intro": "בחרו את התרגול שמתאים לכם היום."
  },
  "en": {
    "title": "Self-guided practice library",
    "intro": "Choose a topic and start with one small step."
  },
  "es": {
    "title": "Biblioteca de prácticas",
    "intro": "Elige un tema y empieza con un pequeño paso."
  },
  "fr": {
    "title": "Bibliothèque d’exercices",
    "intro": "Choisissez un thème et faites un premier pas."
  },
  "de": {
    "title": "Übungsbibliothek",
    "intro": "Wählen Sie ein Thema und beginnen Sie mit einem kleinen Schritt."
  },
  "it": {
    "title": "Biblioteca degli esercizi",
    "intro": "Scegli un tema e inizia con un piccolo passo."
  },
  "pt": {
    "title": "Biblioteca de práticas",
    "intro": "Escolha um tema e comece com um pequeno passo."
  }
};

// The native tab stack tracks pathname + search. Keep only navigation here.
export function practiceSearch(topic = 'library', search = '') {
  const params = new URLSearchParams(search);
  params.set('practice', topic);
  return '?' + params.toString();
}
