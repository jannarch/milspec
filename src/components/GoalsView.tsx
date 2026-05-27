import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { TrendingUp, Scale, Plus, Check, Target, Clock, Trash2 } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface GoalsViewProps {
  userId: string | undefined;
}

export default function GoalsView({ userId }: GoalsViewProps) {
  const [goals, setGoals] = useState<any[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [newGoal, setNewGoal] = useState({
    type: 'weight',
    target_value: '',
    deadline: '',
  });

  useEffect(() => {
    fetchGoals();
  }, []);

  const fetchGoals = async () => {
    const { data } = await supabase
      .from('goals')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    
    if (data) setGoals(data);
  };

  const addGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.from('goals').insert({
      user_id: userId,
      type: newGoal.type,
      target_value: parseFloat(newGoal.target_value),
      deadline: newGoal.deadline || null
    });

    if (!error) {
      setIsAdding(false);
      setNewGoal({ type: 'weight', target_value: '', deadline: '' });
      fetchGoals();
    }
  };

  const toggleComplete = async (id: string, current: boolean) => {
    await supabase.from('goals').update({ is_completed: !current }).eq('id', id);
    fetchGoals();
  };

  const deleteGoal = async (id: string) => {
    await supabase.from('goals').delete().eq('id', id);
    fetchGoals();
  };

  return (
    <div className="space-y-12 selection:bg-emerald-500 selection:text-black">
      <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 border-b-2 border-zinc-800 pb-6">
        <div>
          <h1 className="bold-header">Target</h1>
          <p className="mono-label mt-2">Parameter Misi: Aktif • Strategi: Absolut</p>
        </div>
        <button 
          onClick={() => setIsAdding(true)}
          className="h-16 px-8 bg-white text-black font-black uppercase tracking-widest hover:bg-emerald-500 transition-colors"
        >
          Tentukan Target
        </button>
      </header>

      <AnimatePresence>
        {isAdding && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            className="bg-zinc-900 border-2 border-zinc-800 p-10 shadow-2xl relative overflow-hidden"
          >
            <div className="absolute top-0 left-0 w-2 h-full bg-white"></div>
            <form onSubmit={addGoal} className="grid grid-cols-1 md:grid-cols-3 gap-10 items-end">
               <div>
                 <label className="mono-label mb-2 block text-zinc-400">Tipe Parameter</label>
                 <select 
                   value={newGoal.type}
                   onChange={(e) => setNewGoal({...newGoal, type: e.target.value})}
                   className="w-full h-14 bg-zinc-950 border border-zinc-800 p-4 outline-none focus:border-emerald-500 font-black uppercase tracking-tight text-white"
                 >
                   <option value="weight">Target Berat (kg)</option>
                   <option value="calories">Kalori Harian (kkal)</option>
                   <option value="protein">Protein Harian (g)</option>
                   <option value="carbs">Karbo Harian (g)</option>
                   <option value="fat">Lemak Harian (g)</option>
                 </select>
               </div>
               <div>
                 <label className="mono-label mb-2 block text-zinc-400">Besaran Target</label>
                 <input 
                   type="number" 
                   value={newGoal.target_value}
                   onChange={(e) => setNewGoal({...newGoal, target_value: e.target.value})}
                   required
                   className="w-full h-14 bg-zinc-950 border border-zinc-800 p-4 outline-none focus:border-emerald-500 font-black font-mono text-emerald-400 text-2xl"
                 />
               </div>
               <div className="flex gap-4">
                  <button 
                   type="submit" 
                   className="flex-grow h-14 bg-white text-black font-black uppercase tracking-widest hover:bg-emerald-500 transition-colors"
                  >
                   Konfirmasi Target
                  </button>
                  <button 
                   type="button"
                   onClick={() => setIsAdding(false)}
                   className="h-14 px-8 border-2 border-zinc-700 text-zinc-500 font-black uppercase tracking-widest hover:border-white hover:text-white transition-colors"
                  >
                   Batal
                  </button>
               </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {goals.map((goal) => (
          <div 
            key={goal.id} 
            className={`p-10 border-2 transition-all relative overflow-hidden group ${
              goal.is_completed 
                ? 'bg-zinc-950 border-zinc-900 opacity-60' 
                : 'bg-zinc-900 border-zinc-800 hover:border-emerald-500/50'
            }`}
          >
             <div className="flex justify-between items-start mb-10">
                <div className={`w-14 h-14 flex items-center justify-center text-black ${goal.is_completed ? 'bg-zinc-800' : 'bg-emerald-500'}`}>
                   <Target size={32} strokeWidth={2.5} />
                </div>
                <div className="flex gap-2">
                   <button 
                    onClick={() => toggleComplete(goal.id, goal.is_completed)}
                    className={`h-10 px-4 font-black uppercase text-[10px] tracking-widest border-2 transition-all ${
                      goal.is_completed 
                        ? 'bg-emerald-500 border-emerald-500 text-black' 
                        : 'border-zinc-800 text-zinc-500 hover:border-white hover:text-white'
                    }`}
                   >
                     {goal.is_completed ? 'SELESAI' : 'TANDAI SELESAI'}
                   </button>
                   <button 
                    onClick={() => deleteGoal(goal.id)}
                    className="h-10 w-10 border-2 border-zinc-800 text-zinc-700 hover:border-red-500 hover:text-red-500 flex items-center justify-center transition-all opacity-0 group-hover:opacity-100"
                   >
                    <Trash2 size={16} />
                   </button>
                </div>
             </div>
             <div>
                <h3 className="mono-label text-[10px] mb-2">{goal.type} protokol</h3>
                <div className="flex items-baseline gap-3">
                   <span className="text-6xl font-black italic tracking-tighter text-white font-mono">{goal.target_value}</span>
                   <span className="text-xl font-black text-zinc-500 uppercase tracking-widest">
                     {goal.type === 'weight' ? 'kg' : goal.type === 'calories' ? 'kkal' : 'g'}
                   </span>
                </div>
                {goal.deadline && (
                  <p className="font-mono text-[9px] text-zinc-600 mt-6 uppercase flex items-center gap-2">
                    <Clock size={12}/> BATAS WAKTU: {goal.deadline ? new Date(goal.deadline).toLocaleDateString() : 'TIDAK ADA'}
                  </p>
                )}
             </div>
             {goal.is_completed && (
                <div className="absolute bottom-0 right-0 p-4 bg-emerald-500 text-black font-black text-[10px] uppercase tracking-[0.3em]">
                  Misi Berhasil
                </div>
             )}
          </div>
        ))}
        {goals.length === 0 && !isAdding && (
           <div className="col-span-full py-40 border-2 border-dashed border-zinc-800 flex flex-col items-center justify-center text-zinc-800">
              <Target size={120} strokeWidth={1} className="mb-10 opacity-20" />
              <p className="text-xl font-black uppercase italic tracking-tighter mb-4">Tidak Ada Target Aktif</p>
              <button 
                onClick={() => setIsAdding(true)} 
                className="bold-header text-zinc-900 hover:text-white transition-colors cursor-pointer"
              >
                Tentukan Target
              </button>
           </div>
        )}
      </div>
    </div>
  );
}
