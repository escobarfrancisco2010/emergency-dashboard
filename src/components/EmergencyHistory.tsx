import React, { useState, useEffect } from 'react';
import { Emergency } from '../services/WebSocketService';
import { useTheme } from '../contexts/ThemeContext';
import { getThemeColors, getThemeClasses } from '../utils/themeUtils';
import EmergencyDetailsModal from './EmergencyDetailsModal';

interface EmergencyHistoryProps {
  className?: string;
  initialStatus?: string;
}

interface FilterOptions {
  startDate: string;
  endDate: string;
  status: string;
  searchTerm: string;
  sortBy: 'date' | 'status' | 'id';
  sortOrder: 'asc' | 'desc';
}

const EmergencyHistory: React.FC<EmergencyHistoryProps> = ({ className = '', initialStatus }) => {
  const { isDarkMode } = useTheme();
  const classes = getThemeClasses(isDarkMode);

  const [allEmergencies, setAllEmergencies] = useState<Emergency[]>([]);
  const [filteredEmergencies, setFilteredEmergencies] = useState<Emergency[]>([]);
  const [selectedEmergency, setSelectedEmergency] = useState<Emergency | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [filters, setFilters] = useState<FilterOptions>({
    startDate: '',
    endDate: '',
    status: initialStatus || 'all',
    searchTerm: '',
    sortBy: 'date',
    sortOrder: 'desc'
  });

  // Cargar todas las emergencias desde la API
  useEffect(() => {
    console.log('🚀 Componente EmergencyHistory montado');
    loadAllEmergencies();
  }, []);

  // Actualizar filtros cuando cambie initialStatus
  useEffect(() => {
    console.log('🔄 initialStatus cambiado:', initialStatus);
    if (initialStatus) {
      setFilters(prev => ({
        ...prev,
        status: initialStatus
      }));
    }
  }, [initialStatus]);

  // Aplicar filtros cuando cambien
  useEffect(() => {
    console.log('🔄 Aplicando filtros...');
    applyFilters();
  }, [allEmergencies, filters]);

  const loadAllEmergencies = async () => {
    setIsLoading(true);
    try {
      console.log('🔄 Cargando emergencias desde API...');
      
      // Usar URL absoluta para asegurar que funcione
      const response = await fetch('http://localhost:3000/api/emergencies');
      console.log('📡 Respuesta de API:', response.status, response.statusText);
      
      if (response.ok) {
        const data = await response.json();
        console.log('📊 Datos recibidos:', data);
        console.log('📋 Emergencias cargadas:', data.emergencies?.length || 0);
        setAllEmergencies(data.emergencies || []);
      } else {
        console.error('❌ Error en respuesta de API:', response.status, response.statusText);
        // Intentar con URL relativa como fallback
        const fallbackResponse = await fetch('/api/emergencies');
        if (fallbackResponse.ok) {
          const fallbackData = await fallbackResponse.json();
          console.log('✅ Fallback exitoso:', fallbackData);
          setAllEmergencies(fallbackData.emergencies || []);
        }
      }
    } catch (error) {
      console.error('❌ Error cargando emergencias:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const applyFilters = () => {
    console.log('🔍 Aplicando filtros...');
    console.log('📊 Total emergencias:', allEmergencies.length);
    console.log('⚙️ Filtros actuales:', filters);
    
    let filtered = [...allEmergencies];

    // Filtro por término de búsqueda
    if (filters.searchTerm) {
      const searchLower = filters.searchTerm.toLowerCase();
      filtered = filtered.filter(emergency => {
        const userProfile = emergency.userProfile;
        return emergency.id.toLowerCase().includes(searchLower) ||
               emergency.triggerType.toLowerCase().includes(searchLower) ||
               emergency.status.toLowerCase().includes(searchLower) ||
               // Campos antiguos (compatibilidad)
               (userProfile?.name?.toLowerCase().includes(searchLower)) ||
               (userProfile?.phone?.includes(searchLower)) ||
               // Campos nuevos del perfil
               (userProfile?.firstName?.toLowerCase().includes(searchLower)) ||
               (userProfile?.lastName?.toLowerCase().includes(searchLower)) ||
               (userProfile?.fullName?.toLowerCase().includes(searchLower)) ||
               (userProfile?.documentNumber?.includes(searchLower)) ||
               (userProfile?.phoneNumber?.includes(searchLower)) ||
               (userProfile?.emergencyContactName?.toLowerCase().includes(searchLower)) ||
               (userProfile?.emergencyContactPhone?.includes(searchLower));
      });
      console.log('🔍 Después de búsqueda:', filtered.length);
    }

    // Filtro por estado
    if (filters.status !== 'all') {
      filtered = filtered.filter(emergency => emergency.status === filters.status);
      console.log('🏷️ Después de filtro de estado:', filtered.length);
    }

    // Filtro por fecha
    if (filters.startDate) {
      const startDate = new Date(filters.startDate);
      filtered = filtered.filter(emergency => 
        new Date(emergency.activatedAt) >= startDate
      );
      console.log('📅 Después de filtro de fecha inicio:', filtered.length);
    }

    if (filters.endDate) {
      const endDate = new Date(filters.endDate);
      endDate.setHours(23, 59, 59, 999); // Incluir todo el día
      filtered = filtered.filter(emergency => 
        new Date(emergency.activatedAt) <= endDate
      );
      console.log('📅 Después de filtro de fecha fin:', filtered.length);
    }

    // Ordenamiento
    filtered.sort((a, b) => {
      let comparison = 0;
      
      switch (filters.sortBy) {
        case 'date':
          comparison = new Date(a.activatedAt).getTime() - new Date(b.activatedAt).getTime();
          break;
        case 'status':
          comparison = a.status.localeCompare(b.status);
          break;
        case 'id':
          comparison = a.id.localeCompare(b.id);
          break;
      }

      return filters.sortOrder === 'asc' ? comparison : -comparison;
    });

    console.log('✅ Emergencias filtradas finales:', filtered.length);
    setFilteredEmergencies(filtered);
  };

  const handleFilterChange = (key: keyof FilterOptions, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const handleSortChange = (sortBy: 'date' | 'status' | 'id') => {
    setFilters(prev => ({
      ...prev,
      sortBy,
      sortOrder: prev.sortBy === sortBy && prev.sortOrder === 'asc' ? 'desc' : 'asc'
    }));
  };

  const clearFilters = () => {
    setFilters({
      startDate: '',
      endDate: '',
      status: 'all',
      searchTerm: '',
      sortBy: 'date',
      sortOrder: 'desc'
    });
  };

  const handleViewDetails = (emergency: Emergency) => {
    setSelectedEmergency(emergency);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedEmergency(null);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'text-red-400 bg-red-500/10 border-red-500/20';
      case 'resolved': return 'text-green-400 bg-green-500/10 border-green-500/20';
      case 'cancelled': return 'text-slate-400 bg-slate-500/10 border-slate-500/20';
      case 'attending': return 'text-orange-400 bg-orange-500/10 border-orange-500/20';
      default: return 'text-slate-300 bg-slate-500/10 border-slate-500/20';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active': return '🚨';
      case 'resolved': return '✅';
      case 'cancelled': return '❌';
      case 'attending': return '👨‍⚕️';
      default: return '⏳';
    }
  };

  const formatDate = (timestamp: string) => {
    return new Date(timestamp).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getSortIcon = (field: string) => {
    if (filters.sortBy !== field) return '↕️';
    return filters.sortOrder === 'asc' ? '↑' : '↓';
  };

  return (
    <div className={`space-y-6 w-full ${className}`}>
      {/* Encabezado */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white mb-2">Historial de Emergencias</h2>
          <p className="text-slate-400">Consulta y gestión de todas las alertas</p>
        </div>
        <button
          onClick={loadAllEmergencies}
          disabled={isLoading}
          className="bg-blue-500/20 hover:bg-blue-500/30 px-4 py-2 rounded-lg border border-blue-500/30 text-blue-400 font-medium transition-all duration-200 disabled:opacity-50"
        >
          {isLoading ? '🔄 Cargando...' : '🔄 Actualizar'}
        </button>
      </div>

      {/* Filtros */}
      <div className={`${classes.bgPrimary} rounded-2xl p-8 border ${classes.borderPrimary} space-y-6 w-full`}>
        <h3 className="text-xl font-semibold text-white mb-6">Filtros y Búsqueda</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
          {/* Búsqueda */}
          <div>
            <label className={`block text-sm font-medium ${classes.textSecondary} mb-2`}>
              Buscar
            </label>
            <input
              type="text"
              value={filters.searchTerm}
              onChange={(e) => handleFilterChange('searchTerm', e.target.value)}
              placeholder="ID, tipo, usuario, teléfono..."
              className={`w-full p-3 rounded-lg border ${classes.borderPrimary} ${classes.bgSecondary} ${classes.textPrimary} focus:outline-none focus:ring-2 focus:ring-blue-500`}
            />
          </div>

          {/* Estado */}
          <div>
            <label className={`block text-sm font-medium ${classes.textSecondary} mb-2`}>
              Estado
            </label>
            <select
              value={filters.status}
              onChange={(e) => handleFilterChange('status', e.target.value)}
              className={`w-full p-3 rounded-lg border ${classes.borderPrimary} ${classes.bgSecondary} ${classes.textPrimary} focus:outline-none focus:ring-2 focus:ring-blue-500`}
            >
              <option value="all">Todos los estados</option>
              <option value="active">Activas</option>
              <option value="resolved">Resueltas</option>
              <option value="cancelled">Canceladas</option>
              <option value="attending">En atención</option>
            </select>
          </div>

          {/* Fecha inicio */}
          <div>
            <label className={`block text-sm font-medium ${classes.textSecondary} mb-2`}>
              Desde
            </label>
            <input
              type="date"
              value={filters.startDate}
              onChange={(e) => handleFilterChange('startDate', e.target.value)}
              className={`w-full p-3 rounded-lg border ${classes.borderPrimary} ${classes.bgSecondary} ${classes.textPrimary} focus:outline-none focus:ring-2 focus:ring-blue-500`}
            />
          </div>

          {/* Fecha fin */}
          <div>
            <label className={`block text-sm font-medium ${classes.textSecondary} mb-2`}>
              Hasta
            </label>
            <input
              type="date"
              value={filters.endDate}
              onChange={(e) => handleFilterChange('endDate', e.target.value)}
              className={`w-full p-3 rounded-lg border ${classes.borderPrimary} ${classes.bgSecondary} ${classes.textPrimary} focus:outline-none focus:ring-2 focus:ring-blue-500`}
            />
          </div>
        </div>

        {/* Botones de acción */}
        <div className="flex justify-between items-center pt-4 border-t border-white/10">
          <div className="text-sm text-slate-400">
            {filteredEmergencies.length} de {allEmergencies.length} emergencias
          </div>
          <button
            onClick={clearFilters}
            className="bg-slate-500/20 hover:bg-slate-500/30 px-4 py-2 rounded-lg border border-slate-500/30 text-slate-400 font-medium transition-all duration-200"
          >
            Limpiar Filtros
          </button>
        </div>
      </div>

      {/* Tabla de Emergencias */}
      <div className={`${classes.bgPrimary} rounded-2xl border ${classes.borderPrimary} overflow-hidden w-full`}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-full table-fixed">
            <thead className={`${classes.bgSecondary} border-b ${classes.borderPrimary}`}>
              <tr>
                <th className="w-20 px-6 py-5 text-left">
                  <button
                    onClick={() => handleSortChange('id')}
                    className="flex items-center space-x-2 text-white font-semibold hover:text-blue-400 transition-colors"
                  >
                    <span>ID</span>
                    <span className="text-sm">{getSortIcon('id')}</span>
                  </button>
                </th>
                <th className="w-36 px-6 py-5 text-left">
                  <button
                    onClick={() => handleSortChange('date')}
                    className="flex items-center space-x-2 text-white font-semibold hover:text-blue-400 transition-colors"
                  >
                    <span>Fecha y Hora</span>
                    <span className="text-sm">{getSortIcon('date')}</span>
                  </button>
                </th>
                <th className="w-32 px-6 py-5 text-left text-white font-semibold">Tipo</th>
                <th className="w-48 px-6 py-5 text-left text-white font-semibold">Usuario</th>
                <th className="w-28 px-6 py-5 text-left">
                  <button
                    onClick={() => handleSortChange('status')}
                    className="flex items-center space-x-2 text-white font-semibold hover:text-blue-400 transition-colors"
                  >
                    <span>Estado</span>
                    <span className="text-sm">{getSortIcon('status')}</span>
                  </button>
                </th>
                <th className="w-40 px-6 py-5 text-left text-white font-semibold">Ubicación</th>
                <th className="w-32 px-6 py-5 text-center text-white font-semibold">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {filteredEmergencies.map((emergency) => (
                <tr 
                  key={emergency.id} 
                  className={`${classes.bgPrimary} hover:${classes.bgSecondary} transition-colors cursor-pointer`}
                  onClick={() => handleViewDetails(emergency)}
                >
                  <td className="px-6 py-5">
                    <div className="text-white font-mono text-sm font-bold">
                      #{emergency.id.split('_')[1]}
                    </div>
                  </td>
                  <td className="px-6 py-5">
                    <div className="text-slate-300 text-sm">
                      {formatDate(emergency.activatedAt)}
                    </div>
                  </td>
                  <td className="px-6 py-5">
                    <div className="text-white font-medium truncate">
                      {emergency.triggerType}
                    </div>
                  </td>
                  <td className="px-6 py-5">
                    <div className="space-y-1">
                      <div className="text-white font-medium truncate">
                        {emergency.userProfile?.firstName && emergency.userProfile?.lastName
                          ? `${emergency.userProfile.firstName} ${emergency.userProfile.lastName}`
                          : emergency.userProfile?.fullName
                          ? emergency.userProfile.fullName
                          : emergency.userProfile?.name || 'Sin nombre'
                        }
                      </div>
                      <div className="text-slate-400 text-sm truncate">
                        {emergency.userProfile?.documentNumber
                          ? `CI: ${emergency.userProfile.documentNumber}`
                          : emergency.userProfile?.phone || 'Sin teléfono'
                        }
                      </div>
                      {emergency.userProfile?.phoneNumber && emergency.userProfile?.documentNumber && (
                        <div className="text-slate-500 text-xs truncate">
                          📞 {emergency.userProfile.phoneNumber}
                        </div>
                      )}
                      {emergency.userProfile?.emergencyContactName && (
                        <div className="text-orange-400 text-xs truncate">
                          🚨 {emergency.userProfile.emergencyContactName}
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-5">
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(emergency.status)}`}>
                      <span className="mr-1">{getStatusIcon(emergency.status)}</span>
                      {emergency.status.toUpperCase()}
                    </span>
                  </td>
                  <td className="px-6 py-5">
                    <div className="text-slate-300 text-sm">
                      {emergency.location ? (
                        <div className="space-y-1">
                          <div className="font-mono text-xs">
                            {emergency.location.latitude?.toFixed(4)}
                          </div>
                          <div className="font-mono text-xs">
                            {emergency.location.longitude?.toFixed(4)}
                          </div>
                        </div>
                      ) : (
                        <span className="text-slate-500">Sin ubicación</span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-5 text-center">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleViewDetails(emergency);
                      }}
                      className="bg-blue-500/20 hover:bg-blue-500/30 px-4 py-2 rounded-lg border border-blue-500/30 text-blue-400 text-sm font-medium transition-all duration-200 hover:scale-105"
                    >
                      Ver Detalles
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Estado vacío */}
        {filteredEmergencies.length === 0 && (
          <div className="text-center py-16">
            <div className="w-20 h-20 bg-slate-500/20 rounded-full flex items-center justify-center mx-auto mb-6 border border-slate-500/30">
              <span className="text-4xl">📋</span>
            </div>
            <h3 className="text-xl font-semibold text-white mb-3">
              {filters.searchTerm || filters.status !== 'all' || filters.startDate || filters.endDate 
                ? 'No se encontraron emergencias' 
                : 'No hay emergencias registradas'}
            </h3>
            <p className="text-slate-400 text-lg">
              {filters.searchTerm || filters.status !== 'all' || filters.startDate || filters.endDate
                ? 'Intenta ajustar los filtros de búsqueda'
                : 'Las emergencias aparecerán aquí cuando se registren'}
            </p>
          </div>
        )}
      </div>

      {/* Modal de Detalles */}
      <EmergencyDetailsModal
        emergency={selectedEmergency}
        isOpen={isModalOpen}
        onClose={handleCloseModal}
      />
    </div>
  );
};

export default EmergencyHistory;
