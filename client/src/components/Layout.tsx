import { Outlet, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useStore } from '../stores/appStore';
import { useState } from 'react';
import {
  Code2, Search, Plus, Settings, LogOut, Menu, Sun, Moon, Tag,
} from 'lucide-react';

export default function Layout() {
  const { user, logout, isAuthenticated } = useAuth();
  const { sidebarOpen, toggleSidebar, searchQuery, setSearchQuery } = useStore();
  const navigate = useNavigate();
  const [theme, setTheme] = useState<'light' | 'dark'>(
    () => (localStorage.getItem('quiver_theme') as 'light' | 'dark') || 'light'
  );

  const toggleTheme = () => {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    localStorage.setItem('quiver_theme', next);
    document.documentElement.classList.toggle('dark', next === 'dark');
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  return (
    <div className="h-screen flex flex-col">
      <header className="h-12 border-b border-gray-200 dark:border-gray-700 flex items-center px-4 gap-3 bg-white dark:bg-gray-800 shrink-0">
        <button onClick={toggleSidebar} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded">
          <Menu size={18} />
        </button>
        <Link to="/" className="flex items-center gap-2 font-bold text-quiver-600">
          <Code2 size={20} /> Quiver
        </Link>
        <form onSubmit={handleSearch} className="flex-1 max-w-md">
          <div className="relative">
            <Search size={14} className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search snippets..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-sm border border-gray-200 dark:border-gray-600 rounded-md bg-gray-50 dark:bg-gray-700 focus:outline-none focus:ring-1 focus:ring-quiver-500"
            />
          </div>
        </form>
        <div className="flex items-center gap-2 ml-auto">
          <button onClick={toggleTheme} className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded">
            {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
          </button>
          {isAuthenticated ? (
            <>
              <Link to="/snippets/new" className="flex items-center gap-1 px-3 py-1.5 bg-quiver-600 text-white text-sm rounded-md hover:bg-quiver-700">
                <Plus size={14} /> New
              </Link>
              <Link to="/settings" className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded">
                <Settings size={16} />
              </Link>
              <button onClick={logout} className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded">
                <LogOut size={16} />
              </button>
              <span className="text-sm text-gray-500">{user?.displayName}</span>
            </>
          ) : (
            <Link to="/login" className="px-3 py-1.5 bg-quiver-600 text-white text-sm rounded-md hover:bg-quiver-700">
              Login
            </Link>
          )}
        </div>
      </header>
      <div className="flex flex-1 overflow-hidden">
        {sidebarOpen && (
          <aside className="w-60 border-r border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 overflow-y-auto shrink-0">
            <nav className="p-3 space-y-1">
              <Link to="/" className="flex items-center gap-2 px-3 py-2 text-sm rounded-md hover:bg-gray-200 dark:hover:bg-gray-700">
                <Code2 size={16} /> All Snippets
              </Link>
              <Link to="/tags" className="flex items-center gap-2 px-3 py-2 text-sm rounded-md hover:bg-gray-200 dark:hover:bg-gray-700">
                <Tag size={16} /> Tags
              </Link>
            </nav>
          </aside>
        )}
        <main className="flex-1 overflow-y-auto bg-white dark:bg-gray-900">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
