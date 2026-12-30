import { useEffect, useRef, useState } from 'react';

export function usePlayerScreen(videoRef) {
  const container = useRef(null);
  const [full, setFull] = useState(false);
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    const sync = () => {
      setFull(Boolean(container.current && document.fullscreenElement === container.current));
      setBlocked(false);
    };
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);

  async function toggle() {
    const root = container.current;
    const video = videoRef.current;
    if (!root || !video) return;
    setBlocked(false);
    try {
      if (document.fullscreenElement === root) {
        await document.exitFullscreen();
      } else if (root.requestFullscreen && document.fullscreenEnabled !== false) {
        // Keep the clock-driven caption band and its controls inside the screen.
        await root.requestFullscreen();
      } else if (video.webkitEnterFullscreen && video.webkitSupportsFullscreen !== false) {
        // iPhone may only support fullscreen on the media element itself.
        video.webkitEnterFullscreen();
      } else {
        setBlocked(true);
      }
    } catch {
      // An embedding page can deny fullscreen. Keep the same video and position.
      if (root === container.current) setBlocked(true);
    }
  }
  return { container, full, blocked, toggle };
}
