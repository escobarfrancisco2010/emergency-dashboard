import React, { useState, useEffect, useCallback } from 'react';
import {
  LineChart, Line, AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import { format, subDays, eachDayOfInterval } from 'date-fns';
import { es } from 'date-fns/locale';
import { useTheme } from '../contexts/ThemeContext';
import { getThemeClasses } from '../utils/themeUtils';
import { Emergency } from '../types';
import {
  analyticsService,
  AnalyticsData,
  TimeRangeData,
  ResponseTimeData,
  LocationHeatmapData,
  TriggerTypeData
} from '../services/AnalyticsService';

interface AnalyticsDashboardProps {
  emergencies?: Emergency[];
  onBack?: () => void;
}

const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({ emergencies = [], onBack }) => {
  const { isDarkMode } = useTheme();
  const classes = getThemeClasses(isDarkMode);

  const [timeRange, setTimeRange] = useState<'7d' | '30d' | '90d' | '6m' | '1y'>('30d');
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData>({
    timeRangeData: [],
    responseTimeData: [],
    locationData: [],
    triggerTypeData: [],
    totalStats: {
      totalEmergencies: 0,
      avgResponseTime: 0,
      resolutionRate: 0,
      mostCommonTrigger: 'N/A'
    }
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dataSource, setDataSource] = useState<'real' | 'example' | 'local'>('example');
  const [viewMode, setViewMode] = useState<'live' | 'demo'>('live');

  const loadAnalyticsData = useCallback(async () => {
    if (viewMode === 'demo') {
      console.log('📊 Modo DEMO activo, generando datos de ejemplo');
      setDataSource('example');
      generateSampleData();
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      console.log(`📊 Cargando analíticas para rango: ${timeRange} (Modo LIVE)`);

      // Intentar obtener datos reales desde la API
      const data = await analyticsService.getDashboardAnalytics(timeRange);

      // Logging detallado de los datos recibidos
      console.log('📊 Datos recibidos de la API:', {
        totalEmergencies: data.totalStats.totalEmergencies,
        timeRangeDataLength: data.timeRangeData.length,
        locationDataLength: data.locationData.length,
        triggerTypeDataLength: data.triggerTypeData.length,
        responseTimeDataLength: data.responseTimeData.length
      });

      // Verificar si tenemos datos reales (criterio más flexible)
      const hasRealData = data.totalStats.totalEmergencies > 0;

      if (hasRealData) {
        console.log('✅ Datos reales de analíticas cargados:', data.totalStats);
        console.log('📊 Usando datos reales de la BD con', data.totalStats.totalEmergencies, 'emergencias');
        setDataSource('real');

        // Si algunos arrays están vacíos, llenarlos con datos básicos
        const enhancedData = {
          ...data,
          timeRangeData: data.timeRangeData.length > 0 ? data.timeRangeData : [{
            date: 'Hoy',
            total: data.totalStats.totalEmergencies,
            active: 0,
            resolved: 0,
            cancelled: 0,
            attending: 0
          }],
          responseTimeData: data.responseTimeData.length > 0 ? data.responseTimeData : [{
            day: 'Promedio',
            avgResponseTime: data.totalStats.avgResponseTime,
            emergencies: data.totalStats.totalEmergencies
          }],
          locationData: data.locationData.length > 0 ? data.locationData : [{
            location: 'Ubicaciones Varias',
            count: data.totalStats.totalEmergencies,
            percentage: 100
          }],
          triggerTypeData: data.triggerTypeData.length > 0 ? data.triggerTypeData : [{
            type: data.totalStats.mostCommonTrigger,
            count: data.totalStats.totalEmergencies,
            percentage: 100,
            color: '#ef4444'
          }]
        };

        setAnalyticsData(enhancedData);
      } else {
        console.log('⚠️ No hay datos reales en la BD, usando datos de ejemplo');
        console.log('📋 Razón: totalEmergencies =', data.totalStats.totalEmergencies);
        setDataSource('example');
        // Fallback a datos de ejemplo si no hay datos reales
        generateSampleData();
      }

    } catch (error) {
      console.error('❌ Error cargando analíticas desde API:', error);
      console.log('🔄 La API no está disponible, intentando con datos locales...');

      // Si el servidor no está corriendo, mostrar un mensaje más claro
      if (error instanceof Error && error.message.includes('fetch')) {
        setError('Servidor no disponible - Usando datos de ejemplo');
        console.log('⚠️ El servidor parece estar desconectado');
      } else {
        setError('Error cargando datos de analíticas');
      }

      // Fallback a procesamiento local si hay emergencias
      if (emergencies.length > 0) {
        console.log('🔄 Procesando emergencias localmente como fallback');
        setDataSource('local');
        const localData = analyticsService.processEmergenciesLocally(emergencies, timeRange);
        setAnalyticsData(localData);
      } else {
        // Último fallback: datos de ejemplo
        console.log('📊 Usando datos de ejemplo como último recurso');
        console.log('💡 Para ver datos reales: 1) Asegurar servidor corriendo, 2) Tener emergencias en BD');
        setDataSource('example');
        generateSampleData();
      }
    } finally {
      setIsLoading(false);
    }
  }, [timeRange, emergencies, viewMode]);

  useEffect(() => {
    loadAnalyticsData();
  }, [loadAnalyticsData]);

  useEffect(() => {
    if (emergencies && (emergencies as any)._analyticsUpdate) {
      console.log('⚡ Recibida actualización de analíticas en tiempo real vía WebSocket');
      const update = (emergencies as any)._analyticsUpdate;

      setAnalyticsData(prev => {
        const newData = {
          timeRangeData: update.timeRangeData || prev.timeRangeData,
          responseTimeData: update.responseTimeData || prev.responseTimeData,
          locationData: update.locationData || prev.locationData,
          triggerTypeData: update.triggerTypeData || prev.triggerTypeData,
          totalStats: update.totalStats || prev.totalStats
        };

        console.log('📊 Estado de analíticas actualizado localmente con datos del socket');
        return newData;
      });

      setDataSource('real');
      setError(null);

      try {
        delete (emergencies as any)._analyticsUpdate;
      } catch (e) {
      }
    }
  }, [emergencies]);

  const generateSampleData = () => {
    let days = 30;
    if (timeRange === '7d') days = 7;
    else if (timeRange === '30d') days = 30;
    else if (timeRange === '90d') days = 90;
    else if (timeRange === '6m') days = 180;
    else if (timeRange === '1y') days = 365;
    const endDate = new Date();
    const startDate = subDays(endDate, days - 1);

    const dateRange = eachDayOfInterval({ start: startDate, end: endDate });

    const timeRangeData: TimeRangeData[] = dateRange.map(date => {
      const dayOffset = Math.floor(Math.random() * 10);
      return {
        date: format(date, 'dd/MM', { locale: es }),
        total: dayOffset + Math.floor(Math.random() * 15),
        active: Math.floor(Math.random() * 3),
        resolved: dayOffset + Math.floor(Math.random() * 12),
        cancelled: Math.floor(Math.random() * 2),
        attending: Math.floor(Math.random() * 4)
      };
    });

    const responseTimeData: ResponseTimeData[] = dateRange.slice(-7).map(date => ({
      day: format(date, 'EEE', { locale: es }),
      avgResponseTime: 5 + Math.random() * 20,
      emergencies: Math.floor(Math.random() * 10) + 1
    }));

    const locationData: LocationHeatmapData[] = [
      { location: 'Centro', count: 45, percentage: 32.1 },
      { location: 'Villa Morra', count: 38, percentage: 27.1 },
      { location: 'Recoleta', count: 25, percentage: 17.9 },
      { location: 'Carmelitas', count: 18, percentage: 12.9 },
      { location: 'Otros', count: 14, percentage: 10.0 }
    ];

    const triggerTypeData: TriggerTypeData[] = [
      { type: 'Botón de Pánico', count: 85, percentage: 60.7, color: '#ef4444' },
      { type: 'Emergencia Médica', count: 32, percentage: 22.9, color: '#f97316' },
      { type: 'Accidente', count: 15, percentage: 10.7, color: '#eab308' },
      { type: 'Otros', count: 8, percentage: 5.7, color: '#6b7280' }
    ];

    const totalStats = {
      totalEmergencies: 140,
      avgResponseTime: 12.3,
      resolutionRate: 94.2,
      mostCommonTrigger: 'Botón de Pánico'
    };

    setAnalyticsData({
      timeRangeData,
      responseTimeData,
      locationData,
      triggerTypeData,
      totalStats
    });
  };

  const chartColors = {
    primary: isDarkMode ? '#60a5fa' : '#3b82f6',
    secondary: isDarkMode ? '#34d399' : '#10b981',
    tertiary: isDarkMode ? '#fbbf24' : '#f59e0b',
    quaternary: isDarkMode ? '#f87171' : '#ef4444',
    text: isDarkMode ? '#f3f4f6' : '#1f2937',
    grid: isDarkMode ? '#374151' : '#e5e7eb'
  };

  return (
    <div className={`space-y-8 p-8 animate-fade-in`}>
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
        <div className="space-y-1">
          <div className="flex items-center space-x-3">
            <div className={`p-2.5 rounded-2xl ${isDarkMode ? 'bg-blue-500/10 text-blue-400' : 'bg-blue-50 text-blue-600'} border border-current/10 shadow-sm`}>
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 002-2h2a2 2 0 002 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 002-2h2a2 2 0 002 2v14a2 2 0 002 2h2a2 2 0 002-2" />
              </svg>
            </div>
            <h1 className={`text-4xl font-black tracking-tight ${classes.textPrimary}`}>
              Analíticas
            </h1>
          </div>
          <p className={`text-[11px] font-bold uppercase tracking-[0.2em] ${classes.textSecondary} opacity-40 ml-14`}>
            Inteligencia y métricas de respuesta operativa
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          {/* Selector de rango — Estilo Premium */}
          <div className="relative group">
            <select
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value as any)}
              disabled={isLoading}
              className={`pl-10 pr-10 py-3 rounded-2xl backdrop-blur-md transition-all appearance-none cursor-pointer border ${isDarkMode ? 'bg-white/5 border-white/10 hover:bg-white/10' : 'bg-slate-50 border-slate-200 hover:bg-white'} ${classes.textPrimary} focus:outline-none focus:ring-2 focus:ring-blue-500/20 text-[11px] font-black uppercase tracking-widest ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <option value="7d">Últimos 7 días</option>
              <option value="30d">Últimos 30 días</option>
              <option value="90d">Últimos 90 días</option>
              <option value="6m">Últimos 6 meses</option>
              <option value="1y">Último año</option>
            </select>
            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 0-2-2H5a2 2 0 0-2 2v12a2 2 0 002 2z" /></svg>
            </div>
            <div className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M19 9l-7 7-7-7" /></svg>
            </div>
          </div>

          {/* Grupo de Controles: Toggle de Modo y Volver */}
          <div className="flex items-center bg-white/5 p-1.5 rounded-2xl border border-white/5 backdrop-blur-xl">
            <div className={`flex items-center p-1 rounded-2xl border ${isDarkMode ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-slate-200 shadow-inner'}`}>
              <button
                onClick={() => setViewMode('live')}
                className={`relative flex items-center space-x-2 px-4 py-2 rounded-xl transition-all duration-500 overflow-hidden ${viewMode === 'live'
                  ? 'bg-blue-600 shadow-[0_0_20px_rgba(37,99,235,0.4)] text-white'
                  : `text-slate-400 hover:text-${isDarkMode ? 'white' : 'slate-600'}`
                  }`}
              >
                {viewMode === 'live' && (
                  <div className="absolute inset-0 bg-gradient-to-r from-blue-400/20 to-transparent animate-shimmer pointer-events-none"></div>
                )}
                <span className={`w-1.5 h-1.5 rounded-full ${viewMode === 'live' ? 'bg-emerald-400 animate-pulse shadow-[0_0_8px_rgba(52,211,153,0.8)]' : 'bg-slate-500'}`}></span>
                <span className="text-[10px] font-black uppercase tracking-widest relative z-10">Live</span>
              </button>

              <button
                onClick={() => setViewMode('demo')}
                className={`relative flex items-center space-x-2 px-4 py-2 rounded-xl transition-all duration-500 overflow-hidden ${viewMode === 'demo'
                  ? 'bg-amber-600 shadow-[0_0_20px_rgba(217,119,6,0.4)] text-white'
                  : `text-slate-400 hover:text-${isDarkMode ? 'white' : 'slate-600'}`
                  }`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${viewMode === 'demo' ? 'bg-white animate-pulse shadow-[0_0_8px_rgba(255,255,255,0.8)]' : 'bg-slate-500'}`}></span>
                <span className="text-[10px] font-black uppercase tracking-widest relative z-10">Demo</span>
              </button>
            </div>

            <div className={`w-px h-4 mx-2 ${isDarkMode ? 'bg-white/10' : 'bg-slate-200'}`}></div>

            {onBack && (
              <button
                onClick={onBack}
                className={`flex items-center space-x-2 px-4 py-2 rounded-xl transition-all duration-300 font-black text-[10px] uppercase tracking-widest ${isDarkMode ? 'text-white hover:bg-white/10' : 'text-slate-900 hover:bg-slate-50'}`}
              >
                <span>Volver</span>
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
              </button>
            )}
          </div>

          {(isLoading || error) && (
            <div className={`flex items-center space-x-3 px-4 py-2.5 rounded-2xl border backdrop-blur-md ${error ? 'bg-red-500/10 border-red-500/20 text-red-500' : 'bg-blue-500/5 border-blue-500/10 text-blue-500'}`}>
              {isLoading ? (
                <div className="animate-spin rounded-full h-3.5 w-3.5 border-b-2 border-current"></div>
              ) : (
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
              )}
              <span className="text-[10px] font-black uppercase tracking-widest">{error || 'Cargando'}</span>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className={`backdrop-blur-3xl rounded-[2rem] p-7 border shadow-sm group transition-all duration-500 hover:scale-[1.02] ${isDarkMode
          ? 'bg-white/[0.02] border-white/10 shadow-black/20'
          : 'bg-white border-slate-200 shadow-slate-200/40'
          }`}>
          <div className="flex items-center justify-between mb-5">
            <div className={`p-3 rounded-2xl ${isDarkMode ? 'bg-red-500/10 text-red-400' : 'bg-red-50 text-red-600'} border border-current/10 shadow-sm transition-transform group-hover:scale-110`}>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
            </div>
          </div>
          <div>
            <p className={`text-[10px] font-black uppercase tracking-[0.2em] ${classes.textSecondary} opacity-40 mb-1`}>Total Emergencias</p>
            <div className="flex items-baseline space-x-2">
              <p className={`text-4xl font-black ${classes.textPrimary} tracking-tight`}>
                {analyticsData.totalStats.totalEmergencies}
              </p>
              <span className="text-[10px] font-black text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">↗ 12%</span>
            </div>
          </div>
        </div>

        <div className={`backdrop-blur-3xl rounded-[2rem] p-7 border shadow-sm group transition-all duration-500 hover:scale-[1.02] ${isDarkMode
          ? 'bg-white/[0.02] border-white/10 shadow-black/20'
          : 'bg-white border-slate-200 shadow-slate-200/40'
          }`}>
          <div className="flex items-center justify-between mb-5">
            <div className={`p-3 rounded-2xl ${isDarkMode ? 'bg-blue-500/10 text-blue-400' : 'bg-blue-50 text-blue-600'} border border-current/10 shadow-sm transition-transform group-hover:scale-110`}>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            </div>
          </div>
          <div>
            <p className={`text-[10px] font-black uppercase tracking-[0.2em] ${classes.textSecondary} opacity-40 mb-1`}>Tiempo de Respuesta</p>
            <div className="flex items-baseline space-x-2">
              <p className={`text-4xl font-black ${classes.textPrimary} tracking-tight`}>
                {analyticsData.totalStats.avgResponseTime.toFixed(1)}<span className="text-xl opacity-30 ml-1">m</span>
              </p>
              <span className="text-[10px] font-black text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">↘ 5%</span>
            </div>
          </div>
        </div>

        <div className={`backdrop-blur-3xl rounded-[2rem] p-7 border shadow-sm group transition-all duration-500 hover:scale-[1.02] ${isDarkMode
          ? 'bg-white/[0.02] border-white/10 shadow-black/20'
          : 'bg-white border-slate-200 shadow-slate-200/40'
          }`}>
          <div className="flex items-center justify-between mb-5">
            <div className={`p-3 rounded-2xl ${isDarkMode ? 'bg-emerald-500/10 text-emerald-400' : 'bg-emerald-50 text-emerald-600'} border border-current/10 shadow-sm transition-transform group-hover:scale-110`}>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            </div>
          </div>
          <div>
            <p className={`text-[10px] font-black uppercase tracking-[0.2em] ${classes.textSecondary} opacity-40 mb-1`}>Tasa de Resolución</p>
            <div className="flex items-baseline space-x-2">
              <p className={`text-4xl font-black ${classes.textPrimary} tracking-tight`}>
                {analyticsData.totalStats.resolutionRate.toFixed(1)}<span className="text-xl opacity-30 ml-1">%</span>
              </p>
              <span className="text-[10px] font-black text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">↗ 2%</span>
            </div>
          </div>
        </div>

        <div className={`backdrop-blur-3xl rounded-[2rem] p-7 border shadow-sm group transition-all duration-500 hover:scale-[1.02] ${isDarkMode
          ? 'bg-white/[0.02] border-white/10 shadow-black/20'
          : 'bg-white border-slate-200 shadow-slate-200/40'
          }`}>
          <div className="flex items-center justify-between mb-5">
            <div className={`p-3 rounded-2xl ${isDarkMode ? 'bg-amber-500/10 text-amber-400' : 'bg-amber-50 text-amber-600'} border border-current/10 shadow-sm transition-transform group-hover:scale-110`}>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" /></svg>
            </div>
          </div>
          <div>
            <p className={`text-[10px] font-black uppercase tracking-[0.2em] ${classes.textSecondary} opacity-40 mb-1`}>Incidencia Mayor</p>
            <p className={`text-lg font-black ${classes.textPrimary} tracking-tight truncate leading-tight`}>
              {analyticsData.totalStats.mostCommonTrigger}
            </p>
            <p className={`text-[10px] font-bold ${classes.textSecondary} mt-1`}>(60.7% del total)</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className={`backdrop-blur-3xl rounded-3xl p-6 border shadow-xl ${isDarkMode
          ? 'bg-white/[0.01] border-white/5 shadow-black/30'
          : 'bg-white/30 border-white/40 shadow-slate-200/40'
          }`}>
          <h3 className={`text-[10px] font-black uppercase tracking-[0.2em] ${classes.textSecondary} mb-8 px-1 opacity-50`}>
            Tendencia de Reportes
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={analyticsData.timeRangeData}>
              <defs>
                <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={chartColors.primary} stopOpacity={0.3} />
                  <stop offset="95%" stopColor={chartColors.primary} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} />
              <XAxis dataKey="date" stroke={chartColors.text} />
              <YAxis stroke={chartColors.text} />
              <Tooltip
                cursor={{ stroke: isDarkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)', strokeWidth: 1 }}
                contentStyle={{
                  backgroundColor: isDarkMode ? 'rgba(15, 23, 42, 0.55)' : 'rgba(255, 255, 255, 0.75)',
                  backdropFilter: 'blur(20px)',
                  border: `1px solid ${isDarkMode ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.08)'}`,
                  borderRadius: '16px',
                  color: chartColors.text,
                  boxShadow: isDarkMode ? '0 8px 32px rgba(0,0,0,0.4)' : '0 8px 32px rgba(0,0,0,0.1)',
                }}
                itemStyle={{ color: chartColors.text, fontSize: '13px' }}
                labelStyle={{ color: chartColors.text, fontWeight: 700 }}
              />
              <Area
                type="monotone"
                dataKey="total"
                stroke={chartColors.primary}
                fillOpacity={1}
                fill="url(#colorTotal)"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className={`backdrop-blur-3xl rounded-3xl p-6 border shadow-xl ${isDarkMode
          ? 'bg-white/[0.01] border-white/5 shadow-black/30'
          : 'bg-white/30 border-white/40 shadow-slate-200/40'
          }`}>
          <h3 className={`text-[10px] font-black uppercase tracking-[0.2em] ${classes.textSecondary} mb-8 px-1 opacity-50`}>
            Estados Operativos
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={analyticsData.timeRangeData.slice(-7)}>
              <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} strokeOpacity={0.4} />
              <XAxis dataKey="date" stroke={chartColors.text} />
              <YAxis stroke={chartColors.text} />
              <Tooltip
                cursor={{ fill: 'rgba(255,255,255,0.03)', stroke: 'rgba(255,255,255,0.08)', strokeWidth: 1 }}
                contentStyle={{
                  backgroundColor: isDarkMode ? 'rgba(15, 23, 42, 0.55)' : 'rgba(255, 255, 255, 0.75)',
                  backdropFilter: 'blur(20px)',
                  border: `1px solid ${isDarkMode ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.08)'}`,
                  borderRadius: '16px',
                  color: chartColors.text,
                  boxShadow: isDarkMode ? '0 8px 32px rgba(0,0,0,0.4)' : '0 8px 32px rgba(0,0,0,0.1)',
                }}
                itemStyle={{ color: chartColors.text, fontSize: '13px' }}
                labelStyle={{ color: chartColors.text, fontWeight: 700, marginBottom: '6px' }}
              />
              <Legend wrapperStyle={{ paddingTop: '16px', color: chartColors.text, fontSize: '12px' }} />
              <Bar dataKey="resolved" stackId="a" fill={chartColors.secondary} name="Resueltas" radius={[0, 0, 0, 0]} />
              <Bar dataKey="attending" stackId="a" fill={chartColors.tertiary} name="En Atención" radius={[0, 0, 0, 0]} />
              <Bar dataKey="active" stackId="a" fill={chartColors.quaternary} name="Activas" radius={[0, 0, 0, 0]} />
              <Bar dataKey="cancelled" stackId="a" fill="#6b7280" name="Canceladas" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className={`backdrop-blur-3xl rounded-3xl p-6 border shadow-xl ${isDarkMode
          ? 'bg-white/[0.01] border-white/5 shadow-black/30'
          : 'bg-white/30 border-white/40 shadow-slate-200/40'
          }`}>
          <h3 className={`text-[10px] font-black uppercase tracking-[0.2em] ${classes.textSecondary} mb-8 px-1 opacity-50`}>
            Rendimiento de Respuesta
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={analyticsData.responseTimeData}>
              <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} />
              <XAxis dataKey="day" stroke={chartColors.text} />
              <YAxis stroke={chartColors.text} />
              <Tooltip
                cursor={{ stroke: isDarkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)', strokeWidth: 1 }}
                contentStyle={{
                  backgroundColor: isDarkMode ? 'rgba(15, 23, 42, 0.55)' : 'rgba(255, 255, 255, 0.75)',
                  backdropFilter: 'blur(20px)',
                  border: `1px solid ${isDarkMode ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.08)'}`,
                  borderRadius: '16px',
                  color: chartColors.text,
                  boxShadow: isDarkMode ? '0 8px 32px rgba(0,0,0,0.4)' : '0 8px 32px rgba(0,0,0,0.1)',
                }}
                itemStyle={{ color: chartColors.text, fontSize: '13px' }}
                labelStyle={{ color: chartColors.text, fontWeight: 700 }}
                formatter={(value: any) => [`${value.toFixed(1)} min`, 'Tiempo Promedio']}
              />
              <Line
                type="monotone"
                dataKey="avgResponseTime"
                stroke={chartColors.tertiary}
                strokeWidth={3}
                dot={{ fill: chartColors.tertiary, strokeWidth: 2, r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className={`backdrop-blur-3xl rounded-3xl p-6 border shadow-xl ${isDarkMode
          ? 'bg-white/[0.01] border-white/5 shadow-black/30'
          : 'bg-white/30 border-white/40 shadow-slate-200/40'
          }`}>
          <h3 className={`text-[10px] font-black uppercase tracking-[0.2em] ${classes.textSecondary} mb-8 px-1 opacity-50`}>
            Distribución por Tipología
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={analyticsData.triggerTypeData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ type, percentage }) => `${type}: ${percentage}%`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="count"
              >
                {analyticsData.triggerTypeData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: isDarkMode ? 'rgba(15, 23, 42, 0.4)' : 'rgba(255, 255, 255, 0.6)',
                  backdropFilter: 'blur(16px)',
                  border: `1px solid ${isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'}`,
                  borderRadius: '16px',
                  color: chartColors.text
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className={`backdrop-blur-3xl rounded-[2rem] p-8 border shadow-sm ${isDarkMode
        ? 'bg-white/[0.02] border-white/10 shadow-black/20'
        : 'bg-white border-slate-200 shadow-slate-200/40'
        }`}>
        <div className="flex items-center space-x-3 mb-8 px-1">
          <div className={`w-1 h-4 rounded-full ${isDarkMode ? 'bg-blue-500' : 'bg-blue-600'}`}></div>
          <h3 className={`text-[10px] font-black uppercase tracking-[0.2em] ${classes.textSecondary} opacity-50`}>
            Geolocalización de Incidentes
          </h3>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className={`border-b border-white/5`}>
                <th className={`text-left py-4 px-4 text-[10px] font-black uppercase tracking-widest ${classes.textSecondary} opacity-40`}>Zona / Sector</th>
                <th className={`text-left py-4 px-4 text-[10px] font-black uppercase tracking-widest ${classes.textSecondary} opacity-40`}>Siniestros</th>
                <th className={`text-left py-4 px-4 text-[10px] font-black uppercase tracking-widest ${classes.textSecondary} opacity-40`}>Alcance</th>
                <th className={`text-left py-4 px-4 text-[10px] font-black uppercase tracking-widest ${classes.textSecondary} opacity-40`}>Tendencia Semanal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {analyticsData.locationData.map((location, index) => (
                <tr key={index} className={`group transition-colors ${isDarkMode ? 'hover:bg-white/[0.02]' : 'hover:bg-slate-50/50'}`}>
                  <td className={`py-5 px-4`}>
                    <div className={`text-sm font-bold ${classes.textPrimary} group-hover:translate-x-1 transition-transform`}>
                      {location.location}
                    </div>
                  </td>
                  <td className={`py-5 px-4`}>
                    <span className={`text-xs font-black ${isDarkMode ? 'text-blue-400' : 'text-blue-600'}`}>{location.count}</span>
                  </td>
                  <td className={`py-5 px-4`}>
                    <div className="flex items-center space-x-3">
                      <div className={`w-32 ${isDarkMode ? 'bg-white/5' : 'bg-slate-100'} rounded-full h-1.5 overflow-hidden border border-white/5`}>
                        <div
                          className="bg-blue-500 h-full rounded-full shadow-[0_0_8px_rgba(59,130,246,0.3)] transition-all duration-1000 ease-out"
                          style={{ width: `${location.percentage}%` }}
                        ></div>
                      </div>
                      <span className={`text-[10px] font-black ${classes.textSecondary} opacity-40`}>{location.percentage}%</span>
                    </div>
                  </td>
                  <td className={`py-5 px-4`}>
                    <div className="flex items-center space-x-2">
                      <span className="flex items-center justify-center w-6 h-6 rounded-lg bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>
                      </span>
                      <span className="text-[10px] font-black text-emerald-500 uppercase tracking-tight">Estable</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AnalyticsDashboard;
