import { Menu, Moon, Sun, LogOut, User } from 'lucide-react';
import { useTheme } from '../context/ThemeContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import Avatar from './ui/Avatar.jsx';
import SyncBadge from './SyncBadge.jsx';

export default function Topbar({ onMenu }) {
  const { theme, toggle } = useTheme();
  const { user, logout } = useAuth();

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/80 px-4 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80 sm:px-6">
      <button onClick={onMenu} className="icon-btn lg:hidden" aria-label="Open menu">
        <Menu className="h-5 w-5" />
      </button>

      <div className="hidden flex-1 sm:block">
        <SyncBadge />
      </div>
      <div className="flex-1 sm:hidden" />

      <button onClick={toggle} className="icon-btn" aria-label="Toggle theme" title="Toggle theme">
        {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
      </button>

      <div className="flex items-center gap-2.5 rounded-full border border-slate-200 py-1 pl-1 pr-3 dark:border-slate-700">
        <Avatar name={user?.name} size="sm" />
        <div className="hidden leading-tight sm:block">
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{user?.name || 'User'}</p>
          <p className="flex items-center gap-1 text-xs capitalize text-slate-400">
            <User className="h-3 w-3" />
            {user?.role || 'admin'}
          </p>
        </div>
      </div>

      <button onClick={logout} className="icon-btn" aria-label="Sign out" title="Sign out">
        <LogOut className="h-5 w-5" />
      </button>
    </header>
  );
}
