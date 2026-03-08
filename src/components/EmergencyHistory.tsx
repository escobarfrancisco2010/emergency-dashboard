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

      // Usar URL relativa que funcionará en producción
      const response = await fetch('/api/emergencies');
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
      case 'active': return isDarkMode ? 'text-red-400 bg-red-500/10 border-red-500/20' : 'text-red-600 bg-red-50 border-red-200';
      case 'resolved': return isDarkMode ? 'text-green-400 bg-green-500/10 border-green-500/20' : 'text-green-600 bg-green-50 border-green-200';
      case 'cancelled': return isDarkMode ? 'text-slate-400 bg-slate-500/10 border-slate-500/20' : 'text-slate-600 bg-slate-100 border-slate-300';
      case 'attending': return isDarkMode ? 'text-orange-400 bg-orange-500/10 border-orange-500/20' : 'text-orange-600 bg-orange-50 border-orange-200';
      default: return isDarkMode ? 'text-slate-300 bg-slate-500/10 border-slate-500/20' : 'text-slate-600 bg-slate-50 border-slate-200';
    }
  };

  const getStatusIcon = (status: string) => {
    return null; // Icons removed as per user request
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

  const formatAddress = (address: any) => {
    if (!address) return null;
    if (typeof address === 'string') return address;
    if (typeof address === 'object') {
      return address.fullAddress ||
        [address.street, address.neighborhood, address.city, address.country]
          .filter(Boolean)
          .join(', ') ||
        'Dirección sin formato';
    }
    return 'Dirección no disponible';
  };

  const formatTriggerType = (type: string) => {
    if (!type) return 'Desconocido';
    let formatted = type;
    if (/bot[oÃ³\u00f3]n/i.test(formatted) || /p[aÃ¡\u00e1]nico/i.test(formatted)) {
      return 'Botón de pánico';
    }
    return formatted;
  };

  const getSortIcon = (field: string) => {
    if (filters.sortBy !== field) return '↕️';
    return filters.sortOrder === 'asc' ? '↑' : '↓';
  };

  return (
    <>
      <div className={`space-y-6 w-full p-6 animate-fade-in ${className}`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className={`text-3xl font-bold mb-2 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>📋 Historial de Emergencias</h2>
            <p className={`${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>Consulta y gestión de todas las alertas registradas en el sistema</p>
          </div>
          <div className="flex items-center space-x-3">
            <button
              onClick={loadAllEmergencies}
              disabled={isLoading}
              className={`px-6 py-3 rounded-xl font-bold transition-all flex items-center space-x-2 ${isDarkMode
                ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30 hover:bg-blue-600/30'
                : 'bg-blue-50 text-blue-600 border border-blue-200 hover:bg-blue-100'
                } disabled:opacity-50 shadow-lg shadow-blue-500/10`}
            >
              <span>{isLoading ? '🔄' : '🔄'}</span>
              <span>{isLoading ? 'Cargando...' : 'Actualizar'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          <div className={`backdrop-blur-3xl rounded-3xl p-6 border shadow-lg group hover:scale-[1.02] transition-all duration-500 ${isDarkMode
            ? 'bg-white/[0.01] border-white/5 shadow-black/20'
            : 'bg-white/30 border-white/40 shadow-slate-200/40'}`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-xs font-bold uppercase tracking-wider ${isDarkMode ? 'text-slate-500' : 'text-slate-400'} mb-1`}>Total</p>
                <p className={`text-3xl font-black ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{allEmergencies.length}</p>
              </div>
              <div className="text-4xl opacity-20 group-hover:opacity-40 transition-opacity">📋</div>
            </div>
          </div>

          <div className={`backdrop-blur-3xl rounded-3xl p-6 border shadow-lg group hover:scale-[1.02] transition-all duration-500 ${isDarkMode
            ? 'bg-white/[0.01] border-white/5 shadow-black/20'
            : 'bg-white/30 border-white/40 shadow-slate-200/40'}`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-xs font-bold uppercase tracking-wider ${isDarkMode ? 'text-slate-500' : 'text-slate-400'} mb-1`}>Activas</p>
                <p className="text-3xl font-black text-red-500">
                  {allEmergencies.filter(e => e.status === 'active' || e.status === 'attending').length}
                </p>
              </div>
              <div className="text-4xl opacity-20 group-hover:opacity-40 transition-opacity">🚨</div>
            </div>
          </div>

          <div className={`backdrop-blur-3xl rounded-3xl p-6 border shadow-lg group hover:scale-[1.02] transition-all duration-500 ${isDarkMode
            ? 'bg-white/[0.01] border-white/5 shadow-black/20'
            : 'bg-white/30 border-white/40 shadow-slate-200/40'}`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-xs font-bold uppercase tracking-wider ${isDarkMode ? 'text-slate-500' : 'text-slate-400'} mb-1`}>Resueltas</p>
                <p className="text-3xl font-black text-green-500">
                  {allEmergencies.filter(e => e.status === 'resolved').length}
                </p>
              </div>
              <div className="text-4xl opacity-20 group-hover:opacity-40 transition-opacity">✅</div>
            </div>
          </div>

          <div className={`backdrop-blur-3xl rounded-3xl p-6 border shadow-lg group hover:scale-[1.02] transition-all duration-500 ${isDarkMode
            ? 'bg-white/[0.01] border-white/5 shadow-black/20'
            : 'bg-white/30 border-white/40 shadow-slate-200/40'}`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-xs font-bold uppercase tracking-wider ${isDarkMode ? 'text-slate-500' : 'text-slate-400'} mb-1`}>Hoy</p>
                <p className="text-3xl font-black text-blue-500">
                  {allEmergencies.filter(e => {
                    const date = new Date(e.activatedAt);
                    const today = new Date();
                    return date.toDateString() === today.toDateString();
                  }).length}
                </p>
              </div>
              <div className="text-4xl opacity-20 group-hover:opacity-40 transition-opacity">📅</div>
            </div>
          </div>
        </div>

        {/* Filtros */}
        <div className={`backdrop-blur-3xl rounded-3xl p-6 border shadow-lg ${isDarkMode
          ? 'bg-white/[0.01] border-white/5 shadow-black/20'
          : 'bg-white/30 border-white/40 shadow-slate-200/40'} space-y-6 w-full`}>
          <h3 className={`text-xl font-semibold mb-6 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Filtros y Búsqueda</h3>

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
                className={`w-full p-3 rounded-xl backdrop-blur-md border ${isDarkMode ? 'bg-white/5 border-white/10' : 'bg-white/60 border-slate-200'} ${classes.textPrimary} focus:outline-none focus:ring-2 focus:ring-blue-500`}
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
                className={`w-full p-3 rounded-xl backdrop-blur-md border ${isDarkMode ? 'bg-white/5 border-white/10' : 'bg-white/60 border-slate-200'} ${classes.textPrimary} focus:outline-none focus:ring-2 focus:ring-blue-500`}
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
                className={`w-full p-3 rounded-xl backdrop-blur-md border ${isDarkMode ? 'bg-white/5 border-white/10' : 'bg-white/60 border-slate-200'} ${classes.textPrimary} focus:outline-none focus:ring-2 focus:ring-blue-500`}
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
                className={`w-full p-3 rounded-xl backdrop-blur-md border ${isDarkMode ? 'bg-white/5 border-white/10' : 'bg-white/60 border-slate-200'} ${classes.textPrimary} focus:outline-none focus:ring-2 focus:ring-blue-500`}
              />
            </div>
          </div>

          {/* Botones de acción */}
          <div className={`flex justify-between items-center pt-4 border-t ${isDarkMode ? 'border-white/10' : 'border-slate-200'}`}>
            <div className={`text-sm ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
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

        {/* Tabla de Emergencias (Responsiva) */}
        <div className={`backdrop-blur-3xl rounded-[2rem] border shadow-2xl overflow-hidden ${isDarkMode
          ? 'bg-white/[0.01] border-white/5 shadow-black/40'
          : 'bg-white/30 border-white/40 shadow-slate-200/40'} w-full`}>
          {/* Header de la lista (simulando tabla pero más flexible) */}
          <div className={`${isDarkMode ? 'bg-white/[0.02]' : 'bg-slate-50/50'} border-b ${isDarkMode ? 'border-white/5' : 'border-slate-200/50'} hidden md:grid md:grid-cols-12 px-8 py-4`}>
            <div className="col-span-2">
              <button onClick={() => handleSortChange('id')} className="flex items-center space-x-2 font-bold hover:text-blue-500 transition-colors uppercase text-xs tracking-wider">
                <span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>ID / Fecha</span>
                <span>{getSortIcon('id')}</span>
              </button>
            </div>
            <div className="col-span-5">
              <span className={`font-bold uppercase text-xs tracking-wider ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>Detalles de la Emergencia</span>
            </div>
            <div className="col-span-3">
              <button onClick={() => handleSortChange('status')} className="flex items-center space-x-2 font-bold hover:text-blue-500 transition-colors uppercase text-xs tracking-wider">
                <span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>Estado</span>
                <span>{getSortIcon('status')}</span>
              </button>
            </div>
            <div className="col-span-2 text-right">
              <span className={`font-bold uppercase text-xs tracking-wider ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>Acciones</span>
            </div>
          </div>

          {/* Listado de Emergencias */}
          <div className="flex-1">
            {filteredEmergencies.length > 0 ? (
              <div className={`divide-y ${isDarkMode ? 'divide-white/10' : 'divide-slate-200'}`}>
                {filteredEmergencies.map((emergency) => (
                  <div
                    key={emergency.id}
                    className={`p-6 sm:p-8 transition-all cursor-pointer group ${isDarkMode ? 'hover:bg-white/[0.03]' : 'hover:bg-white/40'}`}
                    onClick={() => handleViewDetails(emergency)}
                  >
                    <div className="md:grid md:grid-cols-12 md:items-center gap-6">

                      {/* Columna 1: ID y Fecha */}
                      <div className="md:col-span-2 space-y-2 mb-4 md:mb-0">
                        <div className={`font-mono text-sm font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'} bg-blue-500/10 px-3 py-1 rounded-lg inline-block`}>
                          #{emergency.id.includes('_') ? emergency.id.split('_')[1] : emergency.id.substring(0, 8)}
                        </div>
                        <div className={`text-xs font-medium ${isDarkMode ? 'text-slate-400' : 'text-slate-500'} block`}>
                          {formatDate(emergency.activatedAt)}
                        </div>
                      </div>

                      {/* Columna 2: Info Principal (Usuario, Ubicación, Tipo) */}
                      <div className="md:col-span-5 space-y-3">
                        <div className="flex items-start space-x-4">
                          <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-bold shadow-sm ${emergency.status === 'active' ? 'bg-red-500/10 text-red-500' :
                            emergency.status === 'attending' ? 'bg-orange-500/10 text-orange-500' :
                              'bg-slate-500/10 text-slate-500'
                            }`}>
                            #
                          </div>
                          <div className="min-w-0">
                            <h3 className={`font-bold text-lg truncate ${isDarkMode ? 'text-white' : 'text-slate-900'} group-hover:text-blue-500 transition-colors`}>
                              {emergency.userProfile?.firstName && emergency.userProfile?.lastName
                                ? `${emergency.userProfile.firstName} ${emergency.userProfile.lastName}`
                                : emergency.userProfile?.fullName || emergency.userProfile?.name || 'Usuario desconocido'
                              }
                            </h3>
                            <div className="flex flex-wrap gap-2 mt-1">
                              <span className={`text-xs font-semibold px-2 py-0.5 rounded ${isDarkMode ? 'bg-white/5 text-slate-300' : 'bg-slate-200 text-slate-700'}`}>
                                {formatTriggerType(emergency.triggerType)}
                              </span>
                              {emergency.userProfile?.documentNumber && (
                                <span className={`text-xs font-medium px-2 py-0.5 rounded ${isDarkMode ? 'bg-blue-500/10 text-blue-400' : 'bg-blue-50 text-blue-600'}`}>
                                  CI: {emergency.userProfile.documentNumber}
                                </span>
                              )}
                            </div>
                            <p className={`text-sm mt-2 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'} line-clamp-1`}>
                              {formatAddress(emergency.location?.address) || (emergency.location?.latitude ? `Lat: ${emergency.location.latitude.toFixed(4)}, Lon: ${emergency.location.longitude.toFixed(4)}` : 'Sin dirección registrada')}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Columna 3: Estado */}
                      <div className="md:col-span-3 mb-4 md:mb-0">
                        <span className={`inline-flex items-center px-4 py-2 rounded-xl text-sm font-bold border shadow-sm ${getStatusColor(emergency.status)}`}>
                          {emergency.status.toUpperCase()}
                        </span>
                      </div>

                      {/* Columna 4: Acciones */}
                      <div className="md:col-span-2 md:text-right flex items-center justify-between md:justify-end gap-3">
                        <div className="md:hidden">
                          <span className={`text-xs ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>ID: {emergency.id}</span>
                        </div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleViewDetails(emergency);
                          }}
                          className={`px-5 py-2.5 rounded-xl border font-bold text-sm transition-all flex items-center space-x-2 ${isDarkMode
                            ? 'bg-blue-500/20 border-blue-500/30 text-blue-400 hover:bg-blue-500/30'
                            : 'bg-blue-50 border-blue-200 text-blue-600 hover:bg-blue-100'
                            }`}
                        >
                          <span>DETALLE</span>
                          <span>→</span>
                        </button>
                      </div>

                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-20 px-4">
                <div className={`w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6 border ${isDarkMode ? 'bg-slate-500/20 border-slate-500/30' : 'bg-slate-100 border-slate-200'}`}>
                  <span className="text-5xl">📋</span>
                </div>
                <h3 className={`text-2xl font-bold mb-3 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                  No hay registros disponibles
                </h3>
                <p className={`text-lg ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>
                  Intenta cambiar los filtros para ver más resultados.
                </p>
              </div>
            )}
          </div>

        </div>
      </div>

      {/* Modal de Detalles */}
      <EmergencyDetailsModal
        emergency={selectedEmergency}
        isOpen={isModalOpen}
        onClose={handleCloseModal}
      />
    </>
  );
};

export default EmergencyHistory;
