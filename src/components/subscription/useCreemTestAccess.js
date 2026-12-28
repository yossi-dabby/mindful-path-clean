import { useQuery } from '@tanstack/react-query';
import { creemTestCall, creemTestWeb, testAccess } from './creemTest.js';

export function useCreemTestAccess(userId, now = Date.now()) {
  const enabled = !!userId && creemTestWeb();
  const status = useQuery({
    queryKey: ['creem-test', 'premium', userId],
    enabled,
    queryFn: () => creemTestCall('status'),
    retry: false,
    gcTime: 0,
    refetchOnWindowFocus: true,
    refetchInterval: query => ['blocked','expired','canceled'].includes(query.state.data?.state) ? false : 15000,
  });
  return enabled && !status.isError && !status.isPlaceholderData && status.isFetchedAfterMount &&
    testAccess(status.data, now);
}
