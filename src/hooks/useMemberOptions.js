import { useAuth } from '@/lib/AuthContext';
import { memberOptions } from '@/lib/memberOptions';

export function useMemberOptions() {
  const { user } = useAuth();
  return memberOptions(user?.preferences);
}
