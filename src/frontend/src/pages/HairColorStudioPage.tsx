import React, { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import DashboardPage from './DashboardPage';

// Wrapper page to expose Hair Color Studio as a dedicated route
// Reuses DashboardPage internals and opens the Color panel automatically
const HairColorStudioPage: React.FC = () => {
  const [params, setParams] = useSearchParams();
  useEffect(() => {
    if (params.get('tab') !== 'color') {
      params.set('tab', 'color');
      setParams(params, { replace: true });
    }
    // eslint-disable-next-line
  }, []);
  return <DashboardPage />;
};

export default HairColorStudioPage;
