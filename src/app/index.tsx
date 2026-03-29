import { Redirect } from 'expo-router';

import { LoadingView } from '@/components/sharebite-ui';
import { useAuth } from '@/hooks/use-auth';

export default function IndexScreen() {
  const { isAuthenticated, isBootstrapping } = useAuth();

  if (isBootstrapping) {
    return <LoadingView label="Loading Sharebite..." />;
  }

  return <Redirect href={isAuthenticated ? '/(tabs)/home' : '/login'} />;
}
