// Each row follows the same order as the seven supported UI languages.
export const locales = ['en', 'he', 'es', 'fr', 'de', 'it', 'pt'];
export const mediaCopy = {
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
