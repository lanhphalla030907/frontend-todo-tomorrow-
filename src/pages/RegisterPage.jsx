import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext.jsx';
import { Button, Card, CardContent, Input } from '../components/ui/index.js';

export function RegisterPage() {
  const { register } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      await register(form);
      navigate('/login', { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message || t('auth.register.errorFallback'),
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
            {t('auth.register.title')}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {t('auth.register.subtitle')}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            id="register-name"
            type="text"
            label={t('auth.register.nameLabel')}
            placeholder={t('auth.register.namePlaceholder')}
            autoComplete="name"
            required
            value={form.name}
            onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
          />

          <Input
            id="register-email"
            type="email"
            label={t('auth.register.emailLabel')}
            placeholder={t('auth.register.emailPlaceholder')}
            autoComplete="email"
            required
            value={form.email}
            onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
          />

          <Input
            id="register-password"
            type="password"
            label={t('auth.register.passwordLabel')}
            placeholder={t('auth.register.passwordPlaceholder')}
            autoComplete="new-password"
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
            {isSubmitting ? t('auth.register.submitting') : t('auth.register.submit')}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500">
          {t('auth.register.hasAccount')}{' '}
          <Link
            to="/login"
            className="font-medium text-[#6366F1] hover:text-[#4F46E5] transition-colors"
          >
            {t('auth.register.signIn')}
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
