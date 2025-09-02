import React, { useState } from 'react';
import { useTheme } from '../contexts/ThemeContext';
import { useUser } from '../contexts/UserContext';
import { getThemeClasses } from '../utils/themeUtils';

const Login: React.FC = () => {
  const { isDarkMode } = useTheme();
  const { login, isLoading, error: contextError } = useUser();
  const classes = getThemeClasses(isDarkMode);
  
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (!username.trim() || !password.trim()) {
      setError('Por favor completa todos los campos');
      return;
    }

    // Validación adicional
    if (username.trim().length < 3) {
      setError('El usuario debe tener al menos 3 caracteres');
      return;
    }

    const success = await login(username, password);
    if (!success && contextError) {
      setError(contextError);
    }
  };

  const handleUsernameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUsername(e.target.value);
    if (error) setError(''); // Limpiar error al escribir
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPassword(e.target.value);
    if (error) setError(''); // Limpiar error al escribir
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-gray-900 to-black font-montserrat flex items-center justify-center px-4">
      <div className="max-w-md w-full">
        {/* Título Principal */}
        <div className="text-center mb-12">
          <h1 className="text-3xl font-bold bg-gradient-to-r from-cyan-400 via-pink-400 to-fuchsia-500 bg-clip-text text-transparent mb-3 break-words">
            Sistema de Emergencias
          </h1>
          <p className="text-slate-400 text-lg">Panel de Control</p>
        </div>

        {/* Formulario de Login */}
        <div className="bg-white/5 backdrop-blur-sm rounded-3xl border border-white/10 p-8 shadow-2xl">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Username */}
            <div>
              <label htmlFor="username" className="block text-sm font-semibold text-slate-200 mb-3">
                Usuario
              </label>
              <input
                id="username"
                type="text"
                value={username}
                onChange={handleUsernameChange}
                className="w-full px-4 py-4 bg-white/10 border border-white/20 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all duration-200 text-lg"
                placeholder="Ingresa tu usuario"
                disabled={isLoading}
                autoComplete="username"
              />
            </div>

            {/* Password */}
            <div>
              <label htmlFor="password" className="block text-sm font-semibold text-slate-200 mb-3">
                Contraseña
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={handlePasswordChange}
                className="w-full px-4 py-4 bg-white/10 border border-white/20 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all duration-200 text-lg"
                placeholder="Ingresa tu contraseña"
                disabled={isLoading}
                autoComplete="current-password"
              />
            </div>

            {/* Error Message */}
            {error && (
              <div className="bg-red-500/20 border border-red-500/30 rounded-xl px-4 py-3">
                <p className="text-red-300 text-sm font-medium">{error}</p>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold py-4 px-6 rounded-xl transition-all duration-200 transform hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none shadow-lg hover:shadow-xl"
            >
              {isLoading ? (
                <div className="flex items-center justify-center space-x-3">
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span className="text-lg">Iniciando sesión...</span>
                </div>
              ) : (
                <span className="text-lg">Iniciar Sesión</span>
              )}
            </button>
          </form>

          {/* Credenciales de Demo */}
          <div className="mt-8 p-5 bg-slate-800/30 rounded-2xl border border-slate-700/50">
            <p className="text-slate-300 text-sm text-center mb-3 font-medium">🔑 Credenciales de Demo</p>
            <div className="grid grid-cols-2 gap-4 text-center">
              <div>
                <p className="text-slate-400 text-xs mb-1">Usuario</p>
                <p className="text-blue-400 font-mono text-sm font-semibold">admin</p>
              </div>
              <div>
                <p className="text-slate-400 text-xs mb-1">Contraseña</p>
                <p className="text-blue-400 font-mono text-sm font-semibold">admin123</p>
              </div>
            </div>
            <p className="text-slate-500 text-xs text-center mt-3">
              Copia y pega exactamente estas credenciales
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center mt-8">
          <p className="text-slate-500 text-sm">
            Sistema de Emergencias • Versión 2.0.0
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
