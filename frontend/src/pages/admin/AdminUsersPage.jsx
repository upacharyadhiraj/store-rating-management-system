import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, UserPlus, SlidersHorizontal } from 'lucide-react';
import AppLayout from '../../components/layout/AppLayout';
import DataTable from '../../components/common/DataTable';
import SearchBar from '../../components/common/SearchBar';
import Select from '../../components/common/Select';
import Badge from '../../components/common/Badge';
import ErrorAlert from '../../components/common/ErrorAlert';
import StarRating from '../../components/common/StarRating';
import { adminApi } from '../../api/adminApi';
import { ROLES, ROLE_BADGE_VARIANTS, ROLE_LABELS } from '../../utils/constants';
import { extractErrorMessage } from '../../utils/formatters';

const ROLE_FILTER_OPTIONS = [
  { value: ROLES.SYSTEM_ADMIN, label: 'System Admin' },
  { value: ROLES.NORMAL_USER, label: 'Normal User' },
  { value: ROLES.STORE_OWNER, label: 'Store Owner' },
];

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [nameFilter, setNameFilter] = useState('');
  const [emailFilter, setEmailFilter] = useState('');
  const [addressFilter, setAddressFilter] = useState('');
  const [role, setRole] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [page, setPage] = useState(1);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {
        page,
        limit: 10,
        sortBy,
        sortOrder,
      };
      if (search.trim()) params.search = search.trim();
      if (nameFilter.trim()) params.name = nameFilter.trim();
      if (emailFilter.trim()) params.email = emailFilter.trim();
      if (addressFilter.trim()) params.address = addressFilter.trim();
      if (role) params.role = role;

      const res = await adminApi.getUsers(params);
      setUsers(res.data.users);
      setPagination(res.data.pagination);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to fetch users.'));
    } finally {
      setLoading(false);
    }
  }, [page, sortBy, sortOrder, search, nameFilter, emailFilter, addressFilter, role]);

  useEffect(() => {
    const timer = setTimeout(fetchUsers, 250);
    return () => clearTimeout(timer);
  }, [fetchUsers]);

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
    setPage(1);
  };

  const resetFilters = () => {
    setSearch('');
    setNameFilter('');
    setEmailFilter('');
    setAddressFilter('');
    setRole('');
    setPage(1);
  };

  const columns = [
    {
      key: 'name',
      label: 'Name',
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
      key: 'role',
      label: 'Role',
      sortable: true,
      render: (row) => (
        <Badge variant={ROLE_BADGE_VARIANTS[row.role]}>{ROLE_LABELS[row.role]}</Badge>
      ),
    },
    {
      key: 'ownerAverageRating',
      label: 'Owner Avg Rating',
      render: (row) =>
        row.role === ROLES.STORE_OWNER ? (
          <div className="whitespace-nowrap">
            <StarRating value={row.ownerAverageRating} size="sm" showValue />
            <p className="text-[11px] text-slate-400">
              {row.storeCount} {row.storeCount === 1 ? 'store' : 'stores'} · {row.ownerTotalRatings}{' '}
              {row.ownerTotalRatings === 1 ? 'rating' : 'ratings'}
            </p>
          </div>
        ) : (
          <span className="text-xs text-slate-400">N/A</span>
        ),
    },
    {
      key: 'actions',
      label: 'Actions',
      className: 'text-right',
      cellClassName: 'text-right',
      render: (row) => (
        <Link
          to={`/admin/users/${row.id}`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
        >
          <Eye className="h-3.5 w-3.5" />
          Details
        </Link>
      ),
    },
  ];

  return (
    <AppLayout title="User Management">
      <div className="space-y-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-bold text-slate-900">All Users</h2>
            <p className="text-sm text-slate-500">
              Search, filter, sort, and inspect user accounts across all roles.
            </p>
          </div>
          <Link
            to="/admin/users/new"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700"
          >
            <UserPlus className="h-4 w-4" />
            Add User
          </Link>
        </div>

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
              placeholder="Quick search by name, email, or address..."
              className="md:flex-1"
            />
            <div className="flex gap-2.5">
              <div className="w-44">
                <Select
                  id="filter-role"
                  value={role}
                  onChange={(e) => {
                    setRole(e.target.value);
                    setPage(1);
                  }}
                  options={ROLE_FILTER_OPTIONS}
                  placeholder="All Roles"
                />
              </div>
              <button
                type="button"
                onClick={() => setShowFilters((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                  showFilters
                    ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Filters
              </button>
            </div>
          </div>

          {showFilters && (
            <div className="grid gap-3 border-t border-slate-100 pt-3 sm:grid-cols-4">
              <input
                type="text"
                placeholder="Filter by name..."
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
                onClick={resetFilters}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100"
              >
                Reset All Filters
              </button>
            </div>
          )}
        </div>

        <DataTable
          columns={columns}
          data={users}
          loading={loading}
          sortBy={sortBy}
          sortOrder={sortOrder}
          onSort={handleSort}
          pagination={pagination}
          onPageChange={setPage}
          emptyTitle="No users match your filters"
          emptyDescription="Try clearing the search query or selecting a different role filter."
        />
      </div>
    </AppLayout>
  );
}
