// Order follows the existing library. Filtering is local to this view.
export const groups = {
  all: null,
  planning: ['solve', 'start', 'time', 'cue', 'adjust', 'routine'],
  personal: ['enjoy', 'listen', 'values', 'direction', 'strengths'],
  digital: ['screen', 'alternatives', 'balance'],
  thoughts: ['enough', 'kindness', 'control', 'repair'],
  communication: ['request', 'decline', 'pause', 'feedback'],
};

export const groupLabels = {
  he: { all: 'הכול', planning: 'תכנון ושגרה', personal: 'ערכים וקשרים', digital: 'איזון דיגיטלי', thoughts: 'מחשבות ויחס עצמי', communication: 'תקשורת וקשרים' },
  en: { all: 'All', planning: 'Plans and routines', personal: 'Values and connections', digital: 'Digital balance', thoughts: 'Thoughts and self-talk', communication: 'Communication and relationships' },
  es: { all: 'Todos', planning: 'Planes y rutinas', personal: 'Valores y vínculos', digital: 'Equilibrio digital', thoughts: 'Pensamientos y diálogo interior', communication: 'Comunicación y relaciones' },
  fr: { all: 'Tous', planning: 'Projets et routines', personal: 'Valeurs et liens', digital: 'Équilibre numérique', thoughts: 'Pensées et dialogue intérieur', communication: 'Communication et relations' },
  de: { all: 'Alle', planning: 'Pläne und Routinen', personal: 'Werte und Beziehungen', digital: 'Digitale Balance', thoughts: 'Gedanken und Selbstgespräche', communication: 'Kommunikation und Beziehungen' },
  it: { all: 'Tutti', planning: 'Piani e abitudini', personal: 'Valori e legami', digital: 'Equilibrio digitale', thoughts: 'Pensieri e dialogo interiore', communication: 'Comunicazione e relazioni' },
  pt: { all: 'Todos', planning: 'Planos e rotinas', personal: 'Valores e vínculos', digital: 'Equilíbrio digital', thoughts: 'Pensamentos e diálogo interior', communication: 'Comunicação e relacionamentos' },
};
