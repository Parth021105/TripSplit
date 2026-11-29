import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Copy,
  Pencil,
  BarChart3,
  Receipt,
  Users,
  ArrowLeftRight,
  Share2,
} from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import TripFormModal from '../components/trips/TripFormModal';
import OverviewAnalyticsTab from '../components/charts/OverviewAnalyticsTab';
import ExpenseTab from '../components/expenses/ExpenseTab';
import ExpenseFormModal from '../components/expenses/ExpenseFormModal';
import ParticipantTab from '../components/participants/ParticipantTab';
import SettlementTab from '../components/settlements/SettlementTab';
import SharePermissionsTab from '../components/trips/SharePermissionsTab';
import { tripApi } from '../api/tripApi';
import { expenseApi } from '../api/expenseApi';
import { settlementApi } from '../api/settlementApi';
import { useToast } from '../context/ToastContext';
import {
  formatDateRange,
  getCoverStyle,
  TRIP_STATUS_META,
} from '../utils/tripHelpers';

const WORKSPACE_TABS = [
  { id: 'overview', label: 'Overview & Charts', icon: BarChart3 },
  { id: 'expenses', label: 'Expenses', icon: Receipt },
  { id: 'participants', label: 'Participants', icon: Users },
  { id: 'settlements', label: 'Settlements', icon: ArrowLeftRight },
  { id: 'share', label: 'Share & Access', icon: Share2 },
];

export default function TripWorkspacePage() {
  const { tripId } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [trip, setTrip] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [balances, setBalances] = useState([]);
  const [myBalance, setMyBalance] = useState(null);
  const [analytics, setAnalytics] = useState({});
  const [balanceChecksum, setBalanceChecksum] = useState(0);
  const [expenses, setExpenses] = useState([]);
  const [suggestedPlan, setSuggestedPlan] = useState([]);

  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [editOpen, setEditOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [quickExpenseOpen, setQuickExpenseOpen] = useState(false);

  const loadTrip = useCallback(async () => {
    try {
      const [tripRes, expRes, setRes] = await Promise.all([
        tripApi.getTripById(tripId),
        expenseApi.getAll(tripId),
        settlementApi.getOverview(tripId),
      ]);
      setTrip(tripRes.trip);
      setParticipants(tripRes.participants || []);
      setBalances(tripRes.balances || []);
      setMyBalance(tripRes.myBalance || null);
      setAnalytics(tripRes.analytics || {});
      setBalanceChecksum(tripRes.balanceChecksum || 0);
      setExpenses(expRes.expenses || []);
      setSuggestedPlan(setRes.suggestedPlan || []);
    } catch (error) {
      showToast(error?.response?.data?.message || 'Could not load trip.', 'error');
      navigate('/trips', { replace: true });
    } finally {
      setLoading(false);
    }
  }, [tripId, navigate, showToast]);

  useEffect(() => {
    setLoading(true);
    loadTrip();
  }, [loadTrip]);

  const handleCopyInviteCode = () => {
    if (!trip?.inviteCode) return;
    navigator.clipboard.writeText(trip.inviteCode);
    showToast(`Copied invite code: ${trip.inviteCode}`, 'success');
  };

  const handleEditTrip = async (payload) => {
    setSaving(true);
    try {
      await tripApi.updateTrip(trip.id, payload);
      showToast('Trip updated!', 'success');
      setEditOpen(false);
      loadTrip();
    } catch (error) {
      showToast(error?.response?.data?.message || 'Failed to update trip.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading || !trip) {
    return (
      <AppLayout>
        <div className="space-y-4">
          <div className="h-44 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
          <div className="grid gap-4 sm:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-28 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800"
              />
            ))}
          </div>
        </div>
      </AppLayout>
    );
  }

  const cover = getCoverStyle(trip.coverImage);
  const statusMeta = TRIP_STATUS_META[trip.status] || TRIP_STATUS_META.upcoming;
  const canManage = trip.myRole === 'owner' || trip.myRole === 'admin';

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Top Back Link */}
        <div className="flex items-center justify-between">
          <Link
            to="/trips"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            All trips
          </Link>

          {canManage && (
            <Button variant="secondary" size="sm" onClick={() => setEditOpen(true)}>
              <Pencil className="h-3.5 w-3.5" />
              Edit trip
            </Button>
          )}
        </div>

        {/* Hero Cover Banner */}
        <div className="relative overflow-hidden rounded-3xl border border-slate-200/80 shadow-sm dark:border-slate-800">
          <div className="relative h-44 sm:h-48">
            {cover.isImage ? (
              <img src={cover.url} alt={trip.name} className="h-full w-full object-cover" />
            ) : (
              <div className={`h-full w-full bg-gradient-to-br ${cover.gradient}`} />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-transparent" />

            <div className="absolute inset-x-0 bottom-0 flex flex-col gap-3 p-6 text-white sm:flex-row sm:items-end sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                  <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-medium backdrop-blur-xs">
                    {trip.currency}
                  </span>
                </div>
                <h1 className="mt-2 font-display text-2xl font-bold sm:text-3xl">
                  {trip.name}
                </h1>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-200">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {trip.destination}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    {formatDateRange(trip.startDate, trip.endDate)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCopyInviteCode}
                className="inline-flex items-center gap-2 self-start rounded-xl bg-white/15 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur-xs transition-colors hover:bg-white/25 sm:self-auto cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5" />
                Code: <span className="font-money">{trip.inviteCode}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Workspace Navigation Tabs */}
        <div className="flex flex-wrap gap-1.5 rounded-2xl border border-slate-200/80 bg-white p-1.5 dark:border-slate-800 dark:bg-slate-900">
          {WORKSPACE_TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Active Tab Content */}
        {activeTab === 'overview' && (
          <OverviewAnalyticsTab
            trip={trip}
            balances={balances}
            myBalance={myBalance}
            analytics={analytics}
            expenses={expenses}
            suggestedPlan={suggestedPlan}
            balanceChecksum={balanceChecksum}
            onQuickAddExpense={() => setQuickExpenseOpen(true)}
          />
        )}

        {activeTab === 'expenses' && (
          <ExpenseTab
            trip={trip}
            participants={participants}
            onRefreshTrip={loadTrip}
          />
        )}

        {activeTab === 'participants' && (
          <ParticipantTab
            trip={trip}
            participants={participants}
            balances={balances}
            onRefresh={loadTrip}
          />
        )}

        {activeTab === 'settlements' && (
          <SettlementTab
            trip={trip}
            participants={participants}
            onRefreshTrip={loadTrip}
          />
        )}

        {activeTab === 'share' && <SharePermissionsTab trip={trip} />}
      </div>

      <TripFormModal
        open={editOpen}
        initialTrip={trip}
        submitting={saving}
        onClose={() => setEditOpen(false)}
        onSubmit={handleEditTrip}
      />

      <ExpenseFormModal
        open={quickExpenseOpen}
        trip={trip}
        participants={participants}
        onClose={() => setQuickExpenseOpen(false)}
        onSaved={loadTrip}
      />
    </AppLayout>
  );
}
