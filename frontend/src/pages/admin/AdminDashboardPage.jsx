import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, Store, Star, TrendingUp, UserPlus, PlusSquare, ArrowRight } from 'lucide-react';
import AppLayout from '../../components/layout/AppLayout';
import StatCard from '../../components/common/StatCard';
import StarRating from '../../components/common/StarRating';
import Badge from '../../components/common/Badge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorAlert from '../../components/common/ErrorAlert';
import { adminApi } from '../../api/adminApi';
import { ROLE_BADGE_VARIANTS, ROLE_LABELS } from '../../utils/constants';
import { extractErrorMessage, formatDate, formatRating } from '../../utils/formatters';

export default function AdminDashboardPage() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await adminApi.getDashboard();
        if (active) setDashboard(res.data);
      } catch (err) {
        if (active) setError(extractErrorMessage(err, 'Failed to load dashboard statistics.'));
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <AppLayout title="Admin Dashboard">
        <LoadingSpinner label="Loading platform metrics..." />
      </AppLayout>
    );
  }

  const summary = dashboard?.summary || {
    totalUsers: 0,
    totalStores: 0,
    totalRatings: 0,
    overallAverageRating: 0,
    roleCounts: {},
  };

  return (
    <AppLayout title="Admin Dashboard">
      <div className="space-y-6">
        <ErrorAlert message={error} onDismiss={() => setError('')} />

        {/* Header Banner & Quick Actions */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-indigo-100 bg-gradient-to-r from-indigo-600 to-blue-600 p-6 text-white shadow-card sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-bold tracking-tight">System Overview</h2>
            <p className="mt-1 text-sm text-indigo-100">
              Monitor registered users, stores, and ratings across the entire platform.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              to="/admin/users/new"
              className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-indigo-700 shadow-sm hover:bg-indigo-50"
            >
              <UserPlus className="h-4 w-4" />
              Add User
            </Link>
            <Link
              to="/admin/stores/new"
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-500/40 px-4 py-2 text-sm font-semibold text-white ring-1 ring-white/30 hover:bg-indigo-500/60"
            >
              <PlusSquare className="h-4 w-4" />
              Add Store
            </Link>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Total Users"
            value={summary.totalUsers}
            subtitle={`${summary.roleCounts?.NORMAL_USER || 0} customers · ${
              summary.roleCounts?.STORE_OWNER || 0
            } owners · ${summary.roleCounts?.SYSTEM_ADMIN || 0} admins`}
            icon={Users}
            accent="indigo"
          />
          <StatCard
            title="Total Stores"
            value={summary.totalStores}
            subtitle="Registered active stores"
            icon={Store}
            accent="blue"
          />
          <StatCard
            title="Submitted Ratings"
            value={summary.totalRatings}
            subtitle="Verified database records"
            icon={Star}
            accent="amber"
          />
          <StatCard
            title="Average Rating"
            value={summary.totalRatings > 0 ? formatRating(summary.overallAverageRating) : '—'}
            subtitle="Across all rated stores"
            icon={TrendingUp}
            accent="emerald"
          />
        </div>

        {/* Recent Users & Recent Stores */}
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200/80 bg-white shadow-card">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h3 className="text-sm font-semibold text-slate-900">Recently Added Users</h3>
              <Link
                to="/admin/users"
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-500"
              >
                View all <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="divide-y divide-slate-100">
              {(dashboard?.recentUsers || []).length === 0 ? (
                <p className="px-5 py-8 text-center text-sm text-slate-500">No users yet.</p>
              ) : (
                dashboard.recentUsers.map((u) => (
                  <Link
                    key={u.id}
                    to={`/admin/users/${u.id}`}
                    className="flex items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">{u.name}</p>
                      <p className="truncate text-xs text-slate-500">{u.email}</p>
                    </div>
                    <Badge variant={ROLE_BADGE_VARIANTS[u.role]}>
                      {ROLE_LABELS[u.role]}
                    </Badge>
                  </Link>
                ))
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white shadow-card">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h3 className="text-sm font-semibold text-slate-900">Recently Added Stores</h3>
              <Link
                to="/admin/stores"
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-500"
              >
                View all <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="divide-y divide-slate-100">
              {(dashboard?.recentStores || []).length === 0 ? (
                <p className="px-5 py-8 text-center text-sm text-slate-500">No stores yet.</p>
              ) : (
                dashboard.recentStores.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between gap-3 px-5 py-3.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">{s.name}</p>
                      <p className="truncate text-xs text-slate-500">
                        Owner: {s.owner?.name || '—'}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <StarRating value={s.averageRating} size="sm" showValue />
                      <p className="text-[11px] text-slate-400">
                        {s.ratingCount} {s.ratingCount === 1 ? 'rating' : 'ratings'}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Recent Rating Activity */}
        <div className="rounded-2xl border border-slate-200/80 bg-white shadow-card">
          <div className="border-b border-slate-200 px-5 py-4">
            <h3 className="text-sm font-semibold text-slate-900">Latest Rating Activity</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100 text-left text-sm">
              <thead className="bg-slate-50/70 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Store</th>
                  <th className="px-5 py-3">Rating</th>
                  <th className="px-5 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(dashboard?.recentRatings || []).length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-5 py-8 text-center text-slate-500">
                      No ratings submitted yet.
                    </td>
                  </tr>
                ) : (
                  dashboard.recentRatings.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3">
                        <p className="font-medium text-slate-900">{r.user?.name}</p>
                        <p className="text-xs text-slate-500">{r.user?.email}</p>
                      </td>
                      <td className="px-5 py-3 text-slate-700">{r.store?.name}</td>
                      <td className="px-5 py-3">
                        <StarRating value={r.rating} size="sm" showValue />
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-xs text-slate-500">
                        {formatDate(r.createdAt)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
