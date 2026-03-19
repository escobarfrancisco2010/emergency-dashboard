import React, { useState, useEffect } from 'react';
import { Emergency } from '../types';
import { useTheme } from '../contexts/ThemeContext';
import { getThemeClasses } from '../utils/themeUtils';
import EmergencyDetailsModal from './EmergencyDetailsModal';
import { useEmergencyStore } from '../stores/useEmergencyStore';

interface EmergencyHistoryProps {
  className?: string;
  initialStatus?: string;
}

const EmergencyHistory: React.FC<EmergencyHistoryProps> = ({ className = '', initialStatus }) => {
  const { isDarkMode } = useTheme();
  const classes = getThemeClasses(isDarkMode);

  const {
    historyEmergencies: filteredEmergencies,
    pagination,
    filters,
    isLoading,
    fetchHistory,
    setFilters,
    setPagination,
    setFocusedEmergencyId
  } = useEmergencyStore();

  const [selectedEmergency, setSelectedEmergency] = useState<Emergency | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Initialize status from props if provided
  useEffect(() => {
    if (initialStatus && initialStatus !== filters.status) {
      setFilters({ status: initialStatus });
    }
  }, [initialStatus]);

  // Load emergencies when filters or page change
  useEffect(() => {
    fetchHistory();
  }, [pagination.page, filters.status, filters.startDate, filters.endDate, filters.searchTerm, filters.sortBy, filters.sortOrder]);

  const handleFilterChange = (key: string, value: string) => {
    setFilters({ [key]: value });
  };

  const handleSortChange = (sortBy: string) => {
    const sortOrder = filters.sortBy === sortBy && filters.sortOrder === 'desc' ? 'asc' : 'desc';
    setFilters({ sortBy, sortOrder });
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

  const handlePageChange = (newPage: number) => {
    setPagination({ page: newPage });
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
      <div className={`space-y-4 w-full p-4 md:p-6 animate-fade-in ${className}`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-2">
          <div>
            <h2 className={`text-2xl font-bold mb-1 ${classes.textPrimary}`}>📋 Historial de Emergencias</h2>
            <p className={`text-sm ${classes.textSecondary}`}>Consulta y gestión de todas las alertas registradas en el sistema</p>
          </div>
          <div className="flex items-center space-x-3">
            <button
              onClick={fetchHistory}
              disabled={isLoading}
              className={`px-5 py-2.5 rounded-xl font-bold transition-all flex items-center space-x-2 ${isDarkMode
                ? 'bg-blue-600/10 text-blue-400 border border-blue-500/20 hover:bg-blue-600/20'
                : 'bg-blue-50 text-blue-600 border border-blue-100 hover:bg-blue-100'
                } disabled:opacity-50 shadow-sm`}
            >
              <span>{isLoading ? '🔄' : '🔄'}</span>
              <span>{isLoading ? 'Cargando...' : 'Actualizar'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
          <div className={`backdrop-blur-xl rounded-2xl p-4 border shadow-sm group hover:scale-[1.01] transition-all duration-300 ${isDarkMode
            ? 'bg-white/[0.02] border-white/5 shadow-black/10'
            : 'bg-white border-slate-200/60 shadow-slate-100'}`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-[10px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-slate-500' : 'text-slate-400'} mb-1`}>Total</p>
                <p className={`text-2xl font-black ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{pagination.totalItems}</p>
              </div>
              <div className="text-3xl opacity-20 group-hover:opacity-40 transition-opacity">📋</div>
            </div>
          </div>

          <div className={`backdrop-blur-xl rounded-2xl p-4 border shadow-sm group hover:scale-[1.01] transition-all duration-300 ${isDarkMode
            ? 'bg-white/[0.02] border-white/5 shadow-black/10'
            : 'bg-white border-slate-200/60 shadow-slate-100'}`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-[10px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-slate-500' : 'text-slate-400'} mb-1`}>Activas</p>
                <p className="text-2xl font-black text-red-500">
                  {filteredEmergencies.filter((e: Emergency) => e.status === 'active' || e.status === 'attending').length}
                </p>
              </div>
              <div className="text-3xl opacity-20 group-hover:opacity-40 transition-opacity">🚨</div>
            </div>
          </div>

          <div className={`backdrop-blur-xl rounded-2xl p-4 border shadow-sm group hover:scale-[1.01] transition-all duration-300 ${isDarkMode
            ? 'bg-white/[0.02] border-white/5 shadow-black/10'
            : 'bg-white border-slate-200/60 shadow-slate-100'}`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-[10px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-slate-500' : 'text-slate-400'} mb-1`}>Resueltas</p>
                <p className="text-2xl font-black text-green-500">
                  {filteredEmergencies.filter((e: Emergency) => e.status === 'resolved').length}
                </p>
              </div>
              <div className="text-3xl opacity-20 group-hover:opacity-40 transition-opacity">✅</div>
            </div>
          </div>

          <div className={`backdrop-blur-xl rounded-2xl p-4 border shadow-sm group hover:scale-[1.01] transition-all duration-300 ${isDarkMode
            ? 'bg-white/[0.02] border-white/5 shadow-black/10'
            : 'bg-white border-slate-200/60 shadow-slate-100'}`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-[10px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-slate-500' : 'text-slate-400'} mb-1`}>Hoy</p>
                <p className="text-2xl font-black text-blue-500">
                  {filteredEmergencies.filter((e: Emergency) => {
                    const date = new Date(e.activatedAt);
                    const today = new Date();
                    return date.toDateString() === today.toDateString();
                  }).length}
                </p>
              </div>
              <div className="text-3xl opacity-20 group-hover:opacity-40 transition-opacity">📅</div>
            </div>
          </div>
        </div>

        {/* Filtros */}
        <div className={`backdrop-blur-xl rounded-2xl p-5 border shadow-sm ${isDarkMode
          ? 'bg-white/[0.02] border-white/5 shadow-black/10'
          : 'bg-white border-slate-200/60 shadow-slate-100'} space-y-5 w-full`}>
          <h3 className={`text-lg font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Filtros y Búsqueda</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
            {/* Búsqueda */}
            <div>
              <label className={`block text-sm font-medium ${classes.textSecondary} mb-2`}>
                Buscar
              </label>
              <input
                type="text"
                value={filters.searchTerm}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleFilterChange('searchTerm', e.target.value)}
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
                onChange={(e: React.ChangeEvent<HTMLSelectElement>) => handleFilterChange('status', e.target.value)}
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
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleFilterChange('startDate', e.target.value)}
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
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleFilterChange('endDate', e.target.value)}
                className={`w-full p-3 rounded-xl backdrop-blur-md border ${isDarkMode ? 'bg-white/5 border-white/10' : 'bg-white/60 border-slate-200'} ${classes.textPrimary} focus:outline-none focus:ring-2 focus:ring-blue-500`}
              />
            </div>
          </div>

          {/* Botones de acción */}
          <div className={`flex justify-between items-center pt-4 border-t ${isDarkMode ? 'border-white/10' : 'border-slate-200'}`}>
            <div className={`text-sm ${classes.textSecondary}`}>
              {filteredEmergencies.length} de {pagination.totalItems} emergencias
            </div>
            <button
              onClick={clearFilters}
              className={`px-4 py-2 rounded-xl border font-bold text-xs transition-all ${isDarkMode
                ? 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10 hover:text-white'
                : 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100 hover:text-slate-700'
                }`}
            >
              Limpiar Filtros
            </button>
          </div>
        </div>

        {/* Tabla de Emergencias (Responsiva) */}
        <div className={`backdrop-blur-xl rounded-2xl border shadow-sm overflow-hidden ${isDarkMode
          ? 'bg-white/[0.02] border-white/5 shadow-black/20'
          : 'bg-white border-slate-200/60 shadow-slate-100'} w-full`}>
          {/* Header de la lista (simulando tabla pero más flexible) */}
          <div className={`${isDarkMode ? 'bg-white/[0.02]' : 'bg-slate-50/50'} border-b ${isDarkMode ? 'border-white/5' : 'border-slate-200/50'} hidden md:grid md:grid-cols-12 px-8 py-4`}>
            <div className="col-span-2">
              <button onClick={() => handleSortChange('id')} className="flex items-center space-x-2 font-bold hover:text-blue-500 transition-colors uppercase text-xs tracking-wider">
                <span className={classes.textSecondary}>ID</span>
                <span>{getSortIcon('id')}</span>
              </button>
            </div>
            <div className="col-span-2">
              <button onClick={() => handleSortChange('date')} className="flex items-center space-x-2 font-bold hover:text-blue-500 transition-colors uppercase text-xs tracking-wider">
                <span className={classes.textSecondary}>Fecha / Hora</span>
                <span>{getSortIcon('date')}</span>
              </button>
            </div>
            <div className="col-span-2">
              <button onClick={() => handleSortChange('status')} className="flex items-center space-x-2 font-bold hover:text-blue-500 transition-colors uppercase text-xs tracking-wider">
                <span className={classes.textSecondary}>Estado</span>
                <span>{getSortIcon('status')}</span>
              </button>
            </div>
            <div className="col-span-4">
              <span className={`font-bold uppercase text-xs tracking-wider ${classes.textSecondary}`}>Detalles</span>
            </div>
            <div className="col-span-2 text-right">
              <span className={`font-bold uppercase text-xs tracking-wider ${classes.textSecondary}`}>Acciones</span>
            </div>
          </div>

          {/* Listado de Emergencias */}
          <div className="flex-1">
            {filteredEmergencies.length > 0 ? (
              <div className={`divide-y ${isDarkMode ? 'divide-white/10' : 'divide-slate-200'}`}>
                {filteredEmergencies.map((emergency: Emergency) => (
                  <div
                    key={emergency.id}
                    className={`p-4 sm:p-5 transition-all cursor-pointer group border-l-4 border-transparent ${isDarkMode ? 'hover:bg-white/[0.03]' : 'hover:bg-slate-50/50'} ${emergency.status === 'active' ? 'hover:border-red-500' : emergency.status === 'resolved' ? 'hover:border-green-500' : 'hover:border-blue-500'}`}
                    onClick={() => handleViewDetails(emergency)}
                  >
                    <div className="md:grid md:grid-cols-12 md:items-center gap-6">

                      {/* Columna 1: ID */}
                      <div className="md:col-span-2 mb-4 md:mb-0">
                        <div className={`font-mono text-sm font-bold ${classes.textPrimary} bg-blue-500/10 px-3 py-1 rounded-lg inline-block`}>
                          #{emergency.id.includes('_') ? emergency.id.split('_')[1] : emergency.id.substring(0, 8)}
                        </div>
                      </div>

                      {/* Columna 2: Fecha */}
                      <div className="md:col-span-2 mb-4 md:mb-0">
                        <div className={`text-xs font-semibold ${classes.textPrimary} block`}>
                          {formatDate(emergency.activatedAt).split(',')[0]}
                        </div>
                        <div className={`text-[10px] font-medium ${classes.textSecondary} block opacity-70`}>
                          {formatDate(emergency.activatedAt).split(',')[1]}
                        </div>
                      </div>

                      {/* Columna 3: Estado */}
                      <div className="md:col-span-2 mb-4 md:mb-0">
                        <span className={`inline-flex items-center px-4 py-2 rounded-xl text-sm font-bold border shadow-sm ${getStatusColor(emergency.status)}`}>
                          {emergency.status.toUpperCase()}
                        </span>
                      </div>

                      {/* Columna 4: Info Principal (Usuario, Ubicación, Tipo) */}
                      <div className="md:col-span-4 space-y-3">
                        <div className="min-w-0">
                            <h3 className={`font-bold text-base truncate ${classes.textPrimary} group-hover:text-blue-500 transition-colors`}>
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
                              {emergency.userProfile?.email && (
                                <span className={`text-[10px] font-medium px-2 py-0.5 rounded break-all border ${isDarkMode ? 'bg-white/5 text-slate-400 border-white/5' : 'bg-slate-50 text-slate-500 border-slate-200'}`}>
                                  ✉️ {emergency.userProfile.email}
                                </span>
                              )}
                            </div>
                            <div className="flex flex-wrap gap-2 mt-2">
                              {(emergency.location?.address?.city || emergency.userProfile?.city) && (
                                <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${isDarkMode ? 'bg-slate-900 text-blue-400' : 'bg-blue-50 text-blue-700'}`}>
                                  🏙️ {emergency.location?.address?.city || emergency.userProfile?.city}
                                </span>
                              )}
                              {(emergency.location?.address?.neighborhood || emergency.userProfile?.neighborhood) && (
                                <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${isDarkMode ? 'bg-slate-900 text-slate-400' : 'bg-slate-100 text-slate-600'}`}>
                                  📍 {emergency.location?.address?.neighborhood || emergency.userProfile?.neighborhood}
                                </span>
                              )}
                            </div>
                            <p className={`text-sm mt-2 ${classes.textSecondary} line-clamp-1`}>
                              {formatAddress(emergency.location?.address) || (emergency.location?.latitude ? `Lat: ${emergency.location.latitude.toFixed(4)}, Lon: ${emergency.location.longitude.toFixed(4)}` : 'Sin dirección registrada')}
                            </p>
                          </div>
                        </div>

                        {/* Columna 5: Acciones */}
                        <div className="md:col-span-2 md:text-right flex items-center justify-between md:justify-end gap-3">
                          <div className="md:hidden">
                            <span className={`text-xs ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>ID: {emergency.id}</span>
                          </div>
                          <button
                            onClick={(e: React.MouseEvent) => {
                              e.stopPropagation();
                              handleViewDetails(emergency);
                            }}
                            className={`px-4 py-2 rounded-xl border font-bold text-xs transition-all flex items-center space-x-2 ${isDarkMode
                              ? 'bg-blue-500/10 border-blue-500/20 text-blue-400 hover:bg-blue-500/20'
                              : 'bg-blue-50 border-blue-100 text-blue-600 hover:bg-blue-100'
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

        {/* Paginación */}
        {pagination.totalPages > 1 && (
          <div className="flex justify-center items-center space-x-4 mt-6">
            <button
              onClick={() => handlePageChange(Math.max(pagination.page - 1, 1))}
              disabled={pagination.page === 1}
              className={`px-4 py-2 rounded-xl border font-bold text-xs transition-all ${isDarkMode
                ? 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10 hover:text-white'
                : 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100 hover:text-slate-700'
                } disabled:opacity-20`}
            >
              Anterior
            </button>
            <span className={`text-xs font-bold ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>
              Página {pagination.page} de {pagination.totalPages}
            </span>
            <button
              onClick={() => handlePageChange(Math.min(pagination.page + 1, pagination.totalPages))}
              disabled={pagination.page === pagination.totalPages}
              className={`px-4 py-2 rounded-xl border font-bold text-xs transition-all ${isDarkMode
                ? 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10 hover:text-white'
                : 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100 hover:text-slate-700'
                } disabled:opacity-20`}
            >
              Siguiente
            </button>
          </div>
        )}
      </div>

      {/* Modal de Detalles */}
      <EmergencyDetailsModal
        emergency={selectedEmergency}
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        variant="history"
      />
    </>
  );
};

export default EmergencyHistory;
