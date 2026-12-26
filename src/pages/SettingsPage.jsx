import { Link, useNavigate } from 'react-router-dom';
import { Bell, Globe, LogOut, User } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext.jsx';
import { LanguageSwitcher } from '../components/LanguageSwitcher.jsx';
import { APP_TIMEZONE } from '../utils/formatters.js';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  PageHeader,
} from '../components/ui/index.js';

export function SettingsPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="max-w-3xl">
      <PageHeader
        title={t('settings.title')}
        description={t('settings.description')}
      />

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2.5">
              <User className="h-4 w-4 text-[#6366F1] shrink-0" />
              <h2 className="text-sm font-semibold text-[#0F172A]">
                {t('settings.account.title')}
              </h2>
            </div>
            <Badge tone={user ? 'success' : 'neutral'}>
              {user ? t('settings.account.active') : t('settings.account.signedOut')}
            </Badge>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-slate-500">{t('settings.account.name')}</p>
                <p className="mt-0.5 text-sm font-medium text-[#0F172A]">
                  {user?.name || t('common.notSet')}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">{t('settings.account.email')}</p>
                <p className="mt-0.5 text-sm font-medium text-[#0F172A]">
                  {user?.email || t('common.notSet')}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">{t('settings.account.timezone')}</p>
                <p className="mt-0.5 text-sm font-medium text-[#0F172A]">
                  {user?.timezone || APP_TIMEZONE}
                </p>
              </div>
            </div>

            {user && (
              <div className="pt-4 border-t border-slate-100">
                <Button variant="danger" size="sm" onClick={handleLogout}>
                  <LogOut className="h-4 w-4" />
                  {t('settings.account.signOut')}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2.5">
              <Globe className="h-4 w-4 text-[#6366F1] shrink-0" />
              <h2 className="text-sm font-semibold text-[#0F172A]">
                {t('settings.language.title')}
              </h2>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-slate-600">
              {t('language.description')}
            </p>
            <LanguageSwitcher variant="segmented" />
            <p className="text-xs text-slate-500">
              {t('language.savedHint')}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2.5">
              <Bell className="h-4 w-4 text-[#6366F1] shrink-0" />
              <h2 className="text-sm font-semibold text-[#0F172A]">
                {t('settings.notifications.title')}
              </h2>
            </div>
            <Link to="/notifications">
              <Button variant="secondary" size="sm">
                {t('settings.notifications.configure')}
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-slate-600">
              {t('settings.notifications.description')}
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
