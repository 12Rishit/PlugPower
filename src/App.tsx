import React from 'react';
import { BrowserRouter as Router, Navigate, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Header from './components/Header';
import Footer from './components/Footer';
import Home from './pages/Home';
import About from './pages/About';
import ChargingStations from './pages/ChargingStations';
import BatteryCalculator from './pages/BatteryCalculator';
import UserDashboard from './pages/UserDashboard';
import Contact from './pages/Contact';
import AuthPage from './pages/AuthPage';
import TripPlanner from './pages/TripPlanner';
import EvNews from './pages/EvNews';

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="min-h-screen bg-white">
          <Header />
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/stations" element={<ChargingStations />} />
            <Route path="/calculator" element={<BatteryCalculator />} />
            <Route path="/trip-planner" element={<TripPlanner />} />
            <Route path="/updates" element={<Navigate to="/updates/world" replace />} />
            <Route path="/updates/world" element={<EvNews key="world" region="world" />} />
            <Route path="/updates/india" element={<EvNews key="india" region="india" />} />
            <Route path="/dashboard" element={<UserDashboard />} />
            <Route path="/login" element={<AuthPage />} />
            <Route path="/contact" element={<Contact />} />
          </Routes>
          <Footer />
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;