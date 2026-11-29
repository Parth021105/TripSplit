export const COVER_PRESETS = [
  {
    id: 'preset:ocean',
    label: 'Goa Coast',
    gradient: 'from-sky-500 via-indigo-600 to-violet-700',
  },
  {
    id: 'preset:mountain',
    label: 'Manali Peaks',
    gradient: 'from-slate-700 via-indigo-800 to-sky-700',
  },
  {
    id: 'preset:sunset',
    label: 'Desert Sunset',
    gradient: 'from-amber-500 via-orange-600 to-rose-600',
  },
  {
    id: 'preset:forest',
    label: 'Hill Station',
    gradient: 'from-emerald-600 via-teal-600 to-cyan-700',
  },
  {
    id: 'preset:city',
    label: 'Weekend City',
    gradient: 'from-fuchsia-600 via-purple-600 to-indigo-700',
  },
];

export const CURRENCIES = [
  { code: 'INR', label: 'INR (₹) — Indian Rupee' },
  { code: 'USD', label: 'USD ($) — US Dollar' },
  { code: 'EUR', label: 'EUR (€) — Euro' },
  { code: 'GBP', label: 'GBP (£) — British Pound' },
  { code: 'AED', label: 'AED — UAE Dirham' },
  { code: 'THB', label: 'THB (฿) — Thai Baht' },
];

export const TRIP_STATUS_META = {
  upcoming: { label: 'Upcoming', tone: 'indigo' },
  ongoing: { label: 'Ongoing', tone: 'emerald' },
  completed: { label: 'Completed', tone: 'slate' },
};

export function getCoverStyle(coverImage = 'preset:ocean') {
  const preset = COVER_PRESETS.find((p) => p.id === coverImage);
  if (preset) {
    return { isImage: false, gradient: preset.gradient };
  }
  if (coverImage && (coverImage.startsWith('http://') || coverImage.startsWith('https://'))) {
    return { isImage: true, url: coverImage };
  }
  return { isImage: false, gradient: COVER_PRESETS[0].gradient };
}

export function formatDateRange(startDate, endDate) {
  if (!startDate || !endDate) return '';
  const start = new Date(startDate);
  const end = new Date(endDate);
  const fmt = new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  return `${fmt.format(start)} – ${fmt.format(end)}`;
}

export function toInputDate(dateValue) {
  if (!dateValue) return '';
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().split('T')[0];
}

