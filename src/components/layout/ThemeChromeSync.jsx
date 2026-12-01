import { useEffect } from 'react';
import { useTheme } from 'next-themes';
import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core';

export default function ThemeChromeSync() {
  const { resolvedTheme } = useTheme();
  useEffect(() => {
    if (!resolvedTheme) return undefined;
    const dark = resolvedTheme === 'dark';
    const apply = () => {
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0c121c' : '#f8f8f6');
      document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
      if (Capacitor.isNativePlatform()) {
        void SystemBars.setStyle({ style: dark ? SystemBarsStyle.Dark : SystemBarsStyle.Light })
          .catch(() => console.warn('System bar appearance could not be updated.'));
      }
    };
    apply();
    window.addEventListener('mindfulpath:native-app-state', apply);
    return () => window.removeEventListener('mindfulpath:native-app-state', apply);
  }, [resolvedTheme]);
  return null;
}
