import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plug, Menu, X, User as UserIcon, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const navigation = [
  { name: 'Home', href: '/' },
  { name: 'About', href: '/about' },
  { name: 'Charging Stations', href: '/stations' },
  { name: 'Battery Range Calculator', href: '/calculator' },
  { name: 'Trip Planner', href: '/trip-planner' },
  { name: 'EV News', href: '/updates' },
  { name: 'Dashboard', href: '/dashboard' },
  { name: 'Contact Us', href: '/contact' },
];

export default function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { session, profile, signOut } = useAuth();
  const signedIn = Boolean(session);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  const accountButton = signedIn ? (
    <div className="flex items-center gap-2">
      <Link
        to="/dashboard"
        className="inline-flex max-w-48 items-center gap-2 rounded-full bg-gray-100 px-4 py-2.5 text-sm font-semibold text-gray-900 hover:bg-gray-200"
      >
        <UserIcon className="h-4 w-4 shrink-0 text-green-600" />
        <span className="truncate">{profile?.username ? `@${profile.username}` : 'Dashboard'}</span>
      </Link>
      <button
        onClick={() => signOut()}
        title="Sign out"
        className="inline-flex items-center justify-center rounded-full p-2.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
      >
        <LogOut className="h-4 w-4" />
      </button>
    </div>
  ) : (
    <Link
      to="/login"
      className="rounded-full bg-green-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-green-500"
    >
      Sign in / Sign up
    </Link>
  );

  return (
    <header className="fixed w-full bg-white/95 shadow-sm z-50">
      <nav className="mx-auto flex max-w-7xl items-center justify-between p-6 backdrop-blur-sm lg:px-8" aria-label="Global">
        <div className="flex xl:flex-1">
          <Link to="/" className="-m-1.5 p-1.5 flex items-center gap-2">
            <Plug className="h-8 w-8 text-green-600" />
            <span className="text-xl font-semibold text-gray-900">Plug & Power</span>
          </Link>
        </div>
        <div className="flex xl:hidden">
          <button
            type="button"
            className="-m-2.5 inline-flex items-center justify-center rounded-md p-2.5 text-gray-700"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation"
          >
            <Menu className="h-6 w-6" aria-hidden="true" />
          </button>
        </div>
        <div className="hidden xl:flex xl:gap-x-5">
          {navigation.map((item) => (
            <Link
              key={item.name}
              to={item.href}
              className="text-sm font-semibold leading-6 text-gray-900 hover:text-green-600 transition"
            >
              {item.name}
            </Link>
          ))}
        </div>
        <div className="hidden xl:flex xl:flex-1 xl:justify-end">{accountButton}</div>
      </nav>
      <div id="mobile-navigation" className={`xl:hidden ${mobileMenuOpen ? 'fixed inset-0 z-50' : 'hidden'}`}>
        <div className="fixed inset-0 bg-black/20 backdrop-blur-sm" aria-hidden="true" onClick={() => setMobileMenuOpen(false)} />
        <div className="fixed inset-y-0 right-0 z-50 w-full overflow-y-auto bg-white px-6 py-6 sm:max-w-sm">
          <div className="flex items-center justify-between">
            <Link to="/" onClick={() => setMobileMenuOpen(false)} className="-m-1.5 p-1.5 flex items-center gap-2">
              <Plug className="h-8 w-8 text-green-600" />
              <span className="text-xl font-semibold text-gray-900">Plug & Power</span>
            </Link>
            <button
              type="button"
              className="-m-2.5 rounded-md p-2.5 text-gray-700"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
            >
              <X className="h-6 w-6" />
            </button>
          </div>
          <div className="mt-6 flow-root">
            <div className="-my-6 divide-y divide-gray-500/10">
              <div className="space-y-2 py-6">
                {navigation.map((item) => (
                  <Link
                    key={item.name}
                    to={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="-mx-3 block rounded-lg px-3 py-2 text-base font-semibold leading-7 text-gray-900 hover:bg-gray-50"
                  >
                    {item.name}
                  </Link>
                ))}
              </div>
              <div className="py-6">
                {signedIn ? (
                  <button
                    onClick={() => {
                      setMobileMenuOpen(false);
                      signOut();
                    }}
                    className="-mx-3 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-base font-semibold text-gray-900 hover:bg-gray-50"
                  >
                    <LogOut className="h-5 w-5" />
                    Sign out
                  </button>
                ) : (
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="-mx-3 block rounded-lg bg-green-600 px-3 py-2.5 text-center text-base font-semibold text-white hover:bg-green-500"
                  >
                    Sign in / Sign up
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
