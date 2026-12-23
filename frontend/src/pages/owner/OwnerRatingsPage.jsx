import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import AppLayout from '../../components/layout/AppLayout';
import DataTable from '../../components/common/DataTable';
import SearchBar from '../../components/common/SearchBar';
import Select from '../../components/common/Select';
import StarRating from '../../components/common/StarRating';
import ErrorAlert from '../../components/common/ErrorAlert';
import { ownerApi } from '../../api/ownerApi';
import { extractErrorMessage, formatDateTime } from '../../utils/formatters';

export default function OwnerRatingsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialStoreId = searchParams.get('storeId') || '';

  const [ratings, setRatings] = useState([]);
  const [stores, setStores] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [storeId, setStoreId] = useState(initialStoreId);
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [page, setPage] = useState(1);

  useEffect(() => {
    async function loadStores() {
      try {
        const res = await ownerApi.getStores({ limit: 100 });
        setStores(res.data.stores || []);
      } catch {
        // Non-blocking
      }
    }
    loadStores();
  }, []);

  const fetchRatings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 10, sortBy, sortOrder };
      if (search.trim()) params.search = search.trim();
      if (storeId) params.storeId = storeId;

      const res = await ownerApi.getRatings(params);
      setRatings(res.data.ratings || []);
      setPagination(res.data.pagination || null);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to fetch ratings.'));
    } finally {
      setLoading(false);
    }
  }, [page, sortBy, sortOrder, search, storeId]);

  useEffect(() => {
    const timer = setTimeout(fetchRatings, 250);
    return () => clearTimeout(timer);
  }, [fetchRatings]);

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
    setPage(1);
  };

  const handleStoreChange = (e) => {
    const nextStoreId = e.target.value;
    setStoreId(nextStoreId);
    setPage(1);
    if (nextStoreId) {
      setSearchParams({ storeId: nextStoreId });
    } else {
      setSearchParams({});
    }
  };

  const columns = [
    {
      key: 'userName',
      label: 'Customer Name',
      sortable: true,
      render: (row) => <span className="font-medium text-slate-900">{row.userName}</span>,
    },
    {
      key: 'userEmail',
      label: 'Email',
      sortable: true,
      render: (row) => <span className="text-slate-600">{row.userEmail}</span>,
    },
    {
      key: 'storeName',
      label: 'Store',
      sortable: true,
      render: (row) => <span className="text-slate-700">{row.storeName}</span>,
    },
    {
      key: 'rating',
      label: 'Rating',
      sortable: true,
      render: (row) => <StarRating value={row.rating} size="sm" showValue />,
    },
    {
      key: 'createdAt',
      label: 'Submitted On',
      sortable: true,
      render: (row) => (
        <span className="whitespace-nowrap text-xs text-slate-500">
          {formatDateTime(row.createdAt)}
        </span>
      ),
    },
  ];

  return (
    <AppLayout title="Rating Submissions">
      <div className="space-y-5">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Customer Rating Submissions</h2>
          <p className="text-sm text-slate-500">
            See every user who submitted a rating for your stores.
          </p>
        </div>

        <ErrorAlert message={error} onDismiss={() => setError('')} />

        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-card sm:flex-row sm:items-center">
          <SearchBar
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            placeholder="Search by customer name, email, or store..."
            className="sm:flex-1"
          />
          <div className="sm:w-64">
            <Select
              id="filter-owner-store"
              value={storeId}
              onChange={handleStoreChange}
              options={stores.map((s) => ({ value: s.id, label: s.name }))}
              placeholder="All My Stores"
            />
          </div>
        </div>

        <DataTable
          columns={columns}
          data={ratings}
          loading={loading}
          sortBy={sortBy}
          sortOrder={sortOrder}
          onSort={handleSort}
          pagination={pagination}
          onPageChange={setPage}
          emptyTitle="No rating submissions yet"
          emptyDescription="Once customers rate your stores, their feedback will appear here."
        />
      </div>
    </AppLayout>
  );
}
