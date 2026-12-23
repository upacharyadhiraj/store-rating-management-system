import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  UserPlus,
  Store,
  PlusSquare,
  Star,
  KeyRound,
  LogOut,
  X,
} from 'lucide-react';
import { ROLES, ROLE_LABELS } from '../../utils/constants';
import { useAuth } from '../../context/AuthContext';

const NAV_BY_ROLE = {
  [ROLES.SYSTEM_ADMIN]: [
    { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'Users', to: '/admin/users', icon: Users },
    { label: 'Add User', to: '/admin/users/new', icon: UserPlus },
    { label: 'Stores', to: '/admin/stores', icon: Store },
    { label: 'Add Store', to: '/admin/stores/new', icon: PlusSquare },
    { label: 'Change Password', to: '/admin/change-password', icon: KeyRound },
  ],
  [ROLES.NORMAL_USER]: [
    { label: 'Dashboard', to: '/user/dashboard', icon: LayoutDashboard },
    { label: 'Browse Stores', to: '/user/stores', icon: Store },
    { label: 'Change Password', to: '/user/change-password', icon: KeyRound },
  ],
  [ROLES.STORE_OWNER]: [
    { label: 'Dashboard', to: '/owner/dashboard', icon: LayoutDashboard },
    { label: 'My Stores', to: '/owner/stores', icon: Store },
    { label: 'Rating Submissions', to: '/owner/ratings', icon: Star },
    { label: 'Change Password', to: '/owner/change-password', icon: KeyRound },
  ],
};

export default function Sidebar({ isOpen, onClose, onRequestLogout }) {
  const { user } = useAuth();
  const navItems = NAV_BY_ROLE[user?.role] || [];

  const content = (
    <div className="flex h-full flex-col bg-slate-900 text-slate-100">
      {/* Brand Header */}
      <div className="flex h-16 items-center justify-between border-b border-slate-800 px-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
            <Star className="h-5 w-5 fill-white" />
          </div>
          <div>
            <p className="text-sm font-bold leading-none text-white">StoreRate</p>
            <p className="mt-1 text-[11px] font-medium text-indigo-300">
              {ROLE_LABELS[user?.role] || 'Workspace'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Navigation
        </p>
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/admin/users' || item.to === '/admin/stores'}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Footer Logout */}
      <div className="border-t border-slate-800 p-3">
        <button
          type="button"
          onClick={onRequestLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-rose-300"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">{content}</aside>

      {/* Mobile Drawer */}
      {isOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={onClose} />
          <aside className="relative z-50 w-64 max-w-[80vw] shadow-2xl">{content}</aside>
        </div>
      )}
    </>
  );
}
