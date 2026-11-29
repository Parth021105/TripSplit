import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  UserPlus,
  Pencil,
  UserMinus,
  RotateCcw,
  ArrowUpRight,
  Users,
} from 'lucide-react';
import Card from '../ui/Card';
import Button from '../ui/Button';
import Badge from '../ui/Badge';
import Input from '../ui/Input';
import ConfirmDialog from '../ui/ConfirmDialog';
import EmptyState from '../ui/EmptyState';
import { participantApi } from '../../api/participantApi';
import { useToast } from '../../context/ToastContext';
import { formatCurrency } from '../../utils/currency';

export default function ParticipantTab({
  trip,
  participants = [],
  balances = [],
  onRefresh,
}) {
  const { showToast } = useToast();
  const canManage = trip.myRole === 'owner' || trip.myRole === 'admin';
  const cur = trip.currency || 'INR';

  const balanceMap = new Map(balances.map((b) => [b.participantId, b]));
  const activeParticipants = participants.filter((p) => p.isActive !== false);
  const removedParticipants = participants.filter((p) => p.isActive === false);

  const [addOpen, setAddOpen] = useState(false);
  const [batchMode, setBatchMode] = useState(false);
  const [batchNames, setBatchNames] = useState('');
  const [editingParticipant, setEditingParticipant] = useState(null);
  const [form, setForm] = useState({ name: '', email: '', phone: '', upiId: '', role: 'member' });
  const [saving, setSaving] = useState(false);

  const [removingTarget, setRemovingTarget] = useState(null);
  const [removing, setRemoving] = useState(false);

  const openAddModal = () => {
    setEditingParticipant(null);
    setBatchMode(false);
    setBatchNames('');
    setForm({ name: '', email: '', phone: '', upiId: '', role: 'member' });
    setAddOpen(true);
  };

  const openEditModal = (p) => {
    setEditingParticipant(p);
    setBatchMode(false);
    setForm({
      name: p.name || '',
      email: p.email || '',
      phone: p.phone || '',
      upiId: p.upiId || '',
      role: p.role || 'member',
    });
    setAddOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingParticipant) {
        await participantApi.update(trip.id, editingParticipant.id, {
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          upiId: form.upiId.trim(),
          ...(trip.myRole === 'owner' && editingParticipant.role !== 'owner'
            ? { role: form.role }
            : {}),
        });
        showToast('Participant updated!', 'success');
      } else if (batchMode) {
        const names = batchNames
          .split(/[\n,]+/)
          .map((n) => n.trim())
          .filter(Boolean);
        if (names.length === 0) {
          showToast('Enter at least one friend name.', 'error');
          setSaving(false);
          return;
        }
        await participantApi.add(trip.id, {
          participants: names.map((name) => ({ name })),
        });
        showToast(`Added ${names.length} friends to the trip!`, 'success');
      } else {
        if (!form.name.trim()) {
          showToast('Full name is required.', 'error');
          setSaving(false);
          return;
        }
        await participantApi.add(trip.id, {
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          upiId: form.upiId.trim(),
          role: form.role,
        });
        showToast(`${form.name.trim()} added!`, 'success');
      }
      setAddOpen(false);
      onRefresh();
    } catch (error) {
      showToast(error?.response?.data?.message || 'Could not save participant.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmRemove = async () => {
    if (!removingTarget) return;
    setRemoving(true);
    try {
      const res = await participantApi.remove(trip.id, removingTarget.id);
      showToast(res.message, 'info');
      setRemovingTarget(null);
      onRefresh();
    } catch (error) {
      showToast(error?.response?.data?.message || 'Could not remove participant.', 'error');
    } finally {
      setRemoving(false);
    }
  };

  const handleRestore = async (p) => {
    try {
      const res = await participantApi.restore(trip.id, p.id);
      showToast(res.message, 'success');
      onRefresh();
    } catch (error) {
      showToast(error?.response?.data?.message || 'Could not restore participant.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Trip Participants ({activeParticipants.length})
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Click any participant to inspect their full expense &amp; settlement breakdown.
          </p>
        </div>
        {canManage && (
          <Button size="sm" onClick={openAddModal}>
            <UserPlus className="h-4 w-4" />
            Add Friends
          </Button>
        )}
      </div>

      {activeParticipants.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No participants yet"
          description="Add your trip friends so you can split bills accurately."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {activeParticipants.map((p) => {
            const bal = balanceMap.get(String(p.id)) || {};
            const net = bal.netBalancePaise || 0;
            return (
              <Card key={p.id} hover className="flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                        style={{ backgroundColor: p.avatarColor || '#4F46E5' }}
                      >
                        {p.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-slate-900 dark:text-white">
                          {p.name}
                        </p>
                        <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                          {p.email || p.phone || (p.upiId ? `UPI: ${p.upiId}` : 'Trip member')}
                        </p>
                      </div>
                    </div>
                    <Badge tone={p.role === 'owner' ? 'indigo' : 'slate'} className="capitalize">
                      {p.role}
                    </Badge>
                  </div>

                  {/* Financial Snapshot */}
                  <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-800/60">
                    <div>
                      <p className="text-slate-500 dark:text-slate-400">Paid</p>
                      <p className="font-money mt-0.5 font-semibold text-slate-900 dark:text-white">
                        {formatCurrency(bal.totalPaidPaise || 0, cur, false)}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500 dark:text-slate-400">Share</p>
                      <p className="font-money mt-0.5 font-semibold text-slate-900 dark:text-white">
                        {formatCurrency(bal.totalSharePaise || 0, cur, false)}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500 dark:text-slate-400">Net</p>
                      <p
                        className={`font-money mt-0.5 font-bold ${
                          net > 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : net < 0
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {net > 0 ? '+' : ''}
                        {formatCurrency(net, cur, false)}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <Link
                    to={`/trips/${trip.id}/participants/${p.id}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
                  >
                    Full Summary
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>

                  {canManage && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(p)}
                        title="Edit participant"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      {p.role !== 'owner' && (
                        <button
                          type="button"
                          onClick={() => setRemovingTarget(p)}
                          title="Remove participant"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 cursor-pointer"
                        >
                          <UserMinus className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Soft-Removed Participants (History Preserved) */}
      {removedParticipants.length > 0 && (
        <Card className="border-dashed bg-slate-50/70 dark:bg-slate-900/40">
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            Removed Participants (Historical Expenses Preserved)
          </h3>
          <div className="mt-3 space-y-2">
            {removedParticipants.map((p) => {
              const bal = balanceMap.get(String(p.id)) || {};
              return (
                <div
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-900"
                >
                  <div>
                    <span className="font-semibold text-slate-900 dark:text-white">{p.name}</span>
                    <span className="ml-2 text-slate-500">
                      Net: {formatCurrency(bal.netBalancePaise || 0, cur)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      to={`/trips/${trip.id}/participants/${p.id}`}
                      className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                    >
                      View History
                    </Link>
                    {canManage && (
                      <Button size="sm" variant="secondary" onClick={() => handleRestore(p)}>
                        <RotateCcw className="h-3 w-3" />
                        Restore
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Add / Edit Participant Modal */}
      {addOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {editingParticipant ? 'Edit Participant' : 'Add Trip Friends'}
              </h3>
              {!editingParticipant && (
                <button
                  type="button"
                  onClick={() => setBatchMode((prev) => !prev)}
                  className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400 cursor-pointer"
                >
                  {batchMode ? 'Single person form' : 'Quick add multiple'}
                </button>
              )}
            </div>

            <form onSubmit={handleSave} className="mt-4 space-y-4">
              {batchMode ? (
                <div className="space-y-1.5">
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                    Friend names (comma or new line separated)
                  </label>
                  <textarea
                    rows={4}
                    value={batchNames}
                    onChange={(e) => setBatchNames(e.target.value)}
                    placeholder="Rahul, Aman, Rohan, Aditya, Priya..."
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                  <p className="text-xs text-slate-500">
                    Add 10–15 friends at once, then edit optional emails or UPI IDs anytime.
                  </p>
                </div>
              ) : (
                <>
                  <Input
                    label="Full name"
                    placeholder="Rahul Verma"
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  />
                  <Input
                    label="Email (optional)"
                    type="email"
                    placeholder="rahul@example.com"
                    value={form.email}
                    onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  />
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Input
                      label="Phone (optional)"
                      placeholder="+91 98765 43210"
                      value={form.phone}
                      onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                    />
                    <Input
                      label="UPI ID (optional)"
                      placeholder="rahul@okaxis"
                      value={form.upiId}
                      onChange={(e) => setForm((f) => ({ ...f, upiId: e.target.value }))}
                    />
                  </div>
                  {trip.myRole === 'owner' && editingParticipant?.role !== 'owner' && (
                    <div className="space-y-1.5">
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                        Role
                      </label>
                      <select
                        value={form.role}
                        onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
                      >
                        <option value="member">Member</option>
                        <option value="admin">Admin</option>
                      </select>
                    </div>
                  )}
                </>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <Button variant="secondary" onClick={() => setAddOpen(false)} disabled={saving}>
                  Cancel
                </Button>
                <Button type="submit" loading={saving}>
                  {editingParticipant ? 'Save changes' : 'Add to trip'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(removingTarget)}
        title={`Remove ${removingTarget?.name}?`}
        message="Their historical expenses and settlements will NOT be deleted or corrupted. You can restore them anytime."
        confirmLabel="Remove Participant"
        loading={removing}
        onConfirm={handleConfirmRemove}
        onCancel={() => setRemovingTarget(null)}
      />
    </div>
  );
}

