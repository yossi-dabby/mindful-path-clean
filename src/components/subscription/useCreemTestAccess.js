import { useQuery } from '@tanstack/react-query';
import { creemTestCall, creemTestWeb, testAccess } from './creemTest.js';

export function useCreemTestMembership(userId, now = Date.now()) {
  const enabled = !!userId && creemTestWeb();
  const status = useQuery({
    queryKey: ['creem-test', 'premium', userId],
    enabled,
    queryFn: () => creemTestCall('status'),
    // A status read is safe to repeat. Never retry a checkout or cancellation here.
    retry: 1,
    retryDelay: 600,
    gcTime: 0,
    refetchOnWindowFocus: true,
    refetchInterval: query => ['blocked','expired','canceled'].includes(query.state.data?.state) ? false :
      query.state.data?.state === 'awaiting_signature' ? 5000 : 15000,
  });
  const active = enabled && !status.isError && !status.isPlaceholderData && status.isFetchedAfterMount &&
    testAccess(status.data, now);
  return { enabled, active, state:active ? status.data.state : undefined,
    expiresAt:active ? status.data.expiresAt : undefined, refresh:status.refetch,
    checking:enabled && !status.isError && (!status.isFetchedAfterMount || status.data?.state === 'awaiting_signature'),
    unavailable:enabled && status.isError };
}

export function useCreemTestAccess(userId, now) {
  return useCreemTestMembership(userId, now).active;
}
