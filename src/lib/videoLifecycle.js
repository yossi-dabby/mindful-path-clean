// Never automatically resume a video after the user backgrounds the app.
// Explicit playback remains a user action.
export function pauseVideoOnBackground(media, windowTarget, documentTarget) {
  const pause = () => media.pause();
  const visibility = () => { if (documentTarget.hidden) pause(); };
  const native = event => { if (event.detail?.isActive === false) pause(); };
  documentTarget.addEventListener('visibilitychange', visibility);
  windowTarget.addEventListener('mindfulpath:native-app-state', native);
  return () => {
    documentTarget.removeEventListener('visibilitychange', visibility);
    windowTarget.removeEventListener('mindfulpath:native-app-state', native);
    pause();
  };
}
