import { Zap, Calculator, LineChart, IndianRupee as Rupee, Shield, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';

const features = [
  {
    name: 'Find Charging Stations',
    description: 'Explore charging station listings across India and open directions to a station.',
    icon: MapPin,
    href: '/stations',
  },
  {
    name: 'Charging Cost Estimate',
    description: 'Estimate public charging costs using an editable price per kWh.',
    icon: Rupee,
    href: '/calculator',
  },
  {
    name: 'FAME II Benefits Tracker',
    description: 'Manually track your recorded FAME II benefits and their status.',
    icon: Shield,
    href: '/dashboard',
  },
  {
    name: 'Station Availability',
    description: 'Find station listings. Live connector availability requires an operator feed and is not yet available.',
    icon: Zap,
    href: '/stations',
  },
  {
    name: 'Range Calculator',
    description: 'Plan your journey with our India-specific EV range calculator considering traffic and climate.',
    icon: Calculator,
    href: '/calculator',
  },
  {
    name: 'Usage Analytics',
    description: 'Track your charging history and expenses in INR with detailed monthly reports.',
    icon: LineChart,
    href: '/dashboard',
  },
];

export default function Features() {
  return (
    <div className="bg-slate-50 py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="text-sm font-bold uppercase tracking-[0.18em] text-emerald-700">Made for the journey</h2>
          <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Everything you need to plan ahead.
          </p>
          <p className="mt-6 text-lg leading-8 text-gray-600">
            Practical tools for finding a charger, understanding your range and tracking your charging.
          </p>
        </div>
        <div className="mt-12">
          <dl className="grid grid-cols-1 gap-x-10 md:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <div key={feature.name} className="flex flex-col border-t border-slate-200 py-7">
                <dt className="flex items-center gap-x-3 text-base font-semibold leading-7 text-gray-900">
                  <span className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700"><feature.icon className="h-5 w-5 flex-none" aria-hidden="true" /></span>
                  {feature.name}
                </dt>
                <dd className="mt-4 flex flex-auto flex-col text-base leading-7 text-gray-600">
                  <p className="flex-auto">{feature.description}</p>
                  <Link to={feature.href} className="mt-3 self-start text-sm font-semibold text-emerald-700 hover:text-emerald-900">
                    Explore <span className="sr-only">{feature.name}</span> →
                  </Link>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </div>
  );
}