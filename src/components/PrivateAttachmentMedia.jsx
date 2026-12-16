import React from 'react';
import { useTranslation } from 'react-i18next';
import { usePrivateAttachmentUrl } from '../hooks/usePrivateAttachmentUrl';
import { isPrivateAttachmentRef } from '../lib/privateAttachments';
import { mediaLabel } from '../lib/mediaCopy.js';

const pending = Symbol('pending');

function MediaElement({ url, as = 'img', children, pendingFallback: _pending, imageProps, ...props }) {
  if (as === 'linkedImage') return <a {...props} href={url}><img {...imageProps} src={url} /></a>;
  if (as === 'img') return <img {...props} src={url} />;
  return React.createElement(as, { ...props, [as === 'a' ? 'href' : 'src']: url }, children);
}

function OwnedAttachmentMedia({ reference, ...props }) {
  const url = usePrivateAttachmentUrl(reference, pending);
  const { t, i18n } = useTranslation();
  if (url === pending) return props.pendingFallback ?? (
    <span role="status" className="text-sm">{mediaLabel(i18n.language, 'loadingAttachment')}</span>
  );
  if (!url) return <span role="status" className="text-sm">{
    props.as === 'audio' ? mediaLabel(i18n.language, 'unavailableAudio') : t('pdf_ui.unavailable')
  }</span>;
  return <MediaElement {...props} url={url} />;
}

export default function PrivateAttachmentMedia({ reference, ...props }) {
  return isPrivateAttachmentRef(reference)
    ? <OwnedAttachmentMedia {...props} reference={reference} />
    : <MediaElement {...props} url={reference} />;
}
