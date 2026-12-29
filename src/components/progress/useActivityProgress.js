import { useCrossTabInvalidation } from '@/components/utils/useCrossTabInvalidation';
import { useQueries } from '@tanstack/react-query';
import { useAuth } from '@/lib/AuthContext';
import { activityFields, readMemberRows } from '@/lib/memberActivity';
import { summarizeActivity } from '@/lib/activityProgress';
import { base44 } from '@/api/base44Client';

const sources = Object.keys(activityFields);

export function useActivityProgress() {
  const { user, isAuthenticated } = useAuth();
  const enabled = Boolean(isAuthenticated && user?.id);
  useCrossTabInvalidation(enabled);
  const results = useQueries({
    queries: sources.map(name => ({
      queryKey: ['memberActivity', user?.id, name],
      queryFn: ({ signal }) => readMemberRows(base44.entities[name], user.id, activityFields[name], signal),
      enabled,
      refetchOnMount: 'always',
      staleTime: 0,
      refetchOnWindowFocus: true,
    })),
  });
  const byName = Object.fromEntries(sources.map((name, index) => [name, results[index]]));
  return {
    ...summarizeActivity(Object.fromEntries(sources.map(name => [name, byName[name].data]))),
    journals: byName.ThoughtJournal.data || [],
    goalsQuery: byName.Goal,
    exercisesQuery: byName.UserExerciseProgress,
    journalsQuery: byName.ThoughtJournal,
    isLoading: !enabled || results.some(result => result.isLoading),
    isError: results.some(result => result.isError),
    refetch: () => Promise.all(results.map(result => result.refetch())),
  };
}
