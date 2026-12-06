// App-specific Base44 support updates supplied by the operator (November and December 2026).
// Live database erasure is support-assisted, not automatic or full provider erasure.
export const providerPrivacyLimits = {
  en: {
    title: 'Current limits on deletion and provider commitments',
    paragraphs: [
      "Base44 support can now delete a specific user's in-app agent conversations and their messages from the live database on request. Account deletion queues a separate support request using the app user ID; Mindful Path records written confirmation of the date, covered agents and conversation count. Removing a conversation from history is not permanent erasure. Backups and other provider copies are not covered by this confirmation.",
      "Stored uploads require a separate manual deletion request to Base44 Customer Care. Mindful Path must retain the storage identifiers until deletion is confirmed. Deleting a record, expiring a download link or encrypting a replacement does not delete an older stored copy. Contact contact@mindful-path.me to request assistance. Files shared in agent conversations and saved agent memories require separate review and deletion. The app user ID is retained in a restricted request until these steps and written conversation confirmation are recorded, then the identifier is cleared.",
      'App-specific commitments on internal AI training, personal-data processing, earlier data, logs, platform backups and any required prior agreement remain unresolved with Base44’s Enterprise team. We have not obtained an Enterprise training exclusion or written approval for this use. The 7-day table backup period is not a deadline for erasing all provider data.',
    ],
  },
  he: {
    title: 'מגבלות נוכחיות על מחיקה והתחייבויות הספק',
    paragraphs: [
      "תמיכת Base44 יכולה כעת למחוק לפי בקשה את שיחותיו של משתמש מסוים עם סוכני האפליקציה ואת הודעותיהן ממסד הנתונים הפעיל. מחיקת חשבון יוצרת בקשת טיפול נפרדת באמצעות מזהה המשתמש באפליקציה; Mindful Path מתעדת אישור כתוב הכולל תאריך, סוכנים ומספר שיחות. הסתרת שיחה מההיסטוריה אינה מחיקה לצמיתות. האישור אינו מכסה גיבויים ועותקים אחרים אצל הספק.",
      "מחיקת קבצים מאוחסנים דורשת בקשה ידנית נפרדת לתמיכת Base44. על Mindful Path לשמור את מזהי האחסון עד לקבלת אישור מחיקה. מחיקת רשומה, פקיעת קישור או הצפנת עותק חלופי אינן מוחקות עותק ישן שכבר נשמר. לקבלת סיוע פנו אל contact@mindful-path.me. קבצים שנשלחו בשיחות עם סוכנים וזיכרונות סוכן שמורים דורשים בדיקה ומחיקה נפרדות. מזהה המשתמש נשמר בבקשה מוגנת עד לתיעוד שלבים אלה ואישור כתוב על מחיקת השיחות, ואז המזהה מנוקה.",
      'התחייבויות מותאמות לאפליקציה בנוגע לאימון AI פנימי, עיבוד מידע אישי, מידע קודם, יומנים, גיבויי הפלטפורמה והסכם מוקדם ככל שנדרש טרם הוסדרו מול צוות Enterprise של Base44. לא התקבלה החרגה מאימון במסגרת Enterprise או הסכמה כתובה לשימוש זה. תקופת גיבוי הטבלאות של 7 ימים אינה מועד למחיקת כל המידע אצל הספק.',
    ],
  },
  es: {
    title: 'Límites actuales de eliminación y compromisos del proveedor',
    paragraphs: [
      "El soporte de Base44 puede eliminar, a petición, las conversaciones de un usuario con los agentes de la aplicación y sus mensajes de la base de datos activa. Al eliminar la cuenta se registra una solicitud separada con el identificador del usuario; Mindful Path registra la confirmación escrita con fecha, agentes y número de conversaciones. Ocultar una conversación no es borrarla definitivamente. La confirmación no cubre copias de seguridad ni otras copias del proveedor.",
      "Los archivos almacenados requieren una solicitud manual separada a Base44. Mindful Path debe conservar sus identificadores de almacenamiento hasta recibir confirmación del borrado. Eliminar un registro, caducar un enlace o cifrar una copia nueva no elimina una copia anterior. Para solicitar ayuda: contact@mindful-path.me. Los archivos compartidos en conversaciones y las memorias guardadas de agentes requieren revisión y eliminación separadas. El identificador se conserva en una solicitud restringida hasta registrar estos pasos y la confirmación escrita de las conversaciones; después se elimina.",
      'Siguen sin resolverse con el equipo Enterprise de Base44 los compromisos específicos sobre entrenamiento interno de IA, datos personales y anteriores, registros, copias de la plataforma y cualquier acuerdo previo requerido. No hemos obtenido una exclusión de entrenamiento Enterprise ni autorización escrita para este uso. Los 7 días de copias de tablas no son un plazo para borrar todos los datos del proveedor.',
    ],
  },
  fr: {
    title: 'Limites actuelles de suppression et engagements du prestataire',
    paragraphs: [
      "Le support Base44 peut désormais supprimer, sur demande, les conversations d’un utilisateur avec les agents de l’application et leurs messages de la base active. La suppression du compte enregistre une demande distincte avec l’identifiant utilisateur ; Mindful Path consigne la confirmation écrite, la date, les agents et le nombre de conversations. Masquer une conversation ne l’efface pas définitivement. Cette confirmation ne couvre pas les sauvegardes ni les autres copies du prestataire.",
      "Les fichiers stockés nécessitent une demande manuelle distincte au support Base44. Mindful Path doit conserver leurs identifiants de stockage jusqu’à confirmation de leur suppression. Supprimer un enregistrement, laisser expirer un lien ou chiffrer une nouvelle copie ne supprime pas une ancienne copie. Assistance : contact@mindful-path.me. Les fichiers partagés dans les conversations et les mémoires enregistrées des agents nécessitent un examen et une suppression distincts. L’identifiant est conservé dans une demande à accès restreint jusqu’à l’enregistrement de ces étapes et de la confirmation écrite, puis effacé.",
      'Les engagements propres à l’application sur l’entraînement interne de l’IA, les données personnelles et antérieures, les journaux, les sauvegardes de la plateforme et tout accord préalable requis restent à clarifier avec l’équipe Enterprise de Base44. Nous n’avons obtenu ni exclusion Enterprise de l’entraînement ni autorisation écrite pour cet usage. Les 7 jours de sauvegarde des tables ne constituent pas un délai d’effacement de toutes les données du prestataire.',
    ],
  },
  de: {
    title: 'Aktuelle Grenzen der Löschung und Zusagen des Anbieters',
    paragraphs: [
      "Der Base44-Support kann auf Anfrage die Agentengespräche eines einzelnen Nutzers und deren Nachrichten aus der aktiven Datenbank löschen. Die Kontolöschung erfasst eine gesonderte Anfrage mit der App-Nutzer-ID; Mindful Path dokumentiert die schriftliche Bestätigung mit Datum, Agenten und Anzahl der Gespräche. Das Ausblenden eines Gesprächs ist keine dauerhafte Löschung. Die Bestätigung umfasst keine Backups oder sonstigen Kopien des Anbieters.",
      "Gespeicherte Dateien erfordern eine separate manuelle Anfrage beim Base44-Support. Mindful Path muss die Speicherkennungen bis zur Löschbestätigung aufbewahren. Das Löschen eines Datensatzes, der Ablauf eines Links oder die Verschlüsselung einer neuen Kopie löscht keine ältere Kopie. Hilfe: contact@mindful-path.me. In Agentengesprächen geteilte Dateien und gespeicherte Agentenerinnerungen erfordern eine gesonderte Prüfung und Löschung. Die Nutzer-ID bleibt in einer geschützten Anfrage, bis diese Schritte und die schriftliche Gesprächsbestätigung dokumentiert sind; danach wird sie entfernt.",
      'App-spezifische Zusagen zu internem KI-Training, personenbezogenen und früheren Daten, Protokollen, Plattform-Backups und gegebenenfalls nötigen Vorabvereinbarungen sind mit dem Enterprise-Team von Base44 noch ungeklärt. Es liegt weder ein Enterprise-Ausschluss vom Training noch eine schriftliche Genehmigung für diesen Einsatz vor. Die 7 Tage für Tabellen-Backups sind keine Frist zur Löschung sämtlicher Anbieterdaten.',
    ],
  },
  it: {
    title: 'Limiti attuali della cancellazione e impegni del fornitore',
    paragraphs: [
      "Il supporto Base44 può ora cancellare, su richiesta, le conversazioni di un utente con gli agenti dell’app e i relativi messaggi dal database attivo. La cancellazione dell’account registra una richiesta separata con l’identificativo utente; Mindful Path registra la conferma scritta con data, agenti e numero di conversazioni. Nascondere una conversazione non la cancella definitivamente. La conferma non riguarda backup o altre copie del fornitore.",
      "I file archiviati richiedono una richiesta manuale separata al supporto Base44. Mindful Path deve conservarne gli identificativi di archiviazione fino alla conferma della cancellazione. Eliminare un record, far scadere un link o cifrare una nuova copia non elimina una copia precedente. Assistenza: contact@mindful-path.me. I file condivisi nelle conversazioni e le memorie salvate degli agenti richiedono verifica e cancellazione separate. L’identificativo resta in una richiesta ad accesso limitato finché non vengono registrate queste fasi e la conferma scritta delle conversazioni, poi viene rimosso.",
      'Gli impegni specifici per l’app su addestramento interno dell’IA, dati personali e precedenti, log, backup della piattaforma ed eventuali accordi preliminari restano da chiarire con il team Enterprise di Base44. Non abbiamo ottenuto un’esclusione Enterprise dall’addestramento né un’autorizzazione scritta per questo utilizzo. I 7 giorni di backup delle tabelle non sono un termine per cancellare tutti i dati del fornitore.',
    ],
  },
  pt: {
    title: 'Limites atuais de exclusão e compromissos do fornecedor',
    paragraphs: [
      "O suporte da Base44 pode excluir, mediante solicitação, as conversas de um usuário com os agentes do aplicativo e suas mensagens do banco de dados ativo. A exclusão da conta registra uma solicitação separada com o ID do usuário; o Mindful Path registra a confirmação escrita com data, agentes e quantidade de conversas. Ocultar uma conversa não é apagá-la definitivamente. A confirmação não abrange backups ou outras cópias do fornecedor.",
      "Os arquivos armazenados exigem uma solicitação manual separada ao suporte da Base44. O Mindful Path deve guardar os identificadores de armazenamento até receber a confirmação da exclusão. Excluir um registro, expirar um link ou criptografar uma nova cópia não exclui uma cópia anterior. Assistência: contact@mindful-path.me. Arquivos compartilhados nas conversas e memórias salvas dos agentes exigem revisão e exclusão separadas. O identificador fica em uma solicitação restrita até o registro dessas etapas e da confirmação escrita das conversas; depois é removido.",
      'Os compromissos específicos para o aplicativo sobre treinamento interno de IA, dados pessoais e anteriores, logs, backups da plataforma e eventuais acordos prévios continuam pendentes com a equipe Enterprise da Base44. Não obtivemos uma exclusão Enterprise do treinamento nem autorização por escrito para este uso. Os 7 dias de backup das tabelas não são um prazo para excluir todos os dados do fornecedor.',
    ],
  },
};
