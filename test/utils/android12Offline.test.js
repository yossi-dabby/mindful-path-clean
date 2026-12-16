// @vitest-environment jsdom
import { expect, it, vi } from 'vitest';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import ConnectionNotice, { offlineNow, useOffline } from '../../src/components/media/ConnectionNotice.jsx';
import { locales, mediaCopy, mediaLabel } from '../../src/lib/mediaCopy.js';
vi.mock('react-i18next', () => ({ useTranslation: () => ({ i18n:{ language:'he-IL' } }) }));
it('renders one localized notice and never resends on reconnection', async () => {
  const post = vi.fn();
  function Editor() {
    const offline = useOffline();
    const [draft, update] = React.useState('שאלה');
    return React.createElement('div', null, offline && React.createElement(ConnectionNotice),
      React.createElement('button', { onClick: () => {
        if (offlineNow() || !draft) return;
        post(draft); update('');
      } }, draft));
  }
  const host = document.createElement('div');
  const root = createRoot(host);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const online = vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(false);
  try {
    await act(async () => root.render(React.createElement(Editor)));
    const send = host.querySelector('button');
    await act(async () => send.click());
    expect(send.textContent).toBe('שאלה');
    expect(host.querySelectorAll('[role=status]')).toHaveLength(1);
    expect(host.textContent).toContain('הטיוטה נשארת כאן');
    online.mockReturnValue(true);
    await act(async () => window.dispatchEvent(new Event('online')));
    expect(host.querySelector('[role=status]')).toBeNull();
    expect(post).not.toHaveBeenCalled();
    await act(async () => send.click());
    expect(post).toHaveBeenCalledExactlyOnceWith('שאלה');
  } finally {
    await act(async () => root.unmount());
    online.mockRestore();
    vi.unstubAllGlobals();
  }
});
it('provides media strings in all supported locales', () => {
  for (const key of Object.keys(mediaCopy)) {
    expect(mediaCopy[key]).toHaveLength(7);
    locales.forEach((locale,i) => expect(mediaLabel(locale, key)).toBe(mediaCopy[key][i]));
  }
});
