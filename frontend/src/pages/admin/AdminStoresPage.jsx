import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PlusSquare, SlidersHorizontal, UserCog } from 'lucide-react';
import AppLayout from '../../components/layout/AppLayout';
import DataTable from '../../components/common/DataTable';
import SearchBar from '../../components/common/SearchBar';
import StarRating from '../../components/common/StarRating';
import ErrorAlert from '../../components/common/ErrorAlert';
import Modal from '../../components/common/Modal';
import Select from '../../components/common/Select';
import Button from '../../components/common/Button';
import { adminApi } from '../../api/adminApi';
import { ROLES } from '../../utils/constants';
import { extractErrorMessage } from '../../utils/formatters';

export default function AdminStoresPage() {
  const [stores, setStores] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [search, setSearch] = useState('');
  const [nameFilter, setNameFilter] = useState('');
  const [emailFilter, setEmailFilter] = useState('');
  const [addressFilter, setAddressFilter] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [page, setPage] = useState(1);

  // Reassign owner modal state
  const [owners, setOwners] = useState([]);
  const [editingStore, setEditingStore] = useState(null);
  const [selectedOwnerId, setSelectedOwnerId] = useState('');
  const [savingOwner, setSavingOwner] = useState(false);

  const fetchStores = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 10, sortBy, sortOrder };
      if (search.trim()) params.search = search.trim();
      if (nameFilter.trim()) params.name = nameFilter.trim();
      if (emailFilter.trim()) params.email = emailFilter.trim();
      if (addressFilter.trim()) params.address = addressFilter.trim();

      const res = await adminApi.getStores(params);
      setStores(res.data.stores);
      setPagination(res.data.pagination);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to fetch stores.'));
    } finally {
      setLoading(false);
    }
  }, [page, sortBy, sortOrder, search, nameFilter, emailFilter, addressFilter]);

  useEffect(() => {
    const timer = setTimeout(fetchStores, 250);
    return () => clearTimeout(timer);
  }, [fetchStores]);

  useEffect(() => {
    async function loadOwners() {
      try {
        const res = await adminApi.getUsers({ role: ROLES.STORE_OWNER, limit: 100 });
        setOwners(res.data.users || []);
      } catch {
        // Non-blocking until reassign modal opens
      }
    }
    loadOwners();
  }, []);

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
    setPage(1);
  };

  const openReassignModal = (store) => {
    setEditingStore(store);
    setSelectedOwnerId(store.ownerId || '');
  };

  const handleReassignOwner = async () => {
    if (!editingStore || !selectedOwnerId) return;
    setSavingOwner(true);
    setError('');
    try {
      await adminApi.reassignStoreOwner(editingStore.id, selectedOwnerId);
      setSuccess(`Owner updated for "${editingStore.name}".`);
      setEditingStore(null);
      await fetchStores();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to update store owner.'));
    } finally {
      setSavingOwner(false);
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Store Name',
      sortable: true,
      render: (row) => (
        <div className="min-w-[180px]">
          <p className="font-medium text-slate-900">{row.name}</p>
        </div>
      ),
    },
    {
      key: 'email',
      label: 'Email',
      sortable: true,
      render: (row) => <span className="text-slate-600">{row.email}</span>,
    },
    {
      key: 'address',
      label: 'Address',
      sortable: true,
      render: (row) => (
        <p className="max-w-xs truncate text-xs text-slate-600" title={row.address}>
          {row.address}
        </p>
      ),
    },
    {
      key: 'owner',
      label: 'Assigned Owner',
      render: (row) => (
        <div className="min-w-[150px]">
          <p className="text-xs font-medium text-slate-800">{row.owner?.name || '—'}</p>
          <p className="text-[11px] text-slate-400">{row.owner?.email}</p>
        </div>
      ),
    },
    {
      key: 'averageRating',
      label: 'Rating',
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
      key: 'actions',
      label: 'Actions',
      className: 'text-right',
      cellClassName: 'text-right',
      render: (row) => (
        <button
          type="button"
          onClick={() => openReassignModal(row)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
        >
          <UserCog className="h-3.5 w-3.5" />
          Assign Owner
        </button>
      ),
    },
  ];

  return (
    <AppLayout title="Store Management">
      <div className="space-y-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Registered Stores</h2>
            <p className="text-sm text-slate-500">
              Manage all registered stores, owners, and average ratings.
            </p>
          </div>
          <Link
            to="/admin/stores/new"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700"
          >
            <PlusSquare className="h-4 w-4" />
            Add Store
          </Link>
        </div>

        <ErrorAlert message={success} variant="success" onDismiss={() => setSuccess('')} />
        <ErrorAlert message={error} onDismiss={() => setError('')} />

        {/* Filter Bar */}
        <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-card">
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <SearchBar
              value={search}
              onChange={(val) => {
                setSearch(val);
                setPage(1);
              }}
              placeholder="Search stores by name, email, or address..."
              className="md:flex-1"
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
              Filters
            </button>
          </div>

          {showFilters && (
            <div className="grid gap-3 border-t border-slate-100 pt-3 sm:grid-cols-4">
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
                placeholder="Filter by email..."
                value={emailFilter}
                onChange={(e) => {
                  setEmailFilter(e.target.value);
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
                  setEmailFilter('');
                  setAddressFilter('');
                  setPage(1);
                }}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100"
              >
                Reset All Filters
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
          emptyDescription="Add a new store or adjust your search criteria."
        />
      </div>

      {/* Assign Owner Modal */}
      <Modal
        isOpen={Boolean(editingStore)}
        onClose={() => setEditingStore(null)}
        title="Assign Store Owner"
        subtitle={editingStore?.name}
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <Select
            id="reassign-owner"
            label="Select Store Owner"
            value={selectedOwnerId}
            onChange={(e) => setSelectedOwnerId(e.target.value)}
            options={owners.map((o) => ({
              value: o.id,
              label: `${o.name} (${o.email})`,
            }))}
            placeholder="Choose a store owner..."
            required
          />
          <div className="flex justify-end gap-2.5 pt-2">
            <Button variant="secondary" onClick={() => setEditingStore(null)} disabled={savingOwner}>
              Cancel
            </Button>
            <Button
              onClick={handleReassignOwner}
              loading={savingOwner}
              disabled={!selectedOwnerId}
            >
              Save Assignment
            </Button>
          </div>
        </div>
      </Modal>
    </AppLayout>
  );
}
