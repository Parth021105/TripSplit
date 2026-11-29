import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Compass, MapPin, Calendar, Loader2, ArrowRight } from 'lucide-react';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import { inviteApi } from '../api/inviteApi';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDateRange } from '../utils/tripHelpers';

export default function JoinTripPage() {
  const { token } = useParams();
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [invitation, setInvitation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    let cancelled = false;
    inviteApi
      .preview(token)
      .then((res) => {
        if (!cancelled) setInvitation(res.invitation);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err?.response?.data?.message || 'Invalid or expired invite link.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  const handleJoin = async () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: location } });
      return;
    }

    setJoining(true);
    try {
      const res = await inviteApi.accept(token);
      showToast(res.message, 'success');
      navigate(`/trips/${res.tripId}`, { replace: true });
    } catch (err) {
      showToast(err?.response?.data?.message || 'Could not join trip.', 'error');
    } finally {
      setJoining(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12 dark:bg-slate-950">
      <Card className="w-full max-w-md p-6 text-center">
        {loading ? (
          <div className="flex flex-col items-center gap-3 py-8">
            <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
            <p className="text-sm text-slate-500">Checking trip invitation...</p>
          </div>
        ) : error ? (
          <div className="space-y-4 py-4">
            <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              Invitation Unavailable
            </h1>
            <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>
            <Link to="/trips">
              <Button variant="secondary" className="w-full">
                Go to Trips
              </Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
              <Compass className="h-6 w-6" />
            </div>

            <div>
              <Badge tone="indigo" className="capitalize">
                Invited as {invitation.role}
              </Badge>
              <h1 className="mt-3 font-display text-2xl font-bold text-slate-900 dark:text-white">
                {invitation.trip.name}
              </h1>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Invited by {invitation.invitedBy?.name || 'a trip member'}
              </p>
            </div>

            <div className="space-y-2 rounded-2xl bg-slate-50 p-4 text-left text-xs text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
              <p className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-indigo-500" />
                <span>{invitation.trip.destination}</span>
              </p>
              <p className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-indigo-500" />
                <span>{formatDateRange(invitation.trip.startDate, invitation.trip.endDate)}</span>
              </p>
            </div>

            <Button onClick={handleJoin} loading={joining} className="w-full">
              {isAuthenticated ? 'Accept & Join Trip' : 'Log in to Join Trip'}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
}

