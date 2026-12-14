import React from 'react';
import LocalAttachment from './LocalAttachment';
import { useTranslation } from 'react-i18next';

export default function PendingChatMessages({ previews }) {
  const { t } = useTranslation();
  return previews.map(({ key, text, saved, file }) => (
    <div key={key} data-testid="chat-local-message" className="flex justify-end px-1 sm:px-2">
      <div className="min-w-0 max-w-[88%] sm:max-w-[82%] lg:max-w-[74%] rounded-2xl rounded-ee-md bg-primary text-primary-foreground px-4 py-2">
        {file && <div className="flex items-center gap-2"><LocalAttachment file={file} /><span className="truncate">{file.name}</span></div>}
        <div dir="auto" className="whitespace-pre-wrap [overflow-wrap:anywhere]">{text}</div>
        <span role="status" className="block text-xs mt-1">
          {t(saved ? 'chat.delivery.sent' : 'chat.delivery.pending')}
        </span>
      </div>
    </div>
  ));
}
