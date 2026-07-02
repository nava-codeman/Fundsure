import { useEffect } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '../contexts/AuthContext';
import LoadingSpinner from './LoadingSpinner';

export default function ProtectedRoute({ children, roles = [] }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      if (!user) {
        router.push('/login');
      } else if (roles.length > 0 && !roles.includes(user.role)) {
        router.push('/');
      }
    }
  }, [user, loading, roles, router]);

  if (loading) {
    return <LoadingSpinner fullScreen text="Authenticating..." />;
  }

  if (!user) {
    return null;
  }

  if (roles.length > 0 && !roles.includes(user.role)) {
    return null;
  }

  return children;
}
