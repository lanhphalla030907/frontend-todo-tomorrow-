import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext.jsx';
import { Button, Card, CardContent, Input } from '../components/ui/index.js';

export function LoginPage() {
  const { login } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectFrom =
    location.state?.from?.pathname || location.state?.from || '/dashboard';
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [form, setForm] = useState({ email: '', password: '' });

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      await login(form);
      navigate(redirectFrom, { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message || t('auth.login.errorFallback'),
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Card>
      <CardContent className="p-6 sm:p-8">
        <div className="mb-6">
          <h1 className="text-xl font-semibold tracking-tight text-[#0F172A]">
            {t('auth.login.title')}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {t('auth.login.subtitle')}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            id="login-email"
            type="email"
            label={t('auth.login.emailLabel')}
            placeholder={t('auth.login.emailPlaceholder')}
            autoComplete="email"
            required
            value={form.email}
            onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
          />

          <Input
            id="login-password"
            type="password"
            label={t('auth.login.passwordLabel')}
            placeholder={t('auth.login.passwordPlaceholder')}
            autoComplete="current-password"
            required
            value={form.password}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, password: e.target.value }))
            }
          />

          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-700">
              {Array.isArray(error) ? error.join(', ') : error}
            </div>
          )}

          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? t('auth.login.submitting') : t('auth.login.submit')}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500">
          {t('auth.login.noAccount')}{' '}
          <Link
            to="/register"
            className="font-medium text-[#6366F1] hover:text-[#4F46E5] transition-colors"
          >
            {t('auth.login.createOne')}
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
