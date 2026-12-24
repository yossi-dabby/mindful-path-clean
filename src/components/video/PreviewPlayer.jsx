import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { getCurrentAppLocale } from '../i18n/appLocale';
import { matchesViewer, playerLink } from './preview';
import css from './library.module.css';

const labels = {
  en: ['Open this video in my account', 'Sign in to the same account as in the preview, then reopen the video from there.'],
  he: ['פתיחת הסרטון בחשבון שלי', 'יש להתחבר לאותו חשבון שבו השתמשתם בתצוגה המקדימה ולפתוח משם שוב את הסרטון.'],
  es: ['Abrir este vídeo en mi cuenta', 'Inicia sesión en la misma cuenta que en la vista previa y vuelve a abrir el vídeo desde allí.'],
  fr: ['Ouvrir cette vidéo dans mon compte', 'Connectez-vous au même compte que dans l’aperçu, puis rouvrez la vidéo depuis celui-ci.'],
  de: ['Dieses Video in meinem Konto öffnen', 'Melde dich mit demselben Konto wie in der Vorschau an und öffne das Video dort erneut.'],
  it: ['Apri il video nel mio account', 'Accedi con lo stesso account usato per l’anteprima e riapri il video da lì.'],
  pt: ['Abrir este vídeo na minha conta', 'Entre na mesma conta usada na prévia e abra o vídeo novamente por lá.'],
};

export function AppPlayerLink({ id, viewerId, locale }) {
  const [link, setLink] = useState(null);
  useEffect(() => {
    let current = true;
    playerLink(id, viewerId).then(url => {
      if (current) setLink({ url, id, viewerId });
    }).catch(() => {});
    return () => { current = false; };
  }, [id, viewerId]);
  if (!link?.url || link.id !== id || link.viewerId !== viewerId) return null;
  return <a className={css.link} href={link.url} target="_blank" rel="noopener noreferrer">
    {labels[locale][0]}
  </a>;
}

// Mount the player (and its history, covers and checkpoints) only after
// the destination account matches. A login that drops the hint fails closed.
export function PreviewGate({ id, viewerId, children }) {
  const { i18n, t } = useTranslation();
  const { hash } = useLocation();
  const [check, setCheck] = useState(null);
  useEffect(() => {
    let current = true;
    matchesViewer(hash, id, viewerId).catch(() => false).then(ok => {
      if (current) setCheck({ hash, id, viewerId, ok });
    });
    return () => { current = false; };
  }, [hash, id, viewerId]);
  if (!check || check.hash !== hash || check.id !== id || check.viewerId !== viewerId) {
    return <p role="status">{t('videos.loading')}</p>;
  }
  return check.ok ? children : <p role="alert" className="p-6">{labels[getCurrentAppLocale(i18n)][1]}</p>;
}
