import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Apple, Clock, Save, PieChart, Trash2, Search } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface MacrosViewProps {
  userId: string | undefined;
}

export default function MacrosView({ userId }: MacrosViewProps) {
  const [meals, setMeals] = useState<any[]>([]);
  const [isLogging, setIsLogging] = useState(false);
  const [newMeal, setNewMeal] = useState({
    name: '',
    calories: '',
    protein: '',
    carbs: '',
    fat: '',
    time: new Date().toISOString().slice(0, 16)
  });

  const [targets, setTargets] = useState({
    calories: 2500,
    protein: 180,
    carbs: 250,
    fat: 70
  });

  useEffect(() => {
    fetchMeals();
  }, []);

  const fetchMeals = async () => {
    try {
      const { data, error } = await supabase
        .from('meals')
        .select('*')
        .eq('user_id', userId)
        .order('meal_time', { ascending: false });
      
      if (error) throw error;
      if (data) setMeals(data);
    } catch (err) {
      console.error('Error fetching meals:', err);
    }
  };

  const saveMeal = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.from('meals').insert({
      user_id: userId,
      name: newMeal.name,
      calories: parseFloat(newMeal.calories) || 0,
      protein_g: parseFloat(newMeal.protein) || 0,
      carbs_g: parseFloat(newMeal.carbs) || 0,
      fat_g: parseFloat(newMeal.fat) || 0,
      meal_time: new Date(newMeal.time).toISOString()
    });

    if (!error) {
      setIsLogging(false);
      setNewMeal({ name: '', calories: '', protein: '', carbs: '', fat: '', time: new Date().toISOString().slice(0, 16) });
      fetchMeals();
    }
  };

  const deleteMeal = async (id: string) => {
    await supabase.from('meals').delete().eq('id', id);
    fetchMeals();
  };

  const todayStr = new Date().toISOString().split('T')[0];
  const todayMeals = meals.filter(m => m.meal_time.startsWith(todayStr));
  
  const currentTotal = todayMeals.reduce((acc, m) => ({
    calories: acc.calories + (m.calories || 0),
    protein: acc.protein + (m.protein_g || 0),
    carbs: acc.carbs + (m.carbs_g || 0),
    fat: acc.fat + (m.fat_g || 0)
  }), { calories: 0, protein: 0, carbs: 0, fat: 0 });

  return (
    <div className="space-y-12 selection:bg-emerald-500 selection:text-black">
      <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 border-b-2 border-zinc-800 pb-6">
        <div>
          <h1 className="bold-header">Nutrisi</h1>
          <p className="mono-label mt-2">Siklus: Nutrisi Aktif • Status: Siap</p>
        </div>
        <button 
          onClick={() => setIsLogging(true)}
          className="h-16 px-8 bg-emerald-500 text-black font-black uppercase tracking-widest hover:bg-white transition-colors"
        >
          Buat Catatan
        </button>
      </header>

      {/* Progress Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { label: 'Energi', current: currentTotal.calories, target: targets.calories, unit: 'kkal', color: 'bg-white' },
          { label: 'Protein', current: currentTotal.protein, target: targets.protein, unit: 'g', color: 'bg-emerald-500' },
          { label: 'Karbo', current: currentTotal.carbs, target: targets.carbs, unit: 'g', color: 'bg-zinc-700' },
          { label: 'Lemak', current: currentTotal.fat, target: targets.fat, unit: 'g', color: 'bg-zinc-800' },
        ].map((stat) => (
          <div key={stat.label} className="bg-zinc-900 border border-zinc-800 p-8 flex flex-col justify-between group">
             <div className="mb-6">
                <p className="mono-label text-[10px] mb-1">{stat.label}</p>
                <div className="flex items-baseline gap-2">
                   <p className="text-4xl font-black font-mono tracking-tighter">{Math.round(stat.current)}</p>
                   <p className="text-xs font-bold text-zinc-500 uppercase">{stat.unit}</p>
                </div>
             </div>
             <div>
                <div className="flex justify-between items-end mb-2 text-[10px] font-black uppercase">
                   <span className="text-zinc-600">LIMIT: {stat.target}</span>
                   <span className={stat.current > stat.target ? 'text-red-500' : 'text-emerald-400'}>
                     {Math.round((stat.current / stat.target) * 100)}%
                   </span>
                </div>
                <div className="h-1.5 w-full bg-zinc-950 overflow-hidden">
                   <motion.div 
                     initial={{ width: 0 }}
                     animate={{ width: `${Math.min(100, (stat.current / stat.target) * 100)}%` }}
                     className={`h-full ${stat.color} ${stat.current > stat.target ? 'bg-red-500' : ''}`}
                   />
                </div>
             </div>
          </div>
        ))}
      </div>

      <AnimatePresence>
        {isLogging && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
          >
            <form onSubmit={saveMeal} className="bg-zinc-900 border-2 border-zinc-800 p-10 w-full max-w-lg relative overflow-hidden">
                <div className="absolute top-0 left-0 w-2 h-full bg-emerald-500"></div>
                <div className="flex justify-between items-center mb-10">
                  <h3 className="text-4xl font-black uppercase tracking-tighter italic">Input Data</h3>
                  <button type="button" onClick={() => setIsLogging(false)} className="mono-label hover:text-white">✕</button>
                </div>

                <div className="space-y-6">
                  <div>
                    <label className="mono-label mb-2 block">Identitas Makanan</label>
                    <input 
                      type="text" 
                      value={newMeal.name}
                      onChange={(e) => setNewMeal({...newMeal, name: e.target.value})}
                      required
                      placeholder="CONTOH: OATMEAL & WHEY"
                      className="w-full h-14 bg-zinc-950 border border-zinc-800 p-4 outline-none focus:border-emerald-500 transition-all font-black uppercase"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="mono-label mb-2 block">Energi (kkal)</label>
                        <input 
                          type="number" 
                          value={newMeal.calories}
                          onChange={(e) => setNewMeal({...newMeal, calories: e.target.value})}
                          required
                          className="w-full h-14 bg-zinc-950 border border-zinc-800 p-4 outline-none focus:border-emerald-500 transition-all font-mono"
                        />
                      </div>
                      <div>
                        <label className="mono-label mb-2 block">Protein (g)</label>
                        <input 
                          type="number" 
                          value={newMeal.protein}
                          onChange={(e) => setNewMeal({...newMeal, protein: e.target.value})}
                          required
                          className="w-full h-14 bg-zinc-950 border border-zinc-800 p-4 outline-none focus:border-emerald-500 transition-all font-mono text-emerald-400"
                        />
                      </div>
                      <div>
                        <label className="mono-label mb-2 block">Karbo (g)</label>
                        <input 
                          type="number" 
                          value={newMeal.carbs}
                          onChange={(e) => setNewMeal({...newMeal, carbs: e.target.value})}
                          required
                          className="w-full h-14 bg-zinc-950 border border-zinc-800 p-4 outline-none focus:border-emerald-500 transition-all font-mono"
                        />
                      </div>
                      <div>
                        <label className="mono-label mb-2 block">Lemak (g)</label>
                        <input 
                          type="number" 
                          value={newMeal.fat}
                          onChange={(e) => setNewMeal({...newMeal, fat: e.target.value})}
                          required
                          className="w-full h-14 bg-zinc-950 border border-zinc-800 p-4 outline-none focus:border-emerald-500 transition-all font-mono"
                        />
                      </div>
                  </div>

                  <button 
                    type="submit" 
                    className="w-full h-16 bg-white text-black font-black uppercase tracking-widest mt-6 hover:bg-emerald-500 transition-all flex items-center justify-center gap-2"
                  >
                    <Save size={20} strokeWidth={3} /> Simpan Data
                  </button>
                </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="bg-zinc-950 border border-zinc-800 overflow-hidden">
        <div className="p-8 border-b border-zinc-800 flex justify-between items-center bg-zinc-900">
           <h3 className="text-2xl font-black uppercase tracking-tight italic">Catatan Makan Harian</h3>
           <div className="p-2 bg-zinc-800">
              <Search size={16} className="text-zinc-500" />
           </div>
        </div>
        <div className="divide-y divide-zinc-900">
           {meals.map((meal) => (
             <div key={meal.id} className="p-8 flex items-center justify-between hover:bg-zinc-900 transition-colors group">
                <div className="flex items-center gap-6">
                   <div className="w-12 h-12 bg-zinc-800 flex items-center justify-center text-white">
                      <Apple size={24} />
                   </div>
                   <div>
                      <p className="font-black text-xl uppercase tracking-tighter text-white">{meal.name}</p>
                      <p className="text-[10px] mono-label flex items-center gap-1 mt-1 text-emerald-400">
                        <Clock size={12}/> {new Date(meal.meal_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })}
                      </p>
                   </div>
                </div>
                <div className="flex items-center gap-10">
                   <div className="hidden md:flex gap-8 font-mono text-[11px] uppercase">
                      <div className="flex flex-col"><span className="text-zinc-500 text-[9px] mb-1">PRO</span> <span className="font-bold text-white">{meal.protein_g}G</span></div>
                      <div className="flex flex-col"><span className="text-zinc-500 text-[9px] mb-1">CHO</span> <span className="font-bold text-white">{meal.carbs_g}G</span></div>
                      <div className="flex flex-col"><span className="text-zinc-500 text-[9px] mb-1">FAT</span> <span className="font-bold text-white">{meal.fat_g}G</span></div>
                   </div>
                   <div className="text-right">
                      <p className="text-2xl font-black font-mono tracking-tighter text-white">{meal.calories}</p>
                      <p className="text-[9px] mono-label text-zinc-500">KKAL</p>
                   </div>
                   <button 
                    onClick={() => deleteMeal(meal.id)}
                    className="opacity-0 group-hover:opacity-100 p-2 text-zinc-600 hover:text-red-500 transition-all"
                   >
                     <Trash2 size={20} />
                   </button>
                </div>
             </div>
           ))}
           {meals.length === 0 && (
             <div className="p-32 flex flex-col items-center justify-center text-zinc-800">
               <Apple size={80} strokeWidth={1} className="mb-6 opacity-20" />
               <p className="text-xs font-black uppercase tracking-widest">Menunggu Catatan</p>
             </div>
           )}
        </div>
      </div>
    </div>
  );
}
