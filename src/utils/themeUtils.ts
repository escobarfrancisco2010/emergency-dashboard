export const getThemeColors = (isDarkMode: boolean) => {
  return {
    // Colores principales
    primary: isDarkMode ? '#3B82F6' : '#2563EB',
    secondary: isDarkMode ? '#6B7280' : '#4B5563',
    success: isDarkMode ? '#10B981' : '#059669',
    warning: isDarkMode ? '#F59E0B' : '#D97706',
    error: isDarkMode ? '#EF4444' : '#DC2626',
    
    // Colores de fondo
    background: isDarkMode ? '#1F2937' : '#FFFFFF',
    backgroundSecondary: isDarkMode ? '#374151' : '#F9FAFB',
    backgroundTertiary: isDarkMode ? '#4B5563' : '#F3F4F6',
    
    // Colores de texto
    textPrimary: isDarkMode ? '#F9FAFB' : '#020617', // slate-950
    textSecondary: isDarkMode ? '#D1D5DB' : '#334155', // slate-700 (aprox)
    textTertiary: isDarkMode ? '#9CA3AF' : '#64748b',  // slate-500
    
    // Colores de interfaz
    border: isDarkMode ? '#4B5563' : '#E5E7EB',
    separator: isDarkMode ? '#4B5563' : '#E5E7EB',
    shadow: isDarkMode ? 'rgba(0, 0, 0, 0.5)' : 'rgba(0, 0, 0, 0.1)',
    
    // Colores específicos para emergencias
    emergencyBackground: isDarkMode ? '#7F1D1D' : '#FEF2F2',
    emergencyBorder: isDarkMode ? '#DC2626' : '#FECACA',
    emergencyText: isDarkMode ? '#FCA5A5' : '#DC2626',
    
    // Colores de notificación
    notificationBackground: isDarkMode ? '#1E293B' : '#F0F9FF',
    notificationBorder: isDarkMode ? '#3B82F6' : '#BFDBFE',
    notificationText: isDarkMode ? '#93C5FD' : '#1E40AF',
    
    // Colores de éxito
    successBackground: isDarkMode ? '#064E3B' : '#F0FDF4',
    successBorder: isDarkMode ? '#10B981' : '#BBF7D0',
    successText: isDarkMode ? '#6EE7B7' : '#166534',
    
    // Colores de advertencia
    warningBackground: isDarkMode ? '#451A03' : '#FFFBEB',
    warningBorder: isDarkMode ? '#F59E0B' : '#FED7AA',
    warningText: isDarkMode ? '#FCD34D' : '#92400E',
    
    // Colores de información
    infoBackground: isDarkMode ? '#1E3A8A' : '#EFF6FF',
    infoBorder: isDarkMode ? '#3B82F6' : '#BFDBFE',
    infoText: isDarkMode ? '#93C5FD' : '#1E40AF',
  };
};

export const getThemeClasses = (isDarkMode: boolean) => {
  return {
    // Clases de fondo
    bgPrimary: isDarkMode ? 'bg-gray-800' : 'bg-white',
    bgSecondary: isDarkMode ? 'bg-gray-700' : 'bg-gray-50',
    bgTertiary: isDarkMode ? 'bg-gray-600' : 'bg-gray-100',
    
    // Clases de texto
    textPrimary: isDarkMode ? 'text-gray-100' : 'text-slate-950',
    textSecondary: isDarkMode ? 'text-gray-300' : 'text-slate-700',
    textTertiary: isDarkMode ? 'text-gray-400' : 'text-slate-500',
    
    // Clases de borde
    borderPrimary: isDarkMode ? 'border-gray-600' : 'border-gray-200',
    borderSecondary: isDarkMode ? 'border-gray-500' : 'border-gray-300',
    
    // Clases de hover
    hoverBg: isDarkMode ? 'hover:bg-gray-700' : 'hover:bg-gray-50',
    hoverText: isDarkMode ? 'hover:text-gray-100' : 'hover:text-gray-900',
  };
};
