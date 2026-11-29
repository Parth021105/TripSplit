import { useCallback, useEffect, useState } from 'react';
import {
  Plus,
  Search,
  Receipt,
  Pencil,
  Trash2,
  ChevronDown,
  ChevronUp,
  Image as ImageIcon,
  X,
} from 'lucide-react';
import Card from '../ui/Card';
import Button from '../ui/Button';
import Badge from '../ui/Badge';
import EmptyState from '../ui/EmptyState';
import ConfirmDialog from '../ui/ConfirmDialog';
import ExpenseFormModal, { EXPENSE_CATEGORIES } from './ExpenseFormModal';
import { expenseApi } from '../../api/expenseApi';
import { useToast } from '../../context/ToastContext';
import { formatCurrency } from '../../utils/currency';
import { resolveAssetUrl } from '../../utils/assetUrl';

export default function ExpenseTab({ trip, participants = [], onRefreshTrip }) {
  const { showToast } = useToast();
  const cur = trip.currency || 'INR';

  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [participantFilter, setParticipantFilter] = useState('all');
  const [sortBy, setSortBy] = useState('date_desc');
  const [expandedId, setExpandedId] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [deletingExpense, setDeletingExpense] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [receiptPreview, setReceiptPreview] = useState('');

  const loadExpenses = useCallback(async () => {
    setLoading(true);
    try {
      const res = await expenseApi.getAll(trip.id, {
        search: search.trim() || undefined,
        category: categoryFilter !== 'all' ? categoryFilter : undefined,
        participantId: participantFilter !== 'all' ? participantFilter : undefined,
        sort: sortBy,
      });
      setExpenses(res.expenses || []);
    } catch (error) {
      showToast(error?.response?.data?.message || 'Failed to load expenses.', 'error');
    } finally {
      setLoading(false);
    }
  }, [trip.id, search, categoryFilter, participantFilter, sortBy, showToast]);

  useEffect(() => {
    const timer = setTimeout(loadExpenses, 200);
    return () => clearTimeout(timer);
  }, [loadExpenses]);

  useEffect(() => {
    const onSynced = () => {
      loadExpenses();
      onRefreshTrip();
    };
    window.addEventListener('tripsplit:synced', onSynced);
    return () => window.removeEventListener('tripsplit:synced', onSynced);
  }, [loadExpenses, onRefreshTrip]);

  const handleSaved = () => {
    loadExpenses();
    onRefreshTrip();
  };

  const handleConfirmDelete = async () => {
    if (!deletingExpense) return;
    setDeleting(true);
    try {
      await expenseApi.remove(trip.id, deletingExpense.id);
      showToast(`Deleted "${deletingExpense.title}".`, 'success');
      setDeletingExpense(null);
      handleSaved();
    } catch (error) {
      showToast(error?.response?.data?.message || 'Could not delete expense.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Expense History ({expenses.length})
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Search, filter by member or category, inspect splits, or attach receipts.
          </p>
        </div>
        <Button
          size="sm"
          onClick={() => {
            setEditingExpense(null);
            setModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Add Expense
        </Button>
      </div>

      {/* Filters Toolbar */}
      <Card className="p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search expense title..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3 pl-9 text-xs dark:border-slate-700 dark:bg-slate-900"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="all">All Categories</option>
            {EXPENSE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={participantFilter}
            onChange={(e) => setParticipantFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="all">All Participants</option>
            {participants.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="date_desc">Newest First</option>
            <option value="date_asc">Oldest First</option>
            <option value="amount_desc">Highest Amount</option>
            <option value="amount_asc">Lowest Amount</option>
          </select>
        </div>
      </Card>

      {/* Expense List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-20 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
            />
          ))}
        </div>
      ) : expenses.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title="No expenses recorded"
          description="Add your first trip expense (hotel, dinner, fuel, or tickets) to start splitting."
          action={
            <Button
              size="sm"
              onClick={() => {
                setEditingExpense(null);
                setModalOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Add first expense
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {expenses.map((exp) => {
            const isExpanded = expandedId === exp.id;
            const paidSummary = (exp.payers || [])
              .map((p) => `${p.name} (${formatCurrency(p.amountPaise, cur, false)})`)
              .join(', ');

            return (
              <Card key={exp.id} className="p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-slate-900 dark:text-white">{exp.title}</h3>
                      <Badge tone="indigo">{exp.category}</Badge>
                      <Badge tone="slate" className="capitalize">
                        {exp.splitType} split
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Paid by <span className="font-medium text-slate-700 dark:text-slate-200">{paidSummary}</span> ·{' '}
                      {new Date(exp.expenseDate).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}{' '}
                      · Split among {exp.splits?.length || 0} people
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-3 sm:justify-end">
                    <span className="font-money text-lg font-bold text-slate-900 dark:text-white">
                      {formatCurrency(exp.amountPaise, cur)}
                    </span>

                    <div className="flex items-center gap-1">
                      {exp.receiptUrl && (
                        <button
                          type="button"
                          onClick={() => setReceiptPreview(resolveAssetUrl(exp.receiptUrl))}
                          title="View receipt"
                          className="rounded-lg p-1.5 text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-950/40 cursor-pointer"
                        >
                          <ImageIcon className="h-4 w-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setEditingExpense(exp);
                          setModalOpen(true);
                        }}
                        title="Edit expense"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingExpense(exp)}
                        title="Delete expense"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : exp.id)}
                        aria-label="Toggle split breakdown"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        {isExpanded ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Expandable Split Breakdown */}
                {isExpanded && (
                  <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
                    {exp.notes && (
                      <p className="mb-3 text-xs text-slate-600 dark:text-slate-400">
                        Notes: {exp.notes}
                      </p>
                    )}
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Individual Split Breakdown
                    </p>
                    <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      {(exp.splits || []).map((s) => (
                        <div
                          key={s.participantId}
                          className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs dark:bg-slate-800/60"
                        >
                          <span className="font-medium text-slate-800 dark:text-slate-200">
                            {s.name}
                          </span>
                          <span className="font-money font-semibold text-slate-900 dark:text-white">
                            {formatCurrency(s.sharePaise, cur)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <ExpenseFormModal
        open={modalOpen}
        trip={trip}
        participants={participants}
        initialExpense={editingExpense}
        onClose={() => {
          setModalOpen(false);
          setEditingExpense(null);
        }}
        onSaved={handleSaved}
      />

      <ConfirmDialog
        open={Boolean(deletingExpense)}
        title="Delete Expense?"
        message={`Deleting "${deletingExpense?.title}" will automatically recalculate everyone's balances.`}
        confirmLabel="Delete Expense"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingExpense(null)}
      />

      {/* Receipt Image Lightbox */}
      {receiptPreview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs"
          onClick={() => setReceiptPreview('')}
        >
          <div className="relative max-h-[85vh] max-w-2xl overflow-hidden rounded-2xl bg-white p-2 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setReceiptPreview('')}
              className="absolute top-3 right-3 rounded-full bg-black/60 p-1.5 text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
            <img
              src={receiptPreview}
              alt="Expense receipt"
              className="max-h-[80vh] w-auto rounded-xl object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}

