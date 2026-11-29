import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Sparkles,
  ShieldCheck,
  Zap,
  Smartphone,
} from 'lucide-react';
import Button from '../ui/Button';
import Badge from '../ui/Badge';

const SAMPLE_TRANSFERS = [
  { from: 'Aman', to: 'Rahul', amount: '₹2,000', initials: 'AM', status: 'Pending' },
  { from: 'Parth', to: 'Rahul', amount: '₹1,500', initials: 'PA', status: 'Paid via UPI' },
  { from: 'Rohan', to: 'Rahul', amount: '₹1,500', initials: 'RO', status: 'Confirmed' },
];

export default function HeroSection() {
  return (
    <section className="relative overflow-hidden border-b border-slate-200/70 bg-gradient-to-b from-indigo-50/60 via-white to-slate-50 dark:border-slate-800/80 dark:from-indigo-950/25 dark:via-slate-950 dark:to-slate-950">
      {/* Subtle decorative radial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 h-96 w-[44rem] -translate-x-1/2 rounded-full bg-indigo-500/10 blur-3xl dark:bg-indigo-500/15"
      />

      <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:py-24">
        {/* Left Column */}
        <div className="lg:col-span-6 space-y-6">
          <Badge tone="indigo" className="px-3 py-1">
            <Sparkles className="h-3.5 w-3.5" />
            Smart Group Trip Expense Tracker
          </Badge>

          <h1 className="font-display text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-[3.25rem] lg:leading-[1.1] dark:text-white">
            Split every trip bill fairly.{' '}
            <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent dark:from-indigo-400 dark:to-violet-400">
              Settle in minimal transfers.
            </span>
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
            Going to Goa with 15 friends? Track hotels, dinners, fuel, and multi-payer bills in one
            place. TripSplit computes exact paise-level shares and simplifies 30 tangled debts into a
            handful of clean UPI payments.
          </p>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link to="/signup">
              <Button size="lg" className="w-full sm:w-auto">
                Start splitting free
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <a href="#preview">
              <Button variant="secondary" size="lg" className="w-full sm:w-auto">
                Explore live preview
              </Button>
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-emerald-500" />
              Exact paise precision
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Zap className="h-4 w-4 text-indigo-500" />
              Min-transactions algorithm
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Smartphone className="h-4 w-4 text-violet-500" />
              UPI &amp; WhatsApp ready
            </span>
          </div>
        </div>

        {/* Right Column: Fintech Summary Card */}
        <div className="lg:col-span-6">
          <div className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xl shadow-slate-900/5 sm:p-6 dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/30">
            {/* Trip Card Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                  Active Trip · 15 Friends
                </p>
                <h2 className="mt-0.5 font-display text-lg font-bold text-slate-900 dark:text-white">
                  Goa Trip 2026
                </h2>
              </div>
              <Badge tone="emerald">Ongoing</Badge>
            </div>

            {/* KPI Row */}
            <div className="mt-4 grid grid-cols-3 gap-3">
              <div className="rounded-2xl bg-slate-50 p-3.5 dark:bg-slate-800/60">
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Total Spend
                </p>
                <p className="font-money mt-1 text-base font-bold text-slate-900 sm:text-lg dark:text-white">
                  ₹48,500
                </p>
              </div>
              <div className="rounded-2xl bg-emerald-50/70 p-3.5 dark:bg-emerald-950/30">
                <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                  Rahul Receives
                </p>
                <p className="font-money mt-1 text-base font-bold text-emerald-600 sm:text-lg dark:text-emerald-400">
                  +₹5,000
                </p>
              </div>
              <div className="rounded-2xl bg-indigo-50/70 p-3.5 dark:bg-indigo-950/30">
                <p className="text-[11px] font-medium text-indigo-700 dark:text-indigo-300">
                  Simplified To
                </p>
                <p className="font-money mt-1 text-base font-bold text-indigo-600 sm:text-lg dark:text-indigo-400">
                  3 Transfers
                </p>
              </div>
            </div>

            {/* Smart Settlement Preview List */}
            <div className="mt-5">
              <div className="mb-2.5 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Smart Settlement Plan
                </span>
                <span className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                  Saved 11 extra transfers
                </span>
              </div>

              <div className="space-y-2.5">
                {SAMPLE_TRANSFERS.map((item) => (
                  <div
                    key={item.from}
                    className="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50/70 px-3.5 py-3 dark:border-slate-800 dark:bg-slate-800/40"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                        {item.initials}
                      </div>
                      <div className="text-sm">
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {item.from}
                        </span>{' '}
                        <span className="text-slate-400">→</span>{' '}
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {item.to}
                        </span>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{item.status}</p>
                      </div>
                    </div>
                    <span className="font-money text-sm font-bold text-slate-900 dark:text-white">
                      {item.amount}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between rounded-xl bg-slate-900 px-4 py-2.5 text-xs text-slate-200 dark:bg-slate-800">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Sum of all net balances = ₹0.00
              </span>
              <span className="font-medium text-indigo-300">Auto-balanced</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

