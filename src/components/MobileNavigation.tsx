import { Calculator, Home, MapPin, Route, UserRound } from 'lucide-react';
import { NavLink } from 'react-router-dom';

const links = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/stations', label: 'Stations', icon: MapPin },
  { to: '/trip-planner', label: 'Plan', icon: Route },
  { to: '/calculator', label: 'Range', icon: Calculator },
  { to: '/dashboard', label: 'Account', icon: UserRound },
];

export default function MobileNavigation() {
  return (
    <nav aria-label="Mobile quick navigation" className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_18px_rgba(15,23,42,0.06)] backdrop-blur md:hidden">
      <div className="mx-auto grid max-w-lg grid-cols-5">
        {links.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) =>
            `flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] font-semibold transition ${isActive ? 'text-emerald-700' : 'text-slate-500 hover:text-slate-900'}`}>
            <Icon className="h-5 w-5" aria-hidden="true" />
            <span>{label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
