import { ArrowRight, Zap } from 'lucide-react';
import { Link } from 'react-router-dom';

const links = [
  { number: '01', label: 'Find a charging station', to: '/stations' },
  { number: '02', label: 'Plan a trip', to: '/trip-planner' },
  { number: '03', label: 'Estimate your range', to: '/calculator' },
];

export default function About() {
  return (
    <main className="bg-white text-slate-900">
      <section className="mx-auto max-w-7xl px-6 pb-16 pt-32 sm:pb-24 sm:pt-40 lg:px-8">
        <div className="grid items-end gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-20">
          <div>
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-emerald-700">
              <Zap className="h-4 w-4" aria-hidden="true" /> About Plug &amp; Power
            </p>
            <h1 className="mt-7 max-w-2xl text-5xl font-bold leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl">
              Going electric, <span className="text-emerald-700">made simpler.</span>
            </h1>
            <p className="mt-7 max-w-lg text-lg leading-8 text-slate-600">
              A little less guesswork for the road ahead. Find chargers, explore your range and plan your journey, all in one place.
            </p>
            <div className="mt-10 flex items-center gap-3 text-sm font-medium text-slate-500">
              <span className="h-px w-10 bg-emerald-600" aria-hidden="true" />
              Made for EV journeys in India
            </div>
          </div>
          <div className="relative">
            <img
              src="https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&amp;fit=crop&amp;w=1200&amp;q=80"
              alt="An electric vehicle connected to a charger"
              className="aspect-[4/3] w-full rounded-2xl object-cover"
              width="1200"
              height="900"
            />
            <div className="absolute -bottom-4 right-4 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white shadow-lg sm:right-6">
              Ready for the road ahead
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-slate-200 bg-slate-50">
        <div className="mx-auto grid max-w-7xl gap-5 px-6 py-16 sm:py-20 lg:grid-cols-[0.7fr_1.3fr] lg:gap-20 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-700">Why we&apos;re here</p>
          <div>
            <h2 className="max-w-3xl text-2xl font-semibold leading-snug tracking-tight sm:text-3xl">
              Your next charge shouldn&apos;t be the hardest part of your journey.
            </h2>
            <p className="mt-5 max-w-2xl text-base leading-8 text-slate-600">
              Plug &amp; Power brings useful EV information together, helping drivers in India make more informed decisions before setting off.
            </p>
            <p className="mt-4 max-w-2xl text-sm leading-6 text-slate-500">
              Station availability is not live. Routes, range and costs are estimates; confirm station access, compatibility and operating status before travelling.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-10 px-6 py-20 sm:py-24 lg:grid-cols-[0.7fr_1.3fr] lg:gap-20 lg:px-8">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-700">Start exploring</p>
          <h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">Where to next?</h2>
          <p className="mt-4 max-w-xs text-base leading-7 text-slate-600">Simple tools for wherever the road takes you.</p>
        </div>
        <div className="border-t border-slate-200">
          {links.map((link) => (
            <Link key={link.to} to={link.to} className="group flex min-h-20 items-center gap-5 border-b border-slate-200 py-5 transition hover:text-emerald-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700">
              <span className="text-xs font-semibold tracking-wider text-emerald-700">{link.number}</span>
              <span className="flex-1 text-lg font-semibold sm:text-xl">{link.label}</span>
              <ArrowRight className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 pb-20 sm:pb-24 lg:px-8">
        <div className="flex flex-col gap-5 border-t border-slate-200 pt-8 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-700">The founder</p>
            <h2 className="mt-2 text-lg font-semibold">Rishit Agnihotri</h2>
            <p className="mt-1 text-sm text-slate-500">Founder &amp; CEO, Plug &amp; Power</p>
          </div>
          <Link to="/stations" className="inline-flex min-h-12 items-center justify-center gap-2 self-start rounded-full bg-emerald-700 px-6 py-3 text-sm font-semibold text-white transition hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700">
            Explore stations <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </main>
  );
}
