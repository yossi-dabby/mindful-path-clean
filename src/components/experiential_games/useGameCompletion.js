import { useEffect, useRef } from 'react';

// Only the transition into a round's final state earns credit. A re-render,
// a changed answer on the result screen or closing a modal is not a new round.
export function useGameCompletion(finished, onComplete, difficulty) {
  const recorded = useRef(false);
  useEffect(() => {
    if (!finished) {
      recorded.current = false;
    } else if (!recorded.current) {
      recorded.current = true;
      onComplete?.(difficulty);
    }
  }, [finished, onComplete, difficulty]);
}
