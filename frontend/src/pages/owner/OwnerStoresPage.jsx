import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import AppLayout from '../../components/layout/AppLayout';
import DataTable from '../../components/common/DataTable';
import SearchBar from '../../components/common/SearchBar';
import StarRating from '../../components/common/StarRating';
import ErrorAlert from '../../components/common/ErrorAlert';
import { ownerApi } from '../../api/ownerApi';
import { extractErrorMessage } from '../../utils/formatters';

export default function OwnerStoresPage() {
  const [stores, setStores] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [page, setPage] = useState(1);

  const fetchStores = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 10, sortBy, sortOrder };
      if (search.trim()) params.search = search.trim();

      const res = await ownerApi.getStores(params);
      setStores(res.data.stores || []);
      setPagination(res.data.pagination || null);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load your stores.'));
    } finally {
      setLoading(false);
    }
  }, [page, sortBy, sortOrder, search]);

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

  const columns = [
    {
      key: 'name',
      label: 'Store Name',
      sortable: true,
      render: (row) => (
        <div>
          <p className="font-semibold text-slate-900">{row.name}</p>
          <p className="text-xs text-slate-400">{row.email}</p>
        </div>
      ),
    },
    {
      key: 'address',
      label: 'Address',
      sortable: true,
      render: (row) => <p className="max-w-xs truncate text-xs text-slate-600">{row.address}</p>,
    },
    {
      key: 'averageRating',
      label: 'Average Rating',
      sortable: true,
      render: (row) => <StarRating value={row.averageRating} size="sm" showValue />,
    },
    {
      key: 'ratingCount',
      label: 'Total Ratings',
      sortable: true,
      render: (row) => (
        <span className="font-semibold text-slate-800">{row.ratingCount}</span>
      ),
    },
    {
      key: 'actions',
      label: 'Feedback',
      className: 'text-right',
      cellClassName: 'text-right',
      render: (row) => (
        <Link
          to={`/owner/ratings?storeId=${row.id}`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
        >
          <Star className="h-3.5 w-3.5" />
          View Ratings
        </Link>
      ),
    },
  ];

  return (
    <AppLayout title="My Stores">
      <div className="space-y-5">
        <div>
          <h2 className="text-xl font-bold text-slate-900">My Assigned Stores</h2>
          <p className="text-sm text-slate-500">
            Review performance and average ratings for every store assigned to your account.
          </p>
        </div>

        <ErrorAlert message={error} onDismiss={() => setError('')} />

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-card">
          <SearchBar
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            placeholder="Search your stores by name, email, or address..."
          />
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
          emptyTitle="No stores assigned"
          emptyDescription="Stores assigned to your account by an administrator will appear here."
        />
      </div>
    </AppLayout>
  );
}
