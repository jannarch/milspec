import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Dumbbell, Save, Trash2, CheckCircle2, XCircle, Shield, Timer, Target } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { cn } from '../lib/utils';

interface WorkoutsViewProps {
  userId: string | undefined;
}

const MILITARY_EXERCISES = [
  { id: 'hr-pushup', name: 'Hand-Release Push-Up', unit: 'Reps', standard: 15, goal: '15+ REPS', type: 'reps' },
  { id: 'plank', name: 'Plank (Forearm)', unit: 'Secs', standard: 60, goal: '1:00+ MIN', type: 'time' },
  { id: 'run', name: '1.5-Mile Run', unit: 'Secs', standard: 870, goal: '≤ 14:30', type: 'time_reverse' },
  { id: 'carry', name: 'Loaded Carry (20kg)', unit: 'Yards', standard: 100, goal: '100 YDS', type: 'distance' },
  { id: 'squat', name: 'Bodyweight Squat', unit: 'Reps', standard: 30, goal: '30+ REPS', type: 'reps' },
  { id: 'pullup', name: 'Pull-Up / Row', unit: 'Reps', standard: 3, goal: '3+ PU / 10 ROW', type: 'reps' },
];

const checkPass = (exerciseId: string, value: number) => {
  const ex = MILITARY_EXERCISES.find(e => e.id === exerciseId);
  if (!ex || isNaN(value)) return false;
  if (ex.type === 'time_reverse') return value <= ex.standard;
  return value >= ex.standard;
};

export default function WorkoutsView({ userId }: WorkoutsViewProps) {
  const [workouts, setWorkouts] = useState<any[]>([]);
  const [isLogging, setIsLogging] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  
  const [newTest, setNewTest] = useState({
    name: 'UJI KEBUGARAN MILITER',
    notes: '',
    results: MILITARY_EXERCISES.reduce((acc, ex) => ({ ...acc, [ex.id]: '' }), {} as Record<string, string>)
  });

  useEffect(() => {
    if (userId) {
      fetchWorkouts();
    }
  }, [userId]);

  const fetchWorkouts = async () => {
    try {
      const { data, error } = await supabase
        .from('workouts')
        .select('*, exercises(*, exercise_sets(*))')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      if (data) setWorkouts(data);
    } catch (err) {
      console.error('Error fetching workouts:', err);
    }
  };

  const handleValueChange = (id: string, val: string) => {
    setNewTest(prev => ({
      ...prev,
      results: { ...prev.results, [id]: val }
    }));
  };

  const startEdit = (test: any) => {
    const results: Record<string, string> = {};
    MILITARY_EXERCISES.forEach(exDef => {
      const found = test.exercises?.find((e: any) => e.name === exDef.name);
      const set = found?.exercise_sets?.[0];
      const val = exDef.type === 'reps' ? set?.reps : set?.weight_kg;
      results[exDef.id] = val?.toString() || '';
    });

    setNewTest({
      name: test.name,
      notes: test.notes || '',
      results
    });
    setEditingId(test.id);
    setIsLogging(true);
  };

  const saveTest = async () => {
    try {
      let workoutId = editingId;

      if (editingId) {
        const { error: updError } = await supabase
          .from('workouts')
          .update({ notes: newTest.notes })
          .eq('id', editingId);
        
        if (updError) throw updError;
        
        // Manual cleanup for re-insertion
        const { data: oldEx } = await supabase.from('exercises').select('id').eq('workout_id', editingId);
        if (oldEx && oldEx.length > 0) {
          const ids = oldEx.map(e => e.id);
          await supabase.from('exercise_sets').delete().in('exercise_id', ids);
          await supabase.from('exercises').delete().eq('workout_id', editingId);
        }
      } else {
        const { data: workout, error: wError } = await supabase
          .from('workouts')
          .insert({
            user_id: userId,
            name: newTest.name,
            duration_minutes: 0,
            notes: newTest.notes
          })
          .select()
          .single();

        if (wError) throw wError;
        workoutId = workout.id;
      }

      if (workoutId) {
        for (const exDef of MILITARY_EXERCISES) {
          const rawVal = newTest.results[exDef.id];
          if (rawVal === '' || rawVal === null) continue;
          
          const val = parseFloat(rawVal);
          if (!isNaN(val)) {
            const { data: exercise, error: exError } = await supabase
              .from('exercises')
              .insert({ workout_id: workoutId, name: exDef.name })
              .select()
              .single();
            
            if (exError) {
              console.error(`Error inserting exercise ${exDef.name}:`, exError);
              continue;
            }

            if (exercise) {
              const { error: setError } = await supabase.from('exercise_sets').insert({
                exercise_id: exercise.id,
                reps: exDef.type === 'reps' ? Math.round(val) : 0,
                weight_kg: exDef.type !== 'reps' ? val : 0,
              });
              
              if (setError) console.error(`Error inserting set for ${exDef.name}:`, setError);
            }
          }
        }
      }

      setIsLogging(false);
      setEditingId(null);
      setNewTest({
        name: 'UJI KEBUGARAN MILITER',
        notes: '',
        results: MILITARY_EXERCISES.reduce((acc, ex) => ({ ...acc, [ex.id]: '' }), {} as any)
      });
      fetchWorkouts();
    } catch (err: any) {
      console.error('Final Save Error:', err);
      alert(`Gagal menyimpan data: ${err.message || 'Izin ditolak'}. Pastikan RLS Policy INSERT aktif di tabel exercises & exercise_sets.`);
    }
  };

  const deleteWorkout = async (workoutId: string) => {
    setDeletingId(workoutId);
    setConfirmDeleteId(null);
    console.log('Initiating permanent deletion for:', workoutId);

    try {
      // 1. Manual Cascade
      const { data: exercises, error: fetchExError } = await supabase
        .from('exercises')
        .select('id')
        .eq('workout_id', workoutId);
      
      if (fetchExError) throw new Error(`Database error: ${fetchExError.message}`);

      if (exercises && exercises.length > 0) {
        const exIds = exercises.map(ex => ex.id);
        await supabase.from('exercise_sets').delete().in('exercise_id', exIds);
        await supabase.from('exercises').delete().eq('workout_id', workoutId);
      }

      // 2. Main Workout
      const { error: workoutError } = await supabase
        .from('workouts')
        .delete()
        .eq('id', workoutId);
      
      if (workoutError) throw workoutError;
      
      setWorkouts(prev => prev.filter(w => w.id !== workoutId));
    } catch (err: any) {
      console.error('Deletion failure:', err);
      alert(`GAGAL: ${err.message || 'Sistem sibuk'}`);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-10 selection:bg-emerald-500 selection:text-black">
      <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 border-b-2 border-zinc-800 pb-8">
        <div className="flex items-center gap-6">
          <div className="w-16 h-16 bg-emerald-500 flex items-center justify-center border-2 border-emerald-400">
             <Shield className="text-black" size={32} />
          </div>
          <div>
            <h1 className="text-5xl font-black uppercase tracking-tighter leading-none">ARMADA</h1>
            <p className="mono-label mt-2 text-emerald-500">PROGRAM KESIAPAN OPERASIONAL MILITER • V1.0</p>
          </div>
        </div>
        <button 
          onClick={() => setIsLogging(true)}
          className="w-full md:w-auto h-16 bg-white text-black px-10 font-black uppercase tracking-widest hover:bg-emerald-500 transition-all shadow-[8px_8px_0px_0px_rgba(16,185,129,0.2)] active:translate-x-1 active:translate-y-1 active:shadow-none"
        >
          LOG TEST BARU
        </button>
      </header>

      <AnimatePresence>
        {isLogging && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="bg-zinc-950 border-4 border-zinc-800 p-8 md:p-12 relative"
          >
            <div className="absolute top-0 left-0 w-full h-2 bg-emerald-500"></div>
            <div className="flex justify-between items-start mb-12">
              <div>
                <h2 className="text-4xl font-black uppercase tracking-tighter mb-2">{editingId ? 'EDIT DATA TEST' : 'INPUT DATA TEST'}</h2>
                <p className="mono-label">PASTIKAN SEMUA METRIK DICATAT DENGAN AKURAT</p>
              </div>
              <button 
                onClick={() => {
                  setIsLogging(false);
                  setEditingId(null);
                  setNewTest({
                    name: 'UJI KEBUGARAN MILITER',
                    notes: '',
                    results: MILITARY_EXERCISES.reduce((acc, ex) => ({ ...acc, [ex.id]: '' }), {} as any)
                  });
                }}
                className="p-2 border-2 border-zinc-800 hover:border-red-500 text-zinc-500 hover:text-red-500 transition-all font-mono text-[10px] uppercase font-bold"
              >
                TUTUP
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {MILITARY_EXERCISES.map((ex) => {
                const val = parseFloat(newTest.results[ex.id]);
                const isPassed = checkPass(ex.id, val);
                return (
                  <div key={ex.id} className="bg-zinc-900/50 p-6 border border-zinc-800 relative group overflow-hidden">
                    <div className="flex justify-between items-start mb-6">
                      <div>
                        <p className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest mb-1">STANDARD: {ex.goal}</p>
                        <h3 className="text-xl font-black uppercase tracking-tight">{ex.name}</h3>
                      </div>
                      {!isNaN(val) && (
                        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}>
                          {isPassed ? <CheckCircle2 className="text-emerald-500" size={24} /> : <XCircle className="text-red-500" size={24} />}
                        </motion.div>
                      )}
                    </div>
                    
                    <div className="flex items-center gap-4">
                      <input 
                        type="number" 
                        value={newTest.results[ex.id]}
                        onChange={(e) => handleValueChange(ex.id, e.target.value)}
                        placeholder="0.0"
                        className="flex-1 bg-zinc-950 h-14 border border-zinc-800 px-4 font-mono text-xl text-white outline-none focus:border-emerald-500 placeholder:text-zinc-800 transition-all"
                      />
                      <div className="w-24 mono-label text-zinc-500 text-[10px]">{ex.unit.toUpperCase()}</div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-12 flex flex-col md:flex-row gap-4">
               <div className="flex-1">
                 <p className="mono-label mb-2 text-zinc-500">CATATAN OPERASIONAL (OPSIONAL)</p>
                 <textarea 
                    value={newTest.notes}
                    onChange={(e) => setNewTest(prev => ({ ...prev, notes: e.target.value }))}
                    className="w-full bg-zinc-900 border border-zinc-800 p-4 h-16 outline-none focus:border-emerald-500 font-mono text-xs uppercase text-zinc-300"
                    placeholder="MASUKKAN KOMENTAR ATAU KONDISI CUACA..."
                 />
               </div>
                <button 
                onClick={saveTest}
                className="h-16 bg-emerald-500 text-black px-12 font-black uppercase tracking-widest hover:bg-white transition-all flex items-center justify-center gap-3"
               >
                 <Save size={24} /> {editingId ? 'PERBARUI DATA' : 'SUBMIT DATA'}
               </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pb-20">
        {workouts.map((test) => {
          const totalEx = MILITARY_EXERCISES.length;
          let passedCount = 0;
          
          return (
            <motion.div 
              key={test.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-zinc-950 border-2 border-zinc-900 p-8 group relative hover:border-zinc-700 transition-colors"
            >
              <div className="flex justify-between items-start mb-6">
                 <div>
                    <p className="mono-label text-[10px] text-zinc-600 mb-1">
                      {new Date(test.created_at).toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase()}
                    </p>
                    <h3 className="text-xl font-black uppercase tracking-tighter">MIL-SPEC TEST</h3>
                 </div>
                 <div className="flex gap-2 transition-opacity items-center">
                   <button 
                     onClick={() => startEdit(test)}
                     className="p-2 text-zinc-600 hover:text-emerald-500 transition-colors active:scale-90"
                     title="Edit Unit Tes"
                   >
                     <Save size={16} />
                   </button>
                   <button 
                     onClick={(e) => {
                       e.stopPropagation();
                       setConfirmDeleteId(test.id);
                     }}
                     disabled={deletingId === test.id}
                     className={cn(
                       "flex items-center justify-center p-2 rounded-none transition-all",
                       "text-zinc-600 hover:text-red-500 hover:bg-red-500/10 active:scale-90",
                       deletingId === test.id && "animate-pulse cursor-wait"
                     )}
                     title="Hapus Unit Tes"
                   >
                     <Trash2 size={16} className={deletingId === test.id ? "animate-spin" : ""} />
                   </button>
                 </div>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-8">
                {MILITARY_EXERCISES.map(exDef => {
                  const exData = test.exercises?.find((e: any) => e.name === exDef.name);
                  const result = exData?.exercise_sets?.[0];
                  const value = exDef.type === 'reps' ? result?.reps : result?.weight_kg;
                  const isPassed = checkPass(exDef.id, value);
                  if (isPassed) passedCount++;

                  return (
                    <div key={exDef.id} className="bg-zinc-900/40 border border-zinc-800/50 p-3 flex flex-col justify-between">
                      <p className="text-[8px] font-mono text-zinc-600 uppercase mb-1 truncate">{exDef.name}</p>
                      <div className="flex justify-between items-center">
                        <span className={cn("text-xs font-black font-mono", isPassed ? "text-emerald-500" : "text-zinc-400")}>
                          {value || '0'}{exDef.type === 'time' || exDef.type === 'time_reverse' ? 's' : ''}
                        </span>
                        {isPassed ? <CheckCircle2 size={12} className="text-emerald-500" /> : <XCircle size={12} className="text-zinc-800" />}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between border-t border-zinc-900 pt-6">
                 <div>
                   <p className="text-[9px] font-mono text-zinc-600 uppercase">KESIAPAN</p>
                   <p className={cn("text-sm font-black uppercase tracking-widest", passedCount === totalEx ? "text-emerald-500" : passedCount >= totalEx / 2 ? "text-yellow-500" : "text-red-500")}>
                     {passedCount === totalEx ? 'OPERASIONAL' : 'IN-TRAINING'}
                   </p>
                 </div>
                 <div className="text-right">
                    <p className="text-2xl font-black leading-none">{passedCount}<span className="text-zinc-800 text-sm">/{totalEx}</span></p>
                    <p className="text-[9px] font-mono text-zinc-600 uppercase">LULUS</p>
                 </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {workouts.length === 0 && !isLogging && (
        <div className="py-32 flex flex-col items-center justify-center bg-zinc-950 border-4 border-dashed border-zinc-900">
           <Dumbbell className="text-zinc-900 mb-6" size={80} strokeWidth={1} />
           <p className="font-black text-2xl text-zinc-800 uppercase tracking-widest mb-8 text-center px-10">UNIT BELUM TERUJI. MULAI PENILAIAN ANDA.</p>
           <button 
             onClick={() => setIsLogging(true)}
             className="bg-emerald-500 text-black px-12 h-16 font-black uppercase tracking-widest hover:bg-white transition-all"
           >
             LOG SESI PENILAIAN
           </button>
        </div>
      )}

      {/* Confirmation Modal */}
      <AnimatePresence>
        {confirmDeleteId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setConfirmDeleteId(null)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-zinc-950 border-4 border-red-500 p-8 max-w-sm w-full relative z-10 shadow-[0_0_50px_-12px_rgba(239,68,68,0.5)]"
            >
              <h2 className="text-2xl font-black uppercase tracking-tighter mb-4 text-red-500">KONFIRMASI HAPUS</h2>
              <p className="font-mono text-xs uppercase text-zinc-400 mb-8 leading-relaxed">
                Log latihan ini akan dimusnahkan secara permanen dari pangkalan data. Tindakan ini tidak dapat dibatalkan.
              </p>
              <div className="grid grid-cols-2 gap-4">
                <button 
                  onClick={() => setConfirmDeleteId(null)}
                  className="h-12 border-2 border-zinc-700 text-zinc-500 font-bold uppercase tracking-widest hover:bg-zinc-800 transition-colors"
                >
                  BATAL
                </button>
                <button 
                  onClick={() => confirmDeleteId && deleteWorkout(confirmDeleteId)}
                  className="h-12 bg-red-600 text-white font-black uppercase tracking-widest hover:bg-red-500 transition-colors"
                >
                  HAPUS
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
