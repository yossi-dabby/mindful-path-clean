// Each row follows the same order as the seven supported UI languages.
export const locales = ['en', 'he', 'es', 'fr', 'de', 'it', 'pt'];
export const mediaCopy = {
  uploading: ["Uploading file…","מעלה את הקובץ…","Subiendo archivo…","Envoi du fichier…","Datei wird hochgeladen…","Caricamento file…","Enviando arquivo…"],
  reading: ["Reading document…","קורא את המסמך…","Leyendo el documento…","Lecture du document…","Dokument wird gelesen…","Lettura documento…","Lendo documento…"],
  expired: ["Your temporary file expired. Attach it again.","העותק הזמני של הקובץ פג. אפשר לצרף אותו שוב.","El archivo temporal caducó. Vuelve a adjuntarlo.","Le fichier temporaire a expiré. Joignez-le à nouveau.","Die temporäre Datei ist abgelaufen. Bitte erneut anhängen.","Il file temporaneo è scaduto. Allegalo di nuovo.","O arquivo temporário expirou. Anexe-o de novo."],
  uploadAudio: ["Upload to journal","העלאת שמע ליומן","Subir al diario","Envoyer au journal","Ins Tagebuch hochladen","Carica nel diario","Enviar ao diário"],
  audio: ["Audio file","קובץ שמע","Archivo de audio","Fichier audio","Audiodatei","File audio","Arquivo de áudio"],
  transcribe: ["Transcribe","תמלול","Transcribir","Transcrire","Transkribieren","Trascrivi","Transcrever"],
  processing: ["Transcribing…","מתמלל את ההקלטה…","Transcribiendo…","Transcription…","Transkription…","Trascrizione…","Transcrevendo…"],
  transcript: ["Edit transcript","עריכת התמלול","Editar transcripción","Modifier la transcription","Transkript bearbeiten","Modifica trascrizione","Editar transcrição"],
  disclosure: ["Transcription sends this audio for processing. Review the text before sending.","לחיצה על תמלול תעביר את השמע לעיבוד. ניתן לערוך את הטקסט לפני השליחה.","La transcripción envía el audio para procesarlo. Revisa el texto antes de enviar.","La transcription transmet le son pour traitement. Vérifiez le texte avant envoi.","Die Transkription sendet die Aufnahme zur Verarbeitung. Text vor dem Senden prüfen.","La trascrizione invia l’audio per elaborarlo. Controlla il testo prima di inviare.","A transcrição envia o áudio para processamento. Revise o texto antes de enviar."],
  transcriptOnly: ["Add text only","הוספת הטקסט בלבד","Añadir solo texto","Ajouter le texte seul","Nur Text einfügen","Aggiungi solo testo","Adicionar só o texto"],
  summary: ["Summarize this transcript.","סכם את התמלול הבא.","Resume esta transcripción.","Résume cette transcription.","Fasse dieses Transkript zusammen.","Riassumi la trascrizione.","Resuma a transcrição."],
  tasks: ["Extract key points and tasks.","חלץ נקודות מרכזיות ומשימות.","Extrae ideas y tareas.","Extrais les idées et les tâches.","Kernaussagen und Aufgaben auflisten.","Estrai punti chiave e attività.","Extraia pontos e tarefas."],
  question: ["My question about this transcript","השאלה שלי על התמלול","Mi pregunta sobre la transcripción","Ma question sur la transcription","Meine Frage zum Transkript","La mia domanda sulla trascrizione","Minha pergunta sobre a transcrição"],
  stop: ["Stop recording","סיום הקלטה","Detener grabación","Arrêter","Aufnahme beenden","Termina registrazione","Parar gravação"],
  failed: ["Processing failed. Retry or remove the file.","העיבוד נכשל. אפשר לנסות שוב או להסיר את הקובץ.","Error al procesar. Reintenta o elimina el archivo.","Échec du traitement. Réessayez ou retirez le fichier.","Verarbeitung fehlgeschlagen. Wiederholen oder Datei entfernen.","Elaborazione non riuscita. Riprova o rimuovi il file.","Falha no processamento. Tente novamente ou remova o arquivo."],
  micError: ["Microphone unavailable. Check permission.","המיקרופון לא זמין. בדקו את ההרשאה.","Micrófono no disponible. Revisa permisos.","Micro indisponible. Vérifiez les autorisations.","Mikrofon nicht verfügbar. Berechtigung prüfen.","Microfono non disponibile. Verifica i permessi.","Microfone indisponível. Verifique as permissões."],
  processingLocal: ["Preparing file…","מכין את הקובץ…","Preparando archivo…","Préparation du fichier…","Datei wird vorbereitet…","Preparazione file…","Preparando arquivo…"],
  attachAudio: ["Attach the audio too","לצרף גם את קובץ השמע","Adjuntar también el audio","Joindre également le son","Audio ebenfalls anhängen","Allega anche l’audio","Anexar também o áudio"],
  attach: ["Attach","צירוף","Adjuntar","Joindre","Anhängen","Allega","Anexar"],
  camera: ["Take a photo","צילום תמונה","Tomar foto","Prendre une photo","Foto aufnehmen","Scatta una foto","Tirar foto"],
  switchCamera: ["Switch camera","החלפת מצלמה","Cambiar cámara","Changer de caméra","Kamera wechseln","Cambia fotocamera","Trocar câmera"],
  retryPhoto: ["Retake","צילום חוזר","Repetir foto","Reprendre","Neu aufnehmen","Riprova","Repetir foto"],
  usePhoto: ["Use photo","שימוש בתמונה","Usar foto","Utiliser la photo","Foto verwenden","Usa foto","Usar foto"],
  gallery: ["Photo library","בחירה מהגלריה","Galería","Galerie","Galerie","Galleria","Galeria"],
  document: ["Document","מסמך","Documento","Document","Dokument","Documento","Documento"],
  cancel: ["Cancel","ביטול","Cancelar","Annuler","Abbrechen","Annulla","Cancelar"],
  cameraError: ["Camera unavailable. Check permission or choose a photo.","המצלמה אינה זמינה. בדקו הרשאה או בחרו תמונה.","Cámara no disponible. Revisa permisos o elige una foto.","Caméra indisponible. Vérifiez les autorisations ou choisissez une photo.","Kamera nicht verfügbar. Berechtigung prüfen oder Foto wählen.","Fotocamera non disponibile. Verifica i permessi o scegli una foto.","Câmera indisponível. Verifique as permissões ou escolha uma foto."],
  invalid: ["Unsupported or damaged file.","סוג הקובץ אינו נתמך או שהקובץ פגום.","Archivo no compatible o dañado.","Fichier non pris en charge ou endommagé.","Datei nicht unterstützt oder beschädigt.","File non supportato o danneggiato.","Arquivo incompatível ou corrompido."],
  tooLarge: ["File too large","הקובץ גדול מדי","Archivo demasiado grande","Fichier trop volumineux","Datei zu groß","File troppo grande","Arquivo muito grande"],
  record: ["Record","הקלטה חדשה","Grabar","Enregistrer","Aufnehmen","Registra","Gravar"],
  remove: ["Remove","הסרה","Eliminar","Supprimer","Entfernen","Rimuovi","Remover"],
  save: ["Attach file","צירוף הקובץ","Adjuntar archivo","Joindre le fichier","Datei anhängen","Allega file","Anexar arquivo"],
  offline: ['You are offline. Check your connection.', 'אין חיבור לאינטרנט. בדקו את החיבור.', 'Sin conexión. Comprueba tu red.', 'Hors ligne. Vérifiez la connexion.', 'Offline. Verbindung prüfen.', 'Connessione assente. Controlla la rete.', 'Sem conexão. Verifique a rede.'],
  draft: ['Offline. Your draft stays here. Send it after reconnecting.', 'אין חיבור לאינטרנט. הטיוטה נשארת כאן. אפשר לשלוח אותה כשהחיבור יחזור.', 'Sin conexión. El borrador sigue aquí. Envíalo al reconectar.', 'Hors ligne. Votre brouillon reste ici. Envoyez-le après la reconnexion.', 'Offline. Der Entwurf bleibt hier. Nach dem Verbinden senden.', 'Sei offline. La bozza resta qui. Inviala dopo la riconnessione.', 'Sem conexão. O rascunho fica aqui. Envie ao reconectar.'],
};
export function mediaLabel(language, key) {
  const index = locales.indexOf(language?.toLowerCase().split(/[-_]/)[0]);
  return mediaCopy[key][index] || mediaCopy[key][0];
}
