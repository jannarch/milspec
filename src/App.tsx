import { useState } from 'react';
import { useAuth } from './contexts/AuthContext';
import Auth from './components/Auth';
import Dashboard from './components/Dashboard';
import LandingPage from './components/LandingPage';

export default function App() {
  const { user, loading } = useAuth();
  const [showAuth, setShowAuth] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F5F5F4] flex items-center justify-center">
        <div className="animate-pulse flex flex-col items-center">
          <div className="w-12 h-12 bg-[#E7E5E4] rounded-xl mb-4 text-emerald-500 font-black flex items-center justify-center text-3xl italic">M</div>
          <div className="h-4 w-24 bg-[#E7E5E4] rounded"></div>
        </div>
      </div>
    );
  }

  if (user) {
    return <Dashboard />;
  }

  return showAuth ? (
    <Auth onBack={() => setShowAuth(false)} />
  ) : (
    <LandingPage onStart={() => setShowAuth(true)} />
  );
}
