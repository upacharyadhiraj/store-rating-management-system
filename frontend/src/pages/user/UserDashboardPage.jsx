import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Store, Star, ArrowRight, MapPin } from 'lucide-react';
import AppLayout from '../../components/layout/AppLayout';
import StatCard from '../../components/common/StatCard';
import StarRating from '../../components/common/StarRating';
import SearchBar from '../../components/common/SearchBar';
import ErrorAlert from '../../components/common/ErrorAlert';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { storeApi } from '../../api/storeApi';
import { ratingApi } from '../../api/ratingApi';
import { extractErrorMessage, formatRating } from '../../utils/formatters';

export default function UserDashboardPage() {
  const [stores, setStores] = useState([]);
  const [myRatings, setMyRatings] = useState([]);
  const [totalStores, setTotalStores] = useState(0);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [savingStoreId, setSavingStoreId] = useState(null);
  const [alert, setAlert] = useState({ message: '', variant: 'error' });

  const loadData = useCallback(async (searchValue = '') => {
    try {
      const params = { page: 1, limit: 6, sortBy: 'averageRating', sortOrder: 'desc' };
      if (searchValue.trim()) params.search = searchValue.trim();

      const [storesRes, ratingsRes] = await Promise.all([
        storeApi.getStores(params),
        ratingApi.getMyRatings(),
      ]);

      setStores(storesRes.data.stores || []);
      setTotalStores(storesRes.data.pagination?.total || 0);
      setMyRatings(ratingsRes.data.ratings || []);
    } catch (err) {
      setAlert({
        message: extractErrorMessage(err, 'Failed to load dashboard data.'),
        variant: 'error',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => loadData(search), 250);
    return () => clearTimeout(timer);
  }, [search, loadData]);

  const handleRate = async (store, value) => {
    setSavingStoreId(store.id);
    setAlert({ message: '', variant: 'error' });
    try {
      if (store.userRating?.id) {
        await ratingApi.updateRating(store.userRating.id, { rating: value });
        setAlert({
          message: `Updated your rating for "${store.name}" to ${value} star${value > 1 ? 's' : ''}.`,
          variant: 'success',
        });
      } else {
        await ratingApi.createRating({ storeId: store.id, rating: value });
        setAlert({
          message: `Submitted ${value}-star rating for "${store.name}".`,
          variant: 'success',
        });
      }
      await loadData(search);
    } catch (err) {
      setAlert({
        message: extractErrorMessage(err, 'Failed to save your rating.'),
        variant: 'error',
      });
    } finally {
      setSavingStoreId(null);
    }
  };

  const myAverage =
    myRatings.length > 0
      ? myRatings.reduce((acc, r) => acc + r.rating, 0) / myRatings.length
      : 0;

  return (
    <AppLayout title="Customer Dashboard">
      <div className="space-y-6">
        <ErrorAlert
          message={alert.message}
          variant={alert.variant}
          onDismiss={() => setAlert({ message: '', variant: 'error' })}
        />

        {/* Hero */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl bg-gradient-to-r from-indigo-600 to-blue-600 p-6 text-white shadow-card sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-bold tracking-tight">Discover &amp; Rate Stores</h2>
            <p className="mt-1 text-sm text-indigo-100">
              Search registered stores and share your honest 1–5 star rating.
            </p>
          </div>
          <Link
            to="/user/stores"
            className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-indigo-700 shadow-sm hover:bg-indigo-50"
          >
            Browse All Stores
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Summary Cards */}
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard
            title="Available Stores"
            value={totalStores}
            subtitle="Ready to explore and rate"
            icon={Store}
            accent="blue"
          />
          <StatCard
            title="My Submitted Ratings"
            value={myRatings.length}
            subtitle="You can update anytime"
            icon={Star}
            accent="amber"
          />
          <StatCard
            title="My Average Score"
            value={myRatings.length > 0 ? formatRating(myAverage) : '—'}
            subtitle="Across stores you rated"
            icon={Star}
            accent="emerald"
          />
        </div>

        {/* Quick Search & Interactive Store Grid */}
        <div className="space-y-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <h3 className="text-base font-semibold text-slate-900">Featured Stores</h3>
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Search stores by name or address..."
              className="sm:w-80"
            />
          </div>

          {loading ? (
            <LoadingSpinner label="Loading stores..." />
          ) : stores.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center shadow-card">
              <p className="text-sm font-medium text-slate-700">No stores match your search.</p>
              <p className="mt-1 text-xs text-slate-500">
                Try searching with a different store name or address.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {stores.map((store) => (
                <div
                  key={store.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card transition-shadow hover:shadow-card-hover"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-sm font-bold leading-snug text-slate-900">
                        {store.name}
                      </h4>
                    </div>
                    <p className="mt-1.5 flex items-start gap-1.5 text-xs text-slate-500">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span>{store.address}</span>
                    </p>

                    <div className="mt-4 flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
                      <span className="text-xs font-medium text-slate-500">Overall Rating</span>
                      <div className="text-right">
                        <StarRating value={store.averageRating} size="sm" showValue />
                        <p className="text-[11px] text-slate-400">
                          {store.ratingCount} {store.ratingCount === 1 ? 'review' : 'reviews'}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 border-t border-slate-100 pt-3.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-700">
                        {store.userRating ? `Your Rating (${store.userRating.rating}/5)` : 'Rate this store'}
                      </span>
                      {savingStoreId === store.id && (
                        <span className="text-[11px] text-indigo-600">Saving...</span>
                      )}
                    </div>
                    <div className="mt-2">
                      <StarRating
                        value={store.userRating?.rating || 0}
                        interactive
                        disabled={savingStoreId === store.id}
                        onChange={(val) => handleRate(store, val)}
                        size="md"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
