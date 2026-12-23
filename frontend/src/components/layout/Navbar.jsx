import { Menu, LogOut } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ROLE_BADGE_VARIANTS, ROLE_LABELS } from '../../utils/constants';
import { getInitials } from '../../utils/formatters';
import Badge from '../common/Badge';

export default function Navbar({ onMenuClick, title, onRequestLogout }) {
  const { user } = useAuth();

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <h1 className="truncate text-base font-semibold text-slate-900 sm:text-lg">
          {title || 'Store Rating Management System'}
        </h1>
      </div>

      <div className="flex items-center gap-3">
        <div className="hidden text-right sm:block">
          <p className="max-w-[200px] truncate text-sm font-medium text-slate-900">
            {user?.name}
          </p>
          <div className="mt-0.5 flex items-center justify-end gap-1.5">
            <Badge variant={ROLE_BADGE_VARIANTS[user?.role] || 'slate'}>
              {ROLE_LABELS[user?.role] || user?.role}
            </Badge>
          </div>
        </div>

        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">
          {getInitials(user?.name)}
        </div>

        <button
          type="button"
          onClick={onRequestLogout}
          className="hidden items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 sm:inline-flex"
        >
          <LogOut className="h-3.5 w-3.5" />
          Logout
        </button>
      </div>
    </header>
  );
}
