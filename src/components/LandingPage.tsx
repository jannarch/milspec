import { motion } from 'motion/react';
import { Target, Shield, Activity, ChevronRight, BarChart3, Lock } from 'lucide-react';

interface LandingPageProps {
  onStart: () => void;
}

export default function LandingPage({ onStart }: LandingPageProps) {
  return (
    <div className="min-h-screen bg-black text-white selection:bg-emerald-500 selection:text-black overflow-x-hidden">
      {/* Background Grid Pattern */}
      <div className="absolute inset-0 z-0 opacity-20 pointer-events-none" 
           style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, #3f3f46 1px, transparent 0)', backgroundSize: '40px 40px' }} 
      />

      {/* Navigation Header */}
      <nav className="relative z-10 border-b border-zinc-800 bg-black/50 backdrop-blur-md px-6 py-4 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-emerald-500 flex items-center justify-center font-black text-black text-xl italic">M</div>
          <span className="font-black tracking-tighter text-xl uppercase italic">Mil-Spec Fitness</span>
        </div>
        <button 
          onClick={onStart}
          className="font-mono text-xs font-bold uppercase tracking-widest border border-zinc-700 px-4 py-2 hover:bg-white hover:text-black transition-all"
        >
          Access Protocol
        </button>
      </nav>

      <main className="relative z-10">
        {/* Hero Section */}
        <section className="container mx-auto px-6 py-24 md:py-32 flex flex-col items-center text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="inline-block border border-emerald-500/50 bg-emerald-500/10 px-3 py-1 mb-6">
              <span className="font-mono text-[10px] text-emerald-500 font-bold uppercase tracking-[0.2em]">Deployment v1.0.4 - Operational</span>
            </div>
            <h1 className="text-6xl md:text-8xl font-black uppercase tracking-tighter leading-[0.9] mb-8">
              Pangkalan Data <br />
              <span className="text-emerald-500">Kesiapan Tempur.</span>
            </h1>
            <p className="max-w-2xl mx-auto font-mono text-sm text-zinc-400 mb-12 leading-relaxed">
              Catat, analisis, dan tingkatkan performa fisik Anda melalui standar uji militer yang ketat. 
              Sistem pelacakan presisi tinggi untuk unit elit dan individu yang disiplin.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button 
                onClick={onStart}
                className="h-16 bg-emerald-500 text-black px-10 font-black uppercase tracking-widest hover:bg-white transition-all flex items-center justify-center gap-3 active:scale-95"
              >
                Mulai Operasi <ChevronRight size={20} />
              </button>
              <button className="h-16 border-2 border-zinc-800 hover:border-zinc-500 px-10 font-black uppercase tracking-widest transition-all flex items-center justify-center gap-3">
                Dokumentasi
              </button>
            </div>
          </motion.div>
        </section>

        {/* Features Grid */}
        <section className="border-y border-zinc-800 bg-zinc-950/50">
          <div className="container mx-auto px-6">
            <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-zinc-800">
              <div className="py-12 md:px-8">
                <Target className="text-emerald-500 mb-6" size={32} />
                <h3 className="text-xl font-black uppercase mb-4 tracking-tight">Presisi Metrik</h3>
                <p className="font-mono text-xs text-zinc-500 leading-relaxed uppercase">
                  Catat hasil Sit-up, Push-up, lari, dan test militer lainnya dengan akurasi maksimal sesuai regulasi standard.
                </p>
              </div>
              <div className="py-12 md:px-8">
                <BarChart3 className="text-emerald-500 mb-6" size={32} />
                <h3 className="text-xl font-black uppercase mb-4 tracking-tight">Visualisasi Data</h3>
                <p className="font-mono text-xs text-zinc-500 leading-relaxed uppercase">
                  Pantau progresi grafik performa Anda seiring waktu dengan visualisasi yang dirancang untuk analisis cepat.
                </p>
              </div>
              <div className="py-12 md:px-8">
                <Lock className="text-emerald-500 mb-6" size={32} />
                <h3 className="text-xl font-black uppercase mb-4 tracking-tight">Privasi Maksimal</h3>
                <p className="font-mono text-xs text-zinc-500 leading-relaxed uppercase">
                  Data latihan Anda diamankan dengan protokol enkripsi modern. Fokus pada misi, kami jaga informasinya.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Tactical Overview */}
        <section className="container mx-auto px-6 py-24">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <div>
              <h2 className="text-4xl font-black uppercase tracking-tighter mb-8 italic">Standardisasi <span className="text-red-500">MIL-SPEC</span></h2>
              <div className="space-y-6">
                {[
                  { icon: Shield, title: 'Optimasi Fisik', desc: 'Dirancang untuk mencapai standar tertinggi kesiapan fisik lapangan.' },
                  { icon: Activity, title: 'Analisis Real-time', desc: 'Input data test langsung dari lapangan dengan sinkronisasi instan.' },
                ].map((item, i) => (
                  <div key={i} className="flex gap-6 p-6 border border-zinc-900 bg-black hover:border-emerald-500/50 transition-colors">
                    <div className="flex-shrink-0 w-12 h-12 bg-zinc-900 flex items-center justify-center text-emerald-500">
                      <item.icon size={24} />
                    </div>
                    <div>
                      <h4 className="font-black uppercase mb-2">{item.title}</h4>
                      <p className="font-mono text-[10px] text-zinc-500 uppercase leading-relaxed">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="relative">
              <div className="aspect-square border-4 border-emerald-500/20 flex items-center justify-center overflow-hidden grayscale contrast-125 opacity-50">
                 <div className="absolute inset-0 bg-emerald-500/10 z-10 mix-blend-overlay"></div>
                 {/* Decorative elements representing a digital scope/UI */}
                 <div className="absolute top-0 left-0 w-20 h-20 border-t-4 border-l-4 border-emerald-500"></div>
                 <div className="absolute top-0 right-0 w-20 h-20 border-t-4 border-r-4 border-emerald-500"></div>
                 <div className="absolute bottom-0 left-0 w-20 h-20 border-b-4 border-l-4 border-emerald-500"></div>
                 <div className="absolute bottom-0 right-0 w-20 h-20 border-b-4 border-r-4 border-emerald-500"></div>
                 <div className="font-mono text-[10px] text-emerald-500 uppercase tracking-[0.5em] animate-pulse">Scanning Performer...</div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-zinc-800 py-12 px-6">
        <div className="container mx-auto flex flex-col md:flex-row justify-between items-center gap-8 font-mono text-[10px] text-zinc-600 uppercase tracking-widest">
          <p>© 2024 MIL-SPEC FITNESS PROTOCOL. ALL RIGHTS RESERVED.</p>
          <div className="flex gap-8">
            <span className="hover:text-white cursor-pointer transition-colors">Privacy Policy</span>
            <span className="hover:text-white cursor-pointer transition-colors">Terms of Service</span>
            <span className="hover:text-white cursor-pointer transition-colors">Contact Headquarters</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
