import { useState } from 'react';
import {
  LayoutDashboard,
  ArrowLeftRight,
  ReceiptIndianRupee,
  Users,
  TrendingUp,
  CheckCircle2,
} from 'lucide-react';
import Badge from '../ui/Badge';
import Button from '../ui/Button';

const CATEGORY_BREAKDOWN = [
  { name: 'Hotel / Accommodation', amount: '₹24,000', percent: 49, color: 'bg-indigo-600' },
  { name: 'Food & Drinks', amount: '₹12,500', percent: 26, color: 'bg-emerald-500' },
  { name: 'Fuel & Travel', amount: '₹8,000', percent: 17, color: 'bg-amber-500' },
  { name: 'Activities & Tickets', amount: '₹4,000', percent: 8, color: 'bg-violet-500' },
];

const MEMBER_BALANCES = [
  { name: 'Rahul', paid: '₹22,000', share: '₹8,000', net: '+₹14,000', positive: true },
  { name: 'Aman', paid: '₹12,500', share: '₹8,000', net: '+₹4,500', positive: true },
  { name: 'Parth', paid: '₹8,000', share: '₹14,000', net: '-₹6,000', positive: false },
  { name: 'Rohan', paid: '₹6,000', share: '₹18,500', net: '-₹12,500', positive: false },
];

const INITIAL_SETTLEMENTS = [
  { id: 1, from: 'Rohan', to: 'Rahul', amount: '₹12,500', paid: false },
  { id: 2, from: 'Parth', to: 'Aman', amount: '₹4,500', paid: true },
  { id: 3, from: 'Parth', to: 'Rahul', amount: '₹1,500', paid: false },
];

export default function DashboardPreviewSection() {
  const [activeTab, setActiveTab] = useState('overview');
  const [settlements, setSettlements] = useState(INITIAL_SETTLEMENTS);

  const toggleSamplePaid = (id) => {
    setSettlements((prev) =>
      prev.map((row) => (row.id === id ? { ...row, paid: !row.paid } : row))
    );
  };

  return (
    <section id="preview" className="py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            Interactive Workspace Preview
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
            Clarity at a glance for every trip
          </h2>
          <p className="mt-3 text-base text-slate-600 dark:text-slate-300">
            Switch tabs below to preview live balances, category analytics, and smart settlement
            actions.
          </p>
        </div>

        {/* App Frame */}
        <div className="mt-10 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/5 dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/40">
          {/* Mock Window Chrome + Tabs */}
          <div className="flex flex-col gap-4 border-b border-slate-200 bg-slate-50/80 px-5 py-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-950/60">
            <div className="flex items-center gap-3">
              <div className="flex gap-1.5">
                <span className="h-3 w-3 rounded-full bg-rose-400" />
                <span className="h-3 w-3 rounded-full bg-amber-400" />
                <span className="h-3 w-3 rounded-full bg-emerald-400" />
              </div>
              <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                Manali Vacation · 4 Days
              </span>
              <Badge tone="indigo">INR ₹</Badge>
            </div>

            <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setActiveTab('overview')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  activeTab === 'overview'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                Overview &amp; Balances
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('settlements')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  activeTab === 'settlements'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                <ArrowLeftRight className="h-3.5 w-3.5" />
                Smart Settlements
              </button>
            </div>
          </div>

          {/* Preview Body */}
          <div className="p-5 sm:p-7">
            {/* Top KPI Cards */}
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-slate-200/80 p-4 dark:border-slate-800">
                <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                  <span>Total Trip Expenses</span>
                  <ReceiptIndianRupee className="h-4 w-4 text-indigo-500" />
                </div>
                <p className="font-money mt-2 text-2xl font-bold text-slate-900 dark:text-white">
                  ₹48,500
                </p>
                <p className="mt-1 text-xs text-slate-500">18 expenses recorded</p>
              </div>

              <div className="rounded-2xl border border-slate-200/80 p-4 dark:border-slate-800">
                <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                  <span>Participants</span>
                  <Users className="h-4 w-4 text-emerald-500" />
                </div>
                <p className="font-money mt-2 text-2xl font-bold text-slate-900 dark:text-white">
                  4 Friends
                </p>
                <p className="mt-1 text-xs text-slate-500">All active on trip</p>
              </div>

              <div className="rounded-2xl border border-slate-200/80 p-4 dark:border-slate-800">
                <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                  <span>Top Spender</span>
                  <TrendingUp className="h-4 w-4 text-amber-500" />
                </div>
                <p className="font-money mt-2 text-2xl font-bold text-slate-900 dark:text-white">
                  Rahul
                </p>
                <p className="mt-1 text-xs text-emerald-600 dark:text-emerald-400">
                  Paid ₹22,000 total
                </p>
              </div>
            </div>

            {activeTab === 'overview' ? (
              <div className="mt-6 grid gap-6 lg:grid-cols-2">
                {/* Category Breakdown */}
                <div className="rounded-2xl border border-slate-200/80 p-5 dark:border-slate-800">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Spending by Category
                  </h3>
                  <div className="mt-4 space-y-4">
                    {CATEGORY_BREAKDOWN.map((cat) => (
                      <div key={cat.name} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-slate-700 dark:text-slate-300">
                            {cat.name}
                          </span>
                          <span className="font-money font-semibold text-slate-900 dark:text-white">
                            {cat.amount} ({cat.percent}%)
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                          <div
                            className={`h-full rounded-full ${cat.color}`}
                            style={{ width: `${cat.percent}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Member Balance Table */}
                <div className="rounded-2xl border border-slate-200/80 p-5 dark:border-slate-800">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Live Participant Balances
                  </h3>
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                          <th className="pb-2 font-medium">Member</th>
                          <th className="pb-2 text-right font-medium">Paid</th>
                          <th className="pb-2 text-right font-medium">Share</th>
                          <th className="pb-2 text-right font-medium">Net</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                        {MEMBER_BALANCES.map((m) => (
                          <tr key={m.name}>
                            <td className="py-3 font-medium text-slate-900 dark:text-white">
                              {m.name}
                            </td>
                            <td className="font-money py-3 text-right text-slate-600 dark:text-slate-300">
                              {m.paid}
                            </td>
                            <td className="font-money py-3 text-right text-slate-600 dark:text-slate-300">
                              {m.share}
                            </td>
                            <td
                              className={`font-money py-3 text-right font-semibold ${
                                m.positive
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-rose-600 dark:text-rose-400'
                              }`}
                            >
                              {m.net}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-6 rounded-2xl border border-slate-200/80 p-5 dark:border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                      Optimized Settlement Transfers
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Click a button below to preview marking a settlement as paid.
                    </p>
                  </div>
                  <Badge tone="indigo">Min-Cash-Flow Active</Badge>
                </div>

                <div className="mt-4 space-y-3">
                  {settlements.map((row) => (
                    <div
                      key={row.id}
                      className="flex flex-col gap-3 rounded-2xl border border-slate-200/70 bg-slate-50/70 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-800/40"
                    >
                      <div className="flex items-center gap-3">
                        <CheckCircle2
                          className={`h-5 w-5 ${
                            row.paid ? 'text-emerald-500' : 'text-slate-300 dark:text-slate-600'
                          }`}
                        />
                        <div>
                          <p className="text-sm font-semibold text-slate-900 dark:text-white">
                            {row.from} <span className="text-slate-400">→ Pay</span> {row.to}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {row.paid ? 'Paid via UPI · Confirmed' : 'Pending transfer'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-3 sm:justify-end">
                        <span className="font-money text-base font-bold text-slate-900 dark:text-white">
                          {row.amount}
                        </span>
                        <Button
                          size="sm"
                          variant={row.paid ? 'secondary' : 'primary'}
                          onClick={() => toggleSamplePaid(row.id)}
                        >
                          {row.paid ? 'Undo' : 'Mark Paid'}
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

