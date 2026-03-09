import React, { useState } from 'react';
import { useTheme } from '../contexts/ThemeContext';
import { useUser } from '../contexts/UserContext';
import { getThemeClasses } from '../utils/themeUtils';

const Login: React.FC = () => {
  const { isDarkMode } = useTheme();
  const { login, isLoading, error: contextError } = useUser();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!username.trim() || !password.trim()) {
      setError('Por favor completa todos los campos');
      return;
    }

    if (username.trim().length < 3) {
      setError('El usuario debe tener al menos 3 caracteres');
      return;
    }

    const success = await login(username, password);
    if (!success && contextError) {
      setError(contextError);
    }
  };

  return (
    <div className={`h-screen overflow-hidden flex transition-colors duration-500 font-montserrat ${isDarkMode ? 'bg-slate-950 text-white' : 'bg-slate-50 text-slate-900'
      }`}>

      {/* Left Panel: Visual Branding (Desktop Only) */}
      <div className={`hidden lg:flex lg:w-7/12 relative overflow-hidden flex-col justify-between p-8 xl:p-12 transition-all duration-700 ${isDarkMode ? 'bg-slate-900' : 'bg-blue-600'
        }`}>
        {/* Animated Background for Branding Side */}
        <div className="absolute inset-0 z-0">
          <div className={`absolute top-[-20%] left-[-10%] w-[80%] h-[80%] rounded-full opacity-30 blur-[150px] animate-pulse ${isDarkMode ? 'bg-blue-500' : 'bg-blue-400'
            }`}></div>
          <div className={`absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] rounded-full opacity-20 blur-[120px] animate-blob animation-delay-2000 ${isDarkMode ? 'bg-cyan-500' : 'bg-cyan-300'
            }`}></div>

          {/* Subtle Grid Pattern */}
          <div className="absolute inset-0 opacity-[0.03] bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')]"></div>
        </div>

        {/* Content Branding */}
        <div className="relative z-10">
          <div className="flex items-center gap-4 xl:gap-8 mb-10 xl:mb-16 px-2">
            <div className="w-16 h-16 xl:w-20 xl:h-20 flex items-center justify-center shrink-0">
              <img
                src="/assets/logo_v3.PNG"
                alt="Logo"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <h1 className="text-lg lg:text-xl xl:text-2xl font-black tracking-[0.1em] xl:tracking-widest uppercase animate-shimmer-text bg-gradient-to-r from-white via-blue-100 to-white bg-[length:200%_auto] bg-clip-text text-transparent leading-tight lg:break-words">
                EMERGENCY RESPONSE SYSTEM
              </h1>
            </div>
          </div>

          <div className="max-w-xl animate-slide-up">
            <h2 className="text-4xl lg:text-5xl xl:text-6xl font-black leading-tight text-white mb-4 xl:mb-6">
              Gestión Crítica de <br />
              <span className="bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">Emergencias Nacionales</span>
            </h2>
            <p className="text-base lg:text-lg xl:text-xl text-blue-100/60 leading-relaxed font-medium">
              Plataforma de alta disponibilidad para la coordinación y respuesta inmediata ante situaciones de riesgo. Seguridad, rapidez y precisión en cada segundo.
            </p>
          </div>
        </div>

        {/* Footer Brand */}
        <div className="relative z-10 flex border-t border-white/10 pt-6 mt-6 items-center gap-4 xl:gap-8 animate-fade-in flex-wrap">
          <div className="flex flex-col">
            <span className="text-xs font-black uppercase tracking-widest text-blue-300/40">Status del Sistema</span>
            <div className="flex items-center gap-2 mt-1">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
              <span className="text-sm font-bold text-white/80 uppercase">Operativo 99.9%</span>
            </div>
          </div>
          <div className="w-px h-10 bg-white/10"></div>
          <div>
            <span className="text-xs font-black uppercase tracking-widest text-blue-300/40">Versión Enterprise</span>
            <p className="text-sm font-bold text-white/60 mt-1 uppercase">Build 2026.03.07</p>
          </div>
        </div>
      </div>

      {/* Right Panel: Login Form */}
      <div className="w-full lg:w-5/12 flex items-center justify-center relative p-4 sm:p-6 lg:p-10 overflow-hidden">

        {/* Mobile Background Decoration */}
        <div className="lg:hidden absolute inset-0 -z-10 opacity-30 blur-[100px]">
          <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-blue-500 rounded-full animate-blob"></div>
          <div className="absolute bottom-1/2 right-1/4 w-48 h-48 bg-purple-500 rounded-full animate-blob animation-delay-2000"></div>
        </div>

        <div className="w-full max-w-md animate-fade-in backdrop-blur-sm lg:backdrop-blur-none transition-all my-auto">
          <div className="mb-6 lg:mb-8 text-center lg:text-left flex flex-col items-center lg:items-start">
            <div className="lg:hidden flex justify-center mb-4">
              <div className="w-16 h-16 sm:w-20 sm:h-20 flex items-center justify-center relative drop-shadow-2xl">
                <img
                  src="/assets/logo_v3.PNG"
                  alt="Logo"
                  className="w-full h-full object-contain"
                />
              </div>
            </div>
            <h3 className={`text-2xl sm:text-3xl lg:text-4xl font-black mb-1 sm:mb-2 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
              Bienvenido, Operador
            </h3>
            <p className={`text-xs sm:text-sm lg:text-base font-medium ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              Inicie sesión para acceder al panel de control central.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className={`text-[9px] sm:text-[10px] lg:text-xs font-black uppercase tracking-widest ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>
                Cuenta de Usuario
              </label>
              <div className="relative group">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg sm:text-xl opacity-30 group-focus-within:opacity-100 transition-opacity">👤</span>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="ID de operador"
                  className={`w-full pl-12 pr-4 py-3 sm:py-3.5 lg:py-4 rounded-xl border transition-all duration-300 outline-none font-bold text-sm sm:text-base ${isDarkMode
                    ? 'bg-slate-900 border-white/5 text-white focus:border-blue-500/50 focus:bg-slate-800'
                    : 'bg-white/80 border-slate-200 text-slate-800 focus:border-blue-600 focus:bg-white content-start'
                    }`}
                  disabled={isLoading}
                />
              </div>
            </div>

            <div className="space-y-1.5 flex flex-col pt-1">
              <div className="flex justify-between items-center px-1 mb-0.5">
                <label className={`text-[9px] sm:text-[10px] lg:text-xs font-black uppercase tracking-widest ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>
                  Clave Maestra
                </label>
                <button type="button" className="text-[9px] sm:text-[10px] font-black uppercase text-blue-500 hover:text-blue-400 transition-colors">Olvidé mi clave</button>
              </div>
              <div className="relative group w-full">
                <span className="absolute left-4 top-[40%] text-lg sm:text-xl opacity-30 group-focus-within:opacity-100 transition-opacity">🔑</span>
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className={`w-full pl-12 pr-12 py-3 sm:py-3.5 lg:py-4 rounded-xl border transition-all duration-300 outline-none font-bold tracking-widest text-sm sm:text-base ${isDarkMode
                    ? 'bg-slate-900 border-white/5 text-white focus:border-blue-500/50 focus:bg-slate-800'
                    : 'bg-white/80 border-slate-200 text-slate-800 focus:border-blue-600 focus:bg-white align-middle'
                    }`}
                  disabled={isLoading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-[60%] text-base sm:text-lg opacity-30 hover:opacity-100 transition-opacity flex items-center justify-center p-2"
                >
                  {showPassword ? '👁️' : '🕶️'}
                </button>
              </div>
            </div>

            {error && (
              <div className={`px-4 py-2 sm:py-3 rounded-xl border flex items-center space-x-3 bg-red-500/10 border-red-500/20 text-red-400 animate-shake`}>
                <span className="text-base sm:text-lg">⚠️</span>
                <p className="text-[10px] sm:text-xs font-bold">{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className={`w-full py-4 mt-4 lg:mt-6 rounded-xl font-black text-[10px] sm:text-xs lg:text-sm tracking-[0.1em] sm:tracking-[0.2em] transition-all duration-300 flex items-center justify-center space-x-3 shadow-2xl ${isLoading
                ? 'opacity-70 bg-slate-800 cursor-wait'
                : 'bg-blue-600 hover:bg-black hover:text-white text-white transform active:scale-95 shadow-blue-500/30'
                }`}
            >
              {isLoading ? (
                <>
                  <div className="w-3 h-3 sm:w-4 sm:h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  <span>AUTENTICANDO...</span>
                </>
              ) : (
                <span>ACCEDER AL COMANDO</span>
              )}
            </button>
          </form>

          {/* Sutil Quick-Fill Area */}
          <div className={`mt-6 sm:mt-8 pt-4 sm:pt-6 border-t ${isDarkMode ? 'border-white/5' : 'border-slate-200'}`}>
            <div className="flex items-center justify-between group cursor-pointer" onClick={() => { setUsername('admin'); setPassword('admin123'); }}>
              <div className="space-y-0.5">
                <p className="text-[8px] sm:text-[9px] font-black uppercase tracking-widest text-slate-500">Credenciales Rápidas</p>
                <p className="text-[9px] sm:text-[10px] font-medium text-slate-600">admin / admin123</p>
              </div>
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center border transition-all ${isDarkMode ? 'bg-slate-900 border-white/5 group-hover:bg-blue-500/10' : 'bg-white border-slate-200 group-hover:bg-blue-50'
                }`}>
                🚀
              </div>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes shimmer-text {
          0% { background-position: 200% center; }
          100% { background-position: -200% center; }
        }
        @keyframes fade-in {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes slide-up {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes slide-left {
          from { opacity: 0; transform: translateX(20px); }
          to { opacity: 1; transform: translateX(0); }
        }
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-5px); }
          75% { transform: translateX(5px); }
        }
        .animate-fade-in { animation: fade-in 1s ease-out forwards; }
        .animate-slide-up { animation: slide-up 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .animate-shake { animation: shake 0.4s ease-in-out; }
        .animate-shimmer-text { animation: shimmer-text 5s linear infinite; }
      `}</style>
    </div>
  );
};

export default Login;
