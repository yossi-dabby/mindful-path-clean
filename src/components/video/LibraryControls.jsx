import React from 'react';
import { Bookmark, Check, Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import css from './library.module.css';

export function Save({ item, bookmarks, add }) {
  const { t } = useTranslation();
  const active = !add && bookmarks.saved.has(item.id);
  const label = add ? t('videos.add_to_list') : t(active ? 'video_library.remove' : 'video_library.save');
  return <button className={css.icon} disabled={!add && bookmarks.disabled}
    aria-label={label + ' · ' + item.title} title={label} aria-pressed={add ? undefined : active}
    onClick={() => add ? add(item) : bookmarks.toggle(item.id)}>
    {add ? <Plus /> : <Bookmark fill={active ? 'currentColor' : 'none'} />}
  </button>;
}

export function SavedError({ bookmarks }) {
  const { t } = useTranslation();
  return bookmarks.failed && <p role="alert">{t('video_library.saveError')} <button className={css.link}
    onClick={bookmarks.retry}>{t('tools_stage5.retry')}</button></p>;
}

export function Track({ progress }) {
  return <span aria-hidden="true" className={css.track}><span style={{ width: (progress || 0) + '%' }} /></span>;
}

export function Watched({ ui }) {
  return <span className={css.small}><Check size={16} />{ui.watched}</span>;
}
