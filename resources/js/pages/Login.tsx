import { useState, useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, LogIn, Sun, Moon } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useTheme } from '../components/theme/ThemeProvider';

export default function LoginPage() {
  const { login } = useAuth();
  const { theme, toggle } = useTheme();
  const isDark = theme === 'dark';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const phone3dRef = useRef<HTMLDivElement | null>(null);

  const previewInvitation = useMemo(() => {
    const presets = [
      {
        eyebrow: 'Nuestra Boda',
        titleLeft: 'Valeria',
        amp: '&',
        titleRight: 'Julián',
        date: '24 · Noviembre · 2027',
        quote: '"Cada historia de amor es hermosa, pero la nuestra es mi favorita."',
        intro: 'Con mucha alegría te invitamos a celebrar nuestra unión.',
        img: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=600&q=80',
        fallback: 'https://placehold.co/400x500/e9e4df/141418?text=Valeria+%26+Julian',
        bg: '#F8F7F4',
        days: '142',
        ev1Title: 'Ceremonia',
        ev1Place: 'Capilla del Lago',
        ev1Time: '4:30 PM · Hacienda San Pedro',
        ev2Title: 'Recepción',
        ev2Place: 'Salón Los Jardines',
        ev2Time: '7:00 PM · Cena & Música',
      },
      {
        eyebrow: 'Mis 15 Años',
        titleLeft: 'Camila',
        amp: '✦',
        titleRight: 'Antonella',
        date: '15 · Mayo · 2027',
        quote: '"Un sueño hecho realidad que quiero compartir con las personas que amo."',
        intro: 'Acompáñame en esta noche mágica e inolvidable.',
        img: 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?auto=format&fit=crop&w=600&q=80',
        fallback: 'https://placehold.co/400x500/fce7f3/831843?text=Camila+15',
        bg: '#FDF2F8',
        days: '68',
        ev1Title: 'Misa de Acción',
        ev1Place: 'Iglesia Santa Rosa',
        ev1Time: '5:00 PM · Centro Histórico',
        ev2Title: 'Fiesta Real',
        ev2Place: 'Salón Imperial',
        ev2Time: '7:30 PM · Vals & DJ en vivo',
      },
      {
        eyebrow: 'Cumpleaños #30',
        titleLeft: 'Diego',
        amp: '·',
        titleRight: '30 Años',
        date: '08 · Agosto · 2027',
        quote: '"La vida se mide en momentos, risas y buenos brindis junto a los amigos."',
        intro: 'Ven a celebrar una nueva década como se merece.',
        img: 'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?auto=format&fit=crop&w=600&q=80',
        fallback: 'https://placehold.co/400x500/fef3c7/78350f?text=Diego+30',
        bg: '#FFFBEB',
        days: '29',
        ev1Title: 'Cóctel de Bienvenida',
        ev1Place: 'Terraza Mirador',
        ev1Time: '6:30 PM · Barra libre',
        ev2Title: 'Cena & Fiesta',
        ev2Place: 'Lounge Sky Bar',
        ev2Time: '8:30 PM · Música en vivo',
      },
      {
        eyebrow: 'Baby Shower',
        titleLeft: 'Sofía',
        amp: '♥',
        titleRight: 'En Camino',
        date: '19 · Octubre · 2027',
        quote: '"Un pequeño milagro está por llegar para llenar nuestras vidas de amor."',
        intro: 'Te invitamos a compartir una tarde llena de ternura.',
        img: 'https://images.unsplash.com/photo-1559454403-b8fb88521f11?auto=format&fit=crop&w=600&q=80',
        fallback: 'https://placehold.co/400x500/ecfdf5/065f46?text=Baby+Shower',
        bg: '#F0FDF4',
        days: '94',
        ev1Title: 'Recepción & Juegos',
        ev1Place: 'Jardín Botánico',
        ev1Time: '3:00 PM · Mesa dulce',
        ev2Title: 'Regalos & Brindis',
        ev2Place: 'Pabellón Cristal',
        ev2Time: '5:00 PM · Fotos & Recuerdos',
      },
    ];
    return presets[Math.floor(Math.random() * presets.length)];
  }, []);

  useEffect(() => {
    const phone = phone3dRef.current;
    if (!phone) return;
    const maxRotateX = 16;
    const maxRotateY = 20;
    phone.style.transform = 'rotateX(4deg) rotateY(8deg) translateZ(0px)';

    const handleMove = (e: MouseEvent) => {
      const rect = phone.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const deltaX = Math.max(-1, Math.min(1, (e.clientX - centerX) / (window.innerWidth / 2)));
      const deltaY = Math.max(-1, Math.min(1, (e.clientY - centerY) / (window.innerHeight / 2)));
      const rotateY = deltaX * maxRotateY;
      const rotateX = -deltaY * maxRotateX;
      phone.style.transform = `rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateZ(12px)`;
    };
    const handleLeave = () => {
      phone.style.transform = 'rotateX(4deg) rotateY(8deg) translateZ(0px)';
    };
    document.addEventListener('mousemove', handleMove);
    document.addEventListener('mouseleave', handleLeave);
    return () => {
      document.removeEventListener('mousemove', handleMove);
      document.removeEventListener('mouseleave', handleLeave);
    };
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem('remembered_email');
    if (saved) {
      setEmail(saved);
      setRemember(true);
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (remember) {
        localStorage.setItem('remembered_email', email);
      } else {
        localStorage.removeItem('remembered_email');
      }
      await login(email, password);
    } catch (err: unknown) {
      const data = (err as { response?: { data?: { message?: string; error?: string } } })?.response?.data;
      setError(data?.message || data?.error || 'Credenciales incorrectas');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen overflow-hidden" style={{ backgroundColor: 'var(--bg-app)' }}>
      <style>{`
        @keyframes dinvitedScrollY {
          0% { transform: translateY(0); }
          100% { transform: translateY(-50%); }
        }
        .dinvited-auto-scroll {
          animation: dinvitedScrollY 22s linear infinite;
          will-change: transform;
        }
        .dinvited-phone-screen:hover .dinvited-auto-scroll {
          animation-play-state: paused;
        }
        .dinvited-phone-3d {
          transform: rotateX(4deg) rotateY(8deg) translateZ(0px);
          transform-style: preserve-3d;
          box-shadow:
            -22px 28px 55px rgba(20, 20, 24, 0.32),
            -4px 10px 20px rgba(20, 20, 24, 0.18),
            inset 0 0 0 2px rgba(255, 255, 255, 0.12);
          transition: transform 0.14s ease-out;
        }
      `}</style>

      {/* Left brand panel (25%) */}
      <div
        className="relative hidden lg:flex lg:w-1/4 shrink-0 overflow-hidden flex-col justify-between p-6"
        style={{
          background: 'var(--gradient-accent)',
          backgroundSize: '35vw 100vh',
          backgroundAttachment: 'fixed',
        }}
      >
        <div className="absolute -left-20 -top-20 h-72 w-72 rounded-full bg-white/20 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-20 -right-20 h-80 w-80 rounded-full bg-white/10 blur-3xl pointer-events-none" />
        <div
          className="absolute inset-0 opacity-15 pointer-events-none"
          style={{
            backgroundImage: 'radial-gradient(rgba(255,255,255,0.85) 1px, transparent 1px)',
            backgroundSize: '22px 22px',
          }}
        />
      </div>

      {/* Centro sobre la división 25% / 75%: título arriba + móvil 3D con invitación en scroll infinito */}
      <div className="hidden lg:flex flex-col items-center justify-center gap-5 absolute top-1/2 left-1/4 -translate-x-1/2 -translate-y-1/2 z-20 pointer-events-none">
        <div className="pointer-events-auto select-none text-center">
          <h1
            className="text-4xl font-extrabold tracking-tight px-5 py-1.5 rounded-lg shadow-xl border border-white/15"
            style={{ backgroundColor: 'var(--bg-card)', color: 'var(--text-main)' }}
          >
            d<span style={{ color: 'var(--primary-accent)' }}>Invited</span>
          </h1>
        </div>

        <div className="pointer-events-auto" style={{ perspective: '1200px' }}>
          <div ref={phone3dRef} className="dinvited-phone-3d relative w-[285px] h-[570px] bg-[#0e0e11] rounded-[42px] p-[10px]">
            {/* Botones laterales físicos */}
            <div className="absolute -left-[3px] top-20 w-[3px] h-6 bg-stone-700 rounded-l-sm" />
            <div className="absolute -left-[3px] top-32 w-[3px] h-11 bg-stone-700 rounded-l-sm" />
            <div className="absolute -left-[3px] top-48 w-[3px] h-11 bg-stone-700 rounded-l-sm" />
            <div className="absolute -right-[3px] top-28 w-[3px] h-14 bg-stone-700 rounded-r-sm" />

            {/* Pantalla */}
            <div
              className="dinvited-phone-screen relative w-full h-full rounded-[28px] overflow-hidden"
              style={{ backgroundColor: previewInvitation.bg }}
            >
              {/* Isla dinámica */}
              <div className="absolute top-2.5 left-1/2 -translate-x-1/2 w-20 h-5 bg-[#0e0e11] rounded-full z-20 flex items-center justify-end px-2">
                <div className="w-2 h-2 rounded-full bg-stone-800 border border-stone-700" />
              </div>

              {/* Reflejo de cristal */}
              <div
                className="absolute inset-0 z-10 rounded-[28px] pointer-events-none"
                style={{
                  background:
                    'linear-gradient(115deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.05) 32%, rgba(255,255,255,0) 48%)',
                }}
              />

              {/* Scroll infinito (bloque duplicado para loop continuo) */}
              <div className="dinvited-auto-scroll w-full flex flex-col">
                {[0, 1].map((dup) => (
                  <div key={dup} className="w-full text-[#141418]">
                    {/* Portada */}
                    <div className="relative h-64 w-full overflow-hidden">
                      <img
                        src={previewInvitation.img}
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src = previewInvitation.fallback;
                        }}
                        alt={previewInvitation.eyebrow}
                        className="w-full h-full object-cover"
                      />
                      <div
                        className="absolute inset-0"
                        style={{
                          background: `linear-gradient(to top, ${previewInvitation.bg}, rgba(20,20,24,0.2), rgba(20,20,24,0.45))`,
                        }}
                      />
                      <div className="absolute top-11 w-full text-center text-white/95">
                        <p className="text-[9px] uppercase tracking-[0.26em] font-medium">
                          {previewInvitation.eyebrow}
                        </p>
                      </div>
                      <div className="absolute bottom-4 w-full text-center px-3">
                        <h2 className="font-serif text-[25px] text-[#141418] font-semibold leading-tight">
                          {previewInvitation.titleLeft}{' '}
                          <span className="italic font-normal" style={{ color: 'var(--primary-accent)' }}>
                            {previewInvitation.amp}
                          </span>{' '}
                          {previewInvitation.titleRight}
                        </h2>
                        <p className="text-[10px] uppercase tracking-[0.2em] text-stone-600 mt-1">
                          {previewInvitation.date}
                        </p>
                      </div>
                    </div>

                    {/* Frase */}
                    <div className="px-5 py-5 text-center">
                      <p className="font-serif italic text-stone-600 text-[12.5px] leading-relaxed">
                        {previewInvitation.quote}
                      </p>
                      <div
                        className="w-9 h-[2px] mx-auto my-3.5"
                        style={{ background: 'var(--gradient-accent)' }}
                      />
                      <p className="text-[10.5px] text-stone-500 leading-relaxed">
                        {previewInvitation.intro}
                      </p>
                    </div>

                    {/* Cuenta regresiva */}
                    <div className="mx-4 bg-white rounded-md p-3.5 shadow-sm border border-stone-200/80">
                      <p className="text-[8.5px] uppercase tracking-[0.2em] text-center text-stone-400 mb-2">
                        Faltan
                      </p>
                      <div className="grid grid-cols-4 gap-1 text-center">
                        <div>
                          <span className="block font-serif text-base font-bold text-[#141418]">
                            {previewInvitation.days}
                          </span>
                          <span className="text-[7.5px] uppercase text-stone-400">Días</span>
                        </div>
                        <div>
                          <span className="block font-serif text-base font-bold text-[#141418]">08</span>
                          <span className="text-[7.5px] uppercase text-stone-400">Hrs</span>
                        </div>
                        <div>
                          <span className="block font-serif text-base font-bold text-[#141418]">45</span>
                          <span className="text-[7.5px] uppercase text-stone-400">Min</span>
                        </div>
                        <div>
                          <span className="block font-serif text-base font-bold text-[#141418]">19</span>
                          <span className="text-[7.5px] uppercase text-stone-400">Seg</span>
                        </div>
                      </div>
                    </div>

                    {/* Detalles del lugar */}
                    <div className="px-4 py-5 space-y-3 text-center">
                      <div className="bg-white rounded-md p-3.5 border border-stone-200/70">
                        <h3 className="font-serif text-sm font-semibold text-[#141418]">
                          {previewInvitation.ev1Title}
                        </h3>
                        <p className="text-[10.5px] text-stone-600 mt-0.5">{previewInvitation.ev1Place}</p>
                        <p className="text-[9.5px] text-stone-400">{previewInvitation.ev1Time}</p>
                      </div>
                      <div className="bg-white rounded-md p-3.5 border border-stone-200/70">
                        <h3 className="font-serif text-sm font-semibold text-[#141418]">
                          {previewInvitation.ev2Title}
                        </h3>
                        <p className="text-[10.5px] text-stone-600 mt-0.5">{previewInvitation.ev2Place}</p>
                        <p className="text-[9.5px] text-stone-400">{previewInvitation.ev2Time}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div
          className="rounded-lg p-[1.5px] shadow-xl select-none pointer-events-none"
          style={{ background: 'var(--gradient-accent)' }}
        >
          <p
            className="text-center text-[11px] font-medium leading-relaxed px-4 py-1.5 rounded-[6.5px]"
            style={{ backgroundColor: 'var(--bg-card)', color: 'var(--text-main)' }}
          >
            Elegancia interactiva
            <br />
            diseñada para cada momento inolvidable.
          </p>
        </div>
      </div>

      {/* Right form panel (75%) */}
      <div
        className="flex flex-1 items-center justify-center p-8 lg:pl-44"
        style={{ backgroundColor: 'var(--bg-card)' }}
      >
        <div className="w-full max-w-md">
          {/* Mobile brand */}
          <div className="mb-10 text-center lg:hidden">
            <h1 className="text-3xl font-bold" style={{ color: 'var(--primary-accent)' }}>dInvited</h1>
            <p className="mt-1" style={{ color: 'var(--text-muted)' }}>Diseña. Invita. Celebra.</p>
          </div>

          <div className="mb-8 flex items-center justify-between">
            <h2 className="text-2xl font-bold" style={{ color: 'var(--text-main)' }}>Iniciar Sesión</h2>
            <button
              onClick={toggle}
              className="flex h-10 w-10 items-center justify-center rounded-full transition-colors"
              style={{
                backgroundColor: 'var(--bg-app)',
                border: '1px solid var(--border-color)',
                color: 'var(--primary-accent)',
              }}
              title={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            >
              {isDark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>

          {error && (
            <div className="mb-4 rounded-lg p-3 text-sm text-white" style={{ backgroundColor: '#E63946' }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="mb-1.5 block text-sm font-medium" style={{ color: 'var(--text-main)' }}>
                Correo electrónico
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tu@correo.com"
                  required
                  className="w-full rounded-lg py-2.5 pl-10 pr-4 outline-none transition-colors"
                  style={{
                    backgroundColor: 'var(--bg-app)',
                    border: '1px solid var(--border-color)',
                    color: 'var(--text-main)',
                    borderRadius: '8px',
                  }}
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium" style={{ color: 'var(--text-main)' }}>
                Contraseña
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full py-2.5 pl-10 pr-12 outline-none transition-colors"
                  style={{
                    backgroundColor: 'var(--bg-app)',
                    border: '1px solid var(--border-color)',
                    color: 'var(--text-main)',
                    borderRadius: '8px',
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 transition-colors"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>

            <div className="flex items-center">
              <input
                id="remember"
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                className="h-4 w-4 rounded"
                style={{ accentColor: 'var(--primary-accent)' }}
              />
              <label htmlFor="remember" className="ml-2 text-sm" style={{ color: 'var(--text-muted)' }}>
                Recordarme
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-md px-3 py-1.5 font-medium text-white transition-opacity disabled:cursor-not-allowed disabled:opacity-50"
              style={{ backgroundColor: 'var(--primary-accent)' }}
            >
              {loading ? (
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
              ) : (
                <LogIn className="h-5 w-5" />
              )}
              Iniciar Sesión
            </button>
          </form>

          <p className="mt-6 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
            ¿No tienes cuenta?{' '}
            <Link
              to="/register"
              className="font-medium"
              style={{ color: 'var(--primary-accent)' }}
            >
              Regístrate
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
