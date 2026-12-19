// Order follows the existing library. Filtering is local to this view.
export const groups = {
  all: null,
  planning: ['solve', 'start', 'time', 'cue', 'adjust', 'routine'],
  personal: ['enjoy', 'listen', 'values', 'direction', 'strengths'],
  digital: ['screen', 'alternatives', 'balance'],
};

export const groupLabels = {
  he: { all: 'הכול', planning: 'תכנון ושגרה', personal: 'ערכים וקשרים', digital: 'איזון דיגיטלי' },
  en: { all: 'All', planning: 'Plans and routines', personal: 'Values and connections', digital: 'Digital balance' },
  es: { all: 'Todos', planning: 'Planes y rutinas', personal: 'Valores y vínculos', digital: 'Equilibrio digital' },
  fr: { all: 'Tous', planning: 'Projets et routines', personal: 'Valeurs et liens', digital: 'Équilibre numérique' },
  de: { all: 'Alle', planning: 'Pläne und Routinen', personal: 'Werte und Beziehungen', digital: 'Digitale Balance' },
  it: { all: 'Tutti', planning: 'Piani e abitudini', personal: 'Valori e legami', digital: 'Equilibrio digitale' },
  pt: { all: 'Todos', planning: 'Planos e rotinas', personal: 'Valores e vínculos', digital: 'Equilíbrio digital' },
};
