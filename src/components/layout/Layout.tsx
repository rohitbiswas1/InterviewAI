import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';
import { useApp } from '../../contexts/AppContext';

export default function Layout() {
  const { isAuthenticated } = useApp();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50/30 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800 dark:text-slate-100">
      {isAuthenticated && <Navbar />}
      <main className={isAuthenticated ? 'pt-2' : ''}>
        <Outlet />
      </main>
    </div>
  );
}
