import React, { useEffect, useState } from 'react';
import { normalizeAppLocale } from '../i18n/appLocale';

const labels = {
  en: ['Keep this text in this tab for 30 minutes after a refresh', 'Draft ready for refresh', 'Temporary copy unavailable', 'Restore draft', 'Discard draft', 'Updating…'],
  he: ['שמירת הטקסט בלשונית זו למשך 30 דקות גם אחרי רענון', 'הטיוטה מוכנה לשחזור', 'העותק הזמני אינו זמין', 'שחזור טיוטה', 'מחיקת טיוטה', 'מתעדכן…'],
  es: ['Conservar el texto 30 minutos en esta pestaña incluso al recargar', 'Borrador listo para restaurar', 'Copia temporal no disponible', 'Restaurar borrador', 'Descartar borrador', 'Actualizando…'],
  fr: ['Garder ce texte 30 minutes dans cet onglet même après actualisation', 'Brouillon prêt à restaurer', 'Copie temporaire indisponible', 'Restaurer le brouillon', 'Supprimer le brouillon', 'Mise à jour…'],
  de: ['Text in diesem Tab auch nach dem Neuladen 30 Minuten behalten', 'Entwurf zur Wiederherstellung bereit', 'Temporäre Kopie nicht verfügbar', 'Entwurf wiederherstellen', 'Entwurf verwerfen', 'Wird aktualisiert…'],
  it: ['Mantieni il testo in questa scheda per 30 minuti anche dopo un aggiornamento', 'Bozza pronta per il ripristino', 'Copia temporanea non disponibile', 'Ripristina bozza', 'Elimina bozza', 'Aggiornamento…'],
  pt: ['Manter o texto nesta aba por 30 minutos mesmo após recarregar', 'Rascunho pronto para restaurar', 'Cópia temporária indisponível', 'Restaurar rascunho', 'Descartar rascunho', 'Atualizando…'],
};
const copy = language => labels[normalizeAppLocale(language, 'en')];

export function KeepDraft({ slot, language, value, restored, disabled, empty = false, children, onDisable }) {
  const [enabled, setEnabled] = useState(!!restored);
  const [status, setStatus] = useState(null);
  const text = copy(language);
  useEffect(() => {
    if (!enabled || disabled) return;
    if (empty) {
      if (status !== null) { setEnabled(false); setStatus(null); }
      return;
    }
    let active = true;
    const expiry = setTimeout(() => {
      slot.clear(value.requestId);
      setEnabled(false);
      setStatus(null);
    }, 30 * 60 * 1000);
    setStatus(5);
    slot.write(value).then(saved => {
      if (active) setStatus(saved ? 1 : 2);
    }).catch(() => {
      if (active) { slot.clear(value.requestId); setStatus(2); }
    });
    return () => { active = false; clearTimeout(expiry); };
  }, [enabled, disabled, slot, value, empty]);

  return <div className="w-full text-sm print:hidden">
    <label className="inline-flex min-h-11 items-center gap-2">
      <input type="checkbox" checked={enabled} disabled={disabled} onChange={event => {
        setEnabled(event.target.checked);
        if (!event.target.checked) { onDisable?.(); slot.clear(value.requestId); setStatus(null); }
      }} />
      {text[0]}
    </label>
    {enabled && children}
    {enabled && status && <p role="status">{text[status]}</p>}
  </div>;
}

export function RestoreDraft({ slot, language, restore, disabled, onDiscard }) {
  const text = copy(language);
  const [unavailable, setUnavailable] = useState(false);
  const [busy, setBusy] = useState(false);
  const [, refresh] = useState(0);
  useEffect(() => {
    const expiry = slot?.remaining();
    if (!expiry) return;
    const timer = setTimeout(() => refresh(n => n + 1), expiry + 10);
    return () => clearTimeout(timer);
  }, [slot]);
  if (!slot?.has()) return unavailable ? <p role="alert">{text[2]}</p> : null;
  return <div className="flex flex-wrap gap-2 rounded-2xl border bg-card p-2 text-sm print:hidden">
    <button type="button" className="min-h-11 rounded-xl bg-primary px-4 text-primary-foreground" disabled={busy || disabled}
      onClick={async () => {
        setBusy(true);
        try {
          const value = await slot.read();
          if (!value || await restore(value) === false) setUnavailable(true);
        } catch { setUnavailable(true); }
        finally { setBusy(false); }
      }}>{text[3]}</button>
    <button type="button" className="min-h-11 px-4" disabled={busy || disabled} onClick={async () => {
      setBusy(true);
      try { if (onDiscard) onDiscard(await slot.read()); } catch { /* Discard broken copies too. */ }
      finally {
        slot.clear();
        refresh(n => n + 1);
        setUnavailable(false);
        setBusy(false);
      }
    }}>{text[4]}</button>
    {unavailable && <p role="alert">{text[2]}</p>}
  </div>;
}
