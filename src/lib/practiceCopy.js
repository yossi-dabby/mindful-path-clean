export const practiceText = {
  he: {
    offer: 'לקבוע זמן לתרגול יומי?', title: 'תזכורת יומית לתרגול',
    phone: 'תזכורת בניסוח כללי במכשיר הזה, גם כשהאפליקציה סגורה. אפשר לשנות או לכבות בהגדרות.',
    web: 'התזכורת תופיע במסך הבית בדפדפן הזה כשהאפליקציה פתוחה. אפשר לשנות או לכבות בהגדרות.',
    time: 'שעה מקומית', save: 'הפעלת תזכורת', edit: 'עדכון השעה', off: 'כיבוי', skip: 'לא עכשיו',
    body: 'אפשר לקחת רגע לעצמך', start: 'לתרגול', saved: 'השינוי נשמר', denied: 'כדי לקבל תזכורת יש לאפשר התראות בהגדרות המכשיר.',
    duplicate: 'כבר יש תזכורת פעילה. אפשר לכבות אותה לפני הפעלת תזכורת נוספת.',
    error: 'לא ניתן לאשר את השינוי כרגע. אפשר לנסות שוב.',
  },
  en: {
    offer: 'Make time for daily practice?', title: 'Daily practice reminder',
    phone: 'A discreet reminder on this device, even when the app is closed. Change or turn it off in Settings.',
    web: 'See a reminder on Home in this browser when the app is open. Change or turn it off in Settings.',
    time: 'Local time', save: 'Set reminder', edit: 'Update time', off: 'Turn off', skip: 'Not now',
    body: 'Take a moment for yourself', start: 'Practice', saved: 'Saved', denied: 'Allow notifications in device settings to receive reminders.',
    duplicate: 'A reminder is already active. Turn it off before enabling another.',
    error: 'Could not confirm the change. Please try again.',
  },
  es: {
    offer: '¿Reservamos un momento para mañana?', title: 'Recordatorio de práctica diaria',
    phone: 'Un aviso discreto en este dispositivo, incluso con la app cerrada. Puedes cambiarlo o desactivarlo en Ajustes.',
    web: 'Verás un aviso en Inicio con la app abierta en este navegador. Puedes cambiarlo o desactivarlo en Ajustes.',
    time: 'Hora local', save: 'Activar aviso', edit: 'Cambiar hora', off: 'Desactivar', skip: 'Ahora no',
    body: 'Tómate un momento para ti', start: 'Practicar', saved: 'Guardado', denied: 'Permite las notificaciones en los ajustes del dispositivo.',
    duplicate: 'Ya hay un aviso activo. Desactívalo antes de activar otro.', error: 'No se pudo confirmar el cambio. Inténtalo de nuevo.',
  },
  fr: {
    offer: 'Un moment pour vous demain ?', title: 'Rappel de pratique quotidienne',
    phone: 'Un rappel discret sur cet appareil, même quand l’application est fermée. Modifiable ou désactivable dans les réglages.',
    web: 'Un rappel sur l’accueil dans ce navigateur quand l’application est ouverte. Modifiable ou désactivable dans les réglages.',
    time: 'Heure locale', save: 'Activer le rappel', edit: 'Changer l’heure', off: 'Désactiver', skip: 'Pas maintenant',
    body: 'Prenez un moment pour vous', start: 'Pratiquer', saved: 'Enregistré', denied: 'Autorisez les notifications dans les réglages de l’appareil.',
    duplicate: 'Un rappel est déjà actif. Désactivez-le avant d’en activer un autre.', error: 'Modification non confirmée. Veuillez réessayer.',
  },
  de: {
    offer: 'Morgen wieder Zeit für dich?', title: 'Tägliche Übungserinnerung',
    phone: 'Diskrete Erinnerung auf diesem Gerät, auch bei geschlossener App. In den Einstellungen änderbar oder abschaltbar.',
    web: 'Auf der Startseite in diesem Browser bei geöffneter App. In den Einstellungen änderbar oder abschaltbar.',
    time: 'Ortszeit', save: 'Erinnerung aktivieren', edit: 'Zeit ändern', off: 'Deaktivieren', skip: 'Jetzt nicht',
    body: 'Nimm dir einen Moment für dich', start: 'Üben', saved: 'Gespeichert', denied: 'Erlaube Benachrichtigungen in den Geräteeinstellungen.',
    duplicate: 'Eine Erinnerung ist schon aktiv. Deaktiviere sie vor dem Aktivieren einer weiteren.', error: 'Änderung nicht bestätigt. Bitte erneut versuchen.',
  },
  it: {
    offer: 'Un momento per te anche domani?', title: 'Promemoria per la pratica quotidiana',
    phone: 'Un avviso discreto su questo dispositivo anche ad app chiusa. Puoi modificarlo o disattivarlo nelle Impostazioni.',
    web: 'Un avviso nella Home con l’app aperta in questo browser. Puoi modificarlo o disattivarlo nelle Impostazioni.',
    time: 'Ora locale', save: 'Attiva promemoria', edit: 'Cambia ora', off: 'Disattiva', skip: 'Non ora',
    body: 'Prenditi un momento per te', start: 'Pratica', saved: 'Salvato', denied: 'Consenti le notifiche nelle impostazioni del dispositivo.',
    duplicate: 'Un promemoria è già attivo. Disattivalo prima di attivarne un altro.', error: 'Modifica non confermata. Riprova.',
  },
  pt: {
    offer: 'Reservar um momento para amanhã?', title: 'Lembrete de prática diária',
    phone: 'Um aviso discreto neste dispositivo mesmo com o app fechado. Altere ou desative nas configurações.',
    web: 'Um aviso na tela inicial com o app aberto neste navegador. Altere ou desative nas configurações.',
    time: 'Hora local', save: 'Ativar lembrete', edit: 'Alterar hora', off: 'Desativar', skip: 'Agora não',
    body: 'Reserve um momento para você', start: 'Praticar', saved: 'Salvo', denied: 'Permita as notificações nas configurações do dispositivo.',
    duplicate: 'Já há um lembrete ativo. Desative-o antes de ativar outro.', error: 'Não foi possível confirmar a alteração. Tente novamente.',
  },
};

export function practiceCopy(locale) {
  return practiceText[locale?.split('-')[0]] || practiceText.en;
}
