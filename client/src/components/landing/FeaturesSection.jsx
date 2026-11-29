import {
  SlidersHorizontal,
  Users,
  GitBranch,
  BarChart3,
  Smartphone,
  WifiOff,
} from 'lucide-react';
import Card from '../ui/Card';

const FEATURES = [
  {
    icon: SlidersHorizontal,
    title: '5 Flexible Split Methods',
    description:
      'Split equally, by exact rupee amounts, percentages, weighted shares, or only among selected members who joined an activity.',
    tone: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400',
  },
  {
    icon: Users,
    title: 'Multiple Payers on One Bill',
    description:
      'Did Rahul pay ₹12,000 and Aman pay ₹8,000 for the same hotel? Record multiple contributors on a single expense effortlessly.',
    tone: 'bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-400',
  },
  {
    icon: GitBranch,
    title: 'Smart Debt Simplification',
    description:
      'Our Min-Cash-Flow algorithm minimizes transfers across all 15+ friends so nobody has to make 20 separate payments.',
    tone: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400',
  },
  {
    icon: BarChart3,
    title: 'Visual Trip Analytics',
    description:
      'See category spending, top spenders, daily expense trends, and every participant’s step-by-step Paid vs Share breakdown.',
    tone: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400',
  },
  {
    icon: Smartphone,
    title: 'UPI Pay & WhatsApp Summary',
    description:
      'Launch any UPI app directly with pre-filled amount and payee, or share the entire group settlement summary on WhatsApp.',
    tone: 'bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400',
  },
  {
    icon: WifiOff,
    title: 'Offline Entry & Receipt Photos',
    description:
      'No network on the highway to Manali? Save bills with receipt photos offline and automatically sync when signal returns.',
    tone: 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400',
  },
];

export default function FeaturesSection() {
  return (
    <section id="features" className="py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            Everything a Group Trip Needs
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
            Built for real-world trip chaos
          </h2>
          <p className="mt-3 text-base text-slate-600 dark:text-slate-300">
            Trips aren’t neat spreadsheets. Friends join late, skip dinners, or split hotel deposits.
            TripSplit handles every edge case cleanly.
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <Card key={feature.title} hover className="flex flex-col justify-between p-6">
                <div>
                  <div
                    className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl ${feature.tone}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-display text-lg font-semibold text-slate-900 dark:text-white">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {feature.description}
                  </p>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}

