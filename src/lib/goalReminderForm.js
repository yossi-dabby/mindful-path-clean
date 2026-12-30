import { localCalendarDate } from './localCalendarDate.js';
const copy = {
  "en": [
    "Reminder date and time",
    "Delivery occurs on the next scheduled check, up to six hours after the selected time.",
    "Could not save this reminder. Check its date, time, and other fields, then try again.",
    "Could not load reminders."
  ],
  "he": [
    "תאריך ושעת התזכורת",
    "התזכורת תישלח בבדיקה המתוזמנת הבאה, עד כשש שעות אחרי המועד שנבחר.",
    "לא ניתן לשמור את התזכורת. בדקו את התאריך, השעה והשדות ונסו שוב.",
    "לא ניתן לטעון את התזכורות."
  ],
  "es": [
    "Fecha y hora del recordatorio",
    "Se enviará en la siguiente comprobación programada, hasta seis horas después de la hora seleccionada.",
    "No se pudo guardar el recordatorio. Revisa la fecha, la hora y los campos.",
    "No se pudieron cargar los recordatorios."
  ],
  "fr": [
    "Date et heure du rappel",
    "Le rappel sera envoyé lors de la prochaine vérification planifiée, jusqu’à six heures après l’heure choisie.",
    "Impossible d’enregistrer le rappel. Vérifiez la date, l’heure et les champs.",
    "Impossible de charger les rappels."
  ],
  "de": [
    "Datum und Uhrzeit der Erinnerung",
    "Die Erinnerung wird bei der nächsten geplanten Prüfung gesendet, bis zu sechs Stunden nach der gewählten Uhrzeit.",
    "Erinnerung konnte nicht gespeichert werden. Prüfen Sie Datum, Uhrzeit und Felder.",
    "Erinnerungen konnten nicht geladen werden."
  ],
  "it": [
    "Data e ora del promemoria",
    "Il promemoria verrà inviato al prossimo controllo programmato, fino a sei ore dopo l’orario selezionato.",
    "Impossibile salvare il promemoria. Controlla data, ora e campi.",
    "Impossibile caricare i promemoria."
  ],
  "pt": [
    "Data e hora do lembrete",
    "O lembrete será enviado na próxima verificação programada, até seis horas após a hora selecionada.",
    "Não foi possível guardar o lembrete. Verifique a data, a hora e os campos.",
    "Não foi possível carregar os lembretes."
  ]
};
const dailyLabels = {
  en: 'Daily practice', he: 'תרגול יומי', es: 'Práctica diaria', fr: 'Pratique quotidienne',
  de: 'Tägliche Übung', it: 'Pratica quotidiana', pt: 'Prática diária',
};
const reactivationCopy = {
  en: ['This daily reminder is off. Reactivate it starting at the date and time above?', 'Reactivate', 'Several matching reminders are off. Cancel and use the switch next to the one you want to reactivate.'],
  he: ['כבר קיימת תזכורת יומית זהה והיא כבויה. להפעיל אותה מחדש החל מהמועד שבחרתם?', 'הפעלה מחדש', 'קיימות כמה תזכורות זהות כבויות. לחצו על ביטול והפעילו את התזכורת הרצויה ברשימה.'],
  es: ['Este recordatorio diario está desactivado. ¿Quieres reactivarlo a partir de la fecha y hora indicadas?', 'Reactivar', 'Hay varios recordatorios iguales desactivados. Pulsa Cancelar y activa el que quieras en la lista.'],
  fr: ['Ce rappel quotidien est désactivé. Le réactiver à partir de la date et de l’heure choisies ?', 'Réactiver', 'Plusieurs rappels identiques sont désactivés. Annulez puis activez le rappel souhaité dans la liste.'],
  de: ['Diese tägliche Erinnerung ist ausgeschaltet. Ab dem gewählten Zeitpunkt wieder aktivieren?', 'Wieder aktivieren', 'Mehrere identische Erinnerungen sind ausgeschaltet. Brich ab und aktiviere die gewünschte Erinnerung in der Liste.'],
  it: ['Questo promemoria giornaliero è disattivato. Vuoi riattivarlo dalla data e ora selezionate?', 'Riattiva', 'Ci sono più promemoria identici disattivati. Premi Annulla e attiva quello desiderato nell’elenco.'],
  pt: ['Este lembrete diário está desativado. Deseja reativá-lo a partir da data e hora selecionadas?', 'Reativar', 'Há vários lembretes iguais desativados. Selecione Cancelar e ative o lembrete desejado na lista.'],
};
export function getGoalReminderCopy(locale) {
  const language = String(locale || 'en').toLowerCase().split(/[-_]/)[0];
  const values = copy[language] || copy.en;
  const [schedule,scheduleNote,saveError,loadError] = values;
  const [reactivatePrompt, reactivate, multiplePaused] = reactivationCopy[language] || reactivationCopy.en;
  return {schedule,scheduleNote,saveError,loadError, dailyLabel: dailyLabels[language] || dailyLabels.en,
    reactivatePrompt, reactivate, multiplePaused};
}
export function localReminderInput(value) {
  return localCalendarDate(value)+'T'+String(value.getHours()).padStart(2,'0')+':'+String(value.getMinutes()).padStart(2,'0');
}
export function prepareGoalReminder(draft, goal, now = new Date()) {
  const method = draft.notification_method;
  if (!['email','in_app','both'].includes(method)) throw new Error('REMINDER_METHOD_INVALID');
  const type = draft.reminder_type;
  let frequency = type === 'weekly_checkin' ? 'weekly' : draft.frequency;
  if (!['once','daily','weekly','monthly'].includes(frequency)) throw new Error('REMINDER_FREQUENCY_INVALID');
  const result = {reminder_type:type, notification_method:method, frequency, active:draft.active !== false,
    time_zone:Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'};
  if (type === 'goal_deadline' || type === 'milestone_deadline') {
    if (!Number.isInteger(draft.days_before) || draft.days_before < 0 || draft.days_before > 365) throw new Error('REMINDER_DAYS_INVALID');
    result.days_before = draft.days_before;
    if (type === 'goal_deadline' && !goal?.target_date) throw new Error('GOAL_DATE_REQUIRED');
    if (type === 'milestone_deadline') {
      const index = draft.milestone_index;
      const milestone = Number.isInteger(index) && goal?.milestones?.[index];
      if (!milestone?.due_date || milestone.completed) throw new Error('MILESTONE_REQUIRED');
      result.milestone_index = index;
    }
  } else if (type === 'custom') {
    const message = typeof draft.custom_message === 'string' ? draft.custom_message.trim() : '';
    const date = new Date(draft.scheduled_local || '');
    if (!message || message.length > 4000 || !Number.isFinite(date.getTime()) ||
      date <= now || localReminderInput(date) !== draft.scheduled_local) throw new Error('REMINDER_SCHEDULE_INVALID');
    result.custom_message = message;
    result.next_send_date = date.toISOString();
  } else if (type !== 'weekly_checkin') throw new Error('REMINDER_TYPE_INVALID');
  return result;
}


// Daily reminders recur at a wall-clock time. Their next dates and UTC offsets
// can differ when a previous occurrence is pending or daylight saving changes.
export function dailyReminderConflict(reminders, candidate) {
  if (candidate?.reminder_type !== 'custom' || candidate.frequency !== 'daily') return null;
  const message = candidate.custom_message?.trim();
  const next = Date.parse(candidate.next_send_date);
  if (!message || !Number.isFinite(next)) return null;
  const zone = candidate.time_zone || 'UTC';
  const clock = new Intl.DateTimeFormat('en-GB', {
    timeZone: zone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  });
  const time = clock.format(next);
  const matches = reminders.filter(row => (!candidate.id || row.id !== candidate.id) &&
    row.goal_id === candidate.goal_id && row.reminder_type === 'custom' && row.frequency === 'daily' &&
    row.notification_method === candidate.notification_method && row.custom_message?.trim() === message &&
    (row.time_zone || 'UTC') === zone && Number.isFinite(Date.parse(row.next_send_date)) &&
    clock.format(Date.parse(row.next_send_date)) === time);
  if (matches.some(row => row.active === true)) return { kind: 'active' };
  // A switch already identifies the row. Only new drafts need a choice.
  if (candidate.id) return null;
  const paused = matches.filter(row => row.active === false);
  if (!paused.length) return null;
  if (paused.length !== 1 || !paused[0].id) return { kind: 'multiple' };
  return { kind: 'paused', id: paused[0].id };
}

export function hasActiveDailyDuplicate(reminders, candidate) {
  return dailyReminderConflict(reminders, candidate)?.kind === 'active';
}

function dailyPracticeLabel(value) {
  return typeof value === 'string' && Object.values(dailyLabels).some(label =>
    label.toLowerCase() === value.trim().toLowerCase());
}

export function isDailyPractice(row) {
  return row?.reminder_type === 'custom' && row.frequency === 'daily' &&
    row.notification_method !== 'email' && dailyPracticeLabel(row.custom_message);
}

export function isJournalPractice(row) {
  return row?.frequency === 'daily' && dailyPracticeLabel(row.title);
}
