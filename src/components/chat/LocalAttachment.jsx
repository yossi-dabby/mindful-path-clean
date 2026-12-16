import React, { useEffect, useRef, useState } from 'react';
import { Paperclip, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export default function LocalAttachment({ file }) {
  const { t } = useTranslation();
  const dialog = useRef(null);
  const [preview, setPreview] = useState(null);
  useEffect(() => {
    if (!/^(image|audio)\//.test(file.type)) return;
    const url = URL.createObjectURL(file);
    setPreview({ file, url });
    return () => URL.revokeObjectURL(url);
  }, [file]);
  if (preview?.file !== file) return <Paperclip aria-hidden className="w-4 h-4 shrink-0" />;
  if (file.type.startsWith('audio/')) return <audio src={preview.url} controls preload="metadata" className="h-10 w-48 max-w-[52%]"/>;
  const label = t('chat.attachments.image_preview_alt');
  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()} data-testid="local-image-preview">
        <img className="size-12 rounded object-cover" src={preview.url} alt={label} />
      </button>
      <dialog data-local-preview="" ref={dialog} aria-label={label} className="m-auto rounded-lg bg-background p-2 backdrop:bg-black/60">
        <button type="button" className="flex size-11 items-center justify-center text-foreground"
          aria-label={t('common.close')} onClick={() => dialog.current.close()}><X /></button>
        <img src={preview.url} className="max-h-[70dvh] max-w-[85vw] object-contain" alt={label} />
      </dialog>
    </>
  );
}
