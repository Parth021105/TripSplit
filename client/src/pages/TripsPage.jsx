import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Compass, Archive, KeyRound, MailCheck } from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import EmptyState from '../components/ui/EmptyState';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import TripCard from '../components/trips/TripCard';
import TripFormModal from '../components/trips/TripFormModal';
import { tripApi } from '../api/tripApi';
import { inviteApi } from '../api/inviteApi';
import { useToast } from '../context/ToastContext';

const FILTER_TABS = [
  { key: 'all', label: 'Active Trips' },
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'ongoing', label: 'Ongoing' },
  { key: 'completed', label: 'Completed' },
  { key: 'archived', label: 'Archived' },
];

export default function TripsPage() {
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [trips, setTrips] = useState([]);
  const [pendingInvites, setPendingInvites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTrip, setEditingTrip] = useState(null);
  const [saving, setSaving] = useState(false);

  const [joinCodeOpen, setJoinCodeOpen] = useState(false);
  const [inviteCodeInput, setInviteCodeInput] = useState('');
  const [joiningByCode, setJoiningByCode] = useState(false);

  const [deletingTrip, setDeletingTrip] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchTrips = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        archived: activeTab === 'archived' ? 'true' : 'false',
      };
      if (['upcoming', 'ongoing', 'completed'].includes(activeTab)) {
        params.status = activeTab;
      }
      if (search.trim()) {
        params.search = search.trim();
      }
      const [tripsRes, invitesRes] = await Promise.all([
        tripApi.getTrips(params),
        inviteApi.getMine().catch(() => ({ invitations: [] })),
      ]);
      setTrips(tripsRes.trips || []);
      setPendingInvites(invitesRes.invitations || []);
    } catch (error) {
      showToast(error?.response?.data?.message || 'Failed to load trips.', 'error');
    } finally {
      setLoading(false);
    }
  }, [activeTab, search, showToast]);

  useEffect(() => {
    const timer = setTimeout(fetchTrips, 200);
    return () => clearTimeout(timer);
  }, [fetchTrips]);

  const handleOpenCreate = () => {
    setEditingTrip(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (trip) => {
    setEditingTrip(trip);
    setModalOpen(true);
  };

  const handleSubmitForm = async (payload) => {
    setSaving(true);
    try {
      if (editingTrip) {
        await tripApi.updateTrip(editingTrip.id, payload);
        showToast('Trip details updated!', 'success');
      } else {
        await tripApi.createTrip(payload);
        showToast('New trip created!', 'success');
      }
      setModalOpen(false);
      setEditingTrip(null);
      fetchTrips();
    } catch (error) {
      showToast(error?.response?.data?.message || 'Could not save trip.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleArchive = async (trip) => {
    try {
      const res = await tripApi.toggleArchiveTrip(trip.id, !trip.isArchived);
      showToast(res.message, 'info');
      fetchTrips();
    } catch (error) {
      showToast(error?.response?.data?.message || 'Could not update archive status.', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingTrip) return;
    setDeleting(true);
    try {
      await tripApi.deleteTrip(deletingTrip.id);
      showToast(`Deleted "${deletingTrip.name}".`, 'success');
      setDeletingTrip(null);
      fetchTrips();
    } catch (error) {
      showToast(error?.response?.data?.message || 'Could not delete trip.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleJoinCode = async (e) => {
    e.preventDefault();
    if (!inviteCodeInput.trim()) return;
    setJoiningByCode(true);
    try {
      const res = await inviteApi.joinByCode(inviteCodeInput.trim());
      showToast(res.message, 'success');
      setJoinCodeOpen(false);
      setInviteCodeInput('');
      navigate(`/trips/${res.tripId}`);
    } catch (error) {
      showToast(error?.response?.data?.message || 'Could not join with that code.', 'error');
    } finally {
      setJoiningByCode(false);
    }
  };

  const handleAcceptEmailInvite = async (token) => {
    try {
      const res = await inviteApi.accept(token);
      showToast(res.message, 'success');
      fetchTrips();
      navigate(`/trips/${res.tripId}`);
    } catch (error) {
      showToast(error?.response?.data?.message || 'Could not accept invitation.', 'error');
    }
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              Your Trips
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Create independent trips, invite friends, and track every shared rupee.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => setJoinCodeOpen((prev) => !prev)}>
              <KeyRound className="h-4 w-4" />
              Join by Code
            </Button>
            <Button onClick={handleOpenCreate}>
              <Plus className="h-4 w-4" />
              New Trip
            </Button>
          </div>
        </div>

        {/* Join by Code Box */}
        {joinCodeOpen && (
          <Card className="border-indigo-200 bg-indigo-50/40 dark:border-indigo-800/60 dark:bg-indigo-950/20">
            <form onSubmit={handleJoinCode} className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Enter 8-character Trip Invite Code
                </label>
                <input
                  type="text"
                  value={inviteCodeInput}
                  onChange={(e) => setInviteCodeInput(e.target.value.toUpperCase())}
                  placeholder="e.g. A1B2C3D4"
                  className="font-money mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm uppercase dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
              <div className="flex gap-2">
                <Button type="submit" loading={joiningByCode}>
                  Join Trip
                </Button>
                <Button variant="ghost" onClick={() => setJoinCodeOpen(false)}>
                  Cancel
                </Button>
              </div>
            </form>
          </Card>
        )}

        {/* Pending Email Invitations */}
        {pendingInvites.length > 0 && (
          <Card className="border-emerald-200 bg-emerald-50/50 dark:border-emerald-800/60 dark:bg-emerald-950/20">
            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-800 dark:text-emerald-300">
              <MailCheck className="h-4 w-4" />
              Pending Trip Invitations ({pendingInvites.length})
            </div>
            <div className="mt-3 space-y-2">
              {pendingInvites.map((inv) => (
                <div
                  key={inv.id}
                  className="flex flex-col gap-2 rounded-xl bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between dark:bg-slate-900"
                >
                  <div className="text-xs">
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {inv.trip.name} ({inv.trip.destination})
                    </p>
                    <p className="text-slate-500">
                      Invited by {inv.invitedBy?.name} as <span className="capitalize">{inv.role}</span>
                    </p>
                  </div>
                  <Button size="sm" onClick={() => handleAcceptEmailInvite(inv.token)}>
                    Accept &amp; Join
                  </Button>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Filters & Search */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-1.5 rounded-2xl border border-slate-200/80 bg-white p-1.5 dark:border-slate-800 dark:bg-slate-900">
            {FILTER_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  activeTab === tab.key
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search trip or destination..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3.5 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>
        </div>

        {/* Trips Grid */}
        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
              />
            ))}
          </div>
        ) : trips.length === 0 ? (
          <EmptyState
            icon={activeTab === 'archived' ? Archive : Compass}
            title={
              activeTab === 'archived'
                ? 'No archived trips'
                : search
                  ? 'No matching trips found'
                  : 'No trips yet'
            }
            description={
              activeTab === 'archived'
                ? 'Completed trips you archive will appear safely here for future reference.'
                : 'Create your first trip or join an existing one using an invite code.'
            }
            action={
              activeTab !== 'archived' && (
                <Button onClick={handleOpenCreate}>
                  <Plus className="h-4 w-4" />
                  Create your first trip
                </Button>
              )
            }
          />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {trips.map((trip) => (
              <TripCard
                key={trip.id}
                trip={trip}
                onEdit={handleOpenEdit}
                onToggleArchive={handleToggleArchive}
                onDelete={setDeletingTrip}
              />
            ))}
          </div>
        )}
      </div>

      <TripFormModal
        open={modalOpen}
        initialTrip={editingTrip}
        submitting={saving}
        onClose={() => {
          setModalOpen(false);
          setEditingTrip(null);
        }}
        onSubmit={handleSubmitForm}
      />

      <ConfirmDialog
        open={Boolean(deletingTrip)}
        title="Delete Trip?"
        message={`Are you sure you want to permanently delete "${deletingTrip?.name}"? All participants, expenses, and settlements inside this trip will be removed.`}
        confirmLabel="Delete Trip"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingTrip(null)}
      />
    </AppLayout>
  );
}
