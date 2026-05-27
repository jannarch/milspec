import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { TrendingUp, Scale, Plus, Calendar, Activity, ChevronRight } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';

interface ProgressViewProps {
  userId: string | undefined;
  profile: any;
}

export default function ProgressView({ userId, profile }: ProgressViewProps) {
  const [logs, setLogs] = useState<any[]>([]);
  const [newWeight, setNewWeight] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchLogs();
  }, []);

  const fetchLogs = async () => {
    const { data } = await supabase
      .from('weight_log')
      .select('*')
      .eq('user_id', userId)
      .order('logged_at', { ascending: true });
    
    if (data) setLogs(data);
  };

  const logWeight = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.from('weight_log').insert({
      user_id: userId,
      weight_kg: parseFloat(newWeight),
      logged_at: new Date().toISOString().split('T')[0]
    });

    if (!error) {
       // Also update profile weight
       await supabase.from('profiles').update({ weight_kg: parseFloat(newWeight) }).eq('id', userId);
       setNewWeight('');
       fetchLogs();
    }
    setLoading(false);
  };

  const bmi = profile?.weight_kg && profile?.height_cm 
    ? (profile.weight_kg / ((profile.height_cm / 100) ** 2)).toFixed(1)
    : '--';

  const getBmiCategory = (bmi: number) => {
    if (bmi < 18.5) return { label: 'Berat Kurang', color: 'text-blue-500' };
    if (bmi < 25) return { label: 'Normal', color: 'text-emerald-500' };
    if (bmi < 30) return { label: 'Berat Lebih', color: 'text-orange-500' };
    return { label: 'Obesitas', color: 'text-red-500' };
  };

  const bmiValue = parseFloat(bmi);
  const bmiCategory = !isNaN(bmiValue) ? getBmiCategory(bmiValue) : null;

  return (
    <div className="space-y-12 selection:bg-emerald-500 selection:text-black">
      <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 border-b-2 border-zinc-800 pb-6">
        <div>
          <h1 className="bold-header">Progress</h1>
          <p className="mono-label mt-2">Siklus: Pemantauan Berkelanjutan • Presisi: Tinggi</p>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        {/* Left: BMI and Logging */}
        <div className="space-y-10">
           <div className="bg-zinc-900 border border-zinc-800 p-10 relative overflow-hidden group">
             <div className="flex items-center justify-between mb-10">
                <h3 className="mono-label">Indeks Massa Tubuh</h3>
                <Activity size={24} className="text-zinc-800" />
             </div>
             
             <div className="flex items-baseline gap-4 mb-8">
                <span className="text-8xl font-black tracking-tighter text-white font-mono">{bmi}</span>
                {bmiCategory && (
                  <span className={`text-xs font-black uppercase tracking-[0.2em] ${bmiCategory.color}`}>
                    {bmiCategory.label}
                  </span>
                )}
             </div>

             <div className="space-y-3">
                <div className="h-1.5 w-full bg-zinc-950 flex overflow-hidden">
                   <div className="h-full bg-blue-500/30" style={{ width: '18.5%' }}></div>
                   <div className="h-full bg-emerald-500" style={{ width: '25%' }}></div>
                   <div className="h-full bg-orange-500/30" style={{ width: '25%' }}></div>
                   <div className="h-full bg-red-500/30" style={{ width: '31.5%' }}></div>
                </div>
                <div className="flex justify-between font-mono text-[9px] text-zinc-600 uppercase tracking-widest">
                   <span>18.5</span>
                   <span>25</span>
                   <span>30</span>
                </div>
             </div>
           </div>

           <div className="bg-zinc-100 p-10 text-black">
              <h3 className="text-xs font-black uppercase tracking-widest mb-10 flex items-center gap-2">
                 <Scale size={20} strokeWidth={3} /> Input Berat
              </h3>
              <form onSubmit={logWeight} className="space-y-6">
                 <div className="relative">
                    <input 
                      type="number" 
                      step="0.1"
                      value={newWeight}
                      onChange={(e) => setNewWeight(e.target.value)}
                      placeholder="MASUKKAN KG"
                      required
                      className="w-full h-16 bg-black/5 border-b-4 border-black px-4 outline-none font-black text-4xl font-mono placeholder:text-black/10"
                    />
                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-black/20 font-black text-xl italic font-mono">KG</span>
                 </div>
                 <button 
                  type="submit" 
                  disabled={loading}
                  className="w-full h-16 bg-black text-white font-black uppercase tracking-[0.2em] hover:bg-emerald-500 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                 >
                  {loading ? 'MENCATAT...' : 'Simpan Data'}
                 </button>
              </form>
           </div>
        </div>

        {/* Right: Charts */}
        <div className="lg:col-span-2">
           <div className="bg-zinc-900/50 border-2 border-zinc-800 p-10 h-full">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-12">
                 <h3 className="text-3xl font-black uppercase italic tracking-tighter flex items-center gap-3">
                    <TrendingUp size={32} className="text-emerald-500" /> Tren Historis
                 </h3>
                 <div className="mono-label text-[10px] bg-zinc-800 px-4 py-2 text-white">SISTEM: SEMUA DATA</div>
              </div>
              <div className="h-[400px] w-full">
                {logs.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={logs}>
                      <defs>
                        <linearGradient id="colorWeightMain" x1="0" y1="0" x2="0" y2="1">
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
                        tickFormatter={(val) => new Date(val).toLocaleDateString('id-ID', { month: 'short', day: 'numeric' }).toUpperCase()}
                      />
                      <YAxis 
                        domain={['dataMin - 2', 'dataMax + 2']} 
                        axisLine={false} 
                        tickLine={false} 
                        tick={{ fontSize: 10, fill: '#71717a', fontFamily: 'monospace' }}
                      />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#18181b', borderRadius: '0', border: '1px solid #27272a', color: '#fff', fontFamily: 'monospace' }}
                        itemStyle={{ fontWeight: 'black', color: '#10b981' }}
                        labelStyle={{ display: 'none' }}
                      />
                      <Area type="monotone" dataKey="weight_kg" stroke="#10b981" strokeWidth={5} fillOpacity={1} fill="url(#colorWeightMain)" />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex flex-col items-center justify-center h-full text-zinc-800">
                    <Activity size={80} strokeWidth={1} className="mb-6 opacity-20" />
                    <p className="text-xs font-black uppercase tracking-widest">Menunggu Catatan Biometrik</p>
                  </div>
                )}
              </div>
           </div>
        </div>
      </div>
    </div>
  );
}
