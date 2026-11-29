import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calculator, Receipt, ArrowLeftRight } from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import { participantApi } from '../api/participantApi';
import { useToast } from '../context/ToastContext';
import { formatCurrency } from '../utils/currency';

export default function ParticipantDetailPage() {
  const { tripId, participantId } = useParams();
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadSummary = useCallback(async () => {
    setLoading(true);
    try {
      const res = await participantApi.getSummary(tripId, participantId);
      setData(res);
    } catch (error) {
      showToast(error?.response?.data?.message || 'Failed to load participant details.', 'error');
    } finally {
      setLoading(false);
    }
  }, [tripId, participantId, showToast]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  if (loading || !data) {
    return (
      <AppLayout>
        <div className="space-y-4">
          <div className="h-24 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
          <div className="h-64 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
        </div>
      </AppLayout>
    );
  }

  const { trip, participant, summary, explanation, expenses, settlements } = data;
  const cur = trip.currency || 'INR';
  const net = summary.netBalancePaise;

  return (
    <AppLayout>
      <div className="space-y-6">
        <Link
          to={`/trips/${tripId}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to {trip.name}
        </Link>

        {/* Participant Header */}
        <Card className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div
              className="flex h-14 w-14 items-center justify-center rounded-2xl text-lg font-bold text-white"
              style={{ backgroundColor: participant.avatarColor || '#4F46E5' }}
            >
              {participant.name.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                  {participant.name}
                </h1>
                <Badge tone="indigo" className="capitalize">
                  {participant.role}
                </Badge>
                {participant.isActive === false && <Badge tone="amber">Removed</Badge>}
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {[participant.email, participant.phone, participant.upiId && `UPI: ${participant.upiId}`]
                  .filter(Boolean)
                  .join(' · ') || 'Participant financial summary'}
              </p>
            </div>
          </div>

          <div className="text-left sm:text-right">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {net > 0 ? 'Should Receive' : net < 0 ? 'Owes Group' : 'All Settled'}
            </p>
            <p
              className={`font-money text-2xl font-bold ${
                net > 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : net < 0
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-slate-700 dark:text-slate-200'
              }`}
            >
              {net > 0 ? '+' : ''}
              {formatCurrency(net, cur)}
            </p>
          </div>
        </Card>

        {/* 4 Summary Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <p className="text-xs text-slate-500 dark:text-slate-400">Total Paid</p>
            <p className="font-money mt-1 text-xl font-bold text-slate-900 dark:text-white">
              {formatCurrency(summary.totalPaidPaise, cur)}
            </p>
          </Card>
          <Card>
            <p className="text-xs text-slate-500 dark:text-slate-400">Total Expense Share</p>
            <p className="font-money mt-1 text-xl font-bold text-slate-900 dark:text-white">
              {formatCurrency(summary.totalSharePaise, cur)}
            </p>
          </Card>
          <Card>
            <p className="text-xs text-slate-500 dark:text-slate-400">Amount Owed</p>
            <p className="font-money mt-1 text-xl font-bold text-rose-600 dark:text-rose-400">
              {formatCurrency(summary.owesPaise, cur)}
            </p>
          </Card>
          <Card>
            <p className="text-xs text-slate-500 dark:text-slate-400">Amount To Receive</p>
            <p className="font-money mt-1 text-xl font-bold text-emerald-600 dark:text-emerald-400">
              {formatCurrency(summary.receivesPaise, cur)}
            </p>
          </Card>
        </div>

        {/* Step-by-Step Balance Calculation */}
        <Card>
          <div className="flex items-center gap-2">
            <Calculator className="h-4 w-4 text-indigo-500" />
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              How This Balance Was Calculated
            </h2>
          </div>
          <ul className="mt-3 space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
            {explanation.map((line, i) => (
              <li key={i} className="font-money text-xs sm:text-sm">
                • {line}
              </li>
            ))}
          </ul>
        </Card>

        {/* Expense History & Settlement History */}
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <div className="flex items-center gap-2">
              <Receipt className="h-4 w-4 text-indigo-500" />
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Expense History ({expenses.length})
              </h2>
            </div>
            {expenses.length === 0 ? (
              <p className="mt-4 text-xs text-slate-500">No expenses involving this person yet.</p>
            ) : (
              <div className="mt-4 space-y-2.5">
                {expenses.map((exp) => (
                  <div
                    key={exp.id}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-800/40"
                  >
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white">{exp.title}</p>
                      <p className="text-slate-500">
                        {exp.category} · {new Date(exp.expenseDate).toLocaleDateString('en-IN')}
                      </p>
                    </div>
                    <div className="text-right">
                      {exp.paidByMePaise > 0 && (
                        <p className="font-money font-semibold text-emerald-600 dark:text-emerald-400">
                          Paid {formatCurrency(exp.paidByMePaise, cur)}
                        </p>
                      )}
                      {exp.mySharePaise > 0 && (
                        <p className="font-money text-slate-600 dark:text-slate-300">
                          Share {formatCurrency(exp.mySharePaise, cur)}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card>
            <div className="flex items-center gap-2">
              <ArrowLeftRight className="h-4 w-4 text-emerald-500" />
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Settlement History ({settlements.length})
              </h2>
            </div>
            {settlements.length === 0 ? (
              <p className="mt-4 text-xs text-slate-500">No settlements recorded yet.</p>
            ) : (
              <div className="mt-4 space-y-2.5">
                {settlements.map((st) => (
                  <div
                    key={st.id}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-800/40"
                  >
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {st.fromName} → {st.toName}
                      </p>
                      <p className="text-slate-500 capitalize">
                        {st.paymentMethod.replace('_', ' ')} · {st.status}
                      </p>
                    </div>
                    <span className="font-money font-bold text-slate-900 dark:text-white">
                      {formatCurrency(st.amountPaise, cur)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}

