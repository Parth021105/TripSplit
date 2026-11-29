import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import Button from '../ui/Button';

export default function CTASection() {
  return (
    <section className="px-4 pb-16 sm:px-6 sm:pb-24">
      <div className="mx-auto max-w-6xl overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-600 to-violet-700 px-6 py-12 text-center text-white shadow-xl shadow-indigo-600/20 sm:px-12 sm:py-16">
        <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
          Planning your next trip with friends?
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-base text-indigo-100">
          Set up your trip workspace in seconds, invite everyone with a link, and settle up with zero
          math headaches.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link to="/signup">
            <Button
              size="lg"
              className="w-full bg-white text-indigo-700 hover:bg-indigo-50 sm:w-auto dark:bg-white dark:text-indigo-700 dark:hover:bg-indigo-50"
            >
              Create free account
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
          <Link to="/login">
            <Button
              variant="ghost"
              size="lg"
              className="w-full border border-white/30 text-white hover:bg-white/10 sm:w-auto dark:text-white dark:hover:bg-white/10"
            >
              I already have an account
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
}

