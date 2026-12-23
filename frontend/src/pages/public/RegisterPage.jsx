import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Lock, Star, CheckCircle2, Circle, UserPlus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ROLE_HOME_ROUTES } from '../../utils/constants';
import { extractErrorMessage } from '../../utils/formatters';
import {
  validateName,
  validateEmail,
  validateAddress,
  validatePassword,
  getPasswordChecks,
} from '../../utils/validators';
import Input from '../../components/common/Input';
import Textarea from '../../components/common/Textarea';
import Button from '../../components/common/Button';
import ErrorAlert from '../../components/common/ErrorAlert';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    address: '',
    password: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const passwordChecks = getPasswordChecks(form.password);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    setApiError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errors = {
      name: validateName(form.name),
      email: validateEmail(form.email),
      address: validateAddress(form.address),
      password: validatePassword(form.password),
    };

    const filteredErrors = Object.fromEntries(
      Object.entries(errors).filter(([, msg]) => Boolean(msg))
    );

    if (Object.keys(filteredErrors).length > 0) {
      setFieldErrors(filteredErrors);
      return;
    }

    setSubmitting(true);
    setApiError('');
    try {
      const user = await register({
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        address: form.address.trim(),
        password: form.password,
      });
      navigate(ROLE_HOME_ROUTES[user.role] || '/user/dashboard', { replace: true });
    } catch (error) {
      const details = error.response?.data?.errors;
      if (Array.isArray(details) && details.length > 0) {
        const mapped = {};
        details.forEach((d) => {
          mapped[d.field] = d.message;
        });
        setFieldErrors(mapped);
      }
      setApiError(extractErrorMessage(error, 'Registration failed. Please check your details.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-lg">
        <div className="mb-6 flex items-center justify-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
            <Star className="h-5 w-5 fill-white" />
          </div>
          <div>
            <p className="text-lg font-bold leading-none text-slate-900">StoreRate</p>
            <p className="mt-1 text-xs text-slate-500">Customer Registration</p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-card sm:p-8">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Create your account</h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Register as a customer to browse stores and submit star ratings.
          </p>

          <ErrorAlert message={apiError} className="mt-5" onDismiss={() => setApiError('')} />

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <Input
              id="reg-name"
              name="name"
              label="Full Name"
              placeholder="Enter full name (20–60 characters)"
              icon={User}
              value={form.name}
              onChange={handleChange}
              error={fieldErrors.name}
              counter={`${form.name.trim().length}/60`}
              maxLength={60}
              hint="Must be between 20 and 60 characters."
              required
            />

            <Input
              id="reg-email"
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

            <Textarea
              id="reg-address"
              name="address"
              label="Address"
              placeholder="Enter your complete residential address"
              rows={3}
              value={form.address}
              onChange={handleChange}
              error={fieldErrors.address}
              counter={`${form.address.length}/400`}
              maxLength={400}
              required
            />

            <div>
              <Input
                id="reg-password"
                name="password"
                type="password"
                label="Password"
                placeholder="Create a secure password"
                icon={Lock}
                value={form.password}
                onChange={handleChange}
                error={fieldErrors.password}
                maxLength={16}
                autoComplete="new-password"
                required
              />

              <div className="mt-2.5 grid gap-1.5 rounded-xl bg-slate-50 p-3 sm:grid-cols-3">
                {passwordChecks.map((check) => (
                  <div
                    key={check.label}
                    className={`flex items-center gap-1.5 text-[11px] font-medium ${
                      check.passed ? 'text-emerald-700' : 'text-slate-500'
                    }`}
                  >
                    {check.passed ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    ) : (
                      <Circle className="h-3.5 w-3.5 shrink-0 text-slate-300" />
                    )}
                    <span>{check.label}</span>
                  </div>
                ))}
              </div>
            </div>

            <Button
              type="submit"
              loading={submitting}
              className="mt-2 w-full"
              size="lg"
              icon={UserPlus}
            >
              Create Account
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-indigo-600 hover:text-indigo-500">
              Sign in here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
