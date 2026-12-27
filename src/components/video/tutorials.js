// TC numbers are permanent. They are separate from the MP and CB playlists.
// Cora's 0.90 voice rate is already present in the media. Use normal playback.
const lessons = [
  ['Home', 21.16, 'MP01'],
  ['MoodTracker', 21, 'MP22'],
  ['Journal', 21.84, 'MP02'],
  ['ThoughtCoach', 24.52, 'MP08'],
  ['Coach', 21.92, 'MP21'],
  ['Exercises', 26.16, 'MP13'],
  ['Goals', 22, 'MP20'],
  ['MoodTracker', 21.88, 'MP23'],
  ['AdvancedAnalytics', 22.96, 'MP10'],
  ['AdvancedAnalytics', 25.84, 'MP07'],
];

const copy = {
  en: {
    title: 'A minute with Cora', summary: 'Ten quick guides to using Mindful Path',
    titles: ['Your first check-in', 'Recording mood and energy', 'Starting a journal entry',
      'Catching an automatic thought', 'Asking the AI coach a specific question', 'Testing a thought against the evidence',
      'Setting a goal and a reminder', 'Reading a week of moods', 'Spotting recurring thoughts', 'Choosing what to practise next'],
    tools: ['Check in', 'Mood Tracker', 'Thought Journal', 'Thought Coach', 'AI coach', 'Exercises', 'Goals', 'Mood Tracker', 'Patterns · Premium', 'Exercise · Premium'],
  },
  he: {
    title: 'דקה עם קורה', summary: 'עשר הדרכות קצרות לשימוש באפליקציה',
    titles: ['הבדיקה היומית הראשונה שלי', 'איך מתעדים מצב רוח ואנרגיה', 'איך מתחילים לכתוב ביומן',
      'איך מזהים מחשבה אוטומטית', 'איך שואלים את מאמן ה־AI שאלה ממוקדת', 'איך בוחנים מחשבה מול העובדות',
      'הגדרת מטרה ותזכורת', 'איך קוראים את גרף מצב הרוח השבועי', 'איך מזהים דפוסי חשיבה חוזרים', 'במה כדאי להתמקד בתרגול הבא?'],
    tools: ['בדיקה יומית', 'מעקב מצב רוח', 'יומן מחשבות', 'מאמן החשיבה', 'מאמן AI', 'תרגילים', 'מטרות', 'מעקב מצב רוח', 'דפוסים · פרימיום', 'תרגול · פרימיום'],
  },
  es: {
    title: 'Un minuto con Cora', summary: 'Diez guías breves para usar Mindful Path',
    titles: ['Tu primer registro diario', 'Registrar el ánimo y la energía', 'Empezar una entrada en el diario',
      'Detectar un pensamiento automático', 'Hacer una pregunta concreta al asistente de IA', 'Contrastar un pensamiento con los hechos',
      'Crear una meta y un recordatorio', 'Leer el gráfico semanal del ánimo', 'Identificar pensamientos recurrentes', 'Elegir qué practicar después'],
    tools: ['Registro diario', 'Estado de ánimo', 'Diario de pensamientos', 'Guía de pensamientos', 'Asistente de IA', 'Ejercicios', 'Metas', 'Estado de ánimo', 'Patrones · Premium', 'Ejercicio · Premium'],
  },
  fr: {
    title: 'Une minute avec Cora', summary: 'Dix guides pratiques pour utiliser Mindful Path',
    titles: ['Votre premier bilan quotidien', 'Noter votre humeur et votre énergie', 'Commencer une entrée dans le journal',
      'Repérer une pensée automatique', 'Poser une question précise au coach IA', 'Confronter une pensée aux faits',
      'Définir un objectif et un rappel', 'Lire le graphique de la semaine', 'Repérer les pensées récurrentes', 'Choisir le prochain exercice'],
    tools: ['Bilan quotidien', 'Suivi de l’humeur', 'Journal des pensées', 'Coach de pensée', 'Coach IA', 'Exercices', 'Objectifs', 'Suivi de l’humeur', 'Schémas · Premium', 'Exercice · Premium'],
  },
  de: {
    title: 'Eine Minute mit Cora', summary: 'Zehn kurze Anleitungen für Mindful Path',
    titles: ['Dein erster Check-in', 'Stimmung und Energie festhalten', 'Einen Tagebucheintrag beginnen',
      'Automatische Gedanken erkennen', 'Dem KI-Coach eine konkrete Frage stellen', 'Einen Gedanken anhand von Fakten prüfen',
      'Ein Ziel und eine Erinnerung festlegen', 'Deine Stimmung im Wochenverlauf lesen', 'Wiederkehrende Gedanken erkennen', 'Die nächste Übung auswählen'],
    tools: ['Check-in', 'Stimmungsverlauf', 'Gedankentagebuch', 'Gedankencoach', 'KI-Coach', 'Übungen', 'Ziele', 'Stimmungsverlauf', 'Muster · Premium', 'Übung · Premium'],
  },
  it: {
    title: 'Un minuto con Cora', summary: 'Dieci brevi guide per usare Mindful Path',
    titles: ['Il tuo primo check-in', 'Registrare umore ed energia', 'Iniziare una pagina di diario',
      'Riconoscere un pensiero automatico', 'Fare una domanda precisa al coach IA', 'Confrontare un pensiero con i fatti',
      'Impostare un obiettivo e un promemoria', 'Leggere il grafico settimanale dell’umore', 'Individuare i pensieri ricorrenti', 'Scegliere il prossimo esercizio'],
    tools: ['Check-in', 'Umore', 'Diario dei pensieri', 'Guida ai pensieri', 'Coach IA', 'Esercizi', 'Obiettivi', 'Umore', 'Schemi · Premium', 'Esercizio · Premium'],
  },
  pt: {
    title: 'Um minuto com Cora', summary: 'Dez guias rápidos para usar o Mindful Path',
    titles: ['Seu primeiro registro diário', 'Registrar humor e energia', 'Começar a escrever no diário',
      'Reconhecer um pensamento automático', 'Fazer uma pergunta específica ao coach de IA', 'Comparar um pensamento com os fatos',
      'Definir uma meta e um lembrete', 'Ler o gráfico semanal de humor', 'Identificar pensamentos recorrentes', 'Escolher o próximo exercício'],
    tools: ['Registro diário', 'Humor', 'Diário de pensamentos', 'Guia de pensamentos', 'Coach de IA', 'Exercícios', 'Metas', 'Humor', 'Padrões · Premium', 'Exercício · Premium'],
  },
};

export function tutorialCatalog(locale) {
  const { title, summary, titles, tools } = copy[locale] || copy.en;
  const tutorials = lessons.map(([page, duration, related], i) => ({
    id: 'TC' + String(i + 1).padStart(2, '0'), number: i + 1, tutorial: true, duration,
    title: titles[i], english: copy.en.titles[i], story: summary, collection: title,
    related, action: { page }, tool: tools[i],
  }));
  return { title, summary, tutorials };
}
