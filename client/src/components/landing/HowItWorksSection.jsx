import { MapPin, Receipt, CheckCheck } from 'lucide-react';

const STEPS = [
  {
    step: '01',
    icon: MapPin,
    title: 'Create a trip & invite friends',
    description:
      'Set up "Goa Trip 2026" in 10 seconds. Add friends manually or share an invite link so everyone can view and add expenses.',
  },
  {
    step: '02',
    icon: Receipt,
    title: 'Log bills as you travel',
    description:
      'Record who paid (even multiple payers), attach a receipt photo, and pick equal, unequal, percentage, or shares split among selected people.',
  },
  {
    step: '03',
    icon: CheckCheck,
    title: 'Settle with minimal transfers',
    description:
      'TripSplit calculates exact net balances and generates the shortest settlement plan. Pay via UPI and mark transfers confirmed.',
  },
];

export default function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="border-y border-slate-200/70 bg-white py-16 sm:py-24 dark:border-slate-800/80 dark:bg-slate-900/40"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            Simple 3-Step Flow
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
            From messy group bills to zero stress
          </h2>
          <p className="mt-3 text-base text-slate-600 dark:text-slate-300">
            No spreadsheets, no calculator screenshots in WhatsApp groups.
          </p>
        </div>

        <div className="mt-12 grid gap-8 md:grid-cols-3">
          {STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="relative rounded-2xl border border-slate-200/80 bg-slate-50/70 p-6 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-sm shadow-indigo-600/25">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="font-money text-2xl font-bold text-slate-200 dark:text-slate-800">
                    {item.step}
                  </span>
                </div>
                <h3 className="mt-5 font-display text-lg font-semibold text-slate-900 dark:text-white">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

