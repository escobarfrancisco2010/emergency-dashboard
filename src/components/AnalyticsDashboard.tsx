import React, { useState, useEffect } from 'react';
import {
  LineChart, Line, AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import { format, subDays, eachDayOfInterval } from 'date-fns';
import { es } from 'date-fns/locale';
import { useTheme } from '../contexts/ThemeContext';
import { getThemeClasses } from '../utils/themeUtils';
import { Emergency } from '../services/WebSocketService';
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

// Las interfaces ahora se importan desde AnalyticsService

const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({ emergencies = [], onBack }) => {
  const { isDarkMode } = useTheme();
  const classes = getThemeClasses(isDarkMode);
  
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | '90d'>('30d');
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

  // Cargar datos de analíticas
  useEffect(() => {
    loadAnalyticsData();
  }, [timeRange]);

  const loadAnalyticsData = async () => {
    setIsLoading(true);
    setError(null);

    try {
      console.log(`📊 Cargando analíticas para rango: ${timeRange}`);
      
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
  };

  const generateSampleData = () => {
    const days = timeRange === '7d' ? 7 : timeRange === '30d' ? 30 : 90;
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

  // Función eliminada - ahora se usa analyticsService.processEmergenciesLocally()

  const chartColors = {
    primary: isDarkMode ? '#60a5fa' : '#3b82f6',
    secondary: isDarkMode ? '#34d399' : '#10b981',
    tertiary: isDarkMode ? '#fbbf24' : '#f59e0b',
    quaternary: isDarkMode ? '#f87171' : '#ef4444',
    text: isDarkMode ? '#f3f4f6' : '#1f2937',
    grid: isDarkMode ? '#374151' : '#e5e7eb'
  };

  return (
    <div className={`space-y-8 p-8 ${classes.bgPrimary} rounded-2xl`}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className={`text-3xl font-bold ${classes.textPrimary} mb-2`}>
            📊 Dashboard de Analíticas
          </h1>
          <p className={`${classes.textSecondary}`}>
            Análisis detallado del sistema de emergencias
          </p>
        </div>
        
        <div className="flex items-center space-x-4">
          {/* Selector de rango de tiempo */}
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value as '7d' | '30d' | '90d')}
            disabled={isLoading}
            className={`px-4 py-2 rounded-xl ${classes.bgSecondary} ${classes.textPrimary} border ${classes.borderPrimary} focus:outline-none focus:ring-2 focus:ring-blue-500 ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            <option value="7d">Últimos 7 días</option>
            <option value="30d">Últimos 30 días</option>
            <option value="90d">Últimos 90 días</option>
          </select>

          {/* Indicador de carga */}
          {isLoading && (
            <div className="flex items-center space-x-2">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-500"></div>
              <span className={`text-sm ${classes.textSecondary}`}>Cargando...</span>
            </div>
          )}

          {/* Indicador de fuente de datos */}
          <div className="flex items-center space-x-2">
            {dataSource === 'real' && (
              <span className="px-3 py-1 text-xs rounded-full bg-green-100 text-green-800 dark:bg-green-800 dark:text-green-100">
                📊 Datos Reales ({analyticsData.totalStats.totalEmergencies} emergencias)
              </span>
            )}
            {dataSource === 'local' && (
              <span className="px-3 py-1 text-xs rounded-full bg-blue-100 text-blue-800 dark:bg-blue-800 dark:text-blue-100">
                💻 Datos Locales
              </span>
            )}
            {dataSource === 'example' && (
              <span className="px-3 py-1 text-xs rounded-full bg-yellow-100 text-yellow-800 dark:bg-yellow-800 dark:text-yellow-100">
                📋 Datos de Ejemplo
              </span>
            )}
          </div>

          {/* Indicador de error */}
          {error && (
            <div className="flex items-center space-x-2 text-red-500">
              <span className="text-sm">⚠️ {error}</span>
              <button
                onClick={loadAnalyticsData}
                className="text-xs underline hover:no-underline"
              >
                Reintentar
              </button>
            </div>
          )}

          {onBack && (
            <button
              onClick={onBack}
              className={`px-6 py-3 rounded-xl ${classes.bgSecondary} ${classes.textPrimary} hover:${classes.bgTertiary} transition-all duration-200 flex items-center space-x-2`}
            >
              <span>←</span>
              <span>Volver</span>
            </button>
          )}
        </div>
      </div>

      {/* Estadísticas principales */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className={`${classes.bgSecondary} rounded-2xl p-6 border ${classes.borderPrimary}`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm ${classes.textSecondary} mb-1`}>Total Emergencias</p>
              <p className={`text-3xl font-bold ${classes.textPrimary}`}>
                {analyticsData.totalStats.totalEmergencies}
              </p>
            </div>
            <div className="text-4xl">🚨</div>
          </div>
          <div className="mt-4 flex items-center">
            <div className="text-green-400 text-sm">↗ +12% vs mes anterior</div>
          </div>
        </div>

        <div className={`${classes.bgSecondary} rounded-2xl p-6 border ${classes.borderPrimary}`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm ${classes.textSecondary} mb-1`}>Tiempo Respuesta Promedio</p>
              <p className={`text-3xl font-bold ${classes.textPrimary}`}>
                {analyticsData.totalStats.avgResponseTime.toFixed(1)}m
              </p>
            </div>
            <div className="text-4xl">⏱️</div>
          </div>
          <div className="mt-4 flex items-center">
            <div className="text-green-400 text-sm">↘ -5% vs mes anterior</div>
          </div>
        </div>

        <div className={`${classes.bgSecondary} rounded-2xl p-6 border ${classes.borderPrimary}`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm ${classes.textSecondary} mb-1`}>Tasa de Resolución</p>
              <p className={`text-3xl font-bold ${classes.textPrimary}`}>
                {analyticsData.totalStats.resolutionRate.toFixed(1)}%
              </p>
            </div>
            <div className="text-4xl">✅</div>
          </div>
          <div className="mt-4 flex items-center">
            <div className="text-green-400 text-sm">↗ +2% vs mes anterior</div>
          </div>
        </div>

        <div className={`${classes.bgSecondary} rounded-2xl p-6 border ${classes.borderPrimary}`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm ${classes.textSecondary} mb-1`}>Tipo Más Común</p>
              <p className={`text-lg font-bold ${classes.textPrimary}`}>
                {analyticsData.totalStats.mostCommonTrigger}
              </p>
            </div>
            <div className="text-4xl">📋</div>
          </div>
          <div className="mt-4 flex items-center">
            <div className={`text-sm ${classes.textSecondary}`}>60.7% del total</div>
          </div>
        </div>
      </div>

      {/* Gráficos principales */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Tendencia de emergencias */}
        <div className={`${classes.bgSecondary} rounded-2xl p-6 border ${classes.borderPrimary}`}>
          <h3 className={`text-xl font-semibold ${classes.textPrimary} mb-6`}>
            📈 Tendencia de Emergencias
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={analyticsData.timeRangeData}>
              <defs>
                <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={chartColors.primary} stopOpacity={0.3}/>
                  <stop offset="95%" stopColor={chartColors.primary} stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} />
              <XAxis dataKey="date" stroke={chartColors.text} />
              <YAxis stroke={chartColors.text} />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: isDarkMode ? '#1f2937' : '#ffffff',
                  border: `1px solid ${chartColors.grid}`,
                  borderRadius: '8px',
                  color: chartColors.text
                }}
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

        {/* Estados de emergencias */}
        <div className={`${classes.bgSecondary} rounded-2xl p-6 border ${classes.borderPrimary}`}>
          <h3 className={`text-xl font-semibold ${classes.textPrimary} mb-6`}>
            📊 Estados de Emergencias
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={analyticsData.timeRangeData.slice(-7)}>
              <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} />
              <XAxis dataKey="date" stroke={chartColors.text} />
              <YAxis stroke={chartColors.text} />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: isDarkMode ? '#1f2937' : '#ffffff',
                  border: `1px solid ${chartColors.grid}`,
                  borderRadius: '8px',
                  color: chartColors.text
                }}
              />
              <Legend />
              <Bar dataKey="resolved" stackId="a" fill={chartColors.secondary} name="Resueltas" />
              <Bar dataKey="attending" stackId="a" fill={chartColors.tertiary} name="En Atención" />
              <Bar dataKey="active" stackId="a" fill={chartColors.quaternary} name="Activas" />
              <Bar dataKey="cancelled" stackId="a" fill="#6b7280" name="Canceladas" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Gráficos adicionales */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Tiempo de respuesta */}
        <div className={`${classes.bgSecondary} rounded-2xl p-6 border ${classes.borderPrimary}`}>
          <h3 className={`text-xl font-semibold ${classes.textPrimary} mb-6`}>
            ⏱️ Tiempo de Respuesta Promedio
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={analyticsData.responseTimeData}>
              <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} />
              <XAxis dataKey="day" stroke={chartColors.text} />
              <YAxis stroke={chartColors.text} />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: isDarkMode ? '#1f2937' : '#ffffff',
                  border: `1px solid ${chartColors.grid}`,
                  borderRadius: '8px',
                  color: chartColors.text
                }}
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

        {/* Tipos de emergencia */}
        <div className={`${classes.bgSecondary} rounded-2xl p-6 border ${classes.borderPrimary}`}>
          <h3 className={`text-xl font-semibold ${classes.textPrimary} mb-6`}>
            🏷️ Tipos de Emergencia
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
                  backgroundColor: isDarkMode ? '#1f2937' : '#ffffff',
                  border: `1px solid ${chartColors.grid}`,
                  borderRadius: '8px',
                  color: chartColors.text
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Tabla de ubicaciones más frecuentes */}
      <div className={`${classes.bgSecondary} rounded-2xl p-6 border ${classes.borderPrimary}`}>
        <h3 className={`text-xl font-semibold ${classes.textPrimary} mb-6`}>
          📍 Ubicaciones Más Frecuentes
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className={`border-b ${classes.borderPrimary}`}>
                <th className={`text-left py-3 px-4 ${classes.textPrimary} font-semibold`}>Ubicación</th>
                <th className={`text-left py-3 px-4 ${classes.textPrimary} font-semibold`}>Emergencias</th>
                <th className={`text-left py-3 px-4 ${classes.textPrimary} font-semibold`}>Porcentaje</th>
                <th className={`text-left py-3 px-4 ${classes.textPrimary} font-semibold`}>Tendencia</th>
              </tr>
            </thead>
            <tbody>
              {analyticsData.locationData.map((location, index) => (
                <tr key={index} className={`border-b ${classes.borderPrimary} hover:${classes.bgTertiary} transition-colors`}>
                  <td className={`py-3 px-4 ${classes.textPrimary} font-medium`}>{location.location}</td>
                  <td className={`py-3 px-4 ${classes.textSecondary}`}>{location.count}</td>
                  <td className={`py-3 px-4 ${classes.textSecondary}`}>{location.percentage}%</td>
                  <td className={`py-3 px-4`}>
                    <div className="flex items-center">
                      <div className={`w-full bg-gray-200 rounded-full h-2 dark:bg-gray-700 mr-2`}>
                        <div 
                          className="bg-blue-600 h-2 rounded-full" 
                          style={{ width: `${location.percentage}%` }}
                        ></div>
                      </div>
                      <span className="text-green-400 text-sm">↗</span>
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
