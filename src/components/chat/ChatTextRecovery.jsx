import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { KeepDraft, RestoreDraft } from '../ui/ReloadDraft';

// The conversation-bound encrypted slot only ever receives unsent plain text.
const automatic = {
  en: 'On refresh, show this draft and reopen its chat if it is the latest. Private devices only.',
  he: 'ברענון, הציגו את הטיוטה אוטומטית ופתחו את השיחה שלה אם היא האחרונה. למכשיר פרטי בלבד.',
  es: 'Al recargar, mostrar el borrador y abrir su chat si es el más reciente. Solo en un dispositivo privado.',
  fr: 'Au rechargement, afficher le brouillon et rouvrir sa discussion si elle est la dernière. Appareil privé uniquement.',
  de: 'Beim Neuladen Entwurf anzeigen und den Chat öffnen, falls er der letzte ist. Nur auf privaten Geräten.',
  it: 'Al ricaricamento mostra la bozza e riapri la chat se è la più recente. Solo su dispositivi privati.',
  pt: 'Ao recarregar, mostrar o rascunho e reabrir a conversa se for a mais recente. Apenas em dispositivo privado.',
};
export default function ChatTextRecovery({ listRef, slot, language, text, restore, disabled }) {
  const [offer, setOffer] = useState(() => !text && slot.has());
  const [auto, setAuto] = useState(false);
  const hadText = useRef(false);
  useEffect(() => {
    if (hadText.current && !text) setAuto(false);
    hadText.current = !!text;
  }, [text]);
  const value = useMemo(() => ({ requestId: 'composer', text, auto }), [text, auto]);
  useEffect(() => {
    if (text && !text.trim() && !offer) {
      slot.clear('composer');
      setAuto(false);
    }
  }, [slot, text, offer]);
  const restoreRef = useRef(restore);
  restoreRef.current = restore;
  useEffect(() => {
    if (!offer || disabled || text) return;
    let active = true;
    slot.read().then(draft => {
      if (active && draft?.auto === true && draft.requestId === 'composer' &&
          typeof draft.text === 'string' && draft.text.trim() && restoreRef.current(draft.text)) {
        // KeepDraft immediately re-saves the restored text with this flag.
        setAuto(true);
        setOffer(false);
      }
    }).catch(() => { /* Keep manual recovery available. */ });
    return () => { active = false; };
  }, [offer, disabled, text, slot]);
  const control = useRef(null);
  const restoring = offer && slot.has();

  useLayoutEffect(() => {
    const list = listRef?.current;
    const node = control.current;
    if (!list || !node || !list.contains(node) || typeof ResizeObserver === 'undefined') return;
    // Follow the control only when the reader was already at the end.
    // Scrolling the page itself would also move the on-screen keyboard.
    let height = 0;
    const observer = new ResizeObserver(() => {
      const next = node.offsetHeight;
      const added = next - height;
      height = next;
      if (added > 0 && list.scrollHeight - list.clientHeight - list.scrollTop <= added + 8) {
        list.scrollTop = list.scrollHeight;
      }
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [listRef]);


  return <div ref={control} className="mx-auto w-full max-w-3xl">
    {restoring ? (
      <RestoreDraft slot={slot} language={language} disabled={disabled || !!text} onDiscard={() => setOffer(false)}
        restore={draft => {
          if (draft.requestId !== 'composer' || typeof draft.text !== 'string' || !draft.text.trim()) return false;
          if (!restore(draft.text)) return false;
          setOffer(false);
          return true;
        }} />
    ) : (
      <KeepDraft slot={slot} language={language} value={value} disabled={disabled}
        restored={slot.has()} empty={!text.trim()} onDisable={() => setAuto(false)}>
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input data-testid="auto-restore-draft" type="checkbox" checked={auto} disabled={disabled}
            onChange={event => {
              if (!event.target.checked) slot.clear('composer');
              setAuto(event.target.checked);
            }} />
          {automatic[language?.split('-')[0]] || automatic.en}
        </label>
      </KeepDraft>
    )}
  </div>;
}
