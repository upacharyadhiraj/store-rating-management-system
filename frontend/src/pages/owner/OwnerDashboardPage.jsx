import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Store, Star, MessageSquare, ArrowRight } from 'lucide-react';
import AppLayout from '../../components/layout/AppLayout';
import StatCard from '../../components/common/StatCard';
import StarRating from '../../components/common/StarRating';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorAlert from '../../components/common/ErrorAlert';
import { ownerApi } from '../../api/ownerApi';
import { extractErrorMessage, formatDateTime, formatRating } from '../../utils/formatters';

export default function OwnerDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await ownerApi.getDashboard();
        if (active) setData(res.data);
      } catch (err) {
        if (active) setError(extractErrorMessage(err, 'Failed to load owner dashboard.'));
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
      <AppLayout title="Store Owner Dashboard">
        <LoadingSpinner label="Loading your store metrics..." />
      </AppLayout>
    );
  }

  const summary = data?.summary || { totalStores: 0, totalRatings: 0, averageRating: 0 };
  const distribution = data?.ratingDistribution || [];
  const maxDist = Math.max(1, ...distribution.map((d) => d.count));

  return (
    <AppLayout title="Store Owner Dashboard">
      <div className="space-y-6">
        <ErrorAlert message={error} onDismiss={() => setError('')} />

        {/* Banner */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl bg-gradient-to-r from-indigo-600 to-blue-600 p-6 text-white shadow-card sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-bold tracking-tight">Store Performance Overview</h2>
            <p className="mt-1 text-sm text-indigo-100">
              Track customer ratings and feedback across your assigned stores.
            </p>
          </div>
          <Link
            to="/owner/ratings"
            className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-indigo-700 shadow-sm hover:bg-indigo-50"
          >
            View All Ratings
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard
            title="My Assigned Stores"
            value={summary.totalStores}
            subtitle="Active stores linked to your account"
            icon={Store}
            accent="blue"
          />
          <StatCard
            title="Average Rating"
            value={summary.totalRatings > 0 ? formatRating(summary.averageRating) : '—'}
            subtitle="Combined score across your stores"
            icon={Star}
            accent="amber"
          />
          <StatCard
            title="Total Ratings Received"
            value={summary.totalRatings}
            subtitle="Verified customer submissions"
            icon={MessageSquare}
            accent="emerald"
          />
        </div>

        {/* Stores & Rating Breakdown */}
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="rounded-2xl border border-slate-200/80 bg-white shadow-card lg:col-span-2">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h3 className="text-sm font-semibold text-slate-900">My Stores</h3>
              <Link
                to="/owner/stores"
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-500"
              >
                Manage view
              </Link>
            </div>
            <div className="divide-y divide-slate-100">
              {(data?.stores || []).length === 0 ? (
                <p className="px-5 py-10 text-center text-sm text-slate-500">
                  No stores have been assigned to your account yet. Contact an administrator.
                </p>
              ) : (
                data.stores.map((store) => (
                  <div
                    key={store.id}
                    className="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900">{store.name}</p>
                      <p className="mt-0.5 truncate text-xs text-slate-500">{store.address}</p>
                    </div>
                    <div className="shrink-0 sm:text-right">
                      <StarRating value={store.averageRating} size="sm" showValue />
                      <p className="text-[11px] text-slate-400">
                        {store.ratingCount} {store.ratingCount === 1 ? 'rating' : 'ratings'}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
            <h3 className="text-sm font-semibold text-slate-900">Rating Distribution</h3>
            <p className="mt-0.5 text-xs text-slate-500">Breakdown by star count</p>

            <div className="mt-5 space-y-3">
              {distribution.map((row) => (
                <div key={row.stars} className="flex items-center gap-3 text-xs">
                  <span className="w-10 font-medium text-slate-700">{row.stars} ★</span>
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-amber-400 transition-all duration-300"
                      style={{
                        width: `${summary.totalRatings > 0 ? (row.count / maxDist) * 100 : 0}%`,
                      }}
                    />
                  </div>
                  <span className="w-7 text-right font-semibold text-slate-600">{row.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Recent Ratings */}
        <div className="rounded-2xl border border-slate-200/80 bg-white shadow-card">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <h3 className="text-sm font-semibold text-slate-900">Recent Rating Submissions</h3>
            <Link
              to="/owner/ratings"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-500"
            >
              View full list
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100 text-left text-sm">
              <thead className="bg-slate-50/70 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Store</th>
                  <th className="px-5 py-3">Rating</th>
                  <th className="px-5 py-3">Submitted On</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(data?.recentRatings || []).length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-5 py-8 text-center text-slate-500">
                      No customer ratings submitted yet.
                    </td>
                  </tr>
                ) : (
                  data.recentRatings.map((r) => (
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
                        {formatDateTime(r.createdAt)}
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
