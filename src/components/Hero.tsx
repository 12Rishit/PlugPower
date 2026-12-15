import { ArrowRight, MapPin, Route, Zap } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Hero() {
  return (
    <section className="overflow-hidden bg-white">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-6 pb-20 pt-32 sm:pb-24 sm:pt-40 lg:grid-cols-[1.1fr_0.9fr] lg:gap-20 lg:px-8">
        <div>
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-emerald-700">
            <Zap className="h-4 w-4" aria-hidden="true" /> Your electric journey, simplified
          </p>
          <h1 className="mt-7 max-w-2xl text-5xl font-bold leading-[1.05] tracking-tight text-slate-900 sm:text-6xl lg:text-7xl">
            More road.<br /><span className="text-emerald-700">Less range anxiety.</span>
          </h1>
          <p className="mt-7 max-w-lg text-lg leading-8 text-slate-600">
            Find charging stations, plan your next trip and make more informed decisions along the way.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link to="/stations" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-emerald-700 px-6 py-3 text-sm font-semibold text-white transition hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700">
              Find a charger <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link to="/trip-planner" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-slate-300 px-6 py-3 text-sm font-semibold text-slate-900 transition hover:border-emerald-700 hover:text-emerald-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700">
              Plan a trip <Route className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <p className="mt-6 max-w-lg text-xs leading-5 text-slate-500">Station availability is not live. Always confirm details before travelling.</p>
        </div>
        <div className="relative flex min-h-64 items-center justify-center overflow-hidden rounded-3xl bg-emerald-50 p-8 sm:min-h-96" aria-hidden="true">
          <div className="absolute h-64 w-64 rounded-full border border-emerald-200 sm:h-80 sm:w-80" />
          <div className="absolute h-44 w-44 rounded-full border border-emerald-200 sm:h-60 sm:w-60" />
          <div className="relative flex h-28 w-28 items-center justify-center rounded-full bg-emerald-700 text-white sm:h-36 sm:w-36">
            <Zap className="h-12 w-12 sm:h-16 sm:w-16" />
          </div>
          <div className="absolute bottom-7 left-7 flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm">
            <MapPin className="h-4 w-4 text-emerald-700" /> Find your next charge
          </div>
        </div>
      </div>
    </section>
  );
}
