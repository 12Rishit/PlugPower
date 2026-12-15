import { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Navigate, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Header from './components/Header';
import Footer from './components/Footer';
import MobileNavigation from './components/MobileNavigation';
import Home from './pages/Home';
const About = lazy(() => import('./pages/About'));
const ChargingStations = lazy(() => import('./pages/ChargingStations'));
const BatteryCalculator = lazy(() => import('./pages/BatteryCalculator'));
const UserDashboard = lazy(() => import('./pages/UserDashboard'));
const Contact = lazy(() => import('./pages/Contact'));
const AuthPage = lazy(() => import('./pages/AuthPage'));
const TripPlanner = lazy(() => import('./pages/TripPlanner'));

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="min-h-screen bg-white pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0">
          <Header />
          <Suspense fallback={<main className="min-h-screen bg-gray-50 px-6 pt-28" role="status">Loading page…</main>}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/stations" element={<ChargingStations />} />
            <Route path="/calculator" element={<BatteryCalculator />} />
            <Route path="/trip-planner" element={<TripPlanner />} />
            <Route path="/updates/*" element={<Navigate to="/" replace />} />
            <Route path="/dashboard" element={<UserDashboard />} />
            <Route path="/login" element={<AuthPage />} />
            <Route path="/contact" element={<Contact />} />
          </Routes>
          </Suspense>
          <Footer />
          <MobileNavigation />
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;