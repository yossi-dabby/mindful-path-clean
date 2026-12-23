import { normalizeAppLocale } from './appLocale.js';

const labels = {
  "en": {
    "download": "Download PDF summary",
    "title": "My progress",
    "note": "The PDF includes totals and the latest local check-in only. Journal text is only available in JSON.",
    "activity": "All recorded activity",
    "checkins": "Mood check-ins",
    "completed": "Goals completed",
    "sessions": "Exercises completed"
  },
  "he": {
    "download": "הורדת סיכום PDF",
    "title": "ההתקדמות שלי",
    "note": "הסיכום ב־PDF כולל נתונים מצטברים ואת הדיווח המקומי האחרון בלבד. טקסט מהיומן זמין רק בקובץ JSON.",
    "activity": "כל הפעילות המתועדת",
    "checkins": "דיווחי מצב רוח",
    "completed": "מטרות שהושלמו",
    "sessions": "תרגילים שהושלמו"
  },
  "es": {
    "download": "Descargar resumen en PDF",
    "title": "Mi progreso",
    "note": "El PDF solo incluye totales y el último registro local. El texto del diario solo se incluye en JSON.",
    "activity": "Toda la actividad registrada",
    "checkins": "Registros de ánimo",
    "completed": "Metas completadas",
    "sessions": "Ejercicios completados"
  },
  "fr": {
    "download": "Télécharger le résumé PDF",
    "title": "Mes progrès",
    "note": "Le PDF contient les totaux et le dernier bilan local. Le texte du journal est réservé au JSON.",
    "activity": "Toute l’activité enregistrée",
    "checkins": "Bilans d’humeur",
    "completed": "Objectifs atteints",
    "sessions": "Exercices terminés"
  },
  "de": {
    "download": "PDF-Übersicht herunterladen",
    "title": "Mein Fortschritt",
    "note": "Das PDF enthält nur Summen und den letzten lokalen Check-in. Tagebuchtexte sind nur im JSON enthalten.",
    "activity": "Alle erfassten Aktivitäten",
    "checkins": "Stimmungseinträge",
    "completed": "Erreichte Ziele",
    "sessions": "Abgeschlossene Übungen"
  },
  "it": {
    "download": "Scarica il riepilogo PDF",
    "title": "I miei progressi",
    "note": "Il PDF include solo i totali e l’ultimo controllo locale. Il testo del diario è disponibile solo in JSON.",
    "activity": "Tutte le attività registrate",
    "checkins": "Registrazioni dell’umore",
    "completed": "Obiettivi raggiunti",
    "sessions": "Esercizi completati"
  },
  "pt": {
    "download": "Baixar resumo em PDF",
    "title": "Meu progresso",
    "note": "O PDF inclui apenas os totais e o último registro local. O texto do diário só está disponível em JSON.",
    "activity": "Toda a atividade registrada",
    "checkins": "Registros de humor",
    "completed": "Metas concluídas",
    "sessions": "Exercícios concluídos"
  }
};

export function progressReportLabels(language) {
  return labels[normalizeAppLocale(language, 'en')];
}
