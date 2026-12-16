// Each row follows the same order as the seven supported UI languages.
export const locales = ['en', 'he', 'es', 'fr', 'de', 'it', 'pt'];
export const mediaCopy = {
  offline: ['You are offline. Check your connection.', 'אין חיבור לאינטרנט. בדקו את החיבור.', 'Sin conexión. Comprueba tu red.', 'Hors ligne. Vérifiez la connexion.', 'Offline. Verbindung prüfen.', 'Connessione assente. Controlla la rete.', 'Sem conexão. Verifique a rede.'],
  draft: ['Offline. Your draft stays here. Send it after reconnecting.', 'אין חיבור לאינטרנט. הטיוטה נשארת כאן. אפשר לשלוח אותה כשהחיבור יחזור.', 'Sin conexión. El borrador sigue aquí. Envíalo al reconectar.', 'Hors ligne. Votre brouillon reste ici. Envoyez-le après la reconnexion.', 'Offline. Der Entwurf bleibt hier. Nach dem Verbinden senden.', 'Sei offline. La bozza resta qui. Inviala dopo la riconnessione.', 'Sem conexão. O rascunho fica aqui. Envie ao reconectar.'],
};
export function mediaLabel(language, key) {
  const index = locales.indexOf(language?.toLowerCase().split(/[-_]/)[0]);
  return mediaCopy[key][index] || mediaCopy[key][0];
}
