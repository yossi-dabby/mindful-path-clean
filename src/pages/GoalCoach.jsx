import React from 'react';
import GoalCoachWizard from '../components/goals/GoalCoachWizard';
import { useCoachExit } from '@/components/coach/useCoachExit';

export default function GoalCoach() {
  const handleClose = useCoachExit();

  return <GoalCoachWizard onClose={handleClose} />;
}