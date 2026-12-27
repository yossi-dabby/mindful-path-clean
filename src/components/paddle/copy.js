// Shared billing terms only. Do not advertise additional benefits until approved.
const translations = {
  en: ['Choose your plan','Monthly','Yearly','Subscribe','Manage billing','Account','View Premium','Payments by Paddle','Manage your subscription','View invoices','Advanced Analytics','We could not load billing. Please try again.','Try again','Welcome','Checking subscription status…','Subscription active','No active plan confirmed','View account','Plans'],
  he: ['בחירת מסלול','חודשי','שנתי','הצטרפות','ניהול המנוי','החשבון שלי','לפרטי המנוי','תשלום באמצעות Paddle','ניהול המנוי','צפייה בחשבוניות','ניתוח נתונים מתקדם','לא הצלחנו לטעון את פרטי המנוי. אפשר לנסות שוב.','ניסיון חוזר','ברוכים הבאים','בודקים את מצב המנוי…','המנוי פעיל','טרם התקבל אישור למנוי פעיל','לחשבון שלי','מסלולים'],
  es: ['Elige tu plan','Mensual','Anual','Suscribirme','Gestionar pagos','Cuenta','Ver Premium','Pagos con Paddle','Gestionar la suscripción','Ver facturas','Análisis avanzado','No se pudo cargar la información.','Reintentar','Te damos la bienvenida','Comprobando la suscripción…','Suscripción activa','Sin plan activo confirmado','Ver cuenta','Planes'],
  fr: ['Choisissez votre formule','Mensuel','Annuel','Souscrire','Gérer la facturation','Compte','Découvrir Premium','Paiements via Paddle','Gérer son abonnement','Voir ses factures','Analyses avancées','Impossible de charger les informations.','Réessayer','Bienvenue','Vérification en cours…','Abonnement actif','Aucune formule active confirmée','Voir mon compte','Formules'],
  de: ['Tarif wählen','Monatlich','Jährlich','Abonnieren','Zahlungen verwalten','Konto','Premium ansehen','Zahlung über Paddle','Abo verwalten','Rechnungen ansehen','Erweiterte Analysen','Abrechnungsdaten nicht verfügbar.','Erneut versuchen','Willkommen','Abo wird geprüft…','Abo aktiv','Kein aktives Abo bestätigt','Zum Konto','Tarife'],
  it: ['Scegli il piano','Mensile','Annuale','Abbonati','Gestisci pagamenti','Account','Scopri Premium','Pagamenti con Paddle','Gestisci abbonamento','Vedi fatture','Analisi avanzate','Dati di fatturazione non disponibili.','Riprova','Benvenuto','Verifica in corso…','Abbonamento attivo','Nessun piano attivo confermato','Vedi account','Piani'],
  pt: ['Escolha o plano','Mensal','Anual','Subscrever','Gerir pagamentos','Conta','Ver Premium','Pagamentos via Paddle','Gerir subscrição','Ver faturas','Análise avançada','Não foi possível obter os dados.','Tentar de novo','Boas-vindas','A verificar a subscrição…','Subscrição ativa','Sem plano ativo confirmado','Ver conta','Planos'],
};
export function billingCopy(locale) {
  const [choose, month, year, subscribe, manage, account, view, payments, subscription, invoices, analytics,
    failed, retry, welcome, checking, active, pending, profile, plans] = translations[locale] || translations.en;
  return { choose, month, year, subscribe, manage, account, view, payments, subscription, invoices, analytics,
    failed, retry, welcome, checking, active, pending, profile, plans };
}

const premium = {
  en: ['per month', 'Renews monthly until canceled. No trial period.',
    'Mood and energy trends', 'Thought patterns from your journal', 'Exercise activity summaries'],
  he: ['לחודש', 'המנוי מתחדש מדי חודש עד לביטול. ללא תקופת ניסיון.',
    'מגמות במצב הרוח וברמת האנרגיה', 'דפוסי חשיבה מתוך היומן שלך', 'סיכומי התרגולים שלך'],
  es: ['al mes', 'Se renueva cada mes hasta que lo canceles. Sin periodo de prueba.',
    'Tendencias de ánimo y energía', 'Patrones de pensamiento de tu diario', 'Resúmenes de tus ejercicios'],
  fr: ['par mois', 'Renouvellement mensuel jusqu’à résiliation. Sans période d’essai.',
    'Évolution de l’humeur et de l’énergie', 'Schémas de pensée issus de votre journal', 'Bilans de vos exercices'],
  de: ['pro Monat', 'Verlängert sich monatlich bis zur Kündigung. Keine Testphase.',
    'Stimmungs- und Energieverlauf', 'Denkmuster aus deinem Tagebuch', 'Übersichten deiner Übungen'],
  it: ['al mese', 'Rinnovo mensile fino alla disdetta. Nessun periodo di prova.',
    'Andamento di umore ed energia', 'Schemi di pensiero dal tuo diario', 'Riepiloghi dei tuoi esercizi'],
  pt: ['por mês', 'Renovação mensal até ao cancelamento. Sem período de teste.',
    'Tendências de humor e energia', 'Padrões de pensamento do seu diário', 'Resumos dos seus exercícios'],
};
export function premiumCopy(locale) {
  const [period, renewal, ...features] = premium[locale] || premium.en;
  return { period, renewal, features };
}
