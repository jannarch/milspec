import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  LayoutDashboard, 
  Dumbbell, 
  Apple, 
  TrendingUp, 
  Target, 
  Settings,
  Plus,
  LogOut,
  ChevronRight,
  Scale,
  Flame,
  PieChart,
  Activity,
  Shield,
  BarChart3
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { cn } from '../lib/utils';
import WorkoutsView from './WorkoutsView';
import MacrosView from './MacrosView';
import ProgressView from './ProgressView';
import GoalsView from './GoalsView';
import Overview from './Overview';
import ProfileSettings from './ProfileSettings';
import AdminDashboard from './AdminDashboard';

export default function Dashboard() {
  const { user, signOut } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [profile, setProfile] = useState<any>(null);

  const isAdmin = user?.email === 'admin@milspec.com';

  useEffect(() => {
    if (isAdmin && activeTab !== 'admin' && activeTab !== 'settings') {
      setActiveTab('admin');
    }
  }, [isAdmin]);

  useEffect(() => {
    if (user) {
      fetchProfile();
    }
  }, [user]);

  const fetchProfile = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user?.id)
        .single();
      
      if (error && error.code === 'PGRST116') {
         // Profile doesn't exist yet, create a default one
         const { data: newUser } = await supabase.auth.getUser();
         if (newUser.user) {
            const defaultUsername = newUser.user.email?.split('@')[0].toUpperCase() || 'OPERATOR';
            const { data: newProfile } = await supabase
              .from('profiles')
              .insert({ 
                id: newUser.user.id, 
                username: defaultUsername,
                gender: 'male',
                activity_level: 'moderate'
              })
              .select()
              .single();
            if (newProfile) setProfile(newProfile);
         }
      } else if (error) {
         console.error('Profile fetch error:', error);
      }
      if (data) setProfile(data);
    } catch (err) {
      console.error('Unexpected error during profile fetch:', err);
    }
  };

  const navItems = isAdmin 
    ? [{ id: 'admin', icon: BarChart3, label: 'HQ Center' }]
    : [
        { id: 'overview', icon: LayoutDashboard, label: 'Command' },
        { id: 'workouts', icon: Dumbbell, label: 'Operasi' },
        { id: 'macros', icon: Apple, label: 'Ransum' },
        { id: 'progress', icon: TrendingUp, label: 'Laporan' },
        { id: 'goals', icon: Target, label: 'Misi' },
      ];

  return (
    <div className="min-h-screen bg-[#0F0F0F] text-[#F5F5F5] flex flex-col md:flex-row">
      {/* Mobile Header */}
      <div className="md:hidden flex items-center justify-between p-6 bg-zinc-950 border-b border-zinc-800 sticky top-0 z-50">
        <div className="flex items-center gap-2">
          <Shield className="text-emerald-500 w-6 h-6" />
          <span className="font-black text-xl uppercase tracking-tighter italic">Armada</span>
        </div>
        <div className="flex items-center gap-4">
          <button 
            onClick={signOut}
            className="flex items-center gap-2 px-3 py-1 bg-red-500/10 text-red-500 border border-red-500/20 font-black text-[10px] uppercase tracking-widest"
          >
            <LogOut size={16} />
            <span>Keluar</span>
          </button>
        </div>
      </div>

      {/* Sidebar - Mobile Navigation Bottom / Desktop Sidebar */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 md:sticky md:top-0 md:h-screen md:w-64 bg-zinc-950 border-t md:border-t-0 md:border-r border-zinc-800 flex md:flex-col items-center md:items-start p-4 md:p-6 overflow-y-auto scrollbar-hide">
        <div className="hidden md:flex items-center gap-3 mb-16 px-2">
          <div className={cn("w-10 h-10 rounded-lg flex items-center justify-center", isAdmin ? "bg-red-600" : "bg-emerald-500")}>
            {isAdmin ? <BarChart3 className="text-white w-6 h-6" /> : <Shield className="text-black w-6 h-6" />}
          </div>
          <span className="font-black text-2xl uppercase tracking-tighter italic">{isAdmin ? 'CENTRAL' : 'Armada'}</span>
        </div>

        <div className="flex w-full md:flex-col justify-between md:justify-start gap-1 md:gap-4 px-2 md:px-0">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={cn(
                "flex flex-col md:flex-row items-center md:items-center gap-1 md:gap-4 px-2 md:px-3 py-2 md:py-3 rounded-none transition-all w-full font-black text-[9px] md:text-xs uppercase tracking-widest",
                activeTab === item.id 
                  ? (item.id === 'admin' ? 'text-red-500 border-red-500 bg-red-500/5 md:border-r-4' : 'text-emerald-400 md:border-r-4 border-emerald-400 bg-emerald-400/5') 
                  : 'text-zinc-500 hover:text-white hover:bg-zinc-900'
              )}
            >
              <item.icon size={20} className="md:w-[22px] md:h-[22px]" strokeWidth={activeTab === item.id ? 2.5 : 2} />
              <span className="md:text-sm">{item.label.split(' ')[0]}</span>
            </button>
          ))}
          {/* Mobile Sign Out Icon */}
          <button
            onClick={signOut}
            className="flex md:hidden flex-col items-center gap-1 px-2 py-2 text-red-500 font-black text-[9px] uppercase tracking-widest"
          >
            <LogOut size={20} />
            <span>Keluar</span>
          </button>
        </div>

        <div className="hidden md:block mt-auto w-full pt-6 border-t border-zinc-800">
          <div className="px-2 mb-4">
            <div 
              onClick={() => setActiveTab('settings')}
              className={cn(
                "flex items-center gap-3 p-3 bg-zinc-900/50 border border-zinc-800 hover:border-zinc-700 transition-all group cursor-pointer",
                isAdmin && "border-red-900/50"
              )}
            >
              <div className={cn(
                "w-10 h-10 shrink-0 rounded-none flex items-center justify-center text-sm font-black text-black group-hover:scale-105 transition-transform",
                isAdmin ? "bg-red-600 text-white" : "bg-emerald-500"
              )}>
                {user?.email?.[0].toUpperCase()}
              </div>
              <div className="overflow-hidden">
                <p className="text-[10px] font-black uppercase truncate text-white">{user?.email}</p>
                <div className="flex items-center gap-1.5">
                  <div className={cn("w-1.5 h-1.5 rounded-full animate-pulse", isAdmin ? "bg-red-500" : "bg-emerald-500")}></div>
                  <p className={cn("text-[9px] font-mono uppercase", isAdmin ? "text-red-400" : "text-emerald-400")}>
                    {isAdmin ? 'HQ AUTHENTICATED' : 'Sistem Online'}
                  </p>
                </div>
              </div>
            </div>
          </div>
          
          <div className="px-2 space-y-1">
            <button 
              onClick={signOut}
              className="flex items-center gap-3 px-3 py-3 transition-all w-full font-black text-xs uppercase tracking-widest text-red-500 hover:bg-red-500/10"
            >
              <LogOut size={18} />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="flex-1 p-4 md:p-10 pb-24 md:pb-10 overflow-y-auto max-w-7xl mx-auto w-full selection:bg-emerald-500 selection:text-black">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="h-full"
          >
            {activeTab === 'overview' && <Overview profile={profile} setActiveTab={setActiveTab} />}
            {activeTab === 'workouts' && <WorkoutsView userId={user?.id} />}
            {activeTab === 'macros' && <MacrosView userId={user?.id} />}
            {activeTab === 'progress' && <ProgressView userId={user?.id} profile={profile} />}
            {activeTab === 'goals' && <GoalsView userId={user?.id} />}
            {activeTab === 'settings' && <ProfileSettings profile={profile} onUpdate={fetchProfile} />}
            {activeTab === 'admin' && isAdmin && <AdminDashboard />}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
