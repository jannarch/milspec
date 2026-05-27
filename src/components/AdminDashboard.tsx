import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  Users, 
  Search, 
  BarChart3, 
  Award, 
  ChevronDown, 
  ChevronUp, 
  UserCircle,
  Activity,
  CheckCircle2,
  XCircle,
  Scale,
  Ruler,
  RefreshCw,
  Lock
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { cn } from '../lib/utils';

// Const from WorkoutsView to maintain consistency
const MILITARY_EXERCISES = [
  { id: 'hr-pushup', name: 'Hand-Release Push-Up', unit: 'Reps', standard: 15, type: 'reps' },
  { id: 'plank', name: 'Plank (Forearm)', unit: 'Secs', standard: 60, type: 'time' },
  { id: 'run', name: '1.5-Mile Run', unit: 'Secs', standard: 870, type: 'time_reverse' },
  { id: 'carry', name: 'Loaded Carry (20kg)', unit: 'Yards', standard: 100, type: 'distance' },
  { id: 'squat', name: 'Bodyweight Squat', unit: 'Reps', standard: 30, type: 'reps' },
  { id: 'pullup', name: 'Pull-Up / Row', unit: 'Reps', standard: 3, type: 'reps' },
];

const checkPass = (exerciseName: string, value: number) => {
  const ex = MILITARY_EXERCISES.find(e => e.name === exerciseName);
  if (!ex || isNaN(value)) return false;
  if (ex.type === 'time_reverse') return value <= ex.standard;
  return value >= ex.standard;
};

export default function AdminDashboard() {
  const [usersInfo, setUsersInfo] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [ranking, setRanking] = useState<any[]>([]);
  const [viewMode, setViewMode] = useState<'list' | 'spk'>('list');
  const [expandedUserId, setExpandedUserId] = useState<string | null>(null);

  useEffect(() => {
    fetchAllUserData();
  }, []);

  const toggleExpand = (id: string) => {
    setExpandedUserId(expandedUserId === id ? null : id);
  };

  const fetchAllUserData = async () => {
    setLoading(true);
    try {
      // Fetch all profiles and their workouts
      const { data: profiles, error: pError } = await supabase
        .from('profiles')
        .select('*');
      
      if (pError) throw pError;

      const { data: allWorkouts, error: wError } = await supabase
        .from('workouts')
        .select('*, exercises(*, exercise_sets(*))')
        .order('created_at', { ascending: false });

      if (wError) throw wError;

      // Group data by user
      const usersMap = new Map<string, any>();

      // 1. First add all profiles
      profiles.forEach(profile => {
        usersMap.set(profile.id, {
          ...profile,
          username: profile.username || `UNIT-${profile.id.slice(0, 4)}`,
          workouts: [],
          passCount: 0,
          totalTests: 0,
          bmi: '0.0'
        });
      });

      // 2. Fetch all unique user IDs from workouts to find users without a profile record
      const uniqueUserIdsFromWorkouts = Array.from(new Set(allWorkouts?.map(w => w.user_id) || []));
      uniqueUserIdsFromWorkouts.forEach(uid => {
        if (!usersMap.has(uid)) {
          usersMap.set(uid, {
            id: uid,
            username: `UNIT-${uid.slice(0, 4)}`,
            height_cm: null,
            weight_kg: null,
            activity_level: 'sedentary',
            workouts: [],
            passCount: 0,
            totalTests: 0,
            bmi: '0.0'
          });
        }
      });

      // 3. Process workouts for each user
      allWorkouts?.forEach(workout => {
        const user = usersMap.get(workout.user_id);
        if (user) {
          user.workouts.push(workout);
          user.totalTests++;
        }
      });

      // 4. Final calculation for each user
      const processedUsers = Array.from(usersMap.values()).map(user => {
        // Sort workouts by date if not already sorted
        const sortedWorkouts = [...user.workouts].sort((a, b) => 
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
        const latestTest = sortedWorkouts[0];
        
        let passCount = 0;
        let exerciseDetailsFound = 0;

        if (latestTest && Array.isArray(latestTest.exercises)) {
          exerciseDetailsFound = latestTest.exercises.length;
          latestTest.exercises.forEach((ex: any) => {
            const sets = ex.exercise_sets || [];
            const set = sets[0];
            
            // Be explicit about value extraction
            let val = 0;
            const exDef = MILITARY_EXERCISES.find(e => e.name === ex.name);
            if (exDef) {
              val = exDef.type === 'reps' ? (set?.reps || 0) : (set?.weight_kg || 0);
              // Only count as pass if user actually recorded a value > 0 (or valid time for run)
              if (val > 0 || (exDef.type === 'time_reverse' && val > 0)) {
                if (checkPass(ex.name, val)) passCount++;
              }
            }
          });
        }

        const heightM = (user.height_cm || 0) / 100;
        const weightKg = user.weight_kg || 0;
        const bmi = heightM > 0 ? weightKg / (heightM * heightM) : 0;

        return {
          ...user,
          latestTest,
          passCount,
          exerciseDetailsFound,
          bmi: bmi.toFixed(1)
        };
      });

      setUsersInfo(processedUsers);
      calculateSPK(processedUsers);
    } catch (err) {
      console.error('Error fetching admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  const calculateSPK = (users: any[]) => {
    // SAW (Simple Additive Weighting)
    // Weights: Performance (50%), BMI Efficiency (30%), Experience (20%)
    
    const results = users.map(user => {
      // 1. Performance Score (0-1) - based on latest 6 tests
      const perfScore = user.passCount / 6;

      // 2. BMI Score (0-1) - target 18.5 - 25
      const bmiVal = parseFloat(user.bmi);
      let bmiScore = 0;
      if (bmiVal >= 18.5 && bmiVal <= 25) bmiScore = 1.0;
      else if (bmiVal >= 17 && bmiVal < 18.5) bmiScore = 0.7;
      else if (bmiVal > 25 && bmiVal <= 30) bmiScore = 0.7;
      else if (bmiVal > 30) bmiScore = 0.4;
      else if (bmiVal > 0) bmiScore = 0.2;

      // 3. Activity/Experience Score (0-1)
      const activityMap: Record<string, number> = {
        'very_active': 1.0,
        'active': 0.8,
        'moderate': 0.6,
        'light': 0.4,
        'sedentary': 0.2
      };
      const expScore = activityMap[user.activity_level] || 0.2;

      const totalScore = (perfScore * 0.5) + (bmiScore * 0.3) + (expScore * 0.2);

      return {
        ...user,
        spkScore: totalScore,
        criteria: { perfScore, bmiScore, expScore }
      };
    });

    const sorted = [...results].sort((a, b) => b.spkScore - a.spkScore);
    setRanking(sorted);
  };

  const filteredUsers = usersInfo.filter(u => {
    const username = (u.username || '').toLowerCase();
    const userId = (u.id || '').toLowerCase();
    const query = searchQuery.toLowerCase();
    return username.includes(query) || userId.includes(query);
  });

  const handleManualRefresh = () => {
    fetchAllUserData();
  };

  return (
    <div className="space-y-10 selection:bg-emerald-500 selection:text-black">
      {/* RLS Hint for Admin */}
      <div className="bg-zinc-950 border-2 border-red-900/50 p-6 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex gap-4 items-center">
          <div className="w-12 h-12 bg-red-600/20 flex items-center justify-center text-red-500 border border-red-500/50">
            <Lock size={20} />
          </div>
          <div>
            <p className="font-mono text-[10px] text-zinc-400 uppercase tracking-widest mb-1">Status Keamanan Pangkalan Data</p>
            <p className="text-xs font-bold text-white uppercase">
              Terdeteksi: {usersInfo.length} Unit dlm jangkauan radar
            </p>
          </div>
        </div>
        
        <div className="flex-1 max-w-xl">
          <p className="font-mono text-[9px] text-zinc-500 uppercase leading-relaxed">
            <span className="text-red-500 font-bold">INFO RLS:</span> Jika Anda hanya melihat diri sendiri, Anda perlu menambahkan policy "SELECT" di Supabase untuk tabel <code className="text-zinc-300">profiles</code> & <code className="text-zinc-300">workouts</code> agar mengizinkan role <code className="text-emerald-500">authenticated</code> melihat data publik.
          </p>
        </div>

        <button 
           onClick={handleManualRefresh}
           className="px-4 py-2 border border-zinc-800 text-[10px] font-black uppercase tracking-widest hover:bg-white hover:text-black transition-all flex items-center gap-2"
        >
          <RefreshCw size={12} className={loading ? "animate-spin" : ""} />
          Re-Scan Area
        </button>
      </div>

      <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 border-b-2 border-zinc-800 pb-8">
        <div className="flex items-center gap-6">
          <div className="w-16 h-16 bg-red-600 flex items-center justify-center border-2 border-red-500">
             <BarChart3 className="text-white" size={32} />
          </div>
          <div>
            <h1 className="text-5xl font-black uppercase tracking-tighter leading-none">COMMAND CENTER</h1>
            <p className="mono-label mt-2 text-red-500">SISTEM PENDUKUNG KEPUTUSAN • STRUKTUR ELIT</p>
          </div>
        </div>
        <div className="flex bg-zinc-950 border-2 border-zinc-800 p-1 items-center">
          <button 
            onClick={handleManualRefresh}
            disabled={loading}
            className="p-2 text-zinc-600 hover:text-white transition-all disabled:opacity-50 disabled:animate-spin"
            title="Refresh Data"
          >
            <RefreshCw size={16} />
          </button>
          <div className="w-px h-4 bg-zinc-800 mx-1"></div>
          <button 
            onClick={() => setViewMode('list')}
            className={cn(
              "px-6 py-2 font-black uppercase tracking-widest text-xs transition-all",
              viewMode === 'list' ? "bg-white text-black" : "text-zinc-600 hover:text-white"
            )}
          >
            Personel
          </button>
          <button 
            onClick={() => setViewMode('spk')}
            className={cn(
              "px-6 py-2 font-black uppercase tracking-widest text-xs transition-all",
              viewMode === 'spk' ? "bg-emerald-500 text-black" : "text-zinc-600 hover:text-white"
            )}
          >
            SPK Ranking
          </button>
        </div>
      </header>

      {viewMode === 'list' ? (
        <div className="space-y-6">
          <div className="relative">
            <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-zinc-600" size={20} />
            <input 
              type="text" 
              placeholder="CARI NAMA ATAU ID PERSONEL..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-16 bg-zinc-950 border-2 border-zinc-800 pl-16 pr-6 font-black uppercase tracking-widest outline-none focus:border-red-500 transition-all text-white"
            />
          </div>

          <div className="grid grid-cols-1 gap-4">
            {filteredUsers.map((person) => (
              <motion.div 
                key={person.id}
                className="bg-zinc-900 border-l-4 border-zinc-800 hover:border-red-500 transition-colors overflow-hidden"
              >
                <div 
                   onClick={() => toggleExpand(person.id)}
                   className="p-6 flex flex-col lg:flex-row items-center gap-8 cursor-pointer hover:bg-zinc-800/20"
                >
                  <div className="flex items-center gap-6 flex-1 w-full">
                    <div className="w-16 h-16 bg-zinc-950 flex items-center justify-center border border-zinc-800">
                      <UserCircle className="text-zinc-700" size={32} />
                    </div>
                    <div>
                      <h3 className="text-2xl font-black uppercase tracking-tighter">
                        {person.username || `OP-${person.id.slice(0, 4)}`}
                      </h3>
                      <p className="mono-label text-[10px] text-zinc-600 font-mono italic">
                        {person.username ? 'IDENTIFIED PERSONNEL' : 'UNIDENTIFIED UNIT'}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full lg:w-auto">
                    <div className="bg-zinc-950 p-4 border border-zinc-800 flex flex-col justify-center min-w-[120px]">
                        <p className="text-[8px] font-mono text-zinc-600 uppercase mb-1">METRIK FISIK</p>
                        <div className="flex gap-2 items-end">
                          <span className="text-lg font-black">{person.height_cm || '--'}</span>
                          <span className="text-[10px] text-zinc-600 font-mono mb-1">CM</span>
                          <span className="text-lg font-black ml-2">{person.weight_kg || '--'}</span>
                          <span className="text-[10px] text-zinc-600 font-mono mb-1">KG</span>
                        </div>
                    </div>
                    <div className="bg-zinc-950 p-4 border border-zinc-800">
                        <p className="text-[8px] font-mono text-zinc-600 uppercase mb-1">BMI INDEX</p>
                        <p className={cn("text-lg font-black", parseFloat(person.bmi) >= 18.5 && parseFloat(person.bmi) <= 25 ? "text-emerald-500" : "text-yellow-600")}>
                          {person.bmi}
                        </p>
                    </div>
                    <div className="bg-zinc-950 p-4 border border-zinc-800">
                        <p className="text-[8px] font-mono text-zinc-600 uppercase mb-1">SKOR TEST</p>
                        <p className={cn("text-lg font-black", person.passCount === 6 ? "text-emerald-500" : "text-white")}>
                          {person.passCount}<span className="text-zinc-700 text-xs">/6</span>
                        </p>
                    </div>
                    <div className="bg-zinc-950 p-4 border border-zinc-800 flex items-center justify-between">
                        <div>
                          <p className="text-[8px] font-mono text-zinc-600 uppercase mb-1">STATUS</p>
                          <p className={cn("text-[10px] font-black tracking-widest uppercase", person.passCount === 6 ? "text-emerald-500" : "text-zinc-600")}>
                            {person.passCount === 6 ? 'DEPLOYED' : 'TRAINING'}
                          </p>
                        </div>
                        {expandedUserId === person.id ? <ChevronUp className="text-zinc-500" size={20} /> : <ChevronDown className="text-zinc-500" size={20} />}
                    </div>
                  </div>
                </div>

                {/* Detailed Exercise Breakdown */}
                {expandedUserId === person.id && (
                  <motion.div 
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    className="border-t-2 border-zinc-800 bg-zinc-950/50 p-8"
                  >
                    <div className="mb-6 flex items-center justify-between">
                      <h4 className="font-mono text-xs text-zinc-500 uppercase flex items-center gap-2">
                        <Activity size={14} className="text-red-500" /> 
                        Hasil Test Fisik Terakhir
                      </h4>
                      <p className="font-mono text-[10px] text-zinc-600">
                        TANGGAL UJI: {person.latestTest ? new Date(person.latestTest.created_at).toLocaleDateString() : 'N/A'}
                      </p>
                    </div>

                    {person.latestTest && person.exerciseDetailsFound > 0 ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {MILITARY_EXERCISES.map(standard => {
                          const userResult = person.latestTest.exercises.find((ex: any) => ex.name === standard.name);
                          const set = userResult?.exercise_sets?.[0];
                          const value = standard.type === 'reps' ? (set?.reps || 0) : (set?.weight_kg || 0);
                          const isPassed = value > 0 && checkPass(standard.name, value);

                          return (
                            <div key={standard.id} className="bg-zinc-900 border border-zinc-800 p-4 flex items-center justify-between">
                              <div>
                                <p className="text-[8px] font-mono text-zinc-500 uppercase">{standard.name}</p>
                                <div className="flex items-baseline gap-2 mt-1">
                                  <span className="text-xl font-black">{value}</span>
                                  <span className="text-[10px] text-zinc-600 font-mono uppercase">{standard.unit}</span>
                                </div>
                                <p className="text-[8px] font-mono text-zinc-700 mt-1 uppercase">STD: {standard.standard}+ {standard.unit}</p>
                              </div>
                              <div className={cn(
                                "w-10 h-10 flex items-center justify-center border-2",
                                isPassed ? "border-emerald-500/20 text-emerald-500 bg-emerald-500/5" : "border-red-900/20 text-red-500 bg-red-900/5"
                              )}>
                                {isPassed ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : person.latestTest ? (
                      <div className="py-10 border-2 border-dashed border-red-900/30 text-center bg-red-900/5">
                        <Lock className="mx-auto mb-4 text-red-500 opacity-50" size={32} />
                        <p className="font-mono text-[10px] text-red-500 uppercase font-black mb-2">AKSES DATA DIBLOKIR (RLS)</p>
                        <p className="font-mono text-[9px] text-zinc-500 uppercase px-10">
                          Unit ditemukan dlm radar, namun detail latihan tidak dapat dibaca. 
                          <br />Pastikan policy SELECT pada tabel "exercises" & "exercise_sets" mengizinkan role "authenticated".
                        </p>
                      </div>
                    ) : (
                      <div className="py-10 border-2 border-dashed border-zinc-800 text-center">
                        <p className="font-mono text-[10px] text-zinc-600 uppercase">TIDAK ADA DATA TEST YANG TERCATAT</p>
                      </div>
                    )}

                    <div className="mt-8 pt-8 border-t border-zinc-800 flex justify-between items-end">
                       <div className="max-w-md">
                         <p className="font-mono text-[10px] text-zinc-500 uppercase mb-2">CATATAN EVALUASI COMMANDER</p>
                         <p className="text-xs text-white leading-relaxed italic">
                           {person.passCount === 6 
                             ? "Unit telah memenuhi standar operasional minimum dlm seluruh disiplin fisik. Siap untuk penugasan strategis."
                             : person.passCount > 0 
                               ? `Unit belum memenuhi kriteria kelulusan penuh (${person.passCount}/6). Diperlukan pelatihan intensif pada disiplin yang gagal.`
                               : "Data performa tidak mencukupi atau unit belum melakukan pengujian standar."}
                         </p>
                       </div>
                       <div className="text-right">
                         <p className="font-mono text-[10px] text-zinc-500 uppercase mb-1">KEPUTUSAN AKHIR</p>
                         <div className={cn(
                           "px-6 py-2 font-black text-xl tracking-tighter uppercase",
                           person.passCount === 6 ? "bg-emerald-500 text-black" : "bg-red-600 text-white"
                         )}>
                           {person.passCount === 6 ? 'LULUS / QUALIFIED' : 'GAGAL / DISQUALIFIED'}
                         </div>
                       </div>
                    </div>
                  </motion.div>
                )}
              </motion.div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-12">
          <div className="bg-zinc-950 border-2 border-emerald-500/30 p-8">
             <div className="flex gap-4 items-center mb-6">
                <Award className="text-emerald-500" size={32} />
                <h2 className="text-3xl font-black uppercase tracking-tighter">PERINGKAT PERFORMA ELIT (SPK - SAW)</h2>
             </div>
             <p className="font-mono text-xs text-zinc-500 uppercase leading-relaxed max-w-3xl mb-10">
               Metode Simple Additive Weighting mengintegrasikan tiga variabel: Hasil Test Fisik (50%), 
               Indeks Massa Tubuh (30%), dan Tingkat Aktivitas (20%). Skor final menunjukkan kesiapan 
               tempur tertinggi secara holistik.
             </p>

             <div className="space-y-1">
                <div className="grid grid-cols-12 gap-4 px-6 py-4 bg-zinc-900 border border-zinc-800 font-black text-[10px] uppercase tracking-widest text-zinc-600">
                   <div className="col-span-1">RANK</div>
                   <div className="col-span-4">IDENTITAS OPERATOR</div>
                   <div className="col-span-2 text-center">SCORE TEST</div>
                   <div className="col-span-2 text-center">BMI SCORE</div>
                   <div className="col-span-2 text-center">ACTIVITY</div>
                   <div className="col-span-1 text-right">TOTAL</div>
                </div>
                {ranking.map((person, index) => (
                  <motion.div 
                    key={person.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className={cn(
                      "grid grid-cols-12 gap-4 px-6 py-6 border-b border-zinc-900 hover:bg-zinc-900/50 transition-colors items-center",
                      index === 0 ? "bg-emerald-500/5 border-emerald-500/20" : ""
                    )}
                  >
                    <div className="col-span-1">
                      <span className={cn(
                        "w-8 h-8 flex items-center justify-center font-black",
                        index === 0 ? "bg-emerald-500 text-black rounded-full" : "text-zinc-700"
                      )}>
                        {index + 1}
                      </span>
                    </div>
                    <div className="col-span-4">
                      <p className="font-black uppercase truncate">
                        {person.username || `OPERATOR-${person.id.slice(0, 4)}`}
                      </p>
                      <p className="text-[8px] font-mono text-zinc-600 uppercase">
                        {person.username ? 'VERIFIED' : 'ANONYMOUS'} • ID: {person.id.slice(0, 8)}
                      </p>
                    </div>
                    <div className="col-span-2 flex justify-center">
                      <div className="h-1.5 w-full max-w-[80px] bg-zinc-950 rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-500" style={{ width: `${person.criteria.perfScore * 100}%` }}></div>
                      </div>
                    </div>
                    <div className="col-span-2 flex justify-center">
                      <div className="h-1.5 w-full max-w-[80px] bg-zinc-950 rounded-full overflow-hidden">
                        <div className="h-full bg-blue-500" style={{ width: `${person.criteria.bmiScore * 100}%` }}></div>
                      </div>
                    </div>
                    <div className="col-span-2 flex justify-center">
                      <div className="h-1.5 w-full max-w-[80px] bg-zinc-950 rounded-full overflow-hidden">
                        <div className="h-full bg-orange-500" style={{ width: `${person.criteria.expScore * 100}%` }}></div>
                      </div>
                    </div>
                    <div className="col-span-1 text-right">
                      <span className="text-xl font-black text-emerald-500">{(person.spkScore * 100).toFixed(0)}</span>
                    </div>
                  </motion.div>
                ))}
             </div>
          </div>
        </div>
      )}

      {loading && (
        <div className="py-20 flex flex-col items-center justify-center">
          <div className="w-12 h-12 border-4 border-zinc-800 border-t-red-500 rounded-full animate-spin mb-4"></div>
          <p className="mono-label animate-pulse">SINKRONISASI DATA SELURUH UNIT...</p>
        </div>
      )}
    </div>
  );
}
