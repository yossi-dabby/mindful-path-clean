import { normalizeAppLocale } from './appLocale.js';
const rows = [
  [
    "title",
    "Agent data erasure requests",
    "בקשות למחיקת מידע מסוכני AI",
    "Solicitudes de borrado de agentes",
    "Demandes de suppression des agents",
    "Anfragen zur Löschung von Agentendaten",
    "Richieste di cancellazione agenti",
    "Solicitações de exclusão de dados dos agentes"
  ],
  [
    "notice",
    "Use this restricted queue for deleted accounts. Send only the app user ID through a private Base44 support ticket. Written confirmation of live-database conversation removal does not cover backups, logs or training. Verify shared files and saved memories separately. This panel records evidence; it does not erase provider data.",
    "התור המוגן מיועד לחשבונות שנמחקו. יש לשלוח רק את מזהה המשתמש באפליקציה בכרטיס תמיכה פרטי של Base44. אישור מחיקת שיחות ממסד הנתונים הפעיל אינו מכסה גיבויים, יומני מערכת או אימון. יש לבדוק בנפרד קבצים בשיחות וזיכרונות שמורים. המסך מתעד אסמכתאות ואינו מוחק מידע אצל הספק.",
    "Cola restringida para cuentas eliminadas. Envía solo el ID de usuario por un ticket privado de Base44. La confirmación del borrado en la base activa no cubre copias de seguridad, registros ni entrenamiento. Verifica archivos y memorias por separado. Este panel registra pruebas; no borra datos del proveedor.",
    "File restreinte aux comptes supprimés. Envoyez uniquement l’identifiant utilisateur par ticket privé Base44. La confirmation de suppression dans la base active ne couvre pas les sauvegardes, journaux ou entraînements. Vérifiez séparément fichiers et mémoires. Ce panneau consigne les preuves ; il ne supprime pas les données du prestataire.",
    "Geschützte Warteschlange für gelöschte Konten. Nur die App-Nutzer-ID über ein privates Base44-Ticket senden. Die Bestätigung für die aktive Datenbank umfasst keine Backups, Protokolle oder Trainingsdaten. Dateien und Erinnerungen separat prüfen. Dieses Panel dokumentiert Nachweise; es löscht keine Anbieterdaten.",
    "Coda riservata agli account eliminati. Invia solo l’ID utente tramite ticket privato Base44. La conferma per il database attivo non include backup, log o addestramento. Verifica separatamente file e memorie. Il pannello registra prove; non cancella dati del fornitore.",
    "Fila restrita para contas excluídas. Envie apenas o ID do usuário em um chamado privado da Base44. A confirmação no banco ativo não abrange backups, logs ou treinamento. Verifique arquivos e memórias separadamente. Este painel registra evidências; não exclui dados do fornecedor."
  ],
  [
    "open",
    "Open request",
    "פתיחת בקשה קיימת",
    "Abrir solicitud",
    "Ouvrir la demande",
    "Anfrage öffnen",
    "Apri richiesta",
    "Abrir solicitação"
  ],
  [
    "userId",
    "App user ID for private support",
    "מזהה המשתמש לשליחה בתמיכה פרטית",
    "ID de usuario para soporte privado",
    "Identifiant utilisateur pour le support privé",
    "App-Nutzer-ID für privaten Support",
    "ID utente per assistenza privata",
    "ID do usuário para suporte privado"
  ],
  [
    "notRemoved",
    "The app account is still present or its removal could not be verified. Do not submit this request yet.",
    "חשבון האפליקציה עדיין קיים או שמחיקתו לא אומתה. אין לשלוח את הבקשה עדיין.",
    "La cuenta sigue presente o su eliminación no pudo verificarse. No envíes la solicitud todavía.",
    "Le compte existe encore ou sa suppression n’a pas été vérifiée. Ne soumettez pas encore la demande.",
    "Das Konto ist noch vorhanden oder seine Entfernung nicht verifiziert. Die Anfrage noch nicht absenden.",
    "L’account esiste ancora o la sua eliminazione non è stata verificata. Non inviare ancora la richiesta.",
    "A conta ainda existe ou sua exclusão não foi verificada. Não envie a solicitação ainda."
  ],
  [
    "date",
    "Deletion date stated by support",
    "תאריך המחיקה שציינה התמיכה",
    "Fecha de eliminación indicada por soporte",
    "Date de suppression indiquée par le support",
    "Vom Support genanntes Löschdatum",
    "Data di cancellazione indicata dal supporto",
    "Data de exclusão informada pelo suporte"
  ],
  [
    "count",
    "Number of conversations deleted (including zero)",
    "מספר השיחות שנמחקו (גם 0)",
    "Número de conversaciones eliminadas (incluido cero)",
    "Nombre de conversations supprimées (zéro inclus)",
    "Anzahl gelöschter Gespräche (auch null)",
    "Numero di conversazioni eliminate (anche zero)",
    "Número de conversas excluídas (inclusive zero)"
  ],
  [
    "agents",
    "Confirmed agent identifiers, comma separated",
    "מזהי הסוכנים שנכללו באישור, מופרדים בפסיקים",
    "Identificadores de agentes confirmados, separados por comas",
    "Identifiants des agents confirmés, séparés par des virgules",
    "Bestätigte Agenten-IDs, durch Kommas getrennt",
    "Identificativi degli agenti confermati, separati da virgole",
    "IDs de agentes confirmados, separados por vírgulas"
  ],
  [
    "all",
    "I have written confirmation that all of this user's agent conversations and messages were removed from the live database, including the stated date, agent coverage and count.",
    "ברשותי אישור כתוב שכל שיחות המשתמש עם סוכני האפליקציה והודעותיהן נמחקו ממסד הנתונים הפעיל, כולל תאריך, כיסוי הסוכנים ומספר השיחות.",
    "Tengo confirmación escrita de que todas las conversaciones y mensajes de este usuario con agentes se eliminaron de la base activa, con fecha, agentes y cantidad.",
    "J’ai une confirmation écrite de la suppression de toutes les conversations et messages de cet utilisateur dans la base active, avec date, agents et nombre.",
    "Mir liegt eine schriftliche Bestätigung vor, dass alle Agentengespräche und Nachrichten dieses Nutzers aus der aktiven Datenbank entfernt wurden, mit Datum, Agenten und Anzahl.",
    "Dispongo della conferma scritta che tutte le conversazioni e i messaggi dell’utente sono stati rimossi dal database attivo, con data, agenti e quantità.",
    "Tenho confirmação escrita de que todas as conversas e mensagens do usuário com agentes foram removidas do banco ativo, com data, agentes e quantidade."
  ],
  [
    "files",
    "Files shared in agent conversations (separate from managed private attachments)",
    "קבצים שנשלחו בשיחות עם הסוכנים (בנפרד מקבצים פרטיים מנוהלים)",
    "Archivos compartidos en conversaciones (aparte de adjuntos privados gestionados)",
    "Fichiers partagés dans les conversations (hors pièces jointes privées gérées)",
    "In Agentengesprächen geteilte Dateien (getrennt von verwalteten privaten Anhängen)",
    "File condivisi nelle conversazioni (distinti dagli allegati privati gestiti)",
    "Arquivos compartilhados nas conversas (separados dos anexos privados gerenciados)"
  ],
  [
    "memories",
    "Saved agent memories",
    "זיכרונות סוכן שמורים",
    "Memorias de agentes guardadas",
    "Mémoires enregistrées des agents",
    "Gespeicherte Agentenerinnerungen",
    "Memorie degli agenti salvate",
    "Memórias salvas dos agentes"
  ],
  [
    "pending",
    "Pending review",
    "ממתין לבדיקה",
    "Pendiente de revisión",
    "Examen en attente",
    "Prüfung ausstehend",
    "In attesa di verifica",
    "Revisão pendente"
  ],
  [
    "deleted_confirmed",
    "Deletion verified",
    "המחיקה אומתה",
    "Eliminación verificada",
    "Suppression vérifiée",
    "Löschung verifiziert",
    "Cancellazione verificata",
    "Exclusão verificada"
  ],
  [
    "none_verified",
    "Verified none existed",
    "אומת שלא היה מידע מסוג זה",
    "Ausencia verificada",
    "Absence vérifiée",
    "Nichtvorhandensein verifiziert",
    "Assenza verificata",
    "Ausência verificada"
  ],
  [
    "review",
    "Record separate review",
    "תיעוד בדיקה נפרדת",
    "Registrar revisión separada",
    "Consigner l’examen distinct",
    "Separate Prüfung erfassen",
    "Registra verifica separata",
    "Registrar revisão separada"
  ],
  [
    "reviewCheck",
    "I verified the selected results for this exact user. For conversation files, retain written support evidence; for memories, verify removal or absence for this user only.",
    "אימתתי את התוצאות שנבחרו עבור משתמש זה בלבד. לקבצים בשיחות יש לשמור אישור כתוב מהתמיכה; לזיכרונות יש לאמת מחיקה או היעדר זיכרונות של משתמש זה בלבד.",
    "Verifiqué los resultados para este usuario concreto. Conserva prueba escrita para archivos; verifica la eliminación o ausencia de memorias solo de este usuario.",
    "J’ai vérifié les résultats pour cet utilisateur précis. Conservez une preuve écrite pour les fichiers ; vérifiez la suppression ou l’absence de ses seules mémoires.",
    "Ich habe die Ergebnisse für genau diesen Nutzer geprüft. Schriftlichen Nachweis für Dateien aufbewahren; Löschung oder Fehlen nur seiner Erinnerungen prüfen.",
    "Ho verificato i risultati per questo preciso utente. Conserva la prova scritta per i file; verifica rimozione o assenza delle sole sue memorie.",
    "Verifiquei os resultados deste usuário específico. Guarde confirmação escrita dos arquivos; verifique a remoção ou ausência apenas das memórias deste usuário."
  ],
  [
    "clearCheck",
    "All required reviews are recorded. Clear the retained app user ID, keeping only minimal support evidence. This is not confirmation of total provider erasure.",
    "כל הבדיקות הנדרשות תועדו. נקו את מזהה המשתמש שנשמר והשאירו רק אסמכתאות טיפול מצומצמות. אין בכך אישור למחיקה כוללת אצל הספק.",
    "Se registraron todas las revisiones. Elimina el ID conservado y mantén pruebas mínimas. Esto no confirma el borrado total del proveedor.",
    "Tous les examens requis sont consignés. Effacez l’identifiant conservé en gardant les preuves minimales. Cela ne confirme pas l’effacement total chez le prestataire.",
    "Alle erforderlichen Prüfungen sind erfasst. Gespeicherte Nutzer-ID entfernen, minimale Nachweise behalten. Dies bestätigt keine vollständige Löschung beim Anbieter.",
    "Tutte le verifiche richieste sono registrate. Rimuovi l’ID conservato, mantenendo prove minime. Non è una conferma di cancellazione totale dal fornitore.",
    "Todas as revisões foram registradas. Limpe o ID retido e mantenha evidências mínimas. Isso não confirma a exclusão total no fornecedor."
  ],
  [
    "clear",
    "Clear retained user ID",
    "ניקוי מזהה המשתמש שנשמר",
    "Eliminar ID conservado",
    "Effacer l’identifiant conservé",
    "Gespeicherte Nutzer-ID entfernen",
    "Rimuovi ID conservato",
    "Limpar ID retido"
  ],
  [
    "empty",
    "No agent erasure requests found.",
    "לא נמצאו בקשות למחיקת מידע מסוכנים.",
    "No se encontraron solicitudes.",
    "Aucune demande trouvée.",
    "Keine Anfragen gefunden.",
    "Nessuna richiesta trovata.",
    "Nenhuma solicitação encontrada."
  ],
  [
    "stateCleared",
    "User ID cleared; limited evidence retained",
    "מזהה המשתמש נוקה; נשמר תיעוד מצומצם",
    "ID eliminado; pruebas mínimas conservadas",
    "Identifiant effacé ; preuves limitées conservées",
    "Nutzer-ID entfernt; begrenzte Nachweise behalten",
    "ID rimosso; prove minime conservate",
    "ID limpo; evidências limitadas mantidas"
  ],
  [
    "stateConfirmed",
    "Written conversation confirmation recorded",
    "אישור כתוב על מחיקת שיחות תועד",
    "Confirmación escrita de conversaciones registrada",
    "Confirmation écrite des conversations consignée",
    "Schriftliche Gesprächsbestätigung erfasst",
    "Conferma scritta delle conversazioni registrata",
    "Confirmação escrita das conversas registrada"
  ]
];
const locales = ["en","he","es","fr","de","it","pt"];
export const providerErasureCopy = Object.fromEntries(locales.map((lang, index) => [lang, Object.fromEntries(rows.map(row => [row[0], row[index + 1]]))]));
export const getProviderErasureCopy = locale => providerErasureCopy[normalizeAppLocale(locale, 'en')];
