import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { isQueryCacheOwner } from '@/lib/query-client';
import { base44 } from '@/api/base44Client';
import { getCurrentAppLocale } from '../i18n/appLocale';
import { libraryCatalog, originalFor, progressMap } from './catalog';
import { loadCovers } from './pilot';

export const fallback = '/art/botanical/garden-path-v2.webp';

// Fetch only the visible collection. Artwork and viewing data stay out of
// public assets, disk persistence and anonymous URLs.
export function useCovers(userId, group) {
  const result = useQuery({
    queryKey: ['videoCovers', userId, group],
    queryFn: ({ signal }) => loadCovers(group, signal, userId),
    enabled: !!userId && Number.isInteger(group),
    staleTime: 10 * 60 * 1000, retry: false,
  });
  return key => {
    const data = result.data?.[key];
    return typeof data === 'string' && data.startsWith('UklGR') ? 'data:image/webp;base64,' + data : fallback;
  };
}

export function useCatalog() {
  const { i18n } = useTranslation();
  const locale = getCurrentAppLocale(i18n);
  return useMemo(() => libraryCatalog(locale), [locale]);
}

export function useLibraryState(user, catalog) {
  const videos = useQuery({
    queryKey: ['videos', 'library', user.id],
    queryFn: () => base44.entities.Video.list('order', 100),
  });
  const history = useQuery({
    queryKey: ['allVideoProgress', user.id],
    queryFn: () => base44.entities.VideoProgress.filter({ created_by: user.email }, '-last_watched_at', 500),
    refetchOnWindowFocus: 'always',
  });
  const { aliases, extras } = useMemo(() => {
    const aliases = new Map(), extras = [];
    for (const row of videos.data || []) {
      const known = originalFor(row, catalog.originals);
      if (known) aliases.set(row.id, known.id);
      else if (!catalog.byId.has(row.id)) extras.push(row);
    }
    return { aliases, extras };
  }, [videos.data, catalog]);
  const state = useMemo(() => progressMap(history.data || [], user.email, aliases), [history.data, user.email, aliases]);
  return { state, extras, history, videos };
}

// A real account-owned playlist keeps the bookmark action interoperable with
// My Playlists. Renames are safe. No list is created just by visiting Videos.
export const marker = 'mindful-path:video-bookmarks:v1';
export function useBookmarks(user, label) {
  const client = useQueryClient();
  const { Playlist, PlaylistVideo } = base44.entities;
  const key = ['videoBookmarks', user.id];
  const filter = { created_by: user.email, description: marker };
  async function read() {
    const lists = await Playlist.filter(filter, 'created_date', 10);
    if (lists.some(p => p.description === marker && (p.created_by !== user.email || !p.id))) throw Error('OWNER');
    const list = lists.find(p => p.description === marker);
    const links = list ? await PlaylistVideo.filter({ created_by: user.email, playlist_id: list.id }, 'position', 500) : [];
    if (links.some(a => a.created_by !== user.email || a.playlist_id !== list.id || !a.id)) throw Error('OWNER');
    return { list, links };
  }
  const query = useQuery({ queryKey: key, queryFn: read, refetchOnWindowFocus: 'always' });
  const change = useMutation({
    mutationFn: async ({ id, save, owner }) => {
      const current = () => {
        if (owner !== user.id || !isQueryCacheOwner(owner) || !client.getQueryState(key)) throw Error('SESSION_CHANGED');
      };
      const { list, links } = await read();
      current();
      const existing = links.filter(a => a.video_id === id);
      if (save === Boolean(existing.length)) return;
      const target = list || await Playlist.create({ name: label, description: marker, video_count: 0 });
      current();
      if (!target?.id || (target.created_by && target.created_by !== user.email)) throw Error('MISSING_LIST');
      if (save) {
        await PlaylistVideo.create({ playlist_id: target.id, video_id: id, position: 1 + Math.max(0, ...links.map(a => a.position || 0)) });
      } else {
        for (const entry of existing) {
          current();
          await PlaylistVideo.delete(entry.id);
        }
      }
      current();
      await Playlist.update(target.id, { video_count: links.length + (save ? 1 : -existing.length) });
    },
    onSettled: () => Promise.all([key, ['playlists'], ['playlistVideos'], ['playlist']].map(queryKey =>
      client.invalidateQueries({ queryKey }))),
  });
  const saved = new Set(query.data?.links.map(a => a.video_id));
  return { saved, disabled: query.isLoading || query.isError || change.isPending,
    toggle: id => change.mutate({ id, owner: user.id, save: !saved.has(id) }),
    failed: query.isError || change.isError, retry: () => { change.reset(); query.refetch(); } };
}
