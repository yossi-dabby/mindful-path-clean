import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { mergeExercises } from '@/components/exercises/exercisesData';
import { mergeExerciseProgress } from '@/lib/exerciseProgress';

export default function usePersonalAnalytics(user, window, enabled) {
  return useQuery({
    queryKey: ['personalAnalytics', user?.id, window.start, window.end],
    enabled: Boolean(user?.id && user?.email && enabled),
    queryFn: async () => {
      const owner = { created_by: user.email };
      const [moods, journals, progress, catalog] = await Promise.all([
        base44.entities.MoodEntry.filter({ ...owner, date: { $gte: window.start, $lte: window.end } }, '-date', 500),
        base44.entities.ThoughtJournal.filter(owner, '-created_date', 50),
        base44.entities.UserExerciseProgress.filter(owner, '-updated_date', 500),
        base44.entities.Exercise.list('-created_date', 500),
      ]);
      // Explicit progress query above must succeed: the legacy catalog adapter may hide its own error.
      return { moods, journals, exercises: mergeExerciseProgress(mergeExercises(catalog), progress),
        capped: moods.length >= 500 || progress.length >= 500 || catalog.length >= 500 };
    },
    staleTime: 30000,
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
    refetchOnReconnect: 'always',
  });
}
