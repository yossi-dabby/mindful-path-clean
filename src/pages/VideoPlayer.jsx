import LibraryPageHeader from '@/components/ui/LibraryPageHeader';
import React, { useRef, useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { readVideoProgress, saveVideoProgress, videoPercent } from '@/lib/videoProgress';
import { pauseVideoOnBackground } from '@/lib/videoLifecycle';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useLocation } from 'react-router-dom';
import { createPageUrl } from '../utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';

import { PreviewGate } from '@/components/video/PreviewPlayer';
import MemberPlayer from '@/components/video/MemberPlayer';
import PilotPlayer from '@/components/video/PilotPlayer';
import { isPilotAdmin, pilotLabels } from '@/components/video/pilot';

export default function VideoPlayer() {
  const auth = useAuth();
  const { i18n, t } = useTranslation();
  const navigate = useNavigate();
  const { search, pathname, hash } = useLocation();
  const params = new URLSearchParams(search);
  useEffect(() => {
    const query = new URLSearchParams(search);
    if (!query.has('videoUrl') && !query.has('title')) return;
    if (!query.has('film') && query.get('pilot') !== 'mp01') return;
    const clean = query.get('pilot') === 'mp01' ? 'pilot=mp01' : new URLSearchParams({ film: query.get('film') });
    const fromPreview = query.has('fromPreview') && query.get('pilot') !== 'mp01';
    if (fromPreview) clean.set('fromPreview', '1');
    navigate({ pathname, search: '?' + clean, hash: fromPreview ? hash : '' }, { replace: true });
  }, [search, pathname, hash, navigate]);
  if (params.get('pilot') !== 'mp01') {
    if (!params.has('film')) return <LibraryVideoPlayer />;
    const id = params.get('film');
    if (!auth.isAuthenticated || !auth.user?.id || !auth.user.email || auth.user.mp_account_deletion_pending) return null;
    const player = <MemberPlayer key={auth.user.id + ':' + id} id={id} user={auth.user} />;
    return params.has('fromPreview')
      ? <PreviewGate id={id} viewerId={auth.user.id}>{player}</PreviewGate>
      : player;
  }
  const back = () => navigate(createPageUrl('Videos'));
  return (
    <div className="page-container max-w-4xl safe-bottom">
      <LibraryPageHeader title={pilotLabels(i18n.language).title} onBack={back} backLabel={t('video_player.back_to_library')} />
      {isPilotAdmin(auth)
        ? <PilotPlayer key={auth.user.id} locale={i18n.language} />
        : <p role="alert">{t('video_player.no_video')}</p>}
      <Button className="mt-6" onClick={back}>{t('video_player.back_to_library')}</Button>
    </div>
  );
}

function LibraryVideoPlayer() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const ownerEmail = isAuthenticated ? user?.email : null;
  const [mediaError, setMediaError] = useState(false);
  const videoRef = useRef(null);
  const queryClient = useQueryClient();
  const { search, pathname } = useLocation();
  const urlParams = new URLSearchParams(search);
  const videoId = urlParams.get('videoId');
  // Preserve old same-origin sample paths. Never use external URLs or query
  // credentials supplied by navigation as a playback source.
  const legacy = urlParams.get('videoUrl') || '';
  const localPath = /^\/(?!\/)[a-zA-Z0-9_./-]+\.(?:webm|mp4|m4v)$/i.test(legacy) && !legacy.includes('..') ? legacy : '';
  const supplied = urlParams.has('videoUrl') || urlParams.has('title');
  useEffect(() => {
    if (supplied && !localPath) {
      navigate({ pathname, search: videoId ? '?' + new URLSearchParams({ videoId }) : '' }, { replace: true });
    }
  }, [supplied, localPath, pathname, videoId, navigate]);
  const lookup = useQuery({
    queryKey: ['videos', 'playback', user?.id, videoId],
    enabled: Boolean(ownerEmail && videoId && !localPath),
    queryFn: async () => {
      const rows = await base44.entities.Video.filter({ id: videoId });
      return rows.find(row => row.id === videoId) || null;
    },
  });
  const videoUrl = localPath || lookup.data?.videoUrl;
  const title = lookup.data?.title || (localPath && urlParams.get('title')) || t('home_practice.media.video');

  const scope = JSON.stringify([isAuthenticated ? user?.id : null, ownerEmail, videoId, videoUrl]);
  const scopeRef = useRef(scope);
  scopeRef.current = scope;
  const [failedWrite, setFailedWrite] = useState(null);
  const retryRef = useRef(null);

  const { data: videoProgress } = useQuery({
    queryKey: ['videoProgress', user?.id, videoId],
    queryFn: () => readVideoProgress(base44.entities.VideoProgress, ownerEmail, videoId),
    enabled: Boolean(ownerEmail && videoId),
    refetchOnWindowFocus: 'always'
  });

  const { mutate: updateProgress, isPending } = useMutation({
    mutationFn: request => saveVideoProgress(base44.entities.VideoProgress, request),
    onSuccess: (_result, request) => {
      if (!request.isCurrent()) return;
      setFailedWrite(null);
      queryClient.invalidateQueries({ queryKey: ['videoProgress'] });
      queryClient.invalidateQueries({ queryKey: ['allVideoProgress'] });
    },
    onError: (_error, request) => {
      if (request.isCurrent()) setFailedWrite(scopeRef.current);
    }
  });

  // The listener survives refetches; only the authenticated playback scope
  // changes it. A late callback cannot submit a write for another account.
  useEffect(() => {
    const video = videoRef.current;
    setMediaError(false);
    setFailedWrite(null);
    retryRef.current = null;
    if (!video) return;
    const stopPause = pauseVideoOnBackground(video, window, document);
    if (!ownerEmail || !videoId) return stopPause;
    let active = true;
    let lastUpdate = 0;
    const submit = (progress, completed) => {
      if (!active || scopeRef.current !== scope) return;
      const request = { ownerEmail, videoId, progress, completed, isCurrent: () => active && scopeRef.current === scope };
      retryRef.current = request;
      updateProgress(request);
    };
    const handleTimeUpdate = () => {
      const percent = videoPercent(video.currentTime, video.duration);
      if (percent !== null && percent - lastUpdate >= 5) {
        lastUpdate = percent;
        submit(percent, percent >= 95);
      }
    };
    const handleEnded = () => { lastUpdate = 100; submit(100, true); };
    video.addEventListener('timeupdate', handleTimeUpdate);
    video.addEventListener('ended', handleEnded);
    return () => {
      active = false;
      video.removeEventListener('timeupdate', handleTimeUpdate);
      video.removeEventListener('ended', handleEnded);
      stopPause();
    };
  }, [scope, ownerEmail, videoId, updateProgress]);

  const handleBack = () => {
    navigate(createPageUrl('Videos'));
  };

  if (lookup.isLoading) return <p role="status" className="p-6">{t('common.loading')}</p>;
  if (!videoUrl) {
    return (
      <div className="min-h-dvh">
        <div className="page-container max-w-4xl">
          <div className="garden-surface mt-6 p-8 text-center">
            <h1 className="text-xl font-semibold mb-4 text-foreground">
              {t('video_player.no_video')}
            </h1>
            <Button onClick={handleBack} className="px-6 py-5 text-primary-foreground" style={{
              borderRadius: '9999px',
              backgroundColor: 'hsl(var(--primary))',
              boxShadow: '0 2px 8px rgba(38, 166, 154, 0.2), 0 1px 3px rgba(0,0,0,0.06)'
            }}>{t('video_player.back_to_library')}</Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh">
      <div className="page-container max-w-4xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <LibraryPageHeader title={title} onBack={handleBack} backLabel={t('video_player.back_to_library')} />

        {/* Video Player Card */}
          <Card className="overflow-hidden rounded-[28px] border border-border/70 bg-card shadow-[var(--shadow-md)]">
            <CardContent className="p-0">
              <div className="relative" style={{ borderRadius: 'var(--r-lg)', overflow: 'hidden' }}>
                <video
                  ref={videoRef}
                  onError={() => setMediaError(true)}
                  onLoadedMetadata={() => setMediaError(false)}
                  className="w-full"
                  controls
                  autoPlay={false}
                  playsInline
                  src={videoUrl}
                  style={{ maxHeight: '70vh' }}
                >
                  {t('video_player.browser_no_support')}
                </video>
              </div>
              {mediaError && <div role="alert" className="space-y-3 p-4 text-foreground"><p>{t('tools_stage5.media_error')}</p><Button variant="outline" onClick={() => { setMediaError(false); videoRef.current?.load(); }}>{t('tools_stage5.retry')}</Button></div>}
              {failedWrite === scope && <div role="alert" className="space-y-3 p-4 text-foreground"><p>{t('tools_stage5.video_progress_error')}</p><Button variant="outline" disabled={isPending} onClick={() => { if (retryRef.current?.isCurrent()) updateProgress(retryRef.current); }}>{t('tools_stage5.retry')}</Button></div>}
              {videoProgress && videoProgress.progress > 0 && (
                <div className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium" style={{ color: 'rgb(var(--text))' }}>
                      {videoProgress.completed ? t('video_player.completed') : t('video_player.watched_percent', { percent: Math.floor(videoProgress.progress) })}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-secondary rounded-full overflow-hidden">
                    <div
                      className="h-full transition-all duration-300"
                      style={{
                        width: `${videoProgress.progress}%`,
                        backgroundColor: 'hsl(var(--primary))'
                      }}
                    />
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Bottom Button */}
          <div className="mt-6 text-center">
            <Button
              onClick={handleBack}
              className="px-7 py-6 text-primary-foreground"
              style={{
                borderRadius: '9999px',
                backgroundColor: 'hsl(var(--primary))',
                boxShadow: '0 3px 10px rgba(38, 166, 154, 0.2), 0 1px 3px rgba(0,0,0,0.08)'
              }}
            >
              {t('video_player.back_to_library')}
            </Button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
