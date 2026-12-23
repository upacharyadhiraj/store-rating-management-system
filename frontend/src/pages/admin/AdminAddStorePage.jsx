import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Store, Mail, PlusSquare } from 'lucide-react';
import AppLayout from '../../components/layout/AppLayout';
import Input from '../../components/common/Input';
import Textarea from '../../components/common/Textarea';
import Select from '../../components/common/Select';
import Button from '../../components/common/Button';
import ErrorAlert from '../../components/common/ErrorAlert';
import { adminApi } from '../../api/adminApi';
import { ROLES } from '../../utils/constants';
import { extractErrorMessage } from '../../utils/formatters';
import { validateName, validateEmail, validateAddress } from '../../utils/validators';

export default function AdminAddStorePage() {
  const navigate = useNavigate();

  const [owners, setOwners] = useState([]);
  const [loadingOwners, setLoadingOwners] = useState(true);
  const [form, setForm] = useState({
    name: '',
    email: '',
    address: '',
    ownerId: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadOwners() {
      try {
        const res = await adminApi.getUsers({ role: ROLES.STORE_OWNER, limit: 100 });
        if (active) setOwners(res.data.users || []);
      } catch (err) {
        if (active) setApiError(extractErrorMessage(err, 'Failed to load store owners.'));
      } finally {
        if (active) setLoadingOwners(false);
      }
    }
    loadOwners();
    return () => {
      active = false;
    };
  }, []);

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
      ownerId: !form.ownerId ? 'Please select a store owner.' : '',
    };

    const filtered = Object.fromEntries(Object.entries(errors).filter(([, v]) => Boolean(v)));
    if (Object.keys(filtered).length > 0) {
      setFieldErrors(filtered);
      return;
    }

    setSubmitting(true);
    setApiError('');
    try {
      await adminApi.createStore({
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        address: form.address.trim(),
        ownerId: form.ownerId,
      });
      navigate('/admin/stores', { replace: true });
    } catch (error) {
      const details = error.response?.data?.errors;
      if (Array.isArray(details)) {
        const mapped = {};
        details.forEach((d) => {
          mapped[d.field] = d.message;
        });
        setFieldErrors(mapped);
      }
      setApiError(extractErrorMessage(error, 'Failed to register store.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppLayout title="Add New Store">
      <div className="mx-auto max-w-2xl space-y-5">
        <Link
          to="/admin/stores"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Stores
        </Link>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-card sm:p-8">
          <h2 className="text-xl font-bold text-slate-900">Register a Store</h2>
          <p className="mt-1 text-sm text-slate-500">
            Add a new store and assign it to an existing Store Owner account.
          </p>

          <ErrorAlert message={apiError} className="mt-5" onDismiss={() => setApiError('')} />

          {!loadingOwners && owners.length === 0 && (
            <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              No store owner accounts exist yet.{' '}
              <Link to="/admin/users/new" className="font-semibold underline">
                Create a Store Owner account first
              </Link>{' '}
              before adding a store.
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <Input
              id="store-name"
              name="name"
              label="Store Name"
              placeholder="Enter store name (20–60 characters)"
              icon={Store}
              value={form.name}
              onChange={handleChange}
              error={fieldErrors.name}
              counter={`${form.name.trim().length}/60`}
              maxLength={60}
              required
            />

            <Input
              id="store-email"
              name="email"
              type="email"
              label="Store Email"
              placeholder="contact@store.com"
              icon={Mail}
              value={form.email}
              onChange={handleChange}
              error={fieldErrors.email}
              required
            />

            <Textarea
              id="store-address"
              name="address"
              label="Store Address"
              placeholder="Enter complete store location address"
              rows={3}
              value={form.address}
              onChange={handleChange}
              error={fieldErrors.address}
              counter={`${form.address.length}/400`}
              maxLength={400}
              required
            />

            <Select
              id="store-owner"
              name="ownerId"
              label="Assigned Store Owner"
              value={form.ownerId}
              onChange={handleChange}
              error={fieldErrors.ownerId}
              disabled={loadingOwners || owners.length === 0}
              placeholder={loadingOwners ? 'Loading store owners...' : 'Select a store owner...'}
              options={owners.map((owner) => ({
                value: owner.id,
                label: `${owner.name} (${owner.email})`,
              }))}
              required
            />

            <div className="flex items-center justify-end gap-3 pt-3">
              <Link
                to="/admin/stores"
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </Link>
              <Button
                type="submit"
                loading={submitting}
                disabled={owners.length === 0}
                icon={PlusSquare}
              >
                Add Store
              </Button>
            </div>
          </form>
        </div>
      </div>
    </AppLayout>
  );
}
