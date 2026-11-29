import { Link } from 'react-router-dom';
import {
  MapPin,
  Calendar,
  Users,
  Receipt,
  Archive,
  ArchiveRestore,
  Pencil,
  Trash2,
  ArrowUpRight,
} from 'lucide-react';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import { formatCurrency } from '../../utils/currency';
import {
  formatDateRange,
  getCoverStyle,
  TRIP_STATUS_META,
} from '../../utils/tripHelpers';

export default function TripCard({ trip, onEdit, onToggleArchive, onDelete }) {
  const cover = getCoverStyle(trip.coverImage);
  const statusMeta = TRIP_STATUS_META[trip.status] || TRIP_STATUS_META.upcoming;
  const canManage = trip.myRole === 'owner' || trip.myRole === 'admin';
  const isOwner = trip.myRole === 'owner';

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
      {/* Cover Banner */}
      <div className="relative h-32 w-full overflow-hidden">
        {cover.isImage ? (
          <img
            src={cover.url}
            alt={trip.name}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className={`h-full w-full bg-gradient-to-br ${cover.gradient}`} />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent" />

        {/* Status & Role Badges */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
          <Badge tone={statusMeta.tone} className="backdrop-blur-xs">
            {statusMeta.label}
          </Badge>
          <span className="rounded-full bg-black/40 px-2.5 py-0.5 text-[11px] font-medium capitalize text-white backdrop-blur-xs">
            {trip.myRole}
          </span>
        </div>

        {/* Title & Destination */}
        <div className="absolute bottom-3 left-3.5 right-3.5 text-white">
          <h3 className="truncate font-display text-lg font-bold leading-tight">
            {trip.name}
          </h3>
          <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-slate-200">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            {trip.destination}
          </p>
        </div>
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col justify-between p-4">
        <div className="space-y-3">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <Calendar className="h-3.5 w-3.5 shrink-0" />
            <span>{formatDateRange(trip.startDate, trip.endDate)}</span>
          </div>

          {trip.description && (
            <p className="line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              {trip.description}
            </p>
          )}

          {/* Metrics Row */}
          <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
            <div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Total Spend</p>
              <p className="font-money mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
                {formatCurrency(trip.totalExpensePaise || 0, trip.currency || 'INR', false)}
              </p>
            </div>
            <div>
              <p className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                <Users className="h-3 w-3" />
                Members
              </p>
              <p className="font-money mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
                {trip.participantCount || 1}
              </p>
            </div>
            <div>
              <p className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                <Receipt className="h-3 w-3" />
                Expenses
              </p>
              <p className="font-money mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
                {trip.expenseCount || 0}
              </p>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
          <Link to={`/trips/${trip.id}`} className="flex-1">
            <Button size="sm" className="w-full">
              Open Dashboard
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Button>
          </Link>

          {canManage && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onEdit(trip)}
                title="Edit trip"
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
              >
                <Pencil className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onToggleArchive(trip)}
                title={trip.isArchived ? 'Restore trip' : 'Archive trip'}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
              >
                {trip.isArchived ? (
                  <ArchiveRestore className="h-4 w-4" />
                ) : (
                  <Archive className="h-4 w-4" />
                )}
              </button>
              {isOwner && (
                <button
                  type="button"
                  onClick={() => onDelete(trip)}
                  title="Delete trip"
                  className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

