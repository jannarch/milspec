import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import { motion } from 'motion/react';
import { User, Ruler, Scale, Calendar, Activity, Check } from 'lucide-react';

interface ProfileSettingsProps {
  profile: any;
  onUpdate: () => void;
}

export default function ProfileSettings({ profile, onUpdate }: ProfileSettingsProps) {
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    username: profile?.username || '',
    height_cm: profile?.height_cm || '',
    weight_kg: profile?.weight_kg || '',
    gender: profile?.gender || 'male',
    activity_level: profile?.activity_level || 'moderate'
  });

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      // Call backend API for stats
      const response = await fetch('/api/calculate-macros', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          weight: form.weight_kg,
          height: form.height_cm,
          age: 25, // Default for now
          gender: form.gender,
          activityLevel: form.activity_level,
          goal: 'maintain'
        })
      });
      
      if (response.ok) {
        const macroData = await response.json();
        console.log('Suggested targets:', macroData);
      }

      const { error } = await supabase
        .from('profiles')
        .upsert({
          id: (await supabase.auth.getUser()).data.user?.id,
          ...form,
          updated_at: new Date().toISOString()
        });

      if (!error) {
        onUpdate();
      }
    } catch (err: any) {
      console.error('Update error:', err);
      if (err.message.includes('Failed to fetch')) {
        alert("Kesalahan Jaringan: Gagal sinkronisasi dengan server. Harap periksa koneksi Anda.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto py-12 selection:bg-emerald-500 selection:text-black">
      <div className="mb-16 border-b-2 border-zinc-800 pb-10">
        <h1 className="bold-header">Sistem</h1>
        <p className="mono-label mt-2">Konfigurasi Operator • Kalibrasi Biometrik</p>
      </div>

      <motion.div 
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        className="bg-zinc-900 border-2 border-zinc-800 p-10 shadow-2xl relative overflow-hidden"
      >
        <div className="absolute top-0 left-0 w-2 h-full bg-emerald-500"></div>
        <form onSubmit={handleUpdate} className="space-y-10">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div>
              <label className="mono-label mb-2 block">Nama</label>
              <div className="relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600" />
                <input 
                  type="text" 
                  value={form.username}
                  onChange={(e) => setForm({...form, username: e.target.value})}
                  className="w-full h-14 bg-zinc-950 border border-zinc-800 pl-12 pr-4 outline-none focus:border-emerald-500 transition-all font-black uppercase text-white tracking-widest"
                  placeholder="NAMA"
                />
              </div>
            </div>

            <div>
              <label className="mono-label mb-2 block">Gender</label>
              <select 
                value={form.gender}
                onChange={(e) => setForm({...form, gender: e.target.value})}
                className="w-full h-14 bg-zinc-950 border border-zinc-800 px-4 outline-none focus:border-emerald-500 transition-all font-black uppercase text-white"
              >
                <option value="male">Laki-laki</option>
                <option value="female">Perempuan</option>
                <option value="other">Non-biner</option>
              </select>
            </div>

            <div>
              <label className="mono-label mb-2 block">Tinggi (cm)</label>
              <div className="relative">
                <Ruler className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600" />
                <input 
                  type="number" 
                  value={form.height_cm}
                  onChange={(e) => setForm({...form, height_cm: parseFloat(e.target.value)})}
                  className="w-full h-14 bg-zinc-950 border border-zinc-800 pl-12 pr-4 font-mono font-bold text-white outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div>
              <label className="mono-label mb-2 block">Berat Badan (kg)</label>
              <div className="relative">
                <Scale className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600" />
                <input 
                  type="number" 
                  value={form.weight_kg}
                  onChange={(e) => setForm({...form, weight_kg: parseFloat(e.target.value)})}
                  className="w-full h-14 bg-zinc-950 border border-zinc-800 pl-12 pr-4 font-mono font-bold text-white outline-none focus:border-emerald-500"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="mono-label mb-4 block">Indeks Aktivitas</label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mt-2">
              {['sedentary', 'light', 'moderate', 'active', 'very_active'].map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => setForm({...form, activity_level: level})}
                  className={`h-12 text-[10px] font-black uppercase tracking-widest transition-all border-2 ${
                    form.activity_level === level 
                      ? 'bg-emerald-500 text-black border-emerald-500' 
                      : 'bg-transparent text-zinc-500 border-zinc-800 hover:border-zinc-500'
                  }`}
                >
                  {level === 'sedentary' ? 'santai' : 
                   level === 'light' ? 'ringan' :
                   level === 'moderate' ? 'sedang' :
                   level === 'active' ? 'aktif' :
                   'sangat aktif'}
                </button>
              ))}
            </div>
          </div>

          <button 
            type="submit" 
            disabled={loading}
            className="w-full h-16 bg-white text-black font-black uppercase tracking-[0.3em] mt-10 hover:bg-emerald-500 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
          >
            {loading ? 'SINKRONISASI...' : <><Check size={24} strokeWidth={3} /> Simpan Parameter</>}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
