import { normalizeAppLocale } from './appLocale.js';

const labels = {
  "en": {
    "unmeasured": "Not timed",
    "timing": "Time includes recorded minutes only. Marking an exercise complete adds no estimated time.",
    "history": "Only identified practices are counted. You can mark an older custom entry in your journal. Your points stay the same.",
    "mark": "Mark as self-practice",
    "undo": "Remove self-practice mark",
    "note": "Changes the practice count only. Your entry and points stay the same.",
    "failed": "Could not confirm the change. Refresh your journal before trying again."
  },
  "he": {
    "unmeasured": "לא נמדד",
    "timing": "הזמן כולל רק דקות שנרשמו. סימון ידני של תרגיל כהושלם אינו מוסיף זמן משוער.",
    "history": "נספרים רק תרגולים מזוהים. אפשר לסמן רשומה אישית ישנה ביומן כתרגול עצמי. הניקוד יישאר כמו שהוא.",
    "mark": "סימון כתרגול עצמי",
    "undo": "הסרת סימון התרגול העצמי",
    "note": "רק מספר התרגולים ישתנה. תוכן הרשומה והניקוד יישמרו.",
    "failed": "לא ניתן לאמת את השינוי. יש לרענן את היומן לפני ניסיון נוסף."
  },
  "es": {
    "unmeasured": "Sin medir",
    "timing": "Solo se suman los minutos registrados. Marcar un ejercicio como completado no añade tiempo estimado.",
    "history": "Solo cuentan las prácticas identificadas. Puedes marcar una entrada personalizada anterior en el diario. Tus puntos no cambian.",
    "mark": "Marcar como práctica personal",
    "undo": "Quitar marca de práctica personal",
    "note": "Solo cambia el número de prácticas. Se conservan el texto y los puntos.",
    "failed": "No se pudo confirmar el cambio. Actualiza el diario antes de volver a intentarlo."
  },
  "fr": {
    "unmeasured": "Non chronométré",
    "timing": "Seules les minutes enregistrées sont comptées. Marquer un exercice comme terminé n’ajoute aucune durée estimée.",
    "history": "Seules les pratiques identifiées sont comptées. Vous pouvez marquer une ancienne entrée personnalisée du journal. Vos points restent inchangés.",
    "mark": "Marquer comme pratique autonome",
    "undo": "Retirer la mention de pratique autonome",
    "note": "Seul le nombre de pratiques change. Le texte et les points sont conservés.",
    "failed": "Modification non confirmée. Actualisez le journal avant de réessayer."
  },
  "de": {
    "unmeasured": "Nicht gemessen",
    "timing": "Nur erfasste Minuten zählen. Beim manuellen Abschließen einer Übung wird keine geschätzte Zeit addiert.",
    "history": "Nur gekennzeichnete Übungen zählen. Ältere eigene Einträge lassen sich im Tagebuch markieren. Deine Punkte bleiben gleich.",
    "mark": "Als eigene Übung markieren",
    "undo": "Übungsmarkierung entfernen",
    "note": "Nur die Anzahl der Übungen ändert sich. Text und Punkte bleiben gleich.",
    "failed": "Änderung nicht bestätigt. Bitte aktualisiere vor einem neuen Versuch das Tagebuch."
  },
  "it": {
    "unmeasured": "Non misurato",
    "timing": "Si contano solo i minuti registrati. Segnare un esercizio come completato non aggiunge tempo stimato.",
    "history": "Si contano solo le pratiche identificate. Puoi contrassegnare una vecchia voce personalizzata del diario. I punti non cambiano.",
    "mark": "Segna come pratica autonoma",
    "undo": "Rimuovi il segno di pratica autonoma",
    "note": "Cambia solo il numero di pratiche. Il testo e i punti restano invariati.",
    "failed": "Modifica non confermata. Aggiorna il diario prima di riprovare."
  },
  "pt": {
    "unmeasured": "Não medido",
    "timing": "Só os minutos registrados são somados. Marcar um exercício como concluído não acrescenta tempo estimado.",
    "history": "Só contam as práticas identificadas. Você pode marcar um registro personalizado anterior no diário. Seus pontos não mudam.",
    "mark": "Marcar como prática individual",
    "undo": "Remover marca de prática individual",
    "note": "Só o número de práticas muda. O texto e os pontos permanecem iguais.",
    "failed": "Não foi possível confirmar a alteração. Atualize o diário antes de tentar novamente."
  }
};

export function practiceLabels(language) {
  return labels[normalizeAppLocale(language, 'en')];
}

// Older records defaulted to zero even when no clock was running.
export function practiceTime(record, language, unit = '') {
  const minutes = Number(record?.total_time_practiced);
  if (!(Number.isFinite(minutes) && minutes > 0) && Number(record?.completed_count) > 0) {
    return practiceLabels(language).unmeasured;
  }
  const value = Number.isFinite(minutes) && minutes > 0 ? minutes : 0;
  const locale = normalizeAppLocale(language, 'en');
  const time = value > 0 && value < 1 ? '<1' :
    new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(value);
  return unit ? time + ' ' + unit : time;
}
