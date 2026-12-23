// @vitest-environment jsdom
import React, { act, useLayoutEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, useLocation } from 'react-router-dom';
import { it, vi, expect } from 'vitest';
import { TabNavigationProvider, useTabNavigation } from '../../src/components/layout/TabNavigationProvider.jsx';

function JournalLink() {
  const { switchToTab } = useTabNavigation();
  return <button onClick={() => switchToTab('Journal')}>Journal</button>;
}

function Shell({ onJournal }) {
  const { pathname } = useLocation();
  // Simulate Back at the first opportunity after the new tab's DOM commits.
  useLayoutEffect(() => {
    if (pathname === '/Journal') onJournal();
  }, [pathname, onJournal]);
  return (
    <TabNavigationProvider currentPageName={pathname.slice(1)}>
      <JournalLink />
    </TabNavigationProvider>
  );
}

it('handles immediate native Back after switching from Coach to Journal exactly once', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const previous = window.location.href;
  const requestBack = () => !window.dispatchEvent(new CustomEvent('mindfulpath:back-request', { cancelable: true }));
  const onJournal = vi.fn(requestBack);
  const host = document.createElement('div');
  const root = createRoot(host);
  try {
    window.history.replaceState({}, '', '/Coach');
    await act(async () => root.render(<BrowserRouter><Shell onJournal={onJournal} /></BrowserRouter>));
    await act(async () => host.querySelector('button').click());
    expect(onJournal).toHaveBeenCalledTimes(1);
    expect(onJournal).toHaveReturnedWith(true);
    expect(window.location.pathname).toBe('/Coach');
    expect(requestBack()).toBe(false);
  } finally {
    await act(async () => root.unmount());
    window.history.replaceState({}, '', previous);
    vi.unstubAllGlobals();
  }
});
