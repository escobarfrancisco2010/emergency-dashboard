import React from 'react';
import { Emergency } from '../services/WebSocketService';
import { useTheme } from '../contexts/ThemeContext';
import { getThemeColors, getThemeClasses } from '../utils/themeUtils';

interface EmergencyDetailsModalProps {
  emergency: Emergency | null;
  isOpen: boolean;
  onClose: () => void;
  onAction?: (action: string, data?: any) => void;
}

const EmergencyDetailsModal: React.FC<EmergencyDetailsModalProps> = ({ 
  emergency, 
  isOpen, 
  onClose,
  onAction 
}) => {
  const { isDarkMode } = useTheme();
  const colors = getThemeColors(isDarkMode);
  const classes = getThemeClasses(isDarkMode);

  if (!isOpen || !emergency) {
    return null;
  }

  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleString('es-ES', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'text-red-500';
      case 'resolved': return 'text-green-500';
      case 'cancelled': return 'text-gray-500';
      default: return 'text-gray-500';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active': return '🚨';
      case 'resolved': return '✅';
      case 'cancelled': return '❌';
      default: return '❓';
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className={`${classes.bgPrimary} rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto border ${classes.borderPrimary} custom-scrollbar`}>
        <div className="flex justify-between items-center mb-4">
          <h2 className={`text-2xl font-bold ${classes.textPrimary}`}>
            Detalles de Emergencia
          </h2>
          <button
            onClick={onClose}
            className={`${classes.textSecondary} ${classes.hoverText} text-2xl`}
          >
            ×
          </button>
        </div>

        <div className="space-y-4">
          {/* ID y Estado */}
          <div className="flex justify-between items-center">
            <div>
              <span className={`text-sm ${classes.textSecondary}`}>ID:</span>
              <span className={`ml-2 font-mono text-lg ${classes.textPrimary}`}>{emergency.id}</span>
            </div>
            <div className={`flex items-center ${getStatusColor(emergency.status)}`}>
              <span className="text-2xl mr-2">{getStatusIcon(emergency.status)}</span>
              <span className="font-semibold uppercase">{emergency.status}</span>
            </div>
          </div>

          {/* Tipo de Activación */}
          <div>
            <span className={`text-sm ${classes.textSecondary}`}>Tipo de Activación:</span>
            <span className={`ml-2 font-semibold ${classes.textPrimary}`}>{emergency.triggerType}</span>
          </div>

          {/* Timestamps */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <span className={`text-sm ${classes.textSecondary}`}>Activada:</span>
              <div className={`font-mono text-sm ${classes.textPrimary}`}>{formatTime(emergency.activatedAt)}</div>
            </div>
            <div>
              <span className={`text-sm ${classes.textSecondary}`}>Última Actualización:</span>
              <div className={`font-mono text-sm ${classes.textPrimary}`}>{formatTime(emergency.lastLocationUpdate)}</div>
            </div>
            {emergency.resolvedAt && (
              <div>
                <span className={`text-sm ${classes.textSecondary}`}>Resuelta:</span>
                <div className={`font-mono text-sm ${classes.textPrimary}`}>{formatTime(emergency.resolvedAt)}</div>
              </div>
            )}
            {emergency.cancelledAt && (
              <div>
                <span className={`text-sm ${classes.textSecondary}`}>Cancelada:</span>
                <div className={`font-mono text-sm ${classes.textPrimary}`}>{formatTime(emergency.cancelledAt)}</div>
              </div>
            )}
          </div>

          {/* Ubicación */}
          {emergency.location && (
            <div>
              <span className={`text-sm ${classes.textSecondary}`}>Ubicación:</span>
              <div className={`${classes.bgSecondary} p-3 rounded mt-1 border ${classes.borderPrimary}`}>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <span className={`font-semibold ${classes.textPrimary}`}>Latitud:</span>
                    <span className={`ml-2 font-mono ${classes.textPrimary}`}>{emergency.location.latitude || 'N/A'}</span>
                  </div>
                  <div>
                    <span className={`font-semibold ${classes.textPrimary}`}>Longitud:</span>
                    <span className={`ml-2 font-mono ${classes.textPrimary}`}>{emergency.location.longitude || 'N/A'}</span>
                  </div>
                  {emergency.location.accuracy && (
                    <div>
                      <span className={`font-semibold ${classes.textPrimary}`}>Precisión:</span>
                      <span className={`ml-2 font-mono ${classes.textPrimary}`}>{emergency.location.accuracy}m</span>
                    </div>
                  )}
                </div>
                {emergency.location.address && (
                  <div className="mt-2">
                    <span className={`font-semibold ${classes.textPrimary}`}>Dirección:</span>
                    <div className={`ml-2 text-sm ${classes.textPrimary}`}>
                      {typeof emergency.location.address === 'string' 
                        ? emergency.location.address 
                        : (
                          <div className="space-y-1">
                            {emergency.location.address.fullAddress && (
                              <div className={`font-medium ${classes.textPrimary}`}>{emergency.location.address.fullAddress}</div>
                            )}
                            <div className="grid grid-cols-1 gap-1 text-xs">
                              {emergency.location.address.street && (
                                <div className={classes.textSecondary}>Calle: {emergency.location.address.street}</div>
                              )}
                              {emergency.location.address.neighborhood && (
                                <div className={classes.textSecondary}>Barrio: {emergency.location.address.neighborhood}</div>
                              )}
                              {emergency.location.address.city && (
                                <div className={classes.textSecondary}>Ciudad: {emergency.location.address.city}</div>
                              )}
                              {emergency.location.address.state && (
                                <div className={classes.textSecondary}>Estado: {emergency.location.address.state}</div>
                              )}
                              {emergency.location.address.country && (
                                <div className={classes.textSecondary}>País: {emergency.location.address.country}</div>
                              )}
                              {emergency.location.address.postalCode && (
                                <div className={classes.textSecondary}>Código Postal: {emergency.location.address.postalCode}</div>
                              )}
                            </div>
                          </div>
                        )
                      }
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

                     {/* Perfil del Usuario */}
           {emergency.userProfile && Object.keys(emergency.userProfile).length > 0 && (
             <div>
               <span className={`text-sm ${classes.textSecondary}`}>Información del Usuario:</span>
               <div className={`${classes.bgSecondary} p-3 rounded mt-1 border ${classes.borderPrimary}`}>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                   {emergency.userProfile.name && (
                     <div>
                       <span className={`font-semibold ${classes.textPrimary}`}>Nombre:</span>
                       <span className={`ml-2 ${classes.textPrimary}`}>{emergency.userProfile.name}</span>
                     </div>
                   )}
                   {emergency.userProfile.phone && (
                     <div>
                       <span className={`font-semibold ${classes.textPrimary}`}>Teléfono:</span>
                       <span className={`ml-2 ${classes.textPrimary}`}>{emergency.userProfile.phone}</span>
                     </div>
                   )}
                   {emergency.userProfile.email && (
                     <div>
                       <span className={`font-semibold ${classes.textPrimary}`}>Email:</span>
                       <span className={`ml-2 ${classes.textPrimary}`}>{emergency.userProfile.email}</span>
                     </div>
                   )}
                 </div>
               </div>
             </div>
           )}

                     {/* Contactos de Emergencia */}
           {emergency.contacts && emergency.contacts.length > 0 && (
             <div>
               <span className={`text-sm ${classes.textSecondary}`}>Contactos de Emergencia:</span>
               <div className={`${classes.bgSecondary} p-3 rounded mt-1 border ${classes.borderPrimary}`}>
                 {emergency.contacts.map((contact, index) => (
                   <div key={index} className="mb-2 last:mb-0">
                     <div className={`font-semibold ${classes.textPrimary}`}>{contact.name || 'Sin nombre'}</div>
                     <div className={`text-sm ${classes.textSecondary}`}>{contact.phone || 'Sin teléfono'}</div>
                     {contact.relationship && (
                       <div className={`text-xs ${classes.textTertiary}`}>{contact.relationship}</div>
                     )}
                   </div>
                 ))}
               </div>
             </div>
           )}

           {/* Notas de Resolución */}
           {emergency.resolutionNotes && (
             <div>
               <span className={`text-sm ${classes.textSecondary}`}>Notas de Resolución:</span>
               <div className={`${isDarkMode ? 'bg-green-900' : 'bg-green-50'} p-3 rounded mt-1 border ${isDarkMode ? 'border-green-700' : 'border-green-200'}`}>
                 <p className={`text-sm ${isDarkMode ? 'text-green-100' : 'text-green-800'}`}>{emergency.resolutionNotes}</p>
               </div>
             </div>
           )}

           {/* Razón de Cancelación */}
           {emergency.cancellationReason && (
             <div>
               <span className={`text-sm ${classes.textSecondary}`}>Razón de Cancelación:</span>
               <div className={`${isDarkMode ? 'bg-red-900' : 'bg-red-50'} p-3 rounded mt-1 border ${isDarkMode ? 'border-red-700' : 'border-red-200'}`}>
                 <p className={`text-sm ${isDarkMode ? 'text-red-100' : 'text-red-800'}`}>{emergency.cancellationReason}</p>
               </div>
             </div>
           )}
        </div>

        <div className="mt-6 flex justify-end space-x-3">
          {/* Botones de Acción solo para emergencias activas */}
          {emergency.status === 'active' && onAction && (
            <>
              <button
                onClick={() => onAction('resolve', { emergencyId: emergency.id, notes: 'Resuelta desde dashboard' })}
                className="bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600 transition-colors flex items-center space-x-2"
              >
                <span>✅</span>
                <span>Resolver</span>
              </button>
              <button
                onClick={() => onAction('cancel', { emergencyId: emergency.id, notes: 'Cancelada desde dashboard' })}
                className="bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600 transition-colors flex items-center space-x-2"
              >
                <span>❌</span>
                <span>Cancelar</span>
              </button>
              <button
                onClick={() => onAction('attend', { emergencyId: emergency.id, notes: 'En proceso de atención' })}
                className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 transition-colors flex items-center space-x-2"
              >
                <span>👨‍⚕️</span>
                <span>Atender</span>
              </button>
            </>
          )}
          <button
            onClick={onClose}
            className="bg-gray-500 text-white px-4 py-2 rounded hover:bg-gray-600 transition-colors"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};

export default EmergencyDetailsModal;
