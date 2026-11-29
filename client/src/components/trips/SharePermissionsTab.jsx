import { useCallback, useEffect, useState } from 'react';
import { Copy, Link2, MailPlus, Shield, Trash2 } from 'lucide-react';
import Card from '../ui/Card';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Badge from '../ui/Badge';
import { inviteApi } from '../../api/inviteApi';
import { useToast } from '../../context/ToastContext';

export default function SharePermissionsTab({ trip }) {
  const { showToast } = useToast();
  const canManage = trip.myRole === 'owner' || trip.myRole === 'admin';

  const [invitations, setInvitations] = useState([]);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('member');
  const [creating, setCreating] = useState(false);

  const loadInvitations = useCallback(async () => {
    try {
      const res = await inviteApi.getTripInvitations(trip.id);
      setInvitations(res.invitations || []);
    } catch {
      // ignore
    }
  }, [trip.id]);

  useEffect(() => {
    loadInvitations();
  }, [loadInvitations]);

  const copyText = (text, label) => {
    navigator.clipboard.writeText(text);
    showToast(`${label} copied to clipboard!`, 'success');
  };

  const handleGenerateLink = async () => {
    setCreating(true);
    try {
      const res = await inviteApi.create(trip.id, { role });
      const url = `${window.location.origin}/join/${res.invitation.token}`;
      copyText(url, 'Invite link');
      loadInvitations();
    } catch (error) {
      showToast(error?.response?.data?.message || 'Could not generate invite link.', 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleEmailInvite = async (e) => {
    e.preventDefault();
    if (!email.trim()) {
      showToast('Enter a friend’s email address.', 'error');
      return;
    }
    setCreating(true);
    try {
      const res = await inviteApi.create(trip.id, { email: email.trim(), role });
      showToast(res.message, 'success');
      setEmail('');
      loadInvitations();
    } catch (error) {
      showToast(error?.response?.data?.message || 'Could not send invite.', 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleRevoke = async (inviteId) => {
    try {
      await inviteApi.revoke(trip.id, inviteId);
      showToast('Invitation revoked.', 'info');
      loadInvitations();
    } catch (error) {
      showToast(error?.response?.data?.message || 'Could not revoke invitation.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Invite Code & Shareable Link */}
        <Card className="space-y-4 p-5">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Quick Join Code &amp; Link
          </h2>
          <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 dark:bg-slate-800/60">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Trip Invite Code</p>
              <p className="font-money text-lg font-bold tracking-wider text-indigo-600 dark:text-indigo-400">
                {trip.inviteCode}
              </p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => copyText(trip.inviteCode, 'Trip code')}
            >
              <Copy className="h-3.5 w-3.5" />
              Copy Code
            </Button>
          </div>

          {canManage && (
            <div className="space-y-2 border-t border-slate-100 pt-4 dark:border-slate-800">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Generate a shareable link so friends can join directly after logging in:
              </p>
              <Button onClick={handleGenerateLink} loading={creating} className="w-full">
                <Link2 className="h-4 w-4" />
                Generate &amp; Copy Invite Link
              </Button>
            </div>
          )}
        </Card>

        {/* Invite by Email */}
        <Card className="space-y-4 p-5">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Invite by Email
          </h2>
          {canManage ? (
            <form onSubmit={handleEmailInvite} className="space-y-3">
              <Input
                label="Friend's email"
                type="email"
                placeholder="aman@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />

              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700 dark:text-slate-200">
                  Permission Role
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                >
                  <option value="member">Member (view &amp; add expenses)</option>
                  {trip.myRole === 'owner' && (
                    <option value="admin">Admin (manage members, trips &amp; invites)</option>
                  )}
                </select>
              </div>

              <Button type="submit" loading={creating} className="w-full">
                <MailPlus className="h-4 w-4" />
                Send Invitation
              </Button>
            </form>
          ) : (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Only the Trip Owner or Admins can create new invitations.
            </p>
          )}
        </Card>
      </div>

      {/* Invitations History */}
      <Card className="p-5">
        <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
          Invitations ({invitations.length})
        </h3>
        {invitations.length === 0 ? (
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            No invitations generated yet.
          </p>
        ) : (
          <div className="mt-3 space-y-2">
            {invitations.map((inv) => {
              const joinUrl = `${window.location.origin}/join/${inv.token}`;
              return (
                <div
                  key={inv.id}
                  className="flex flex-col gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3 text-xs sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-800/40"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {inv.email || 'Shareable Invite Link'}
                      </span>
                      <Badge
                        tone={
                          inv.status === 'accepted'
                            ? 'emerald'
                            : inv.status === 'revoked'
                              ? 'rose'
                              : 'amber'
                        }
                        className="capitalize"
                      >
                        {inv.status}
                      </Badge>
                      <Badge tone="slate" className="capitalize">
                        {inv.role}
                      </Badge>
                    </div>
                    <p className="mt-1 truncate text-[11px] text-slate-500">{joinUrl}</p>
                  </div>

                  <div className="flex items-center gap-2">
                    {inv.status === 'pending' && (
                      <>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => copyText(joinUrl, 'Invite link')}
                        >
                          <Copy className="h-3 w-3" />
                          Copy Link
                        </Button>
                        {canManage && (
                          <button
                            type="button"
                            onClick={() => handleRevoke(inv.id)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                            title="Revoke invitation"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Role Permissions Info */}
      <Card className="p-5">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-indigo-500" />
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Trip Role Permissions
          </h3>
        </div>
        <div className="mt-3 grid gap-3 text-xs sm:grid-cols-3">
          <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
            <p className="font-semibold text-slate-900 dark:text-white">Owner</p>
            <p className="mt-1 text-slate-500">
              Full control: delete trip, manage roles, edit trip, invite &amp; manage all expenses.
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
            <p className="font-semibold text-slate-900 dark:text-white">Admin</p>
            <p className="mt-1 text-slate-500">
              Edit trip details, add/remove participants, send invites, and manage expenses.
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
            <p className="font-semibold text-slate-900 dark:text-white">Member</p>
            <p className="mt-1 text-slate-500">
              View trip dashboard, add expenses, record settlements, and view participant breakdowns.
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}

