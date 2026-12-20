// Order follows the existing library. Filtering is local to this view.
export const groups = {
  all: null,
  planning: ['solve', 'start', 'time', 'cue', 'adjust', 'routine'],
  personal: ['enjoy', 'listen', 'values', 'direction', 'strengths'],
  digital: ['screen', 'alternatives', 'balance'],
  thoughts: ['enough', 'kindness', 'control', 'repair'],
};

export const groupLabels = {
  he: { all: 'הכול', planning: 'תכנון ושגרה', personal: 'ערכים וקשרים', digital: 'איזון דיגיטלי', thoughts: 'מחשבות ויחס עצמי' },
  en: { all: 'All', planning: 'Plans and routines', personal: 'Values and connections', digital: 'Digital balance', thoughts: 'Thoughts and self-talk' },
  es: { all: 'Todos', planning: 'Planes y rutinas', personal: 'Valores y vínculos', digital: 'Equilibrio digital', thoughts: 'Pensamientos y diálogo interior' },
  fr: { all: 'Tous', planning: 'Projets et routines', personal: 'Valeurs et liens', digital: 'Équilibre numérique', thoughts: 'Pensées et dialogue intérieur' },
  de: { all: 'Alle', planning: 'Pläne und Routinen', personal: 'Werte und Beziehungen', digital: 'Digitale Balance', thoughts: 'Gedanken und Selbstgespräche' },
  it: { all: 'Tutti', planning: 'Piani e abitudini', personal: 'Valori e legami', digital: 'Equilibrio digitale', thoughts: 'Pensieri e dialogo interiore' },
  pt: { all: 'Todos', planning: 'Planos e rotinas', personal: 'Valores e vínculos', digital: 'Equilíbrio digital', thoughts: 'Pensamentos e diálogo interior' },
};
