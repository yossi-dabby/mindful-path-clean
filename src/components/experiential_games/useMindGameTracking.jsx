import { emitInvalidation } from '@/components/utils/crossTabSync';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/components/ui/use-toast';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { getMindGameMetadata } from './mindGameMetadata';

export function useMindGameTracking() {
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  const { toast } = useToast();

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
    retry: false,
    onError: (_error, { game }) => {
      if (game.id !== 'thought_quiz') toast({ variant: 'destructive', title: t('progress_ui.activity.save_error') });
    },
    onSuccess: (_saved, { game }) => {
      // This exercise closes as soon as the member finishes, before the write returns.
      if (game.id === 'check_the_facts') toast({ title: t('progress_ui.activity.saved') });
      queryClient.invalidateQueries({ queryKey: ['mindGameActivities'] });
      queryClient.invalidateQueries({ queryKey: ['memberActivity'] });
      emitInvalidation([['memberActivity']]);
    },
  });

  return {
    trackGamePlay: trackGamePlay.mutate,
    saveStatus: trackGamePlay.status,
    resetSaveStatus: trackGamePlay.reset,
  };
}
