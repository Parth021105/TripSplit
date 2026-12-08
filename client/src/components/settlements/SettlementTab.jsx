import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Smartphone,
  Share2,
  BellRing,
  Plus,
  Trash2,
  ArrowRight,
  GitBranch,
  X,
  Info,
} from 'lucide-react';
import Card from '../ui/Card';
import Button from '../ui/Button';
import Badge from '../ui/Badge';
import Input from '../ui/Input';
import EmptyState from '../ui/EmptyState';
import WhoOwesWhomGraph from './WhoOwesWhomGraph';
import { settlementApi } from '../../api/settlementApi';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, rupeesToPaise } from '../../utils/currency';
import { buildUpiPaymentLink, buildWhatsAppShareUrl } from '../../utils/exportAndShare';

const STATUS_BADGE = {
  pending: { label: 'Pending', tone: 'amber' },
  paid: { label: 'Paid', tone: 'indigo' },
  confirmed: { label: 'Confirmed', tone: 'emerald' },
};

export default function SettlementTab({ trip, participants = [], onRefreshTrip }) {
  const { showToast } = useToast();
  const cur = trip.currency || 'INR';

  const [viewMode, setViewMode] = useState('direct'); // 'direct' | 'simplified'
  const [personFilter, setPersonFilter] = useState('all');
  const [directDebts, setDirectDebts] = useState([]);
  const [suggestedPlan, setSuggestedPlan] = useState([]);
  const [settlements, setSettlements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');

  // Record Settlement Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    fromParticipantId: '',
    toParticipantId: '',
    amountRupees: '',
    paymentMethod: 'upi',
    status: 'paid',
    notes: '',
  });
  const [saving, setSaving] = useState(false);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await settlementApi.getOverview(trip.id);
      setDirectDebts(res.directDebts || []);
      setSuggestedPlan(res.suggestedPlan || []);
      setSettlements(res.settlements || []);
    } catch (error) {
      showToast(error?.response?.data?.message || 'Failed to load settlements.', 'error');
    } finally {
      setLoading(false);
    }
  }, [trip.id, showToast]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const activeList = useMemo(() => {
    const base = viewMode === 'direct' ? directDebts : suggestedPlan;
    if (personFilter === 'all') return base;
    return base.filter(
      (t) =>
        String(t.fromParticipantId) === String(personFilter) ||
        String(t.toParticipantId) === String(personFilter)
    );
  }, [viewMode, directDebts, suggestedPlan, personFilter]);

  const openRecordModal = (prefill = null) => {
    if (prefill) {
      setForm({
        fromParticipantId: prefill.fromParticipantId,
        toParticipantId: prefill.toParticipantId,
        amountRupees: (prefill.amountPaise / 100).toString(),
        paymentMethod: 'upi',
        status: 'paid',
        notes:
          prefill.breakdown?.length > 0
            ? prefill.breakdown.map((b) => b.title).slice(0, 3).join(', ')
            : '',
      });
    } else {
      setForm({
        fromParticipantId: participants[0]?.id || '',
        toParticipantId: participants[1]?.id || participants[0]?.id || '',
        amountRupees: '',
        paymentMethod: 'upi',
        status: 'paid',
        notes: '',
      });
    }
    setModalOpen(true);
  };

  const handleCreateSettlement = async (e) => {
    e.preventDefault();
    const amountPaise = rupeesToPaise(form.amountRupees);
    if (amountPaise <= 0) {
      showToast('Enter an amount greater than zero.', 'error');
      return;
    }
    if (form.fromParticipantId === form.toParticipantId) {
      showToast('Payer and receiver must be different people.', 'error');
      return;
    }

    setSaving(true);
    try {
      await settlementApi.create(trip.id, {
        fromParticipantId: form.fromParticipantId,
        toParticipantId: form.toParticipantId,
        amountPaise,
        paymentMethod: form.paymentMethod,
        status: form.status,
        notes: form.notes.trim(),
      });
      showToast('Settlement recorded! Balances updated.', 'success');
      setModalOpen(false);
      await loadOverview();
      onRefreshTrip();
    } catch (error) {
      showToast(error?.response?.data?.message || 'Could not record settlement.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (settlementId, status) => {
    try {
      await settlementApi.updateStatus(trip.id, settlementId, { status });
      showToast(`Settlement marked as ${status}.`, 'success');
      await loadOverview();
      onRefreshTrip();
    } catch (error) {
      showToast(error?.response?.data?.message || 'Could not update status.', 'error');
    }
  };

  const handleDeleteSettlement = async (settlementId) => {
    try {
      await settlementApi.remove(trip.id, settlementId);
      showToast('Settlement record removed.', 'info');
      await loadOverview();
      onRefreshTrip();
    } catch (error) {
      showToast(error?.response?.data?.message || 'Could not remove settlement.', 'error');
    }
  };

  const handleSendReminder = async (transfer) => {
    try {
      const res = await settlementApi.sendReminder(trip.id, {
        fromParticipantId: transfer.fromParticipantId,
        toParticipantId: transfer.toParticipantId,
        amountPaise: transfer.amountPaise,
      });
      showToast(res.message, res.delivered ? 'success' : 'info');
    } catch (error) {
      showToast(error?.response?.data?.message || 'Could not send reminder.', 'error');
    }
  };

  const filteredSettlements = settlements.filter((st) =>
    statusFilter === 'all' ? true : st.status === statusFilter
  );

  const whatsappUrl = buildWhatsAppShareUrl({ trip, suggestedPlan: activeList });

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-44 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
        <div className="h-44 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Actions */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Who Owes Whom &amp; Settlements
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Switch between exact bill-by-bill debts and simplified minimum transfers.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
            <Button variant="secondary" size="sm">
              <Share2 className="h-4 w-4 text-emerald-600" />
              Share on WhatsApp
            </Button>
          </a>
          <Button size="sm" onClick={() => openRecordModal(null)}>
            <Plus className="h-4 w-4" />
            Record Payment
          </Button>
        </div>
      </div>

      {/* Mode Switcher + Person Filter */}
      <Card className="p-4 space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setViewMode('direct')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                viewMode === 'direct'
                  ? 'bg-white text-indigo-600 shadow-xs dark:bg-slate-900 dark:text-indigo-400'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Exact Per-Bill ({directDebts.length})
            </button>
            <button
              type="button"
              onClick={() => setViewMode('simplified')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                viewMode === 'simplified'
                  ? 'bg-white text-indigo-600 shadow-xs dark:bg-slate-900 dark:text-indigo-400'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Simplified Min-Transfers ({suggestedPlan.length})
            </button>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Filter person:
            </label>
            <select
              value={personFilter}
              onChange={(e) => setPersonFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="all">All Members</option>
              {participants.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <p className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
          <Info className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
          {viewMode === 'direct'
            ? 'Showing exact amounts owed directly to each person who paid for your bills (e.g. Cake ₹80 to Sahil, then Sujal, Saish separately).'
            : 'Simplified mode combines everyone’s balances across all bills into fewer total payments (your net total stays the exact same).'}
        </p>
      </Card>

      {/* Transfers List */}
      {activeList.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title={personFilter === 'all' ? 'All debts are settled!' : 'No pending transfers for this person'}
          description={
            personFilter === 'all'
              ? 'Every participant in this trip currently has a ₹0.00 net balance.'
              : 'This member has no remaining outgoing or incoming transfers in this view.'
          }
        />
      ) : (
        <div className="space-y-3">
          {activeList.map((t, idx) => {
            const upiLink = buildUpiPaymentLink({
              upiId: t.toUpiId,
              payeeName: t.toName,
              amountPaise: t.amountPaise,
              tripName: trip.name,
            });

            return (
              <Card
                key={`${t.fromParticipantId}-${t.toParticipantId}-${idx}`}
                className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-3">
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                    style={{ backgroundColor: t.fromAvatarColor || '#4F46E5' }}
                  >
                    {t.fromName.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <p className="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-white">
                      <span>{t.fromName}</span>
                      <ArrowRight className="h-4 w-4 text-indigo-500" />
                      <span>{t.toName}</span>
                    </p>

                    {t.breakdown && t.breakdown.length > 0 ? (
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {t.breakdown.map((item, bIdx) => (
                          <span
                            key={bIdx}
                            className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                          >
                            {item.title}: {formatCurrency(item.amountPaise, cur, false)}
                          </span>
                        ))}
                        {t.offsetTotalPaise > 0 && (
                          <span className="inline-flex items-center rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                            Netted -{formatCurrency(t.offsetTotalPaise, cur, false)}
                          </span>
                        )}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {t.toUpiId ? `Receiver UPI: ${t.toUpiId}` : 'Simplified group transfer'}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
                  <span className="font-money mr-2 text-lg font-bold text-slate-900 dark:text-white">
                    {formatCurrency(t.amountPaise, cur)}
                  </span>

                  {upiLink && (
                    <a href={upiLink}>
                      <Button variant="secondary" size="sm">
                        <Smartphone className="h-3.5 w-3.5 text-indigo-600" />
                        Pay via UPI
                      </Button>
                    </a>
                  )}

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleSendReminder(t)}
                    title="Send in-app reminder"
                  >
                    <BellRing className="h-3.5 w-3.5" />
                    Remind
                  </Button>

                  <Button size="sm" onClick={() => openRecordModal(t)}>
                    Mark Paid
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Who-Owes-Whom Visual Graph */}
      {activeList.length > 0 && (
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <GitBranch className="h-4 w-4 text-indigo-500" />
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Who Owes Whom Graph
              </h3>
            </div>
            <Badge tone="indigo">
              {activeList.length} {viewMode === 'direct' ? 'direct' : 'simplified'} paths
            </Badge>
          </div>
          <WhoOwesWhomGraph transfers={activeList} currency={cur} />
        </Card>
      )}

      {/* Settlement History */}
      <Card className="p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Settlement Transaction History ({settlements.length})
          </h3>

          <div className="flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
            {['all', 'pending', 'paid', 'confirmed'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-lg px-3 py-1 text-xs font-semibold capitalize cursor-pointer ${
                  statusFilter === st
                    ? 'bg-white text-indigo-600 shadow-xs dark:bg-slate-900 dark:text-indigo-400'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {filteredSettlements.length === 0 ? (
          <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
            No settlement transactions in this filter yet.
          </p>
        ) : (
          <div className="mt-4 space-y-2.5">
            {filteredSettlements.map((st) => {
              const badge = STATUS_BADGE[st.status] || STATUS_BADGE.pending;
              return (
                <div
                  key={st.id}
                  className="flex flex-col gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-800/40"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900 dark:text-white">
                        {st.fromName} → {st.toName}
                      </span>
                      <Badge tone={badge.tone}>{badge.label}</Badge>
                      <Badge tone="slate" className="uppercase">
                        {st.paymentMethod.replace('_', ' ')}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {st.settledAt
                        ? `Settled ${new Date(st.settledAt).toLocaleDateString('en-IN')}`
                        : `Recorded ${new Date(st.createdAt).toLocaleDateString('en-IN')}`}
                      {st.notes ? ` · ${st.notes}` : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-money mr-2 text-sm font-bold text-slate-900 dark:text-white">
                      {formatCurrency(st.amountPaise, cur)}
                    </span>
                    {st.status === 'pending' && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => handleStatusChange(st.id, 'paid')}
                      >
                        Mark Paid
                      </Button>
                    )}
                    {st.status !== 'confirmed' && (
                      <Button
                        size="sm"
                        onClick={() => handleStatusChange(st.id, 'confirmed')}
                      >
                        Confirm
                      </Button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteSettlement(st.id)}
                      title="Delete settlement record"
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Record Settlement Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Record Settlement Payment
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSettlement} className="mt-4 space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Payer (From)
                  </label>
                  <select
                    value={form.fromParticipantId}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, fromParticipantId: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                  >
                    {participants.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Receiver (To)
                  </label>
                  <select
                    value={form.toParticipantId}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, toParticipantId: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                  >
                    {participants.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <Input
                label={`Amount (${cur})`}
                type="number"
                step="0.01"
                min="0.01"
                value={form.amountRupees}
                onChange={(e) => setForm((f) => ({ ...f, amountRupees: e.target.value }))}
              />

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Payment Method
                  </label>
                  <select
                    value={form.paymentMethod}
                    onChange={(e) => setForm((f) => ({ ...f, paymentMethod: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                  >
                    <option value="upi">UPI</option>
                    <option value="cash">Cash</option>
                    <option value="bank_transfer">Bank Transfer</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                  >
                    <option value="paid">Paid</option>
                    <option value="confirmed">Confirmed</option>
                    <option value="pending">Pending</option>
                  </select>
                </div>
              </div>

              <Input
                label="Notes (optional)"
                placeholder="Paid via Google Pay"
                value={form.notes}
                onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              />

              <div className="flex justify-end gap-2 pt-2">
                <Button variant="secondary" onClick={() => setModalOpen(false)} disabled={saving}>
                  Cancel
                </Button>
                <Button type="submit" loading={saving}>
                  Save Settlement
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
