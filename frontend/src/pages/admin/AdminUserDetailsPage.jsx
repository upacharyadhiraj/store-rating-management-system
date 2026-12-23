import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ArrowLeft, Mail, MapPin, Calendar, Store, Star } from 'lucide-react';
import AppLayout from '../../components/layout/AppLayout';
import Badge from '../../components/common/Badge';
import StarRating from '../../components/common/StarRating';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorAlert from '../../components/common/ErrorAlert';
import StatCard from '../../components/common/StatCard';
import { adminApi } from '../../api/adminApi';
import { ROLES, ROLE_BADGE_VARIANTS, ROLE_LABELS } from '../../utils/constants';
import {
  extractErrorMessage,
  formatDateTime,
  formatRating,
  getInitials,
} from '../../utils/formatters';

export default function AdminUserDetailsPage() {
  const { id } = useParams();
  const location = useLocation();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(location.state?.successMessage || '');

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const res = await adminApi.getUserById(id);
        if (active) setUser(res.data.user);
      } catch (err) {
        if (active) setError(extractErrorMessage(err, 'Failed to load user details.'));
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id]);

  return (
    <AppLayout title="User Details">
      <div className="space-y-5">
        <Link
          to="/admin/users"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Users
        </Link>

        <ErrorAlert message={success} variant="success" onDismiss={() => setSuccess('')} />
        <ErrorAlert message={error} onDismiss={() => setError('')} />

        {loading ? (
          <LoadingSpinner label="Loading user profile..." />
        ) : user ? (
          <div className="space-y-6">
            {/* Profile Card */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-card">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-xl font-bold text-indigo-700">
                  {getInitials(user.name)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-xl font-bold text-slate-900">{user.name}</h2>
                    <Badge variant={ROLE_BADGE_VARIANTS[user.role]}>
                      {ROLE_LABELS[user.role]}
                    </Badge>
                  </div>
                  <div className="mt-2.5 grid gap-2 text-sm text-slate-600 sm:grid-cols-2">
                    <p className="flex items-center gap-2">
                      <Mail className="h-4 w-4 shrink-0 text-slate-400" />
                      <span className="truncate">{user.email}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 shrink-0 text-slate-400" />
                      <span>Joined {formatDateTime(user.createdAt)}</span>
                    </p>
                    <p className="flex items-start gap-2 sm:col-span-2">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                      <span>{user.address}</span>
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Store Owner Rating Summary */}
            {user.role === ROLES.STORE_OWNER && (
              <>
                <div className="grid gap-4 sm:grid-cols-3">
                  <StatCard
                    title="Assigned Stores"
                    value={user.ownerSummary?.totalStores || 0}
                    icon={Store}
                    accent="blue"
                  />
                  <StatCard
                    title="Total Ratings Received"
                    value={user.ownerSummary?.totalRatings || 0}
                    icon={Star}
                    accent="amber"
                  />
                  <StatCard
                    title="Average Store Rating"
                    value={
                      user.ownerSummary?.totalRatings > 0
                        ? formatRating(user.ownerSummary.averageRating)
                        : '—'
                    }
                    icon={Star}
                    accent="emerald"
                  />
                </div>

                <div className="rounded-2xl border border-slate-200/80 bg-white shadow-card">
                  <div className="border-b border-slate-200 px-5 py-4">
                    <h3 className="text-sm font-semibold text-slate-900">Owned Stores</h3>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-slate-100 text-left text-sm">
                      <thead className="bg-slate-50/70 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        <tr>
                          <th className="px-5 py-3">Store Name</th>
                          <th className="px-5 py-3">Email</th>
                          <th className="px-5 py-3">Address</th>
                          <th className="px-5 py-3">Average Rating</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {user.ownedStores.length === 0 ? (
                          <tr>
                            <td colSpan={4} className="px-5 py-8 text-center text-slate-500">
                              No stores assigned to this owner yet.
                            </td>
                          </tr>
                        ) : (
                          user.ownedStores.map((store) => (
                            <tr key={store.id}>
                              <td className="px-5 py-3 font-medium text-slate-900">{store.name}</td>
                              <td className="px-5 py-3 text-slate-600">{store.email}</td>
                              <td className="max-w-xs truncate px-5 py-3 text-xs text-slate-600">
                                {store.address}
                              </td>
                              <td className="px-5 py-3">
                                <StarRating value={store.averageRating} size="sm" showValue />
                                <p className="text-[11px] text-slate-400">
                                  {store.ratingCount} {store.ratingCount === 1 ? 'rating' : 'ratings'}
                                </p>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}

            {/* Submitted Ratings History (for normal users or anyone who rated) */}
            {user.role === ROLES.NORMAL_USER && (
              <div className="rounded-2xl border border-slate-200/80 bg-white shadow-card">
                <div className="border-b border-slate-200 px-5 py-4">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Submitted Ratings ({user.submittedRatings?.length || 0})
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-100 text-left text-sm">
                    <thead className="bg-slate-50/70 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      <tr>
                        <th className="px-5 py-3">Store</th>
                        <th className="px-5 py-3">Rating</th>
                        <th className="px-5 py-3">Last Updated</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(user.submittedRatings || []).length === 0 ? (
                        <tr>
                          <td colSpan={3} className="px-5 py-8 text-center text-slate-500">
                            This user has not submitted any ratings yet.
                          </td>
                        </tr>
                      ) : (
                        user.submittedRatings.map((r) => (
                          <tr key={r.id}>
                            <td className="px-5 py-3">
                              <p className="font-medium text-slate-900">{r.store?.name}</p>
                              <p className="text-xs text-slate-500">{r.store?.address}</p>
                            </td>
                            <td className="px-5 py-3">
                              <StarRating value={r.rating} size="sm" showValue />
                            </td>
                            <td className="whitespace-nowrap px-5 py-3 text-xs text-slate-500">
                              {formatDateTime(r.updatedAt)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        ) : null}
      </div>
    </AppLayout>
  );
}
