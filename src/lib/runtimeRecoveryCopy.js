import { normalizeAppLocale } from '../components/i18n/appLocale.js';

const copy = {
  "en": {
    "editConflict": "This entry was changed elsewhere. Saving was stopped. Your draft is still here.",
    "resolveEditConflict": "Replace my conflicting edits with saved values; keep my other edits",
    "editMissing": "This entry is no longer accessible. Your draft is still here; copy any text you need before closing.",
    "loginTimeout": "The sign-in request timed out. Check your connection and try again.",
    "sessionExpired": "Session Expired",
    "sessionMessage": "Your session has expired. Please sign in again to continue.",
    "signIn": "Sign In",
    "dismiss": "Dismiss",
    "accountMismatch": "Sign in with the same account that opened this journal.",
    "saveUnconfirmed": "We cannot yet confirm whether this entry was saved. Your draft is still here. Try again to check its status; we will not create another copy.",
    "otherSignIn": "Other sign-in options",
    "leaveWarning": "Other sign-in options leave this page and clear the draft. Copy any unsaved text before continuing."
  },
  "he": {
    "editConflict": "הרשומה השתנתה בחלון אחר. השמירה נעצרה והטיוטה נשארה כאן.",
    "resolveEditConflict": "החליפו את העריכות הסותרות שלי בערכים השמורים ושמרו את יתר העריכות",
    "editMissing": "הרשומה אינה זמינה עוד. הטיוטה עדיין כאן; העתיקו את הטקסט הדרוש לפני הסגירה.",
    "loginTimeout": "בקשת הכניסה ארכה זמן רב מדי. בדקו את החיבור ונסו שוב.",
    "sessionExpired": "החיבור לחשבון פג",
    "sessionMessage": "יש להתחבר שוב כדי להמשיך.",
    "signIn": "התחברות מחדש",
    "dismiss": "סגירה",
    "accountMismatch": "יש להתחבר באותו חשבון שבו נפתח היומן.",
    "saveUnconfirmed": "עדיין לא ניתן לאשר אם הרשומה נשמרה. הטיוטה נשארה כאן. נסו שוב כדי לבדוק את מצב השמירה; לא ניצור עותק נוסף.",
    "otherSignIn": "אפשרויות התחברות נוספות",
    "leaveWarning": "אפשרויות התחברות נוספות יעבירו אתכם מהדף וינקו את הטיוטה. העתיקו טקסט שלא נשמר לפני ההמשך."
  },
  "es": {
    "editConflict": "Esta entrada cambió en otro lugar. Se detuvo la escritura. Tu borrador sigue aquí.",
    "resolveEditConflict": "Reemplazar mis cambios en conflicto por los valores guardados y conservar los demás",
    "editMissing": "Esta entrada ya no está disponible. Tu borrador sigue aquí; copia el texto que necesites antes de cerrar.",
    "loginTimeout": "La solicitud de acceso tardó demasiado. Revisa la conexión e inténtalo de nuevo.",
    "sessionExpired": "Sesión caducada",
    "sessionMessage": "Vuelve a iniciar sesión para continuar.",
    "signIn": "Iniciar sesión",
    "dismiss": "Cerrar",
    "accountMismatch": "Inicia sesión con la misma cuenta que abrió este diario.",
    "saveUnconfirmed": "Aún no podemos confirmar si se guardó la entrada. Tu borrador sigue aquí. Reintenta para comprobar el estado; no crearemos otra copia.",
    "otherSignIn": "Otras opciones de acceso",
    "leaveWarning": "Las otras opciones salen de esta página y borran el borrador. Copia el texto sin guardar antes de continuar."
  },
  "fr": {
    "editConflict": "Cette entrée a été modifiée ailleurs. L’enregistrement a été interrompu. Votre brouillon est toujours ici.",
    "resolveEditConflict": "Remplacer mes modifications en conflit par les valeurs enregistrées et conserver les autres",
    "editMissing": "Cette entrée n’est plus accessible. Votre brouillon est toujours ici ; copiez le texte nécessaire avant de fermer.",
    "loginTimeout": "La connexion a pris trop de temps. Vérifiez votre connexion et réessayez.",
    "sessionExpired": "Session expirée",
    "sessionMessage": "Reconnectez-vous pour continuer.",
    "signIn": "Se connecter",
    "dismiss": "Fermer",
    "accountMismatch": "Connectez-vous avec le compte qui a ouvert ce journal.",
    "saveUnconfirmed": "Nous ne pouvons pas encore confirmer la sauvegarde. Votre brouillon est toujours ici. Réessayez pour vérifier son état ; aucune autre copie ne sera créée.",
    "otherSignIn": "Autres options de connexion",
    "leaveWarning": "Ces options quittent cette page et effacent le brouillon. Copiez le texte non enregistré avant de continuer."
  },
  "de": {
    "editConflict": "Dieser Eintrag wurde an anderer Stelle geändert. Das Speichern wurde gestoppt. Ihr Entwurf ist noch da.",
    "resolveEditConflict": "Meine Konfliktfelder durch gespeicherte Werte ersetzen und übrige Änderungen behalten",
    "editMissing": "Dieser Eintrag ist nicht mehr verfügbar. Ihr Entwurf ist noch da; kopieren Sie benötigten Text vor dem Schließen.",
    "loginTimeout": "Die Anmeldung hat zu lange gedauert. Prüfen Sie Ihre Verbindung und versuchen Sie es erneut.",
    "sessionExpired": "Sitzung abgelaufen",
    "sessionMessage": "Melden Sie sich erneut an, um fortzufahren.",
    "signIn": "Anmelden",
    "dismiss": "Schließen",
    "accountMismatch": "Melden Sie sich mit dem Konto an, mit dem Sie dieses Tagebuch geöffnet haben.",
    "saveUnconfirmed": "Wir können noch nicht bestätigen, ob der Eintrag gespeichert wurde. Ihr Entwurf ist noch hier. Versuchen Sie es erneut, um den Status zu prüfen; wir erstellen keine weitere Kopie.",
    "otherSignIn": "Andere Anmeldeoptionen",
    "leaveWarning": "Diese Optionen verlassen diese Seite und löschen den Entwurf. Kopieren Sie ungespeicherten Text, bevor Sie fortfahren."
  },
  "it": {
    "editConflict": "Questa voce è stata modificata altrove. Il salvataggio è stato interrotto. La bozza è ancora qui.",
    "resolveEditConflict": "Sostituisci le mie modifiche in conflitto con i valori salvati e mantieni le altre",
    "editMissing": "Questa voce non è più accessibile. La bozza è ancora qui; copia il testo necessario prima di chiudere.",
    "loginTimeout": "La richiesta di accesso ha impiegato troppo tempo. Controlla la connessione e riprova.",
    "sessionExpired": "Sessione scaduta",
    "sessionMessage": "Accedi di nuovo per continuare.",
    "signIn": "Accedi",
    "dismiss": "Chiudi",
    "accountMismatch": "Accedi con lo stesso account con cui hai aperto questo diario.",
    "saveUnconfirmed": "Non possiamo ancora confermare il salvataggio. La bozza è ancora qui. Riprova per verificarne lo stato; non creeremo un’altra copia.",
    "otherSignIn": "Altre opzioni di accesso",
    "leaveWarning": "Queste opzioni lasciano la pagina e cancellano la bozza. Copia il testo non salvato prima di continuare."
  },
  "pt": {
    "editConflict": "Esta entrada foi alterada em outro lugar. O salvamento foi interrompido. Seu rascunho continua aqui.",
    "resolveEditConflict": "Substituir minhas alterações em conflito pelos valores salvos e manter as demais",
    "editMissing": "Esta entrada não está mais disponível. Seu rascunho continua aqui; copie o texto necessário antes de fechar.",
    "loginTimeout": "A solicitação de acesso demorou demais. Verifique sua conexão e tente novamente.",
    "sessionExpired": "Sessão expirada",
    "sessionMessage": "Entre novamente para continuar.",
    "signIn": "Entrar",
    "dismiss": "Fechar",
    "accountMismatch": "Entre com a mesma conta que abriu este diário.",
    "saveUnconfirmed": "Ainda não podemos confirmar se a entrada foi salva. Seu rascunho continua aqui. Tente novamente para verificar o status; não criaremos outra cópia.",
    "otherSignIn": "Outras opções de acesso",
    "leaveWarning": "Estas opções saem desta página e apagam o rascunho. Copie o texto não salvo antes de continuar."
  }
};
export function getRuntimeRecoveryCopy(locale) { return copy[normalizeAppLocale(locale, 'en')]; }
