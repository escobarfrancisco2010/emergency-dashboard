import { Emergency } from '../types';
import { parseDate } from '../utils/dateUtils';
import { notificationService } from './NotificationService';
import { isAuthError, handleGlobalLogout, getAuthHeaders } from '../utils/apiUtils';

export interface AnalyticsData {
  timeRangeData: TimeRangeData[];
  responseTimeData: ResponseTimeData[];
  locationData: LocationHeatmapData[];
  triggerTypeData: TriggerTypeData[];
  totalStats: GeneralStats;
}

export interface TimeRangeData {
  date: string;
  total: number;
  active: number;
  resolved: number;
  cancelled: number;
  attending: number;
}

export interface ResponseTimeData {
  day: string;
  avgResponseTime: number;
  emergencies: number;
  date?: string;
}

export interface LocationHeatmapData {
  location: string;
  count: number;
  percentage: number;
}

export interface TriggerTypeData {
  type: string;
  count: number;
  percentage: number;
  color: string;
}

export interface GeneralStats {
  totalEmergencies: number;
  avgResponseTime: number;
  resolutionRate: number;
  mostCommonTrigger: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  range?: string;
  days?: number;
  timestamp?: string;
  error?: string;
  details?: string;
}

class AnalyticsService {
  private baseUrl: string;
  private cache: Map<string, { data: any; timestamp: number; ttl: number }>;
  private readonly CACHE_TTL = 5 * 60 * 1000; // 5 minutos

  constructor() {
    this.baseUrl = '/api'; // Use relative path to leverage proxy in dev or real path in prod
    this.cache = new Map();
  }

  // Método privado para obtener headers con token
  private getHeaders(): HeadersInit {
    return getAuthHeaders();
  }

  // Método privado para manejar cache
  private getCacheKey(endpoint: string, params: any = {}): string {
    const paramString = Object.keys(params)
      .sort()
      .map(key => `${key}=${params[key]}`)
      .join('&');
    return `${endpoint}?${paramString}`;
  }

  private getFromCache<T>(key: string): T | null {
    const cached = this.cache.get(key);
    if (cached && Date.now() - cached.timestamp < cached.ttl) {
      console.log('📦 Datos obtenidos desde cache:', key);
      return cached.data;
    }
    return null;
  }

  private setCache<T>(key: string, data: T, ttl: number = this.CACHE_TTL): void {
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl
    });
  }

  // Método privado para hacer peticiones HTTP
  private async fetchData<T>(endpoint: string, params: any = {}): Promise<ApiResponse<T>> {
    const cacheKey = this.getCacheKey(endpoint, params);
    const cached = this.getFromCache<ApiResponse<T>>(cacheKey);

    if (cached) {
      return cached;
    }

    try {
      const queryParams = new URLSearchParams(params).toString();
      const url = `${this.baseUrl}${endpoint}${queryParams ? `?${queryParams}` : ''}`;

      console.log('🌐 Fetching analytics data:', url);

      const response = await fetch(url, {
        headers: this.getHeaders()
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data: ApiResponse<T> = await response.json();

      if (isAuthError(response, data)) {
        handleGlobalLogout();
        throw new Error('Sesión expirada');
      }

      if (!data.success) {
        throw new Error(data.error || 'Error desconocido del servidor');
      }

      // Cachear respuesta exitosa
      this.setCache(cacheKey, data);

      console.log('✅ Analytics data received:', endpoint, data.data ? Object.keys(data.data).length : 'no data');
      return data;

    } catch (error: any) {
      console.error('❌ Error fetching analytics data:', error);
      notificationService.showError(`Error de analíticas: ${error.message || 'Error desconocido'}`);
      throw error;
    }
  }

  // Obtener tendencias de emergencias
  async getTrends(range: '7d' | '30d' | '90d' | '6m' | '1y' = '30d'): Promise<TimeRangeData[]> {
    try {
      const response = await this.fetchData<TimeRangeData[]>('/analytics/trends', { range });
      return response.data || [];
    } catch (error) {
      console.error('❌ Error obteniendo tendencias:', error);
      return [];
    }
  }

  // Obtener tiempos de respuesta
  async getResponseTimes(range: '7d' | '30d' | '90d' | '6m' | '1y' = '7d'): Promise<ResponseTimeData[]> {
    try {
      const response = await this.fetchData<ResponseTimeData[]>('/analytics/response-times', { range });
      return response.data || [];
    } catch (error) {
      console.error('❌ Error obteniendo tiempos de respuesta:', error);
      return [];
    }
  }

  // Obtener estadísticas de ubicaciones
  async getLocationStats(range: '7d' | '30d' | '90d' | '6m' | '1y' = '30d'): Promise<LocationHeatmapData[]> {
    try {
      const response = await this.fetchData<LocationHeatmapData[]>('/analytics/locations', { range });
      return response.data || [];
    } catch (error) {
      console.error('❌ Error obteniendo estadísticas de ubicaciones:', error);
      return [];
    }
  }

  // Obtener tipos de emergencia
  async getTriggerTypes(range: '7d' | '30d' | '90d' | '6m' | '1y' = '30d'): Promise<TriggerTypeData[]> {
    try {
      const response = await this.fetchData<TriggerTypeData[]>('/analytics/trigger-types', { range });
      return response.data || [];
    } catch (error) {
      console.error('❌ Error obteniendo tipos de emergencia:', error);
      return [];
    }
  }

  // Obtener estadísticas generales
  async getGeneralStats(range: '7d' | '30d' | '90d' | '6m' | '1y' = '30d'): Promise<GeneralStats> {
    try {
      const response = await this.fetchData<GeneralStats>('/analytics/stats', { range });
      return response.data || {
        totalEmergencies: 0,
        avgResponseTime: 0,
        resolutionRate: 0,
        mostCommonTrigger: 'N/A'
      };
    } catch (error) {
      console.error('❌ Error obteniendo estadísticas generales:', error);
      return {
        totalEmergencies: 0,
        avgResponseTime: 0,
        resolutionRate: 0,
        mostCommonTrigger: 'N/A'
      };
    }
  }

  // Obtener dashboard completo de analíticas (método optimizado)
  async getDashboardAnalytics(range: '7d' | '30d' | '90d' | '6m' | '1y' = '30d'): Promise<AnalyticsData> {
    try {
      const response = await this.fetchData<AnalyticsData>('/analytics/dashboard', { range });

      if (response.data) {
        console.log('📊 Dashboard analytics loaded successfully');
        return response.data;
      }

      // Fallback: obtener datos por separado si el endpoint consolidado falla
      console.log('⚠️ Endpoint consolidado falló, obteniendo datos por separado...');
      return await this.getDashboardAnalyticsParallel(range);

    } catch (error) {
      console.error('❌ Error obteniendo dashboard de analíticas:', error);

      // Fallback: obtener datos por separado
      console.log('🔄 Intentando obtener datos por separado...');
      return await this.getDashboardAnalyticsParallel(range);
    }
  }

  // Método de respaldo que obtiene datos en paralelo
  private async getDashboardAnalyticsParallel(range: '7d' | '30d' | '90d' | '6m' | '1y' = '30d'): Promise<AnalyticsData> {
    try {
      console.log('🔄 Obteniendo datos de analíticas en paralelo...');

      const [trends, responseTimes, locations, triggerTypes, stats] = await Promise.allSettled([
        this.getTrends(range),
        this.getResponseTimes(Math.min(parseInt(range.replace('d', '')), 7) + 'd' as '7d'), // Máximo 7 días
        this.getLocationStats(range),
        this.getTriggerTypes(range),
        this.getGeneralStats(range)
      ]);

      return {
        timeRangeData: trends.status === 'fulfilled' ? trends.value : [],
        responseTimeData: responseTimes.status === 'fulfilled' ? responseTimes.value : [],
        locationData: locations.status === 'fulfilled' ? locations.value : [],
        triggerTypeData: triggerTypes.status === 'fulfilled' ? triggerTypes.value : [],
        totalStats: stats.status === 'fulfilled' ? stats.value : {
          totalEmergencies: 0,
          avgResponseTime: 0,
          resolutionRate: 0,
          mostCommonTrigger: 'N/A'
        }
      };
    } catch (error) {
      console.error('❌ Error obteniendo datos en paralelo:', error);

      // Último fallback: datos vacíos
      return {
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
      };
    }
  }

  // Método de utilidad para procesar emergencias localmente (fallback)
  processEmergenciesLocally(emergencies: Emergency[], range: '7d' | '30d' | '90d' | '6m' | '1y' = '30d'): AnalyticsData {
    console.log('🔄 Procesando emergencias localmente como fallback...');

    let days = 30;
    if (range === '7d') days = 7;
    else if (range === '30d') days = 30;
    else if (range === '90d') days = 90;
    else if (range === '6m') days = 180;
    else if (range === '1y') days = 365;
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    const filteredEmergencies = emergencies.filter(e => {
      const emergencyDate = parseDate(e.timestamp);
      return emergencyDate >= cutoffDate;
    });

    // Procesar datos básicos
    const totalStats: GeneralStats = {
      totalEmergencies: filteredEmergencies.length,
      avgResponseTime: 0, // Difícil de calcular sin resolvedAt
      resolutionRate: filteredEmergencies.length > 0
        ? (filteredEmergencies.filter(e => e.status === 'resolved').length / filteredEmergencies.length) * 100
        : 0,
      mostCommonTrigger: 'Botón de Pánico' // Simplificado
    };

    // Generar datos básicos para los gráficos
    return {
      timeRangeData: [],
      responseTimeData: [],
      locationData: [],
      triggerTypeData: [],
      totalStats
    };
  }

  // Limpiar cache
  clearCache(): void {
    this.cache.clear();
    console.log('🧹 Cache de analíticas limpiado');
  }

  // Obtener información del cache
  getCacheInfo(): { size: number; keys: string[] } {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys())
    };
  }
}

// Singleton instance
export const analyticsService = new AnalyticsService();
export default AnalyticsService;
