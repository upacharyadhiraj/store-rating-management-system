import { useState } from 'react';
import { Lock, CheckCircle2, Circle, KeyRound } from 'lucide-react';
import AppLayout from '../../components/layout/AppLayout';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import ErrorAlert from '../../components/common/ErrorAlert';
import { authApi } from '../../api/authApi';
import { validatePassword, getPasswordChecks } from '../../utils/validators';
import { extractErrorMessage } from '../../utils/formatters';

export default function ChangePasswordPage() {
  const [form, setForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [alert, setAlert] = useState({ message: '', variant: 'error' });
  const [submitting, setSubmitting] = useState(false);

  const checks = getPasswordChecks(form.newPassword);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    setAlert({ message: '', variant: 'error' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errors = {};
    if (!form.currentPassword) errors.currentPassword = 'Current password is required.';
    const newPassErr = validatePassword(form.newPassword);
    if (newPassErr) errors.newPassword = newPassErr;
    if (form.currentPassword && form.currentPassword === form.newPassword) {
      errors.newPassword = 'New password must be different from your current password.';
    }
    if (form.confirmPassword !== form.newPassword) {
      errors.confirmPassword = 'Passwords do not match.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    setAlert({ message: '', variant: 'error' });
    try {
      await authApi.changePassword({
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });
      setAlert({ message: 'Your password has been updated successfully.', variant: 'success' });
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (error) {
      setAlert({
        message: extractErrorMessage(error, 'Failed to update password.'),
        variant: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppLayout title="Change Password">
      <div className="mx-auto max-w-xl">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-card sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Update Account Password</h2>
              <p className="text-xs text-slate-500">
                Choose a strong password to keep your account secure.
              </p>
            </div>
          </div>

          <ErrorAlert
            message={alert.message}
            variant={alert.variant}
            className="mt-5"
            onDismiss={() => setAlert({ message: '', variant: 'error' })}
          />

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <Input
              id="current-password"
              name="currentPassword"
              type="password"
              label="Current Password"
              icon={Lock}
              value={form.currentPassword}
              onChange={handleChange}
              error={fieldErrors.currentPassword}
              placeholder="Enter your current password"
              autoComplete="current-password"
              required
            />

            <div>
              <Input
                id="new-password"
                name="newPassword"
                type="password"
                label="New Password"
                icon={Lock}
                value={form.newPassword}
                onChange={handleChange}
                error={fieldErrors.newPassword}
                placeholder="Create a new password"
                maxLength={16}
                autoComplete="new-password"
                required
              />

              <div className="mt-2.5 grid gap-1.5 rounded-xl bg-slate-50 p-3 sm:grid-cols-3">
                {checks.map((check) => (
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

            <Input
              id="confirm-password"
              name="confirmPassword"
              type="password"
              label="Confirm New Password"
              icon={Lock}
              value={form.confirmPassword}
              onChange={handleChange}
              error={fieldErrors.confirmPassword}
              placeholder="Re-enter your new password"
              maxLength={16}
              autoComplete="new-password"
              required
            />

            <div className="pt-2">
              <Button type="submit" loading={submitting} size="lg" className="w-full sm:w-auto">
                Update Password
              </Button>
            </div>
          </form>
        </div>
      </div>
    </AppLayout>
  );
}
