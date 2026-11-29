import { useEffect, useMemo, useState } from 'react';
import { X, Upload, Users, CheckSquare, Square } from 'lucide-react';
import Button from '../ui/Button';
import Input from '../ui/Input';
import { expenseApi } from '../../api/expenseApi';
import { useOfflineQueue } from '../../context/OfflineQueueContext';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, rupeesToPaise } from '../../utils/currency';

export const EXPENSE_CATEGORIES = [
  'Food & Drinks',
  'Hotel / Accommodation',
  'Travel / Transport',
  'Fuel',
  'Shopping',
  'Activities',
  'Tickets',
  'Groceries',
  'Miscellaneous',
];

export default function ExpenseFormModal({
  open,
  trip,
  participants = [],
  initialExpense = null,
  onClose,
  onSaved,
}) {
  const { showToast } = useToast();
  const { enqueueExpense } = useOfflineQueue();
  const cur = trip?.currency || 'INR';

  const activeParticipants = useMemo(
    () => participants.filter((p) => p.isActive !== false),
    [participants]
  );

  const [title, setTitle] = useState('');
  const [amountRupees, setAmountRupees] = useState('');
  const [category, setCategory] = useState('Food & Drinks');
  const [expenseDate, setExpenseDate] = useState('');
  const [notes, setNotes] = useState('');
  const [receiptUrl, setReceiptUrl] = useState('');
  const [uploadingReceipt, setUploadingReceipt] = useState(false);

  // Payers state
  const [multiPayerMode, setMultiPayerMode] = useState(false);
  const [singlePayerId, setSinglePayerId] = useState('');
  const [payerAmounts, setPayerAmounts] = useState({}); // participantId -> rupees string

  // Splits state
  const [splitType, setSplitType] = useState('equal');
  const [selectedIds, setSelectedIds] = useState([]);
  const [splitInputs, setSplitInputs] = useState({}); // participantId -> string value

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');

    if (initialExpense) {
      setTitle(initialExpense.title || '');
      setAmountRupees(((initialExpense.amountPaise || 0) / 100).toString());
      setCategory(initialExpense.category || 'Miscellaneous');
      const d = new Date(initialExpense.expenseDate || Date.now());
      setExpenseDate(d.toISOString().slice(0, 16));
      setNotes(initialExpense.notes || '');
      setReceiptUrl(initialExpense.receiptUrl || '');

      const payers = initialExpense.payers || [];
      if (payers.length > 1) {
        setMultiPayerMode(true);
        const map = {};
        payers.forEach((p) => {
          map[p.participantId] = (p.amountPaise / 100).toString();
        });
        setPayerAmounts(map);
        setSinglePayerId(payers[0]?.participantId || activeParticipants[0]?.id || '');
      } else {
        setMultiPayerMode(false);
        setSinglePayerId(payers[0]?.participantId || activeParticipants[0]?.id || '');
        setPayerAmounts({});
      }

      setSplitType(initialExpense.splitType || 'equal');
      const splits = initialExpense.splits || [];
      setSelectedIds(splits.map((s) => String(s.participantId)));
      const sInputs = {};
      splits.forEach((s) => {
        if (initialExpense.splitType === 'unequal') {
          sInputs[s.participantId] = (s.sharePaise / 100).toString();
        } else {
          sInputs[s.participantId] = String(s.splitValue ?? 1);
        }
      });
      setSplitInputs(sInputs);
    } else {
      const now = new Date();
      const localIso = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
        .toISOString()
        .slice(0, 16);

      setTitle('');
      setAmountRupees('');
      setCategory('Food & Drinks');
      setExpenseDate(localIso);
      setNotes('');
      setReceiptUrl('');
      setMultiPayerMode(false);
      const defaultPayer = trip?.myParticipantId || activeParticipants[0]?.id || '';
      setSinglePayerId(String(defaultPayer));
      setPayerAmounts({});
      setSplitType('equal');
      setSelectedIds(activeParticipants.map((p) => String(p.id)));
      const defaults = {};
      activeParticipants.forEach((p) => {
        defaults[p.id] = '1';
      });
      setSplitInputs(defaults);
    }
  }, [open, initialExpense, activeParticipants, trip?.myParticipantId]);

  const totalPaise = rupeesToPaise(amountRupees);

  // Live preview of calculated splits
  const previewSplits = useMemo(() => {
    const map = {};
    if (selectedIds.length === 0 || totalPaise <= 0) return map;

    if (splitType === 'equal') {
      const base = Math.floor(totalPaise / selectedIds.length);
      const rem = totalPaise % selectedIds.length;
      selectedIds.forEach((id, idx) => {
        map[id] = base + (idx < rem ? 1 : 0);
      });
    } else if (splitType === 'unequal') {
      selectedIds.forEach((id) => {
        map[id] = rupeesToPaise(splitInputs[id] || 0);
      });
    } else if (splitType === 'percentage') {
      selectedIds.forEach((id) => {
        const pct = Number(splitInputs[id] || 0);
        map[id] = Math.round((totalPaise * pct) / 100);
      });
    } else if (splitType === 'shares') {
      const totalShares = selectedIds.reduce(
        (sum, id) => sum + Math.max(0, Number(splitInputs[id] || 0)),
        0
      );
      selectedIds.forEach((id) => {
        const w = Math.max(0, Number(splitInputs[id] || 0));
        map[id] = totalShares > 0 ? Math.round((totalPaise * w) / totalShares) : 0;
      });
    }
    return map;
  }, [selectedIds, splitType, splitInputs, totalPaise]);

  if (!open) return null;

  const handleReceiptSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingReceipt(true);
    try {
      const res = await expenseApi.uploadReceipt(trip.id, file);
      setReceiptUrl(res.receiptUrl);
      showToast('Receipt uploaded!', 'success');
    } catch (err) {
      showToast(err?.response?.data?.message || 'Receipt upload failed.', 'error');
    } finally {
      setUploadingReceipt(false);
    }
  };

  const toggleParticipant = (pid) => {
    const key = String(pid);
    setSelectedIds((prev) =>
      prev.includes(key) ? prev.filter((id) => id !== key) : [...prev, key]
    );
  };

  const selectAllParticipants = () => {
    setSelectedIds(activeParticipants.map((p) => String(p.id)));
  };

  const handleSplitTypeChange = (nextType) => {
    setSplitType(nextType);
    const nextInputs = {};
    if (nextType === 'percentage' && selectedIds.length > 0) {
      const even = (100 / selectedIds.length).toFixed(2);
      selectedIds.forEach((id) => {
        nextInputs[id] = even;
      });
    } else if (nextType === 'shares') {
      selectedIds.forEach((id) => {
        nextInputs[id] = '1';
      });
    } else if (nextType === 'unequal' && selectedIds.length > 0 && totalPaise > 0) {
      const evenRupees = (totalPaise / selectedIds.length / 100).toFixed(2);
      selectedIds.forEach((id) => {
        nextInputs[id] = evenRupees;
      });
    }
    setSplitInputs(nextInputs);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!title.trim()) {
      setError('Expense title is required.');
      return;
    }
    if (totalPaise <= 0) {
      setError('Amount must be greater than zero.');
      return;
    }
    if (selectedIds.length === 0) {
      setError('Select at least one participant to split this expense.');
      return;
    }

    let payersPayload = [];
    if (!multiPayerMode) {
      if (!singlePayerId) {
        setError('Please select who paid.');
        return;
      }
      payersPayload = [{ participantId: singlePayerId, amountPaise: totalPaise }];
    } else {
      payersPayload = Object.entries(payerAmounts)
        .map(([participantId, val]) => ({
          participantId,
          amountPaise: rupeesToPaise(val || 0),
        }))
        .filter((p) => p.amountPaise > 0);

      const paidSum = payersPayload.reduce((acc, p) => acc + p.amountPaise, 0);
      if (paidSum !== totalPaise) {
        setError(
          `Payers total (${formatCurrency(paidSum, cur)}) must equal expense amount (${formatCurrency(
            totalPaise,
            cur
          )}).`
        );
        return;
      }
    }

    const splitsPayload = selectedIds.map((pid) => {
      if (splitType === 'equal') return { participantId: pid };
      if (splitType === 'unequal') {
        return { participantId: pid, value: rupeesToPaise(splitInputs[pid] || 0) };
      }
      return { participantId: pid, value: Number(splitInputs[pid] || 0) };
    });

    if (splitType === 'unequal') {
      const sumUnequal = splitsPayload.reduce((a, b) => a + b.value, 0);
      if (sumUnequal !== totalPaise) {
        setError(
          `Unequal shares (${formatCurrency(sumUnequal, cur)}) must equal ${formatCurrency(
            totalPaise,
            cur
          )}.`
        );
        return;
      }
    }
    if (splitType === 'percentage') {
      const sumPct = splitsPayload.reduce((a, b) => a + b.value, 0);
      if (Math.abs(sumPct - 100) > 0.05) {
        setError(`Percentages must add up to 100% (currently ${sumPct.toFixed(2)}%).`);
        return;
      }
    }
    if (splitType === 'shares') {
      const sumShares = splitsPayload.reduce((a, b) => a + b.value, 0);
      if (sumShares <= 0) {
        setError('Total shares must be greater than zero.');
        return;
      }
    }

    const payload = {
      title: title.trim(),
      amountPaise: totalPaise,
      category,
      expenseDate: expenseDate ? new Date(expenseDate).toISOString() : new Date().toISOString(),
      notes: notes.trim(),
      receiptUrl,
      splitType,
      payers: payersPayload,
      splits: splitsPayload,
    };

    setSaving(true);
    try {
      if (initialExpense) {
        await expenseApi.update(trip.id, initialExpense.id, payload);
        showToast('Expense updated and balances recalculated!', 'success');
      } else if (!navigator.onLine) {
        enqueueExpense(trip.id, payload);
        showToast('Offline: expense saved locally and will sync automatically.', 'info');
      } else {
        await expenseApi.create(trip.id, payload);
        showToast('Expense added!', 'success');
      }
      onSaved();
      onClose();
    } catch (err) {
      if (!err.response && !initialExpense) {
        enqueueExpense(trip.id, payload);
        showToast('Network unreachable: saved offline for auto-sync.', 'info');
        onClose();
      } else {
        setError(err?.response?.data?.message || 'Could not save expense.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-xs">
      <div className="my-6 w-full max-w-2xl rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            {initialExpense ? 'Edit Expense' : 'Add Expense'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="max-h-[80vh] space-y-5 overflow-y-auto px-6 py-5">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300">
              {error}
            </div>
          )}

          {/* Basic Info */}
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Expense title"
              placeholder="Dinner at Brittos"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <Input
              label={`Amount (${cur})`}
              type="number"
              step="0.01"
              min="0.01"
              placeholder="15000"
              value={amountRupees}
              onChange={(e) => setAmountRupees(e.target.value)}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
              >
                {EXPENSE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <Input
              label="Date & time"
              type="datetime-local"
              value={expenseDate}
              onChange={(e) => setExpenseDate(e.target.value)}
            />
          </div>

          {/* Paid By (Single or Multiple Payers) */}
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-white">
                <Users className="h-4 w-4 text-indigo-500" />
                Paid By
              </span>
              <button
                type="button"
                onClick={() => setMultiPayerMode((prev) => !prev)}
                className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400 cursor-pointer"
              >
                {multiPayerMode ? 'Switch to single payer' : 'Multiple payers?'}
              </button>
            </div>

            {!multiPayerMode ? (
              <select
                value={singlePayerId}
                onChange={(e) => setSinglePayerId(e.target.value)}
                className="mt-3 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
              >
                {activeParticipants.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            ) : (
              <div className="mt-3 space-y-2">
                {activeParticipants.map((p) => (
                  <div key={p.id} className="flex items-center justify-between gap-3">
                    <span className="text-sm text-slate-700 dark:text-slate-200">{p.name}</span>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="0.00"
                      value={payerAmounts[p.id] ?? ''}
                      onChange={(e) =>
                        setPayerAmounts((prev) => ({ ...prev, [p.id]: e.target.value }))
                      }
                      className="font-money w-32 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-right text-sm dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Split Type & Selected Members */}
          <div className="rounded-2xl border border-slate-200/80 p-4 dark:border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold text-slate-900 dark:text-white">
                Split Among ({selectedIds.length} selected)
              </span>
              <button
                type="button"
                onClick={selectAllParticipants}
                className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400 cursor-pointer"
              >
                Select all ({activeParticipants.length})
              </button>
            </div>

            {/* Split Method Pills */}
            <div className="mt-3 grid grid-cols-4 gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
              {[
                { id: 'equal', label: 'Equal' },
                { id: 'unequal', label: 'Exact ₹' },
                { id: 'percentage', label: '%' },
                { id: 'shares', label: 'Shares' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => handleSplitTypeChange(m.id)}
                  className={`rounded-lg py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    splitType === m.id
                      ? 'bg-white text-indigo-600 shadow-xs dark:bg-slate-900 dark:text-indigo-400'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="mt-3 max-h-56 space-y-2 overflow-y-auto pr-1">
              {activeParticipants.map((p) => {
                const key = String(p.id);
                const checked = selectedIds.includes(key);
                const previewPaise = previewSplits[key] || 0;

                return (
                  <div
                    key={key}
                    className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2 text-sm ${
                      checked
                        ? 'border-indigo-200 bg-indigo-50/40 dark:border-indigo-800/60 dark:bg-indigo-950/20'
                        : 'border-slate-100 bg-slate-50/50 opacity-65 dark:border-slate-800 dark:bg-slate-900'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleParticipant(key)}
                      className="flex items-center gap-2.5 text-left cursor-pointer"
                    >
                      {checked ? (
                        <CheckSquare className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                      ) : (
                        <Square className="h-4 w-4 text-slate-400" />
                      )}
                      <span className="font-medium text-slate-800 dark:text-slate-100">
                        {p.name}
                      </span>
                    </button>

                    {checked && (
                      <div className="flex items-center gap-2">
                        {splitType !== 'equal' && (
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={splitInputs[key] ?? ''}
                            onChange={(e) =>
                              setSplitInputs((prev) => ({ ...prev, [key]: e.target.value }))
                            }
                            className="font-money w-24 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-right text-xs dark:border-slate-700 dark:bg-slate-900"
                          />
                        )}
                        <span className="font-money min-w-20 text-right text-xs font-semibold text-slate-700 dark:text-slate-300">
                          {formatCurrency(previewPaise, cur)}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Notes & Optional Receipt */}
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Notes (optional)"
              placeholder="Starters + main course"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                Receipt photo (optional)
              </label>
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">
                <Upload className="h-4 w-4" />
                {uploadingReceipt
                  ? 'Uploading...'
                  : receiptUrl
                    ? 'Change receipt photo'
                    : 'Upload bill image'}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleReceiptSelect}
                />
              </label>
              {receiptUrl && (
                <p className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                  Receipt attached ✓
                </p>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
            <Button variant="secondary" onClick={onClose} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {initialExpense ? 'Update expense' : 'Save expense'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

