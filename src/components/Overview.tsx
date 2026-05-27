import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Flame, Scale, PieChart, TrendingUp, ChevronRight, Activity, Plus, Apple, Target, Settings } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { formatWeight } from '../lib/utils';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface OverviewProps {
  profile: any;
  setActiveTab: (tab: string) => void;
}

export default function Overview({ profile, setActiveTab }: OverviewProps) {
  const [stats, setStats] = useState({
    caloriesToday: 0,
    macrosToday: { protein: 0, carbs: 0, fat: 0 },
    workoutsThisWeek: 0,
    weightHistory: [] as any[]
  });

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const today = new Date().toISOString().split('T')[0];
      
      // Fetch meals today
      const { data: meals, error: mealsError } = await supabase
        .from('meals')
        .select('*')
        .gte('meal_time', today);
      
      if (mealsError) throw mealsError;

      const totals = meals?.reduce((acc, meal) => ({
        calories: acc.calories + (meal.calories || 0),
        protein: acc.protein + (meal.protein_g || 0),
        carbs: acc.carbs + (meal.carbs_g || 0),
        fat: acc.fat + (meal.fat_g || 0)
      }), { calories: 0, protein: 0, carbs: 0, fat: 0 }) || { calories: 0, protein: 0, carbs: 0, fat: 0 };

      // Fetch weight history (last 7 logs)
      const { data: weightLogs, error: weightError } = await supabase
        .from('weight_log')
        .select('weight_kg, logged_at')
        .order('logged_at', { ascending: true })
        .limit(7);

      if (weightError) throw weightError;

      setStats({
        caloriesToday: Math.round(totals.calories),
        macrosToday: {
          protein: Math.round(totals.protein),
          carbs: Math.round(totals.carbs),
          fat: Math.round(totals.fat)
        },
        workoutsThisWeek: 0, // Simplified for now
        weightHistory: weightLogs || []
      });
    } catch (err: any) {
      console.error('Error fetching stats:', err);
    }
  };

  const bmi = profile?.weight_kg && profile?.height_cm 
    ? (profile.weight_kg / ((profile.height_cm / 100) ** 2)).toFixed(1)
    : '--';

  return (
    <div className="space-y-12">
      <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
        <div>
          <h1 className="bold-header">COMMAND CENTER</h1>
          <p className="mono-label mt-2 text-emerald-500">OPERATIONAL STATUS: READY • {new Date().toLocaleDateString('id-ID', { weekday: 'long', month: 'short', day: 'numeric' }).toUpperCase()}</p>
        </div>
        <div className="flex gap-4">
          <div className="text-right">
            <div className="text-3xl font-black text-white font-mono tracking-tighter">
              {profile?.weight_kg || '--'} KG
            </div>
            <div className="mono-label text-[10px] text-zinc-500 uppercase">Loadout Balance / Readiness {bmi}</div>
          </div>
          <button 
            onClick={() => setActiveTab('workouts')}
            className="h-16 w-16 bg-emerald-500 text-black rounded-none flex items-center justify-center hover:bg-white transition-colors border-2 border-emerald-400"
          >
            <Plus size={32} strokeWidth={3} />
          </button>
        </div>
      </header>

      {/* Hero Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <motion.div 
          whileHover={{ x: 4 }}
          className="bg-zinc-950 border-t-4 border-emerald-500 p-8 relative overflow-hidden group shadow-xl"
        >
          <div className="flex justify-between items-start mb-8">
            <h3 className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Fuel Consumption (Today)</h3>
            <Flame className="text-emerald-500/20 group-hover:text-emerald-500/40 transition-colors" size={24} />
          </div>
          <div className="flex items-baseline gap-2">
            <h3 className="text-6xl font-black tracking-tighter text-white font-mono">{stats.caloriesToday}</h3>
            <span className="text-xl font-bold uppercase text-zinc-600 font-mono italic">KCAL</span>
          </div>
        </motion.div>

        <motion.div 
          whileHover={{ x: 4 }}
          className="bg-zinc-950 border-t-4 border-zinc-800 p-8 relative overflow-hidden group"
        >
          <div className="flex justify-between items-start mb-8">
            <h3 className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Readiness Index</h3>
            <Scale className="text-zinc-500/20 group-hover:text-zinc-500/40 transition-colors" size={24} />
          </div>
          <div className="flex items-baseline gap-2">
            <h3 className="text-6xl font-black tracking-tighter text-white font-mono">{bmi}</h3>
            <span className="text-xl font-bold uppercase text-zinc-600 font-mono italic">UNIT</span>
          </div>
        </motion.div>

        <motion.div 
          whileHover={{ x: 4 }}
          className="bg-zinc-100 p-8 relative overflow-hidden group border-t-4 border-black"
        >
          <div className="flex justify-between items-start mb-8">
            <h3 className="text-[10px] font-black uppercase tracking-widest text-zinc-600">Nutrition Logistics</h3>
            <PieChart className="text-black/10 group-hover:text-black/20 transition-colors" size={24} />
          </div>
          <div className="space-y-4">
             <div className="flex justify-between text-black font-black uppercase text-[10px] font-mono">
                <span>P: {stats.macrosToday.protein}G</span>
                <span>C: {stats.macrosToday.carbs}G</span>
                <span>F: {stats.macrosToday.fat}G</span>
             </div>
             <div className="h-4 bg-black/10 w-full rounded-none overflow-hidden p-1">
                <div className="h-full bg-emerald-500 w-[65%]"></div>
             </div>
          </div>
        </motion.div>
      </div>

      {/* Progress Chart & Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-8 bg-zinc-950 border-2 border-zinc-900 p-10">
          <div className="flex justify-between items-center mb-10">
            <h3 className="text-2xl font-black uppercase tracking-tighter italic">Operational Biometrics</h3>
            <span className="mono-label text-emerald-500 border border-emerald-500/20 px-3 py-1">SECURE CONNECTION</span>
          </div>
          <div className="h-[300px] w-full">
            {stats.weightHistory.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={stats.weightHistory}>
                  <defs>
                    <linearGradient id="colorWeight" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#27272a" />
                  <XAxis 
                    dataKey="logged_at" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fontSize: 10, fill: '#71717a', fontFamily: 'monospace' }}
                    tickFormatter={(val) => new Date(val).toLocaleDateString(undefined, { weekday: 'short' }).toUpperCase()}
                  />
                  <YAxis hide domain={['dataMin - 1', 'dataMax + 1']} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#18181b', borderRadius: '0', border: '1px solid #27272a', color: '#fff' }}
                    labelStyle={{ display: 'none' }}
                  />
                  <Area type="stepAfter" dataKey="weight_kg" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorWeight)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-zinc-700">
                <Scale size={64} strokeWidth={1} className="mb-4 opacity-50" />
                <p className="text-xs font-black uppercase tracking-widest">Data Biometrik Tidak Ditemukan</p>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-4 flex flex-col gap-8">
           <div className="bg-emerald-500 p-8 text-black flex flex-col justify-between flex-grow">
             <div>
               <h3 className="text-xs font-black uppercase tracking-tighter mb-4">Pusat Kendali</h3>
               <div className="grid grid-cols-2 gap-4">
                 {[
                   { label: 'Catatan Makro', icon: Apple, tab: 'macros' },
                   { label: 'Catatan Berat', icon: Scale, tab: 'progress' },
                   { label: 'Atur Target', icon: Target, tab: 'goals' },
                   { label: 'Sistem', icon: Settings, tab: 'settings' },
                 ].map((action) => (
                   <button
                     key={action.label}
                     onClick={() => setActiveTab(action.tab)}
                     className="bg-black/10 hover:bg-black/20 p-4 transition-all flex flex-col items-center gap-2"
                   >
                     <action.icon size={20} strokeWidth={2.5} />
                     <span className="text-[10px] font-black uppercase tracking-tighter">{action.label}</span>
                   </button>
                 ))}
               </div>
             </div>
             
             <div className="mt-10 pt-6 border-t border-black/10">
                <p className="text-[10px] font-black uppercase tracking-widest opacity-50 mb-1">Target Mingguan</p>
                <div className="flex justify-between items-baseline">
                   <p className="text-2xl font-black uppercase">4 Latihan</p>
                   <p className="text-sm font-bold opacity-60">75%</p>
                </div>
             </div>
           </div>
        </div>
      </div>
    </div>
  );
}
