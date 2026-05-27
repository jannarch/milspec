import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import { motion } from 'motion/react';
import { Shield, Mail, Lock, UserPlus, LogIn } from 'lucide-react';

export default function Auth({ onBack }: { onBack: () => void }) {
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isPlaceholder = !import.meta.env.VITE_SUPABASE_URL || import.meta.env.VITE_SUPABASE_URL.includes('placeholder');

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isPlaceholder) {
      setError("KESALAHAN KONFIGURASI: Harap tambahkan URL Supabase dan Kunci Anon asli Anda di pengaturan aplikasi.");
      return;
    }
    setLoading(true);
    setError(null);

    const { data: authData, error } = isSignUp 
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password });

    if (!error && isSignUp && authData.user) {
      // Initialize basic profile
      await supabase.from('profiles').upsert({
        id: authData.user.id,
        username: email.split('@')[0].toUpperCase(),
        updated_at: new Date().toISOString()
      });
    }

    if (error) {
      if (error.message.toLowerCase().includes('email not confirmed')) {
        setError("PENGGUNA BELUM DIKONFIRMASI: Akun ini dibuat sebelum Anda menonaktifkan 'Konfirmasi email'. Konfirmasikan secara manual di Dasbor Auth Supabase atau gunakan email lain.");
      } else if (error.message.toLowerCase().includes('failed to fetch')) {
        setError("KESALAHAN JARINGAN: Gagal terhubung ke Supabase. Harap verifikasi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY Anda di pengaturan, dan periksa koneksi internet Anda.");
      } else {
        setError(error.message);
      }
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] flex items-center justify-center p-4 selection:bg-emerald-500 selection:text-black font-sans">
      {/* Background Grid Pattern */}
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: 'radial-gradient(#10b981 1px, transparent 1px)', backgroundSize: '32px 32px' }}></div>
      
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-zinc-950 border-4 border-zinc-900 p-10 shadow-[20px_20px_0px_0px_rgba(0,0,0,0.5)] relative overflow-hidden"
      >
        <div className="absolute top-0 left-0 w-full h-2 bg-emerald-500"></div>
        <div className="flex flex-col mb-12">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 bg-emerald-500 flex items-center justify-center border-2 border-emerald-400">
               <Shield className="text-black w-7 h-7" />
            </div>
            <h1 className="text-5xl font-black uppercase tracking-widest text-white italic">ARMADA</h1>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-[2px] w-8 bg-emerald-500"></div>
            <p className="mono-label text-emerald-500 text-[10px] tracking-[0.2em]">TERMINAL OTORISASI MILITER</p>
          </div>
        </div>

        <form onSubmit={handleAuth} className="space-y-6">
          <div>
            <label className="mono-label mb-2 block text-zinc-500 text-[9px]">PENGIDENTIFIKASI UNIT (EMAIL)</label>
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-700" />
              <input 
                type="email" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full h-14 bg-black border-2 border-zinc-900 rounded-none pl-12 pr-4 outline-none focus:border-emerald-500 transition-all font-mono text-emerald-400 text-sm"
                placeholder="PROFIL@MILSPEC.COM"
              />
            </div>
          </div>

          <div>
            <label className="mono-label mb-2 block text-zinc-500 text-[9px]">KODE ENKRIPSI (PASSWORD)</label>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-700" />
              <input 
                type="password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full h-14 bg-black border-2 border-zinc-900 rounded-none pl-12 pr-4 outline-none focus:border-emerald-500 transition-all font-mono text-emerald-400 text-sm"
                placeholder="••••••••"
              />
            </div>
          </div>

          {error && (
            <div className="bg-red-500/5 border-l-4 border-red-500/50 p-4">
              <p className="text-red-500 text-[10px] font-black uppercase tracking-widest leading-relaxed">{error}</p>
            </div>
          )}

          <button 
            type="submit" 
            disabled={loading}
            className="w-full h-16 bg-white text-black font-black uppercase tracking-widest hover:bg-emerald-500 transition-all flex items-center justify-center gap-3 group active:scale-[0.98]"
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin"></span>
                MEMPROSES...
              </span>
            ) : (
              isSignUp ? <><UserPlus size={20}/> INISIALISASI UNIT</> : <><LogIn size={20}/> OTORISASI AKSES</>
            )}
          </button>
        </form>

        <div className="mt-12 pt-8 border-t border-zinc-900 flex flex-col gap-4 items-center">
          <button 
            onClick={() => setIsSignUp(!isSignUp)}
            className="text-[10px] font-black uppercase tracking-widest text-zinc-600 hover:text-emerald-500 transition-colors"
          >
            {isSignUp ? "GANTI KE MODE LOGIN" : "DAFTARKAN UNIT BARU"}
          </button>
          
          <button 
            onClick={onBack}
            className="text-[9px] font-bold uppercase tracking-[0.2em] text-zinc-800 hover:text-zinc-500 transition-colors"
          >
            KEMBALI
          </button>
        </div>
      </motion.div>
    </div>
  );
}
