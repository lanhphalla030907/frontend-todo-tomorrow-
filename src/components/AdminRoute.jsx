import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { Button, Card, CardContent, EmptyState } from './ui/index.js';

/**
 * Client-side guard for /admin routes. Backend AdminGuard is the authoritative
 * check; this guard only prevents normal users from seeing the admin UI.
 */
export function AdminRoute({ children }) {
  const { user, isAuthenticated, isLoading } = useAuth();
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();

  if (isLoading) return null;

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (user?.role !== 'ADMIN') {
    return (
      <Card className="max-w-lg mx-auto mt-8">
        <CardContent>
          <EmptyState
            icon={ShieldAlert}
            title={t('admin.accessDenied.title')}
            description={t('admin.accessDenied.description')}
            action={
              <Button onClick={() => navigate('/dashboard')} variant="primary">
                {t('admin.accessDenied.backToDashboard')}
              </Button>
            }
          />
        </CardContent>
      </Card>
    );
  }

  return children;
}
