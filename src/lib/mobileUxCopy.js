import { normalizeAppLocale } from '@/components/i18n/appLocale';

const copy = {
  en: { refreshError: 'Could not refresh. Your current data is still shown.', retry: 'Try again', draft: 'Your draft follows you between screens. By default, refreshing clears it. Signing out always clears it.', discard: 'Discard draft' },
  he: { refreshError: 'הרענון נכשל. הנתונים הקיימים עדיין מוצגים.', retry: 'ניסיון נוסף', draft: 'הטיוטה נשמרת במעבר בין מסכים. כברירת מחדל היא נמחקת ברענון, ותמיד ביציאה מהחשבון.', discard: 'מחיקת הטיוטה' },
  es: { refreshError: 'No se pudo actualizar. Siguen visibles los datos actuales.', retry: 'Reintentar', draft: 'El borrador se conserva al cambiar de pantalla. Se borra al recargar de forma predeterminada y siempre al cerrar sesión.', discard: 'Descartar borrador' },
  fr: { refreshError: 'Actualisation impossible. Les données actuelles restent affichées.', retry: 'Réessayer', draft: 'Le brouillon reste disponible entre les écrans. Il est effacé par défaut à l’actualisation et toujours à la déconnexion.', discard: 'Supprimer le brouillon' },
  de: { refreshError: 'Aktualisieren fehlgeschlagen. Die bisherigen Daten bleiben sichtbar.', retry: 'Erneut versuchen', draft: 'Der Entwurf bleibt beim Bildschirmwechsel erhalten. Beim Neuladen wird er standardmäßig gelöscht, beim Abmelden immer.', discard: 'Entwurf verwerfen' },
  it: { refreshError: 'Aggiornamento non riuscito. I dati attuali restano visibili.', retry: 'Riprova', draft: 'La bozza resta disponibile tra le schermate. Viene eliminata di norma al ricaricamento e sempre alla disconnessione.', discard: 'Elimina bozza' },
  pt: { refreshError: 'Não foi possível atualizar. Os dados atuais continuam visíveis.', retry: 'Tentar novamente', draft: 'O rascunho fica disponível entre telas. Por padrão, ele é apagado ao recarregar e sempre ao sair da conta.', discard: 'Descartar rascunho' },
};
export function getMobileUxCopy(locale) { return copy[normalizeAppLocale(locale, 'en')]; }
