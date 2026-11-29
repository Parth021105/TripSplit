import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  AreaChart,
  Area,
  Legend,
} from 'recharts';
import {
  Wallet,
  Users,
  Receipt,
  ArrowUpRight,
  Download,
  Printer,
  Award,
  CheckCircle2,
} from 'lucide-react';
import Card from '../ui/Card';
import Button from '../ui/Button';
import Badge from '../ui/Badge';
import { formatCurrency } from '../../utils/currency';
import { exportTripToCsv, printTripPdfReport } from '../../utils/exportAndShare';

const CHART_COLORS = [
  '#4F46E5',
  '#10B981',
  '#F59E0B',
  '#EC4899',
  '#0EA5E9',
  '#8B5CF6',
  '#F97316',
  '#14B8A6',
  '#64748B',
];

export default function OverviewAnalyticsTab({
  trip,
  balances = [],
  myBalance = null,
  analytics = {},
  expenses = [],
  suggestedPlan = [],
  balanceChecksum = 0,
  onQuickAddExpense,
}) {
  const cur = trip.currency || 'INR';
  const categoryData = (analytics.categoryBreakdown || []).map((c) => ({
    name: c.category,
    value: c.amountPaise / 100,
    amountPaise: c.amountPaise,
    percentage: c.percentage,
  }));

  const participantChartData = balances.map((b) => ({
    name: b.name.split(' ')[0],
    Paid: b.totalPaidPaise / 100,
    Share: b.totalSharePaise / 100,
  }));

  const dailyData = (analytics.dailyTimeline || []).map((d) => ({
    date: new Date(d.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
    Spend: d.amountPaise / 100,
  }));

  const topSpenders = analytics.topSpenders || [];

  const myContribution = myBalance?.totalPaidPaise || 0;
  const myNet = myBalance?.netBalancePaise || 0;
  const myOwes = myBalance?.owesPaise || 0;
  const myReceives = myBalance?.receivesPaise || 0;

  return (
    <div className="space-y-6">
      {/* Action / Export Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Badge tone={balanceChecksum === 0 ? 'emerald' : 'amber'}>
            <CheckCircle2 className="h-3.5 w-3.5" />
            Ledger Checksum: {formatCurrency(balanceChecksum, cur)}
          </Badge>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => exportTripToCsv({ trip, expenses, balances })}
          >
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() =>
              printTripPdfReport({ trip, expenses, balances, suggestedPlan })
            }
          >
            <Printer className="h-4 w-4" />
            Print / PDF
          </Button>
          <Button size="sm" onClick={onQuickAddExpense}>
            + Add Expense
          </Button>
        </div>
      </div>

      {/* Top Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Total Expenses</span>
            <Wallet className="h-4 w-4 text-indigo-500" />
          </div>
          <p className="font-money mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {formatCurrency(trip.totalExpensePaise || 0, cur)}
          </p>
          <p className="mt-1 text-xs text-slate-500">{trip.expenseCount || 0} bills recorded</p>
        </Card>

        <Card>
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Total Members</span>
            <Users className="h-4 w-4 text-sky-500" />
          </div>
          <p className="font-money mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {trip.participantCount || balances.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">Active trip participants</p>
        </Card>

        <Card>
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Your Total Contribution</span>
            <Receipt className="h-4 w-4 text-amber-500" />
          </div>
          <p className="font-money mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {formatCurrency(myContribution, cur)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Your Share: {formatCurrency(myBalance?.totalSharePaise || 0, cur)}
          </p>
        </Card>

        <Card>
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Your Net Balance</span>
            <Badge tone={myNet > 0 ? 'emerald' : myNet < 0 ? 'rose' : 'slate'}>
              {myNet > 0 ? 'Receives' : myNet < 0 ? 'Owes' : 'Settled'}
            </Badge>
          </div>
          <p
            className={`font-money mt-2 text-2xl font-bold ${
              myNet > 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : myNet < 0
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-slate-900 dark:text-white'
            }`}
          >
            {myNet > 0 ? '+' : ''}
            {formatCurrency(myNet, cur)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Owe: {formatCurrency(myOwes, cur, false)} · Receive:{' '}
            {formatCurrency(myReceives, cur, false)}
          </p>
        </Card>
      </div>

      {/* Charts Row */}
      {expenses.length > 0 ? (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Category Breakdown Donut */}
          <Card className="p-5">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Expenses by Category
            </h3>
            <div className="mt-4 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={88}
                    paddingAngle={3}
                  >
                    {categoryData.map((entry, idx) => (
                      <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) =>
                      new Intl.NumberFormat('en-IN', {
                        style: 'currency',
                        currency: cur,
                      }).format(value)
                    }
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
              {categoryData.map((cat, idx) => (
                <div key={cat.name} className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 truncate text-slate-600 dark:text-slate-300">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                    />
                    <span className="truncate">{cat.name}</span>
                  </span>
                  <span className="font-money font-semibold text-slate-900 dark:text-white">
                    {cat.percentage}%
                  </span>
                </div>
              ))}
            </div>
          </Card>

          {/* Paid vs Share by Participant */}
          <Card className="p-5">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Paid vs Share by Participant
            </h3>
            <div className="mt-4 h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={participantChartData}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="Paid" fill="#4F46E5" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="Share" fill="#10B981" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* Daily Spending Timeline */}
          <Card className="p-5 lg:col-span-2">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Daily Expense Timeline
            </h3>
            <div className="mt-4 h-60">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dailyData}>
                  <defs>
                    <linearGradient id="spendGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#4F46E5" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="Spend"
                    stroke="#4F46E5"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#spendGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      ) : null}

      {/* Top Spenders & Balances Table */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-5">
          <div className="flex items-center gap-2">
            <Award className="h-4 w-4 text-amber-500" />
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Top Contributors
            </h3>
          </div>
          <div className="mt-4 space-y-3">
            {topSpenders.map((sp, idx) => (
              <div
                key={sp.participantId}
                className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs dark:bg-slate-800/60"
              >
                <div className="flex items-center gap-2.5">
                  <span className="font-money font-bold text-indigo-600 dark:text-indigo-400">
                    #{idx + 1}
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-white">{sp.name}</span>
                </div>
                <span className="font-money font-bold text-slate-900 dark:text-white">
                  {formatCurrency(sp.totalPaidPaise, cur)}
                </span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5 lg:col-span-2">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            All Participant Balances
          </h3>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="pb-2.5 font-medium">Participant</th>
                  <th className="pb-2.5 text-right font-medium">Paid</th>
                  <th className="pb-2.5 text-right font-medium">Share</th>
                  <th className="pb-2.5 text-right font-medium">Net Balance</th>
                  <th className="pb-2.5 text-right font-medium">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {balances.map((b) => (
                  <tr key={b.participantId}>
                    <td className="py-3 font-semibold text-slate-900 dark:text-white">
                      {b.name}
                      {!b.isActive && (
                        <span className="ml-1.5 text-[10px] text-amber-600">(Removed)</span>
                      )}
                    </td>
                    <td className="font-money py-3 text-right text-slate-600 dark:text-slate-300">
                      {formatCurrency(b.totalPaidPaise, cur)}
                    </td>
                    <td className="font-money py-3 text-right text-slate-600 dark:text-slate-300">
                      {formatCurrency(b.totalSharePaise, cur)}
                    </td>
                    <td
                      className={`font-money py-3 text-right font-bold ${
                        b.netBalancePaise > 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : b.netBalancePaise < 0
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-slate-500'
                      }`}
                    >
                      {b.netBalancePaise > 0 ? '+' : ''}
                      {formatCurrency(b.netBalancePaise, cur)}
                    </td>
                    <td className="py-3 text-right">
                      <Link
                        to={`/trips/${trip.id}/participants/${b.participantId}`}
                        className="inline-flex items-center gap-0.5 font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                      >
                        View
                        <ArrowUpRight className="h-3 w-3" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}

