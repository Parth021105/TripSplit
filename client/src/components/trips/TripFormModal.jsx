import { useEffect, useState } from 'react';
import { X, Image as ImageIcon } from 'lucide-react';
import Button from '../ui/Button';
import Input from '../ui/Input';
import { COVER_PRESETS, CURRENCIES, toInputDate } from '../../utils/tripHelpers';

const INITIAL_FORM = {
  name: '',
  destination: '',
  startDate: '',
  endDate: '',
  description: '',
  currency: 'INR',
  status: 'upcoming',
  coverImage: 'preset:ocean',
};

export default function TripFormModal({
  open,
  initialTrip = null,
  submitting = false,
  onClose,
  onSubmit,
}) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [customUrlMode, setCustomUrlMode] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (initialTrip) {
      const isCustom =
        initialTrip.coverImage && !initialTrip.coverImage.startsWith('preset:');
      setCustomUrlMode(Boolean(isCustom));
      setForm({
        name: initialTrip.name || '',
        destination: initialTrip.destination || '',
        startDate: toInputDate(initialTrip.startDate),
        endDate: toInputDate(initialTrip.endDate),
        description: initialTrip.description || '',
        currency: initialTrip.currency || 'INR',
        status: initialTrip.status || 'upcoming',
        coverImage: initialTrip.coverImage || 'preset:ocean',
      });
    } else {
      const today = new Date().toISOString().split('T')[0];
      setCustomUrlMode(false);
      setForm({ ...INITIAL_FORM, startDate: today, endDate: today });
    }
  }, [open, initialTrip]);

  if (!open) return null;

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (form.name.trim().length < 2) {
      setError('Trip name must be at least 2 characters.');
      return;
    }
    if (!form.destination.trim()) {
      setError('Destination is required.');
      return;
    }
    if (!form.startDate || !form.endDate) {
      setError('Start and end dates are required.');
      return;
    }
    if (new Date(form.endDate) < new Date(form.startDate)) {
      setError('End date must be on or after the start date.');
      return;
    }

    onSubmit({
      name: form.name.trim(),
      destination: form.destination.trim(),
      startDate: form.startDate,
      endDate: form.endDate,
      description: form.description.trim(),
      currency: form.currency,
      status: form.status,
      coverImage: form.coverImage.trim() || 'preset:ocean',
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-xs">
      <div className="my-8 w-full max-w-xl rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              {initialTrip ? 'Edit Trip Details' : 'Create a New Trip'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Each trip keeps its own participants, expenses, and settlements.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300">
              {error}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Trip name"
              placeholder="Goa Trip 2026"
              value={form.name}
              onChange={handleChange('name')}
            />
            <Input
              label="Destination"
              placeholder="North Goa, India"
              value={form.destination}
              onChange={handleChange('destination')}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Start date"
              type="date"
              value={form.startDate}
              onChange={handleChange('startDate')}
            />
            <Input
              label="End date"
              type="date"
              value={form.endDate}
              onChange={handleChange('endDate')}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                Currency
              </label>
              <select
                value={form.currency}
                onChange={handleChange('currency')}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                {CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                Trip status
              </label>
              <select
                value={form.status}
                onChange={handleChange('status')}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <option value="upcoming">Upcoming</option>
                <option value="ongoing">Ongoing</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
              Description (optional)
            </label>
            <textarea
              rows={2}
              placeholder="Beach cottages, scooter rentals, and group dinners..."
              value={form.description}
              onChange={handleChange('description')}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>

          {/* Cover Picker */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
                Cover theme
              </label>
              <button
                type="button"
                onClick={() => {
                  setCustomUrlMode((prev) => !prev);
                  if (customUrlMode) {
                    setForm((f) => ({ ...f, coverImage: 'preset:ocean' }));
                  } else {
                    setForm((f) => ({ ...f, coverImage: '' }));
                  }
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400 cursor-pointer"
              >
                <ImageIcon className="h-3.5 w-3.5" />
                {customUrlMode ? 'Use preset theme' : 'Use custom image URL'}
              </button>
            </div>

            {customUrlMode ? (
              <Input
                placeholder="https://images.unsplash.com/..."
                value={form.coverImage}
                onChange={handleChange('coverImage')}
                hint="Paste any public image URL, or switch back to a preset gradient."
              />
            ) : (
              <div className="grid grid-cols-5 gap-2">
                {COVER_PRESETS.map((preset) => {
                  const selected = form.coverImage === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, coverImage: preset.id }))}
                      className={`group relative h-12 overflow-hidden rounded-xl bg-gradient-to-br ${preset.gradient} transition-all cursor-pointer ${
                        selected
                          ? 'ring-2 ring-indigo-600 ring-offset-2 dark:ring-offset-slate-900'
                          : 'opacity-80 hover:opacity-100'
                      }`}
                      title={preset.label}
                    >
                      <span className="absolute inset-x-0 bottom-0 bg-black/35 px-1 py-0.5 text-[10px] font-medium text-white truncate">
                        {preset.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
            <Button variant="secondary" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" loading={submitting}>
              {initialTrip ? 'Save changes' : 'Create trip'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

