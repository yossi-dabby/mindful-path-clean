import { useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { getMindGameMetadata } from './mindGameMetadata';

export function useMindGameTracking() {
  const queryClient = useQueryClient();

  const trackGamePlay = useMutation({
    mutationFn: async ({ 
      game, 
      completed = false, 
      durationSeconds = 0, 
      rating,
      difficulty_level = 'beginner',
      success_rate,
      attempts = 1
    }) => {
      const metadata = getMindGameMetadata(game.id);
      
      return base44.entities.MindGameActivity.create({
        game_id: game.id,
        game_slug: game.slug,
        game_title: game.title,
        category: metadata.category,
        skill_focus: metadata.skill,
        completed,
        duration_seconds: durationSeconds,
        difficulty_level,
        // These fields are optional numbers. Null is not a valid rating or score.
        ...(rating != null && { rating }),
        ...(success_rate != null && { success_rate }),
        attempts,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mindGameActivities'] });
    },
  });

  return {
    trackGamePlay: trackGamePlay.mutate,
    saveStatus: trackGamePlay.status,
  };
}
