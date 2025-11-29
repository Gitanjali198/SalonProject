import React, { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import DashboardPage from './DashboardPage';

// Wrapper page to expose Try New Hairstyle as a dedicated route
// Reuses DashboardPage internals and opens the Try panel automatically
const TryHairstylePage: React.FC = () => {
  const [params, setParams] = useSearchParams();
  useEffect(() => {
    if (params.get('tab') !== 'try') {
      params.set('tab', 'try');
      setParams(params, { replace: true });
    }
    // eslint-disable-next-line
  }, []);
  return <DashboardPage />;
};

export default TryHairstylePage;
