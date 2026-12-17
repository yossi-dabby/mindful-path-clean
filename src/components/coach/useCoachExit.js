import { useLocation, useNavigate } from 'react-router-dom';
import { useTabNavigation } from '@/components/layout/TabNavigationProvider';

export function useCoachExit() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const tabs = useTabNavigation();

  return () => {
    if (!state?.fromTools) {
      navigate('/Home');
      return;
    }
    if (!tabs?.goBackInTab()) navigate('/Tools', { replace: true });
  };
}
