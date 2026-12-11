import { useLayoutEffect, useState } from 'react';

// Use the real visible viewport for keyboards on web as well as Capacitor.
// Only mounted coaching flows publish these measurements; other routes retain
// the shared layout and native bridge behavior.
export default function useCoachViewport() {
  const [wideActionPlan, setWideActionPlan] = useState(false);
  useLayoutEffect(() => {
    const root = document.documentElement;
    const viewport = window.visualViewport;
    const update = () => {
      // Do not treat a pinch zoom as a software keyboard.
      const normalScale = !viewport || Math.abs(viewport.scale - 1) < 0.01;
      const height = Math.round((normalScale && viewport?.height) || window.innerHeight);
      const offset = Math.max(0, Math.round((normalScale && viewport?.offsetTop) || 0));
      root.style.setProperty('--coach-visual-height', height + 'px');
      root.style.setProperty('--coach-visual-top', offset + 'px');
      root.toggleAttribute('data-coach-short-viewport', height <= 540);
      setWideActionPlan(window.innerWidth >= 1280 && height > 540);
    };
    update();
    window.addEventListener('resize', update);
    viewport?.addEventListener('resize', update);
    viewport?.addEventListener('scroll', update);
    return () => {
      window.removeEventListener('resize', update);
      viewport?.removeEventListener('resize', update);
      viewport?.removeEventListener('scroll', update);
      root.style.removeProperty('--coach-visual-height');
      root.style.removeProperty('--coach-visual-top');
      root.removeAttribute('data-coach-short-viewport');
    };
  }, []);
  return wideActionPlan;
}
