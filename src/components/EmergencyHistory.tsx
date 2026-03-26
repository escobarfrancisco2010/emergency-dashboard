import React, { useState, useEffect } from 'react';
import { Emergency } from '../types';
import { useTheme } from '../contexts/ThemeContext';
import { getThemeClasses } from '../utils/themeUtils';
import EmergencyDetailsModal from './EmergencyDetailsModal';
import { useEmergencyStore } from '../stores/useEmergencyStore';
import { parseDate } from '../utils/dateUtils';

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
  }, [pagination.page, pagination.limit, filters.status, filters.startDate, filters.endDate, filters.searchTerm, filters.sortBy, filters.sortOrder, filters.onlyWithLocation]);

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
      sortOrder: 'desc',
      onlyWithLocation: false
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

  const getStatusBadge = (status: string) => {
    const common = "px-2.5 py-1 rounded-lg text-[9px] font-black tracking-[0.15em] border uppercase transition-all duration-300";
    switch (status) {
      case 'active':
        return `${common} ${isDarkMode ? 'bg-red-500/10 border-red-500/30 text-red-500 shadow-[0_0_10px_rgba(239,68,68,0.1)]' : 'bg-red-50 border-red-200 text-red-600'}`;
      case 'attending':
        return `${common} ${isDarkMode ? 'bg-orange-500/10 border-orange-500/30 text-orange-500 shadow-[0_0_10px_rgba(249,115,22,0.1)]' : 'bg-orange-50 border-orange-200 text-orange-600'}`;
      case 'pending_confirmation':
        return `${common} ${isDarkMode ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-500 shadow-[0_0_10px_rgba(6,182,212,0.1)]' : 'bg-cyan-50 border-cyan-200 text-cyan-600'}`;
      case 'resolved':
        return `${common} ${isDarkMode ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.1)]' : 'bg-emerald-50 border-emerald-200 text-emerald-600'}`;
      case 'cancelled':
        return `${common} ${isDarkMode ? 'bg-slate-500/10 border-slate-500/30 text-slate-400' : 'bg-slate-100 border-slate-200 text-slate-500'}`;
      default:
        return `${common} ${isDarkMode ? 'bg-slate-500/10 border-slate-500/30 text-slate-400' : 'bg-slate-100 border-slate-200 text-slate-500'}`;
    }
  };


  const formatDate = (timestamp: string) => {
    return parseDate(timestamp).toLocaleDateString('es-ES', {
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
    if (filters.sortBy !== field) return (
      <svg className="w-2.5 h-2.5 opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" /></svg>
    );
    return filters.sortOrder === 'asc' 
      ? <svg className="w-2.5 h-2.5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 15l7-7 7 7" /></svg>
      : <svg className="w-2.5 h-2.5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M19 9l-7 7-7-7" /></svg>;
  };

  return (
    <>
      <div className={`space-y-4 w-full p-4 md:p-6 animate-fade-in ${className}`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-2">
          <div>
            <h2 className={`text-2xl font-black mb-1 ${isDarkMode ? 'text-white' : 'text-slate-900'} tracking-tight`}>Historial de Emergencias</h2>
            <div className="flex items-center space-x-2 opacity-50">
              <div className={`w-1 h-3 rounded-full ${isDarkMode ? 'bg-blue-500' : 'bg-blue-600'}`}></div>
              <p className={`text-[10px] font-black uppercase tracking-[0.2em] ${classes.textSecondary}`}>Registro Maestro de Operaciones</p>
            </div>
          </div>
          <div className="flex items-center space-x-3">
            <button
              onClick={fetchHistory}
              disabled={isLoading}
              className={`px-5 py-2.5 rounded-xl font-bold transition-all flex items-center space-x-2 ${isDarkMode
                ? 'bg-blue-600/10 text-blue-400 border border-blue-500/20 hover:bg-blue-600/20'
                : 'bg-blue-50 text-blue-600 border border-blue-100 hover:bg-blue-100'
                } disabled:opacity-50 shadow-sm group active:scale-95`}
            >
              <svg className={`w-4 h-4 ${isLoading ? 'animate-spin' : 'group-hover:rotate-180 transition-transform duration-500'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              <span className="text-[10px] uppercase tracking-widest">{isLoading ? 'Cargando...' : 'Sincronizar'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
          {[
            { label: 'Total Registros', value: pagination.totalItems, color: 'blue', icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /> },
            { label: 'Activas / Atención', value: filteredEmergencies.filter((e: Emergency) => e.status === 'active' || e.status === 'attending').length, color: 'red', icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /> },
            { label: 'Resueltas', value: filteredEmergencies.filter((e: Emergency) => e.status === 'resolved').length, color: 'emerald', icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /> },
            { label: 'Alertas hoy', value: filteredEmergencies.filter((e: Emergency) => {
              const date = parseDate(e.activatedAt);
              const today = new Date();
              return date.toDateString() === today.toDateString();
            }).length, color: 'indigo', icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /> }
          ].map((stat, idx) => (
            <div key={idx} className={`backdrop-blur-xl rounded-2xl p-5 border shadow-sm group hover:scale-[1.02] transition-all duration-500 ${isDarkMode
              ? 'bg-white/[0.02] border-white/5 shadow-black/10'
              : 'bg-white border-slate-200/60 shadow-slate-200/50'}`}>
              <div className="flex items-center justify-between">
                <div>
                  <p className={`text-[9px] font-black uppercase tracking-[0.2em] ${isDarkMode ? 'text-slate-500' : 'text-slate-400'} mb-2`}>{stat.label}</p>
                  <p className={`text-3xl font-black ${isDarkMode ? 'text-white' : 'text-slate-900'} tracking-tight`}>{stat.value}</p>
                </div>
                <div className={`p-3 rounded-xl ${isDarkMode ? `bg-${stat.color}-500/10 text-${stat.color}-500` : `bg-${stat.color}-50 text-${stat.color}-600`} group-hover:scale-110 transition-transform duration-500`}>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    {stat.icon}
                  </svg>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Filtros */}
        <div className={`backdrop-blur-2xl rounded-3xl p-6 border shadow-xl ${isDarkMode
          ? 'bg-white/[0.03] border-white/5 shadow-black/40'
          : 'bg-white/80 border-slate-200/60 shadow-slate-200/40'} space-y-6 w-full relative overflow-hidden`}>
          
          <div className="flex items-center justify-between relative z-10">
            <h3 className={`text-sm font-black uppercase tracking-[0.2em] ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Filtros de Búsqueda</h3>
            <div className={`h-px flex-1 mx-6 ${isDarkMode ? 'bg-white/5' : 'bg-slate-200/60'}`}></div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 relative z-10">
            {/* Búsqueda */}
            <div className="space-y-2">
              <label className={`block text-[10px] font-black uppercase tracking-widest ${isDarkMode ? 'text-slate-500' : 'text-slate-400'} ml-1`}>
                Término de búsqueda
              </label>
              <div className="relative group">
                <input
                  type="text"
                  value={filters.searchTerm}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleFilterChange('searchTerm', e.target.value)}
                  placeholder="ID, Usuario, Teléfono..."
                  className={`w-full pl-10 pr-4 py-3 rounded-2xl border transition-all duration-300 ${isDarkMode 
                    ? 'bg-black/20 border-white/10 text-white focus:bg-black/40 focus:border-blue-500/50' 
                    : 'bg-slate-50/50 border-slate-200 text-slate-900 focus:bg-white focus:border-blue-400'
                  } focus:outline-none focus:ring-4 focus:ring-blue-500/10 text-sm font-medium`}
                />
                <svg className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-blue-500 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
              </div>
            </div>

            {/* Estado */}
            <div className="space-y-2">
              <label className={`block text-[10px] font-black uppercase tracking-widest ${isDarkMode ? 'text-slate-500' : 'text-slate-400'} ml-1`}>
                Filtrar por Estado
              </label>
              <div className="relative group">
                <select
                  value={filters.status}
                  onChange={(e: React.ChangeEvent<HTMLSelectElement>) => handleFilterChange('status', e.target.value)}
                  className={`w-full pl-4 pr-10 py-3 rounded-2xl border appearance-none transition-all duration-300 ${isDarkMode 
                    ? 'bg-black/20 border-white/10 text-white focus:bg-black/40 focus:border-blue-500/50' 
                    : 'bg-slate-50/50 border-slate-200 text-slate-900 focus:bg-white focus:border-blue-400'
                  } focus:outline-none focus:ring-4 focus:ring-blue-500/10 text-sm font-bold tracking-tight cursor-pointer`}
                >
                  <option value="all">Todos los registros</option>
                  <option value="active">Alertas Activas</option>
                  <option value="attending">En Atención</option>
                  <option value="resolved">Resueltas</option>
                  <option value="cancelled">Canceladas</option>
                </select>
                <svg className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M19 9l-7 7-7-7" /></svg>
              </div>
            </div>

            {/* Fecha inicio */}
            <div className="space-y-2">
              <label className={`block text-[10px] font-black uppercase tracking-widest ${isDarkMode ? 'text-slate-500' : 'text-slate-400'} ml-1`}>
                Fecha Inicial
              </label>
              <input
                type="date"
                value={filters.startDate}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleFilterChange('startDate', e.target.value)}
                className={`w-full px-4 py-3 rounded-2xl border transition-all duration-300 ${isDarkMode 
                  ? 'bg-black/20 border-white/10 text-white focus:bg-black/40 focus:border-blue-500/50 [color-scheme:dark]' 
                  : 'bg-slate-50/50 border-slate-200 text-slate-900 focus:bg-white focus:border-blue-400'
                } focus:outline-none focus:ring-4 focus:ring-blue-500/10 text-sm font-medium cursor-pointer`}
              />
            </div>

            {/* Fecha fin */}
            <div className="space-y-2">
              <label className={`block text-[10px] font-black uppercase tracking-widest ${isDarkMode ? 'text-slate-500' : 'text-slate-400'} ml-1`}>
                Fecha Final
              </label>
              <input
                type="date"
                value={filters.endDate}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleFilterChange('endDate', e.target.value)}
                className={`w-full px-4 py-3 rounded-2xl border transition-all duration-300 ${isDarkMode 
                  ? 'bg-black/20 border-white/10 text-white focus:bg-black/40 focus:border-blue-500/50 [color-scheme:dark]' 
                  : 'bg-slate-50/50 border-slate-200 text-slate-900 focus:bg-white focus:border-blue-400'
                } focus:outline-none focus:ring-4 focus:ring-blue-500/10 text-sm font-medium cursor-pointer`}
              />
            </div>

            {/* Ubicación Válida */}
            <div className="flex items-end pb-1 px-1">
              <label 
                className={`flex items-center space-x-3 cursor-pointer group p-2 rounded-2xl transition-all ${isDarkMode ? 'hover:bg-white/5' : 'hover:bg-slate-100'}`}
                onClick={() => handleFilterChange('onlyWithLocation', (!filters.onlyWithLocation).toString())}
              >
                <div className={`w-10 h-5 rounded-full relative transition-colors duration-300 ${filters.onlyWithLocation ? 'bg-blue-500' : 'bg-slate-400/30'}`}>
                  <div className={`absolute top-1 left-1 w-3 h-3 rounded-full bg-white transition-transform duration-300 ${filters.onlyWithLocation ? 'translate-x-5' : ''}`}></div>
                </div>
                <span className={`text-[10px] font-black uppercase tracking-widest ${isDarkMode ? 'text-slate-400' : 'text-slate-500'} group-hover:text-blue-500 transition-colors`}>
                  Solo con ubicación
                </span>
              </label>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row justify-between items-center pt-6 border-t border-white/5 gap-4 relative z-10">
            <div className="flex items-center space-x-3">
              <div className={`px-3 py-1 rounded-full text-[10px] font-black ${isDarkMode ? 'bg-blue-500/10 text-blue-400' : 'bg-blue-50 text-blue-600'}`}>
                {pagination.totalItems} RESULTADOS TOTALES
              </div>
            </div>
            <button
              onClick={clearFilters}
              className={`px-6 py-2.5 rounded-2xl font-black text-[10px] tracking-[0.2em] transition-all active:scale-95 ${isDarkMode
                ? 'bg-white/5 border border-white/10 text-slate-400 hover:bg-white/10 hover:text-white'
                : 'bg-slate-100 border border-slate-200 text-slate-500 hover:bg-slate-200 hover:text-slate-700'
                }`}
            >
              RESETEAR FILTROS
            </button>
          </div>
        </div>

        {/* Tabla de Emergencias (Responsiva) */}
        <div className={`backdrop-blur-xl rounded-2xl border shadow-sm overflow-hidden ${isDarkMode
          ? 'bg-white/[0.02] border-white/5 shadow-black/20'
          : 'bg-white border-slate-200/60 shadow-slate-100'} w-full`}>
          {/* Header de la lista (simulando tabla pero más flexible) */}
          <div className={`${isDarkMode ? 'bg-white/[0.02]' : 'bg-slate-50/50'} border-b ${isDarkMode ? 'border-white/5' : 'border-slate-200/50'} hidden md:grid md:grid-cols-12 px-6 py-4`}>
            <div className="col-span-2">
              <button onClick={() => handleSortChange('id')} className="flex items-center space-x-2 group">
                <span className={`text-[10px] font-black uppercase tracking-[0.2em] ${isDarkMode ? 'text-slate-500 group-hover:text-blue-400' : 'text-slate-400 group-hover:text-blue-600'} transition-colors`}>ID</span>
                <span className="transition-transform group-hover:translate-y-[-1px]">{getSortIcon('id')}</span>
              </button>
            </div>
            <div className="col-span-2">
              <button onClick={() => handleSortChange('date')} className="flex items-center space-x-2 group">
                <span className={`text-[10px] font-black uppercase tracking-[0.2em] ${isDarkMode ? 'text-slate-500 group-hover:text-blue-400' : 'text-slate-400 group-hover:text-blue-600'} transition-colors`}>Fecha</span>
                <span className="transition-transform group-hover:translate-y-[-1px]">{getSortIcon('date')}</span>
              </button>
            </div>
            <div className="col-span-2">
              <button onClick={() => handleSortChange('status')} className="flex items-center space-x-2 group">
                <span className={`text-[10px] font-black uppercase tracking-[0.2em] ${isDarkMode ? 'text-slate-500 group-hover:text-blue-400' : 'text-slate-400 group-hover:text-blue-600'} transition-colors`}>Estado</span>
                <span className="transition-transform group-hover:translate-y-[-1px]">{getSortIcon('status')}</span>
              </button>
            </div>
            <div className="col-span-4">
              <span className={`text-[10px] font-black uppercase tracking-[0.2em] ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>Detalles Operativos</span>
            </div>
            <div className="col-span-2 text-right">
              <span className={`text-[10px] font-black uppercase tracking-[0.2em] ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>Acciones</span>
            </div>
          </div>

          {/* Listado de Emergencias */}
          <div className="flex-1">
            {filteredEmergencies.length > 0 ? (
              <div className={`divide-y ${isDarkMode ? 'divide-white/10' : 'divide-slate-200'}`}>
                {filteredEmergencies.map((emergency: Emergency) => (
                  <div
                    key={emergency.id}
                    className={`p-2 sm:p-3 transition-all cursor-pointer group border-l-2 border-transparent ${isDarkMode ? 'hover:bg-white/[0.03]' : 'hover:bg-slate-50/50'} ${emergency.status === 'active' ? 'hover:border-red-500' : emergency.status === 'resolved' ? 'hover:border-green-500' : 'hover:border-blue-500'}`}
                    onClick={() => handleViewDetails(emergency)}
                  >
                    <div className="md:grid md:grid-cols-12 md:items-center gap-4">

                      {/* Columna 1: ID */}
                      <div className="md:col-span-2 mb-2 md:mb-0">
                        <div className={`font-mono text-xs font-bold ${classes.textPrimary} bg-blue-500/5 px-2 py-0.5 rounded border ${isDarkMode ? 'border-white/5' : 'border-blue-100'} inline-block`}>
                          #{emergency.id.includes('_') ? emergency.id.split('_').slice(1).join('_') : emergency.id.substring(0, 8)}
                        </div>
                      </div>

                      {/* Columna 2: Fecha */}
                      <div className="md:col-span-2 mb-2 md:mb-0">
                        <div className={`text-[11px] font-bold ${classes.textPrimary} block`}>
                          {formatDate(emergency.activatedAt).split(',')[0]}
                        </div>
                        <div className={`text-[9px] font-medium ${classes.textSecondary} block opacity-60`}>
                          {formatDate(emergency.activatedAt).split(',')[1]}
                        </div>
                      </div>

                      {/* Columna 3: Estado */}
                      <div className="md:col-span-2 mb-2 md:mb-0">
                        <span className={getStatusBadge(emergency.status)}>
                          {emergency.status}
                        </span>
                      </div>

                      {/* Columna 4: Info Principal (Usuario, Ubicación, Tipo) */}
                      <div className="md:col-span-4 space-y-1.5">
                        <div className="min-w-0">
                            <h3 className={`font-bold text-sm truncate ${classes.textPrimary} group-hover:text-blue-500 transition-colors`}>
                              {emergency.userProfile?.firstName && emergency.userProfile?.lastName
                                ? `${emergency.userProfile.firstName} ${emergency.userProfile.lastName}`
                                : emergency.userProfile?.fullName || emergency.userProfile?.name || 'Usuario desconocido'
                              }
                            </h3>
                            <div className="flex flex-wrap gap-1.5 mt-1">
                              {emergency.userProfile?.documentNumber && (
                                <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${isDarkMode ? 'bg-blue-500/10 text-blue-400' : 'bg-blue-50 text-blue-600'}`}>
                                  CI: {emergency.userProfile.documentNumber}
                                </span>
                              )}
                            </div>
                            <div className="flex flex-wrap gap-1.5 mt-1.5">
                              {(emergency.location?.address?.city || emergency.userProfile?.city) && (
                                <span className={`text-[9px] font-black uppercase tracking-tighter px-1.5 py-0.5 rounded ${isDarkMode ? 'bg-slate-900/60 text-blue-400/80' : 'bg-blue-50/50 text-blue-700/80'}`}>
                                  {emergency.location?.address?.city || emergency.userProfile?.city}
                                </span>
                              )}
                              {(emergency.location?.address?.neighborhood || emergency.userProfile?.neighborhood) && (
                                <span className={`text-[9px] font-black uppercase tracking-tighter px-1.5 py-0.5 rounded ${isDarkMode ? 'bg-slate-900/60 text-slate-500' : 'bg-slate-100/50 text-slate-600'}`}>
                                  {emergency.location?.address?.neighborhood || emergency.userProfile?.neighborhood}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Columna 5: Acciones */}
                        <div className="md:col-span-2 md:text-right flex items-center justify-between md:justify-end gap-2">
                          <button
                            onClick={(e: React.MouseEvent) => {
                              e.stopPropagation();
                              handleViewDetails(emergency);
                            }}
                            className={`px-4 py-1.5 rounded-xl border font-black text-[9px] tracking-[0.2em] transition-all flex items-center space-x-2 ${isDarkMode
                              ? 'bg-blue-500/10 border-blue-500/30 text-blue-400 hover:bg-blue-500/20 hover:text-blue-300'
                              : 'bg-white border-slate-200 text-blue-600 hover:bg-slate-50 shadow-sm'
                              }`}
                          >
                            <span>DETALLE</span>
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M9 5l7 7-7 7" /></svg>
                          </button>
                        </div>

                      </div>
                    </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-24 px-4">
                <div className={`w-28 h-28 rounded-3xl flex items-center justify-center mx-auto mb-8 border transition-transform hover:rotate-12 duration-500 ${isDarkMode ? 'bg-white/[0.02] border-white/10 shadow-2xl shadow-black/40' : 'bg-slate-50 border-slate-200 shadow-xl shadow-slate-200/50'}`}>
                  <svg className={`w-12 h-12 ${isDarkMode ? 'text-slate-700' : 'text-slate-300'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                  </svg>
                </div>
                <h3 className={`text-xl font-black uppercase tracking-[0.2em] mb-4 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                  Sin registros operativos
                </h3>
                <p className={`text-sm font-medium max-w-xs mx-auto ${isDarkMode ? 'text-slate-500' : 'text-slate-400'} leading-relaxed`}>
                  No se han encontrado emergencias que coincidan con los criterios de filtrado seleccionados.
                </p>
                <button 
                  onClick={clearFilters}
                  className="mt-8 text-[10px] font-black uppercase tracking-widest text-blue-500 hover:text-blue-400 transition-colors"
                >
                  Ver todos los registros →
                </button>
              </div>
            )}
          </div>

        </div>

        {/* Paginación Avanzada */}
        {pagination.totalItems > 0 && (
          <div className={`p-6 border-t ${isDarkMode ? 'border-white/5 bg-white/[0.02]' : 'border-slate-100 bg-slate-50/50'} flex flex-col md:flex-row items-center justify-between gap-4 mt-6 rounded-[2rem] border shadow-sm`}>
            <div className={`flex items-center space-x-4 text-sm ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>
              <div className="flex items-center space-x-2">
                <span className="text-[10px] font-black uppercase tracking-widest">Mostrar:</span>
                <select
                  value={pagination.limit}
                  onChange={(e) => setPagination({ limit: parseInt(e.target.value), page: 1 })}
                  className={`px-2 py-1 rounded-lg backdrop-blur-md border transition-all duration-200 text-xs font-bold ${isDarkMode ? 'bg-white/5 border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900'} focus:outline-none`}
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </div>
              <span className="text-[10px] font-bold">
                Mostrando {((pagination.page - 1) * pagination.limit) + 1} - {Math.min(pagination.page * pagination.limit, pagination.totalItems)} de {pagination.totalItems}
              </span>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={() => handlePageChange(pagination.page - 1)}
                disabled={pagination.page === 1}
                className={`p-2 rounded-xl border transition-all duration-200 ${pagination.page === 1
                  ? 'opacity-30 cursor-not-allowed'
                  : `hover:scale-105 active:scale-95 ${isDarkMode ? 'bg-white/5 border-white/10 hover:bg-white/10' : 'bg-white border-slate-200 hover:bg-slate-50'}`
                  } ${isDarkMode ? 'text-white' : 'text-slate-900'}`}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
              </button>

              <div className="flex items-center space-x-1">
                {Array.from({ length: Math.min(5, pagination.totalPages) }, (_, i) => {
                  const totalPages = pagination.totalPages;
                  let pageNum = pagination.page;
                  
                  if (totalPages <= 5) pageNum = i + 1;
                  else if (pagination.page <= 3) pageNum = i + 1;
                  else if (pagination.page >= totalPages - 2) pageNum = totalPages - 4 + i;
                  else pageNum = pagination.page - 2 + i;

                  if (pageNum < 1 || pageNum > totalPages) return null;

                  return (
                    <button
                      key={pageNum}
                      onClick={() => handlePageChange(pageNum)}
                      className={`w-9 h-9 rounded-xl border transition-all duration-200 text-[11px] font-black ${pagination.page === pageNum
                        ? 'bg-blue-500 border-blue-500 text-white shadow-lg shadow-blue-500/30'
                        : `hover:scale-105 ${isDarkMode ? 'bg-white/5 border-white/10 hover:bg-white/10' : 'bg-white border-slate-200 hover:bg-slate-50'} ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`
                        }`}
                    >
                      {pageNum}
                    </button>
                  );
                })}
              </div>

              <button
                onClick={() => handlePageChange(pagination.page + 1)}
                disabled={pagination.page >= pagination.totalPages}
                className={`p-2 rounded-xl border transition-all duration-200 ${pagination.page >= pagination.totalPages
                  ? 'opacity-30 cursor-not-allowed'
                  : `hover:scale-105 active:scale-95 ${isDarkMode ? 'bg-white/5 border-white/10 hover:bg-white/10' : 'bg-white border-slate-200 hover:bg-slate-50'}`
                  } ${isDarkMode ? 'text-white' : 'text-slate-900'}`}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
              </button>
            </div>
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
