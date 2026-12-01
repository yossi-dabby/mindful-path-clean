import { normalizeAppLocale } from '@/components/i18n/appLocale';

const copy = {
  en: { refreshError: 'Could not refresh. Your current data is still shown.', retry: 'Try again', draft: 'Your draft is kept while moving between screens. Reloading or signing out clears it.', discard: 'Discard draft' },
  he: { refreshError: 'הרענון נכשל. הנתונים הקיימים עדיין מוצגים.', retry: 'ניסיון נוסף', draft: 'הטיוטה נשמרת במעבר בין מסכים. רענון הדף או יציאה מהחשבון ינקו אותה.', discard: 'מחיקת הטיוטה' },
  es: { refreshError: 'No se pudo actualizar. Siguen visibles los datos actuales.', retry: 'Reintentar', draft: 'El borrador se conserva al cambiar de pantalla. Recargar o cerrar sesión lo elimina.', discard: 'Descartar borrador' },
  fr: { refreshError: 'Actualisation impossible. Les données actuelles restent affichées.', retry: 'Réessayer', draft: 'Le brouillon est conservé entre les écrans. Actualiser la page ou se déconnecter l’efface.', discard: 'Supprimer le brouillon' },
  de: { refreshError: 'Aktualisieren fehlgeschlagen. Die bisherigen Daten bleiben sichtbar.', retry: 'Erneut versuchen', draft: 'Der Entwurf bleibt beim Bildschirmwechsel erhalten. Neuladen oder Abmelden löscht ihn.', discard: 'Entwurf verwerfen' },
  it: { refreshError: 'Aggiornamento non riuscito. I dati attuali restano visibili.', retry: 'Riprova', draft: 'La bozza viene conservata tra le schermate. Ricaricare la pagina o uscire la elimina.', discard: 'Elimina bozza' },
  pt: { refreshError: 'Não foi possível atualizar. Os dados atuais continuam visíveis.', retry: 'Tentar novamente', draft: 'O rascunho é mantido ao mudar de tela. Recarregar a página ou sair da conta o apaga.', discard: 'Descartar rascunho' },
};
export function getMobileUxCopy(locale) { return copy[normalizeAppLocale(locale, 'en')]; }
