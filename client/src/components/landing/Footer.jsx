import { Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200/80 bg-white py-10 dark:border-slate-800 dark:bg-slate-950">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <Wallet className="h-4 w-4" />
          </div>
          <span className="font-display text-sm font-bold text-slate-900 dark:text-white">
            TripSplit
          </span>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400">
          © {new Date().getFullYear()} TripSplit. Smart group expense tracking &amp; min-cash-flow
          settlements.
        </p>

        <div className="flex items-center gap-5 text-xs font-medium text-slate-600 dark:text-slate-400">
          <a href="#features" className="hover:text-indigo-600 dark:hover:text-indigo-400">
            Features
          </a>
          <a href="#how-it-works" className="hover:text-indigo-600 dark:hover:text-indigo-400">
            How it works
          </a>
          <Link to="/login" className="hover:text-indigo-600 dark:hover:text-indigo-400">
            Log in
          </Link>
        </div>
      </div>
    </footer>
  );
}

