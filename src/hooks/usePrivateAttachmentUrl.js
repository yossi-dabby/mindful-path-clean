import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { base44 } from '@/api/base44Client';
import { isPrivateAttachmentRef, resolvePrivateAttachment } from '@/lib/privateAttachments';
import { createAttachmentRefresh } from '@/lib/attachmentRefresh';

export function usePrivateAttachmentUrl(reference, pendingValue = null) {
  const { user, isAuthenticated } = useAuth();
  const userId = isAuthenticated ? user?.id : null;
  const [resolved, setResolved] = useState(null);
  useEffect(() => {
    setResolved(null);
    if (!isPrivateAttachmentRef(reference) || !userId) return undefined;
    const controller = createAttachmentRefresh({
      resolve: () => resolvePrivateAttachment(base44, reference),
      onResolved: (data, expiresAt) => setResolved({ reference, userId, url: data.file_url, expiresAt }),
      onUnavailable: () => setResolved({ reference, userId, expiresAt: 0 }),
      isOnline: () => window.navigator.onLine !== false,
    });
    const resume = () => { if (!document.hidden) controller.resume(); };
    const native = event => { if (event.detail?.isActive === true) resume(); };
    window.addEventListener('online', resume);
    window.addEventListener('focus', resume);
    document.addEventListener('visibilitychange', resume);
    window.addEventListener('mindfulpath:native-app-state', native);
    controller.request();
    return () => {
      controller.dispose();
      window.removeEventListener('online', resume);
      window.removeEventListener('focus', resume);
      document.removeEventListener('visibilitychange', resume);
      window.removeEventListener('mindfulpath:native-app-state', native);
    };
  }, [reference, userId]);
  if (!isPrivateAttachmentRef(reference)) return reference;
  if (userId && (resolved?.reference !== reference || resolved?.userId !== userId)) return pendingValue;
  // A previously resolved URL must not appear while another account is active.
  return resolved?.reference === reference && resolved?.userId === userId && resolved.expiresAt > Date.now() ? resolved.url : null;
}
