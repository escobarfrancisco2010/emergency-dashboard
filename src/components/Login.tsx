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
      <div className={`hidden lg:flex lg:w-7/12 relative overflow-hidden flex-col justify-between p-12 transition-all duration-700 ${isDarkMode ? 'bg-slate-900' : 'bg-blue-600'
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
          <div className="flex items-center gap-8 mb-16 px-2">
            <div className="w-20 h-20 flex items-center justify-center shrink-0">
              <img
                src="/assets/logo_v3.PNG"
                alt="Logo"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="whitespace-nowrap">
              <h1 className="text-xl xl:text-2xl font-black tracking-widest uppercase animate-shimmer-text bg-gradient-to-r from-white via-blue-100 to-white bg-[length:200%_auto] bg-clip-text text-transparent">
                EMERGENCY RESPONSE SYSTEM
              </h1>
            </div>
          </div>

          <div className="max-w-xl animate-slide-up">
            <h2 className="text-6xl font-black leading-tight text-white mb-6">
              Gestión Crítica de <br />
              <span className="bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">Emergencias Nacionales</span>
            </h2>
            <p className="text-xl text-blue-100/60 leading-relaxed font-medium">
              Plataforma de alta disponibilidad para la coordinación y respuesta inmediata ante situaciones de riesgo. Seguridad, rapidez y precisión en cada segundo.
            </p>
          </div>
        </div>

        {/* Footer Brand */}
        <div className="relative z-10 flex items-center gap-8 animate-fade-in">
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
      <div className="w-full lg:w-5/12 flex items-center justify-center relative p-6 sm:p-12 overflow-hidden">

        {/* Mobile Background Decoration */}
        <div className="lg:hidden absolute inset-0 -z-10 opacity-30 blur-[100px]">
          <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-blue-500 rounded-full animate-blob"></div>
          <div className="absolute bottom-1/2 right-1/4 w-48 h-48 bg-purple-500 rounded-full animate-blob animation-delay-2000"></div>
        </div>

        <div className="w-full max-w-md animate-fade-in backdrop-blur-sm lg:backdrop-blur-none transition-all">
          <div className="mb-12">
            <div className="lg:hidden flex justify-center mb-10">
              <div className="w-24 h-24 flex items-center justify-center relative">
                <img
                  src="/assets/logo_v3.PNG"
                  alt="Logo"
                  className="w-full h-full object-contain"
                />
              </div>
            </div>
            <h3 className={`text-3xl font-black mb-3 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
              Bienvenido, Operador
            </h3>
            <p className={`text-slate-500 font-medium ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              Inicie sesión para acceder al panel de control central.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <label className={`text-xs font-black uppercase tracking-widest ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>
                Cuenta de Usuario
              </label>
              <div className="relative group">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xl opacity-30 group-focus-within:opacity-100 transition-opacity">👤</span>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="ID de operador"
                  className={`w-full pl-12 pr-4 py-4 rounded-2xl border transition-all duration-300 outline-none font-bold ${isDarkMode
                    ? 'bg-slate-900 border-white/5 text-white focus:border-blue-500/50 focus:bg-slate-800'
                    : 'bg-slate-100 border-slate-200 text-slate-800 focus:border-blue-600 focus:bg-white'
                    }`}
                  disabled={isLoading}
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center px-1">
                <label className={`text-xs font-black uppercase tracking-widest ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>
                  Clave Maestra
                </label>
                <button type="button" className="text-[10px] font-black uppercase text-blue-500 hover:text-blue-400 transition-colors">Olvidé mi clave</button>
              </div>
              <div className="relative group">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xl opacity-30 group-focus-within:opacity-100 transition-opacity">�</span>
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className={`w-full pl-12 pr-12 py-4 rounded-2xl border transition-all duration-300 outline-none font-bold ${isDarkMode
                    ? 'bg-slate-900 border-white/5 text-white focus:border-blue-500/50 focus:bg-slate-800'
                    : 'bg-slate-100 border-slate-200 text-slate-800 focus:border-blue-600 focus:bg-white'
                    }`}
                  disabled={isLoading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-lg opacity-30 hover:opacity-100 transition-opacity"
                >
                  {showPassword ? '👁️' : '🕶️'}
                </button>
              </div>
            </div>

            {error && (
              <div className={`px-4 py-3 rounded-2xl border flex items-center space-x-3 bg-red-500/10 border-red-500/20 text-red-400 animate-shake`}>
                <span className="text-xl">⚠️</span>
                <p className="text-sm font-bold">{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className={`w-full py-5 px-6 rounded-2xl font-black text-sm tracking-[0.2em] transition-all duration-300 flex items-center justify-center space-x-3 shadow-2xl ${isLoading
                ? 'opacity-70 bg-slate-800 cursor-wait'
                : 'bg-blue-600 hover:bg-black hover:text-white text-white transform active:scale-95 shadow-blue-500/20'
                }`}
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  <span>AUTENTICANDO...</span>
                </>
              ) : (
                <span>ACCEDER AL COMANDO</span>
              )}
            </button>
          </form>

          {/* Sutil Quick-Fill Area */}
          <div className={`mt-12 pt-8 border-t ${isDarkMode ? 'border-white/5' : 'border-slate-100'}`}>
            <div className="flex items-center justify-between group cursor-pointer" onClick={() => { setUsername('admin'); setPassword('admin123'); }}>
              <div className="space-y-1">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">Credenciales Rápidas</p>
                <p className="text-[10px] font-medium text-slate-600">admin / admin123</p>
              </div>
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center border transition-all ${isDarkMode ? 'bg-slate-900 border-white/5 group-hover:bg-blue-500/10' : 'bg-white border-slate-200 group-hover:bg-blue-50'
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
