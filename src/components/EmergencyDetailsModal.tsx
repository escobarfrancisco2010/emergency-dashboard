import React from 'react';
import { Emergency } from '../services/WebSocketService';
import { useTheme } from '../contexts/ThemeContext';
import { getThemeClasses } from '../utils/themeUtils';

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

               {/* Debug Info - Solo en desarrollo */}
               {process.env.NODE_ENV === 'development' && (
                 <div className="text-xs text-gray-500 bg-gray-100 dark:bg-gray-800 p-2 rounded mt-1 mb-2">
                   <strong>Debug - Perfil de Usuario:</strong><br/>
                   Keys disponibles: {Object.keys(emergency.userProfile).join(', ')}<br/>
                   emergencyContactName: {emergency.userProfile.emergencyContactName ? '✅' : '❌'}<br/>
                   emergencyContactPhone: {emergency.userProfile.emergencyContactPhone ? '✅' : '❌'}
                 </div>
               )}
               <div className={`${classes.bgSecondary} p-4 rounded mt-1 border ${classes.borderPrimary} space-y-3`}>

                 {/* Información Personal Básica */}
                 {(emergency.userProfile.firstName || emergency.userProfile.lastName || emergency.userProfile.fullName) && (
                   <div>
                     <div className={`text-sm font-semibold ${classes.textPrimary} mb-2`}>📋 Datos Personales:</div>
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                       {emergency.userProfile.firstName && (
                         <div>
                           <span className={`font-medium ${classes.textSecondary}`}>Nombre:</span>
                           <span className={`ml-2 ${classes.textPrimary}`}>{emergency.userProfile.firstName}</span>
                         </div>
                       )}
                       {emergency.userProfile.lastName && (
                         <div>
                           <span className={`font-medium ${classes.textSecondary}`}>Apellido:</span>
                           <span className={`ml-2 ${classes.textPrimary}`}>{emergency.userProfile.lastName}</span>
                         </div>
                       )}
                       {emergency.userProfile.fullName && !emergency.userProfile.firstName && !emergency.userProfile.lastName && (
                         <div>
                           <span className={`font-medium ${classes.textSecondary}`}>Nombre Completo:</span>
                           <span className={`ml-2 ${classes.textPrimary}`}>{emergency.userProfile.fullName}</span>
                         </div>
                       )}
                       {emergency.userProfile.documentNumber && (
                         <div>
                           <span className={`font-medium ${classes.textSecondary}`}>CI:</span>
                           <span className={`ml-2 font-mono ${classes.textPrimary}`}>{emergency.userProfile.documentNumber}</span>
                         </div>
                       )}
                       {emergency.userProfile.dateOfBirth && (
                         <div>
                           <span className={`font-medium ${classes.textSecondary}`}>Fecha Nacimiento:</span>
                           <span className={`ml-2 ${classes.textPrimary}`}>{emergency.userProfile.dateOfBirth}</span>
                         </div>
                       )}
                     </div>
                   </div>
                 )}

                 {/* Información de Contacto */}
                 {(emergency.userProfile.phoneNumber || emergency.userProfile.email || emergency.userProfile.address) && (
                   <div>
                     <div className={`text-sm font-semibold ${classes.textPrimary} mb-2`}>📞 Información de Contacto:</div>
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                       {emergency.userProfile.phoneNumber && (
                         <div>
                           <span className={`font-medium ${classes.textSecondary}`}>Teléfono:</span>
                           <span className={`ml-2 font-mono ${classes.textPrimary}`}>{emergency.userProfile.phoneNumber}</span>
                         </div>
                       )}
                       {emergency.userProfile.email && (
                         <div>
                           <span className={`font-medium ${classes.textSecondary}`}>Email:</span>
                           <span className={`ml-2 ${classes.textPrimary}`}>{emergency.userProfile.email}</span>
                         </div>
                       )}
                       {emergency.userProfile.address && (
                         <div className="md:col-span-2">
                           <span className={`font-medium ${classes.textSecondary}`}>Dirección:</span>
                           <span className={`ml-2 ${classes.textPrimary}`}>{emergency.userProfile.address}</span>
                         </div>
                       )}
                     </div>
                   </div>
                 )}

                 {/* Contacto de Emergencia del Perfil */}
                 {(emergency.userProfile.emergencyContactName || emergency.userProfile.emergencyContactPhone) && (
                   <div>
                     <div className={`text-sm font-semibold ${classes.textPrimary} mb-2`}>🚨 Contacto de Emergencia (Perfil):</div>
                     <div className={`${isDarkMode ? 'bg-orange-900/50' : 'bg-orange-50'} p-3 rounded border ${isDarkMode ? 'border-orange-700' : 'border-orange-200'}`}>
                       <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                         {emergency.userProfile.emergencyContactName && (
                           <div>
                             <span className={`font-medium ${classes.textSecondary}`}>Nombre:</span>
                             <span className={`ml-2 ${classes.textPrimary}`}>{emergency.userProfile.emergencyContactName}</span>
                           </div>
                         )}
                         {emergency.userProfile.emergencyContactPhone && (
                           <div>
                             <span className={`font-medium ${classes.textSecondary}`}>Teléfono:</span>
                             <span className={`ml-2 font-mono ${classes.textPrimary}`}>{emergency.userProfile.emergencyContactPhone}</span>
                           </div>
                         )}
                       </div>
                     </div>
                   </div>
                 )}


                 {/* Información Médica (si existe) */}
                 {(emergency.userProfile.medicalInfo || emergency.userProfile.bloodType || emergency.userProfile.allergies || emergency.userProfile.medications) && (
                   <div>
                     <div className={`text-sm font-semibold ${classes.textPrimary} mb-2`}>🏥 Información Médica:</div>
                     <div className="space-y-2">
                       {emergency.userProfile.medicalInfo && (
                         <div className="text-sm">
                           <span className={`font-medium ${classes.textSecondary}`}>Resumen Médico:</span>
                           <div className={`ml-2 mt-1 p-2 rounded text-xs ${isDarkMode ? 'bg-blue-900/50' : 'bg-blue-50'} border ${isDarkMode ? 'border-blue-700' : 'border-blue-200'}`}>
                             {emergency.userProfile.medicalInfo}
                           </div>
                         </div>
                       )}
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                         {emergency.userProfile.bloodType && (
                           <div>
                             <span className={`font-medium ${classes.textSecondary}`}>Tipo de Sangre:</span>
                             <span className={`ml-2 font-semibold text-red-500`}>{emergency.userProfile.bloodType}</span>
                           </div>
                         )}
                         {emergency.userProfile.allergies && (
                           <div>
                             <span className={`font-medium ${classes.textSecondary}`}>Alergias:</span>
                             <span className={`ml-2 ${classes.textPrimary}`}>{emergency.userProfile.allergies}</span>
                           </div>
                         )}
                         {emergency.userProfile.medications && (
                           <div className="md:col-span-2">
                             <span className={`font-medium ${classes.textSecondary}`}>Medicamentos:</span>
                             <span className={`ml-2 ${classes.textPrimary}`}>{emergency.userProfile.medications}</span>
                           </div>
                         )}
                         {emergency.userProfile.medicalConditions && (
                           <div className="md:col-span-2">
                             <span className={`font-medium ${classes.textSecondary}`}>Condiciones Médicas:</span>
                             <span className={`ml-2 ${classes.textPrimary}`}>{emergency.userProfile.medicalConditions}</span>
                           </div>
                         )}
                         {emergency.userProfile.doctorName && (
                           <div>
                             <span className={`font-medium ${classes.textSecondary}`}>Doctor:</span>
                             <span className={`ml-2 ${classes.textPrimary}`}>{emergency.userProfile.doctorName}</span>
                           </div>
                         )}
                         {emergency.userProfile.doctorContact && (
                           <div>
                             <span className={`font-medium ${classes.textSecondary}`}>Contacto Doctor:</span>
                             <span className={`ml-2 font-mono ${classes.textPrimary}`}>{emergency.userProfile.doctorContact}</span>
                           </div>
                         )}
                       </div>
                     </div>
                   </div>
                 )}

                 {/* Compatibilidad hacia atrás - campos antiguos */}
                 {emergency.userProfile.name && !emergency.userProfile.firstName && !emergency.userProfile.lastName && !emergency.userProfile.fullName && (
                   <div className={`text-xs ${classes.textTertiary} border-t pt-2 ${classes.borderPrimary}`}>
                     <div className={`font-medium ${classes.textSecondary} mb-1`}>📋 Datos antiguos (compatibilidad):</div>
                     <div>
                       <span className={`font-medium ${classes.textSecondary}`}>Nombre:</span>
                       <span className={`ml-2 ${classes.textPrimary}`}>{emergency.userProfile.name}</span>
                     </div>
                   {emergency.userProfile.phone && (
                     <div>
                         <span className={`font-medium ${classes.textSecondary}`}>Teléfono:</span>
                       <span className={`ml-2 ${classes.textPrimary}`}>{emergency.userProfile.phone}</span>
                     </div>
                   )}
                     </div>
                 )}
               </div>
             </div>
           )}

          {/* Perfil Médico */}
          {emergency.medicalProfile && Object.keys(emergency.medicalProfile).length > 0 && (
            <div>
              <span className={`text-sm ${classes.textSecondary}`}>Perfil Médico:</span>
              <div className={`${classes.bgSecondary} p-4 rounded mt-1 border ${classes.borderPrimary} space-y-3`}>
                
                {/* Información Personal Médica */}
                {(emergency.medicalProfile.fullName || emergency.medicalProfile.age) && (
                  <div>
                    <div className={`text-sm font-semibold ${classes.textPrimary} mb-2`}>👤 Datos Personales:</div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                      {emergency.medicalProfile.fullName && (
                        <div>
                          <span className={`font-medium ${classes.textSecondary}`}>Nombre Completo:</span>
                          <span className={`ml-2 ${classes.textPrimary}`}>{emergency.medicalProfile.fullName}</span>
                        </div>
                      )}
                      {emergency.medicalProfile.age && (
                        <div>
                          <span className={`font-medium ${classes.textSecondary}`}>Edad:</span>
                          <span className={`ml-2 ${classes.textPrimary}`}>{emergency.medicalProfile.age}</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Información Médica Crítica */}
                {(emergency.medicalProfile.bloodType || emergency.medicalProfile.allergies || emergency.medicalProfile.medicalConditions) && (
                  <div>
                    <div className={`text-sm font-semibold ${classes.textPrimary} mb-2`}>🏥 Información Médica Crítica:</div>
                    <div className="space-y-2">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                        {emergency.medicalProfile.bloodType && (
                          <div>
                            <span className={`font-medium ${classes.textSecondary}`}>Tipo de Sangre:</span>
                            <span className={`ml-2 font-semibold text-red-500`}>{emergency.medicalProfile.bloodType}</span>
                          </div>
                        )}
                        {emergency.medicalProfile.allergies && (
                          <div className="md:col-span-2">
                            <span className={`font-medium ${classes.textSecondary}`}>Alergias:</span>
                            <div className={`ml-2 mt-1 p-2 rounded text-xs ${isDarkMode ? 'bg-red-900/50' : 'bg-red-50'} border ${isDarkMode ? 'border-red-700' : 'border-red-200'}`}>
                              {emergency.medicalProfile.allergies}
                            </div>
                          </div>
                        )}
                        {emergency.medicalProfile.medicalConditions && (
                          <div className="md:col-span-2">
                            <span className={`font-medium ${classes.textSecondary}`}>Condiciones Médicas:</span>
                            <div className={`ml-2 mt-1 p-2 rounded text-xs ${isDarkMode ? 'bg-orange-900/50' : 'bg-orange-50'} border ${isDarkMode ? 'border-orange-700' : 'border-orange-200'}`}>
                              {emergency.medicalProfile.medicalConditions}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Medicamentos */}
                {emergency.medicalProfile.medications && (
                  <div>
                    <div className={`text-sm font-semibold ${classes.textPrimary} mb-2`}>💊 Medicamentos:</div>
                    <div className={`ml-2 p-2 rounded text-xs ${isDarkMode ? 'bg-blue-900/50' : 'bg-blue-50'} border ${isDarkMode ? 'border-blue-700' : 'border-blue-200'}`}>
                      {emergency.medicalProfile.medications}
                    </div>
                  </div>
                )}

                {/* Información de Seguro y Doctor */}
                {(emergency.medicalProfile.insuranceInfo || emergency.medicalProfile.doctorName || emergency.medicalProfile.doctorContact) && (
                  <div>
                    <div className={`text-sm font-semibold ${classes.textPrimary} mb-2`}>🏥 Información de Seguro y Doctor:</div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                      {emergency.medicalProfile.insuranceInfo && (
                        <div className="md:col-span-2">
                          <span className={`font-medium ${classes.textSecondary}`}>Seguro Médico:</span>
                          <span className={`ml-2 ${classes.textPrimary}`}>{emergency.medicalProfile.insuranceInfo}</span>
                        </div>
                      )}
                      {emergency.medicalProfile.doctorName && (
                        <div>
                          <span className={`font-medium ${classes.textSecondary}`}>Doctor:</span>
                          <span className={`ml-2 ${classes.textPrimary}`}>{emergency.medicalProfile.doctorName}</span>
                        </div>
                      )}
                      {emergency.medicalProfile.doctorContact && (
                        <div>
                          <span className={`font-medium ${classes.textSecondary}`}>Contacto Doctor:</span>
                          <span className={`ml-2 font-mono ${classes.textPrimary}`}>{emergency.medicalProfile.doctorContact}</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Contacto de Emergencia Médico */}
                {emergency.medicalProfile.emergencyContact && (
                  <div>
                    <div className={`text-sm font-semibold ${classes.textPrimary} mb-2`}>🚨 Contacto de Emergencia Médico:</div>
                    <div className={`${isDarkMode ? 'bg-red-900/50' : 'bg-red-50'} p-3 rounded border ${isDarkMode ? 'border-red-700' : 'border-red-200'}`}>
                      <div className="text-sm">
                        <span className={`font-medium ${classes.textSecondary}`}>Contacto:</span>
                        <span className={`ml-2 ${classes.textPrimary}`}>{emergency.medicalProfile.emergencyContact}</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Notas Adicionales */}
                {emergency.medicalProfile.additionalNotes && (
                  <div>
                    <div className={`text-sm font-semibold ${classes.textPrimary} mb-2`}>📝 Notas Adicionales:</div>
                    <div className={`ml-2 p-2 rounded text-xs ${isDarkMode ? 'bg-gray-700/50' : 'bg-gray-100'} border ${isDarkMode ? 'border-gray-600' : 'border-gray-300'}`}>
                      {emergency.medicalProfile.additionalNotes}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Contactos de Emergencia */}
           {(emergency.contacts && emergency.contacts.length > 0) || emergency.userProfile?.emergencyContactName || emergency.userProfile?.emergencyContactPhone ? (
             <div>
               <span className={`text-sm ${classes.textSecondary}`}>Contactos de Emergencia:</span>
               <div className={`${classes.bgSecondary} p-3 rounded mt-1 border ${classes.borderPrimary} space-y-3`}>

                 {/* Debug Info - Solo en desarrollo */}
                 {process.env.NODE_ENV === 'development' && (
                   <div className="text-xs text-gray-500 bg-gray-100 dark:bg-gray-800 p-2 rounded mb-2">
                     <strong>Debug Info:</strong><br/>
                     userProfile existe: {emergency.userProfile ? '✅' : '❌'}<br/>
                     emergencyContactName: "{emergency.userProfile?.emergencyContactName || 'N/A'}"<br/>
                     emergencyContactPhone: "{emergency.userProfile?.emergencyContactPhone || 'N/A'}"<br/>
                     contacts total: {emergency.contacts?.length || 0}<br/>
                     contacts válidos: {emergency.contacts?.filter(c => c.phone && c.phone.trim() !== '').length || 0}
                   </div>
                 )}

                 {/* Contacto de Emergencia del Perfil */}
                 {(emergency.userProfile?.emergencyContactName || emergency.userProfile?.emergencyContactPhone) && (
                   <div className={`${isDarkMode ? 'bg-orange-900/30' : 'bg-orange-50'} p-3 rounded border ${isDarkMode ? 'border-orange-700' : 'border-orange-200'}`}>
                     <div className="text-sm">
                       <div className={`font-semibold ${classes.textPrimary} mb-1`}>
                         🚨 {emergency.userProfile.emergencyContactName || 'Contacto de Emergencia'}
                       </div>
                       {emergency.userProfile.emergencyContactPhone && (
                         <div className={`text-sm ${classes.textSecondary} font-mono`}>
                           📞 {emergency.userProfile.emergencyContactPhone}
                         </div>
                       )}
                       {!emergency.userProfile.emergencyContactPhone && (
                         <div className={`text-sm ${classes.textTertiary} font-mono`}>
                           📞 Sin número de teléfono
                         </div>
                       )}
                       <div className={`text-xs ${classes.textTertiary} mt-1`}>
                         Configurado en perfil de usuario
                       </div>
                     </div>
                   </div>
                 )}

                 {/* Contactos enviados por SMS - Solo mostrar si tienen teléfono válido */}
                 {emergency.contacts && emergency.contacts.length > 0 && emergency.contacts.some(contact => contact.phone && contact.phone.trim() !== '') && (
                   <div>
                     <div className={`text-sm font-semibold ${classes.textSecondary} mb-2`}>
                       📱 Contactos notificados por SMS:
                     </div>
                 {emergency.contacts
                   .filter(contact => contact.phone && contact.phone.trim() !== '')
                   .map((contact, index) => (
                   <div key={index} className="mb-2 last:mb-0">
                     <div className={`font-semibold ${classes.textPrimary}`}>{contact.name || 'Sin nombre'}</div>
                     <div className={`text-sm ${classes.textSecondary} font-mono`}>📞 {contact.phone}</div>
                     {contact.relationship && (
                       <div className={`text-xs ${classes.textTertiary}`}>{contact.relationship}</div>
                     )}
                   </div>
                 ))}
                   </div>
                 )}

                 {/* Mensaje cuando no hay contactos válidos de ninguno de los tipos */}
                 {(!emergency.contacts || emergency.contacts.filter(c => c.phone && c.phone.trim() !== '').length === 0) && !emergency.userProfile?.emergencyContactName && !emergency.userProfile?.emergencyContactPhone && (
                   <div className="text-center py-4">
                     <div className={`text-sm ${classes.textTertiary}`}>
                       No hay contactos de emergencia con teléfono válido
                     </div>
                   </div>
                 )}
               </div>
             </div>
           ) : null}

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
