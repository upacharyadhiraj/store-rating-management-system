import { useCallback, useEffect, useState } from 'react';
import { MapPin, SlidersHorizontal } from 'lucide-react';
import AppLayout from '../../components/layout/AppLayout';
import DataTable from '../../components/common/DataTable';
import SearchBar from '../../components/common/SearchBar';
import StarRating from '../../components/common/StarRating';
import ErrorAlert from '../../components/common/ErrorAlert';
import Badge from '../../components/common/Badge';
import { storeApi } from '../../api/storeApi';
import { ratingApi } from '../../api/ratingApi';
import { extractErrorMessage } from '../../utils/formatters';

export default function UserStoresPage() {
  const [stores, setStores] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [savingStoreId, setSavingStoreId] = useState(null);
  const [alert, setAlert] = useState({ message: '', variant: 'error' });

  const [search, setSearch] = useState('');
  const [nameFilter, setNameFilter] = useState('');
  const [addressFilter, setAddressFilter] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  const [sortBy, setSortBy] = useState('name');
  const [sortOrder, setSortOrder] = useState('asc');
  const [page, setPage] = useState(1);

  const fetchStores = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 10, sortBy, sortOrder };
      if (search.trim()) params.search = search.trim();
      if (nameFilter.trim()) params.name = nameFilter.trim();
      if (addressFilter.trim()) params.address = addressFilter.trim();

      const res = await storeApi.getStores(params);
      setStores(res.data.stores || []);
      setPagination(res.data.pagination || null);
    } catch (err) {
      setAlert({
        message: extractErrorMessage(err, 'Failed to fetch stores.'),
        variant: 'error',
      });
    } finally {
      setLoading(false);
    }
  }, [page, sortBy, sortOrder, search, nameFilter, addressFilter]);

  useEffect(() => {
    const timer = setTimeout(fetchStores, 250);
    return () => clearTimeout(timer);
  }, [fetchStores]);

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
    setPage(1);
  };

  const handleRate = async (store, value) => {
    setSavingStoreId(store.id);
    setAlert({ message: '', variant: 'error' });
    try {
      let updatedStats;
      let updatedUserRating;

      if (store.userRating?.id) {
        const res = await ratingApi.updateRating(store.userRating.id, { rating: value });
        updatedStats = res.data.storeStats;
        updatedUserRating = res.data.rating;
        setAlert({
          message: `Rating updated to ${value} star${value > 1 ? 's' : ''} for "${store.name}".`,
          variant: 'success',
        });
      } else {
        const res = await ratingApi.createRating({ storeId: store.id, rating: value });
        updatedStats = res.data.storeStats;
        updatedUserRating = res.data.rating;
        setAlert({
          message: `Thank you! You rated "${store.name}" ${value} star${value > 1 ? 's' : ''}.`,
          variant: 'success',
        });
      }

      // Update row immediately with real server-computed average
      setStores((prev) =>
        prev.map((item) =>
          item.id === store.id
            ? {
                ...item,
                averageRating: updatedStats.averageRating,
                ratingCount: updatedStats.ratingCount,
                userRating: updatedUserRating,
              }
            : item
        )
      );
    } catch (err) {
      setAlert({
        message: extractErrorMessage(err, 'Failed to submit rating.'),
        variant: 'error',
      });
    } finally {
      setSavingStoreId(null);
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Store Name',
      sortable: true,
      render: (row) => (
        <div className="min-w-[200px]">
          <p className="font-semibold text-slate-900">{row.name}</p>
        </div>
      ),
    },
    {
      key: 'address',
      label: 'Address',
      sortable: true,
      render: (row) => (
        <p className="flex max-w-xs items-start gap-1.5 text-xs text-slate-600">
          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span>{row.address}</span>
        </p>
      ),
    },
    {
      key: 'averageRating',
      label: 'Overall Rating',
      sortable: true,
      render: (row) => (
        <div className="whitespace-nowrap">
          <StarRating value={row.averageRating} size="sm" showValue />
          <p className="text-[11px] text-slate-400">
            {row.ratingCount} {row.ratingCount === 1 ? 'rating' : 'ratings'}
          </p>
        </div>
      ),
    },
    {
      key: 'userRating',
      label: 'Your Submitted Rating',
      render: (row) => (
        <div className="flex flex-col gap-1">
          <StarRating
            value={row.userRating?.rating || 0}
            interactive
            disabled={savingStoreId === row.id}
            onChange={(val) => handleRate(row, val)}
            size="md"
          />
          <div className="flex items-center gap-2">
            {savingStoreId === row.id ? (
              <span className="text-[11px] font-medium text-indigo-600">Saving rating...</span>
            ) : row.userRating ? (
              <Badge variant="emerald">
                Rated {row.userRating.rating}/5 · Click star to modify
              </Badge>
            ) : (
              <span className="text-[11px] text-slate-400">Click a star to submit rating</span>
            )}
          </div>
        </div>
      ),
    },
  ];

  return (
    <AppLayout title="Registered Stores">
      <div className="space-y-5">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Browse &amp; Rate Stores</h2>
          <p className="text-sm text-slate-500">
            Search stores by name or address, compare ratings, and submit or update your rating.
          </p>
        </div>

        <ErrorAlert
          message={alert.message}
          variant={alert.variant}
          onDismiss={() => setAlert({ message: '', variant: 'error' })}
        />

        {/* Search & Filter Panel */}
        <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-card">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <SearchBar
              value={search}
              onChange={(val) => {
                setSearch(val);
                setPage(1);
              }}
              placeholder="Search by store name or address..."
              className="sm:flex-1"
            />
            <button
              type="button"
              onClick={() => setShowFilters((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors ${
                showFilters
                  ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Specific Filters
            </button>
          </div>

          {showFilters && (
            <div className="grid gap-3 border-t border-slate-100 pt-3 sm:grid-cols-3">
              <input
                type="text"
                placeholder="Filter by store name..."
                value={nameFilter}
                onChange={(e) => {
                  setNameFilter(e.target.value);
                  setPage(1);
                }}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
              <input
                type="text"
                placeholder="Filter by address..."
                value={addressFilter}
                onChange={(e) => {
                  setAddressFilter(e.target.value);
                  setPage(1);
                }}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setNameFilter('');
                  setAddressFilter('');
                  setPage(1);
                }}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100"
              >
                Reset Filters
              </button>
            </div>
          )}
        </div>

        <DataTable
          columns={columns}
          data={stores}
          loading={loading}
          sortBy={sortBy}
          sortOrder={sortOrder}
          onSort={handleSort}
          pagination={pagination}
          onPageChange={setPage}
          emptyTitle="No stores found"
          emptyDescription="Try adjusting your store name or address search terms."
        />
      </div>
    </AppLayout>
  );
}
