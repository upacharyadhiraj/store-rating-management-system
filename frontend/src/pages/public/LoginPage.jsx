import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, Star, ShieldCheck, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ROLE_HOME_ROUTES } from '../../utils/constants';
import { extractErrorMessage } from '../../utils/formatters';
import { validateEmail } from '../../utils/validators';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import ErrorAlert from '../../components/common/ErrorAlert';

const DEV_ACCOUNTS = [
  { role: 'System Admin', email: 'admin@storerate.dev', pass: 'Admin@1234' },
  { role: 'Normal User', email: 'user@storerate.dev', pass: 'User@1234' },
  { role: 'Store Owner', email: 'owner@storerate.dev', pass: 'Owner@1234' },
];

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ email: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    setApiError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errors = {};
    const emailError = validateEmail(form.email);
    if (emailError) errors.email = emailError;
    if (!form.password) errors.password = 'Password is required.';

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    setApiError('');
    try {
      const user = await login({
        email: form.email.trim().toLowerCase(),
        password: form.password,
      });
      navigate(ROLE_HOME_ROUTES[user.role] || '/', { replace: true });
    } catch (error) {
      setApiError(extractErrorMessage(error, 'Invalid email or password.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Left Brand Panel */}
      <div className="hidden flex-col justify-between bg-slate-900 p-10 text-white lg:flex lg:w-5/12">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 shadow-lg shadow-indigo-600/30">
            <Star className="h-5 w-5 fill-white" />
          </div>
          <div>
            <p className="text-lg font-bold tracking-tight">StoreRate</p>
            <p className="text-xs text-slate-400">Store Rating Management System</p>
          </div>
        </div>

        <div className="space-y-6">
          <h2 className="text-3xl font-bold leading-tight tracking-tight">
            Honest feedback for every registered store.
          </h2>
          <p className="text-sm leading-relaxed text-slate-300">
            A unified role-based platform connecting customers, store owners, and system
            administrators with real-time rating insights backed by PostgreSQL.
          </p>

          <div className="grid gap-3 pt-2">
            {[
              'Role-based dashboards for Admins, Users, and Store Owners',
              'Verified 1–5 star ratings with instant average recalculation',
              'Enterprise-grade JWT authentication and Zod validation',
            ].map((feature) => (
              <div key={feature} className="flex items-center gap-2.5 text-sm text-slate-300">
                <ShieldCheck className="h-4 w-4 shrink-0 text-indigo-400" />
                <span>{feature}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="text-xs text-slate-500">
          Store Rating Management System &bull; Full-Stack Web Application
        </p>
      </div>

      {/* Right Login Form */}
      <div className="flex flex-1 items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <Star className="h-5 w-5 fill-white" />
            </div>
            <span className="text-lg font-bold text-slate-900">StoreRate</span>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-card sm:p-8">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Welcome back</h1>
            <p className="mt-1.5 text-sm text-slate-500">
              Sign in with your account to access your dashboard.
            </p>

            <ErrorAlert message={apiError} className="mt-5" onDismiss={() => setApiError('')} />

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              <Input
                id="login-email"
                name="email"
                type="email"
                label="Email Address"
                placeholder="you@example.com"
                icon={Mail}
                value={form.email}
                onChange={handleChange}
                error={fieldErrors.email}
                autoComplete="email"
                required
              />

              <Input
                id="login-password"
                name="password"
                type="password"
                label="Password"
                placeholder="Enter your password"
                icon={Lock}
                value={form.password}
                onChange={handleChange}
                error={fieldErrors.password}
                autoComplete="current-password"
                required
              />

              <Button
                type="submit"
                loading={submitting}
                className="mt-2 w-full"
                size="lg"
                icon={ArrowRight}
              >
                Sign In
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-600">
              Don&apos;t have an account?{' '}
              <Link
                to="/register"
                className="font-semibold text-indigo-600 hover:text-indigo-500"
              >
                Create a free account
              </Link>
            </p>
          </div>

          {import.meta.env.DEV && (
            <div className="mt-5 rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-indigo-700">
                Development Demo Accounts
              </p>
              <div className="mt-2.5 grid gap-2 sm:grid-cols-3">
                {DEV_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.email}
                    type="button"
                    onClick={() => {
                      setForm({ email: acc.email, password: acc.pass });
                      setFieldErrors({});
                      setApiError('');
                    }}
                    className="rounded-lg border border-indigo-200/80 bg-white px-2.5 py-2 text-left transition-colors hover:border-indigo-400 hover:bg-indigo-50"
                  >
                    <p className="text-xs font-semibold text-slate-800">{acc.role}</p>
                    <p className="truncate text-[11px] text-slate-500">{acc.email}</p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
