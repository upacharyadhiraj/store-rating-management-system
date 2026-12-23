import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, User, Mail, Lock, UserPlus, CheckCircle2, Circle } from 'lucide-react';
import AppLayout from '../../components/layout/AppLayout';
import Input from '../../components/common/Input';
import Textarea from '../../components/common/Textarea';
import Select from '../../components/common/Select';
import Button from '../../components/common/Button';
import ErrorAlert from '../../components/common/ErrorAlert';
import { adminApi } from '../../api/adminApi';
import { ROLES } from '../../utils/constants';
import { extractErrorMessage } from '../../utils/formatters';
import {
  validateName,
  validateEmail,
  validateAddress,
  validatePassword,
  getPasswordChecks,
} from '../../utils/validators';

const ROLE_OPTIONS = [
  { value: ROLES.NORMAL_USER, label: 'Normal User (Customer)' },
  { value: ROLES.STORE_OWNER, label: 'Store Owner' },
  { value: ROLES.SYSTEM_ADMIN, label: 'System Admin' },
];

export default function AdminAddUserPage() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    address: '',
    password: '',
    role: ROLES.NORMAL_USER,
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const checks = getPasswordChecks(form.password);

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
      role: !form.role ? 'Role is required.' : '',
    };

    const filtered = Object.fromEntries(Object.entries(errors).filter(([, v]) => Boolean(v)));
    if (Object.keys(filtered).length > 0) {
      setFieldErrors(filtered);
      return;
    }

    setSubmitting(true);
    setApiError('');
    try {
      const res = await adminApi.createUser({
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        address: form.address.trim(),
        password: form.password,
        role: form.role,
      });
      navigate(`/admin/users/${res.data.user.id}`, {
        replace: true,
        state: { successMessage: 'User created successfully.' },
      });
    } catch (error) {
      const details = error.response?.data?.errors;
      if (Array.isArray(details)) {
        const mapped = {};
        details.forEach((d) => {
          mapped[d.field] = d.message;
        });
        setFieldErrors(mapped);
      }
      setApiError(extractErrorMessage(error, 'Failed to create user.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppLayout title="Add New User">
      <div className="mx-auto max-w-2xl space-y-5">
        <Link
          to="/admin/users"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Users
        </Link>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-card sm:p-8">
          <h2 className="text-xl font-bold text-slate-900">Create User Account</h2>
          <p className="mt-1 text-sm text-slate-500">
            Create a Normal User, Store Owner, or System Administrator account.
          </p>

          <ErrorAlert message={apiError} className="mt-5" onDismiss={() => setApiError('')} />

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <Input
              id="admin-user-name"
              name="name"
              label="Full Name"
              placeholder="Enter full name (20–60 characters)"
              icon={User}
              value={form.name}
              onChange={handleChange}
              error={fieldErrors.name}
              counter={`${form.name.trim().length}/60`}
              maxLength={60}
              required
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                id="admin-user-email"
                name="email"
                type="email"
                label="Email Address"
                placeholder="user@example.com"
                icon={Mail}
                value={form.email}
                onChange={handleChange}
                error={fieldErrors.email}
                required
              />

              <Select
                id="admin-user-role"
                name="role"
                label="Account Role"
                value={form.role}
                onChange={handleChange}
                options={ROLE_OPTIONS}
                error={fieldErrors.role}
                required
              />
            </div>

            <Textarea
              id="admin-user-address"
              name="address"
              label="Address"
              placeholder="Enter complete address"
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
                id="admin-user-password"
                name="password"
                type="password"
                label="Temporary Password"
                placeholder="Set a secure password"
                icon={Lock}
                value={form.password}
                onChange={handleChange}
                error={fieldErrors.password}
                maxLength={16}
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

            <div className="flex items-center justify-end gap-3 pt-3">
              <Link
                to="/admin/users"
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </Link>
              <Button type="submit" loading={submitting} icon={UserPlus}>
                Create User
              </Button>
            </div>
          </form>
        </div>
      </div>
    </AppLayout>
  );
}
