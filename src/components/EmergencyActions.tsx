import React, { useState } from 'react';
import { Emergency } from '../types';
import { useTheme } from '../contexts/ThemeContext';
import { parseDate } from '../utils/dateUtils';
import { getThemeColors, getThemeClasses } from '../utils/themeUtils';

interface EmergencyActionsProps {
  emergency: Emergency;
  onAction: (action: string, data?: any) => void;
  onClose: () => void;
  isOpen: boolean;
}

const EmergencyActions: React.FC<EmergencyActionsProps> = ({ 
  emergency, 
  onAction, 
  onClose,
  isOpen 
}) => {
  const { isDarkMode } = useTheme();
  const colors = getThemeColors(isDarkMode);
  const classes = getThemeClasses(isDarkMode);

  const [action, setAction] = useState<string>('');
  const [notes, setNotes] = useState('');
  const [operator, setOperator] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen || !emergency) {
    return null;
  }

  const handleSubmit = async () => {
    if (!action) return;
    
    setIsSubmitting(true);
    
    try {
      const actionData = {
        emergencyId: emergency.id,
        action: action,
        notes: notes,
        operator: operator,
        timestamp: new Date().toISOString()
      };
      
      await onAction(action, actionData);
      onClose();
    } catch (error) {
      console.error('Error ejecutando acción:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getActionColor = (actionType: string) => {
    switch (actionType) {
      case 'resolve': return 'bg-green-500 hover:bg-green-600';
      case 'cancel': return 'bg-red-500 hover:bg-red-600';
      case 'attend': return 'bg-orange-500 hover:bg-orange-600';
      case 'assign': return 'bg-purple-500 hover:bg-purple-600';
      default: return 'bg-gray-500 hover:bg-gray-600';
    }
  };

  const actions = [
    {
      id: 'resolve',
      label: 'Resolver Emergencia',
      description: 'Marcar como resuelta y cerrar',
      icon: '✅',
      color: 'green'
    },
    {
      id: 'cancel',
      label: 'Cancelar Emergencia',
      description: 'Marcar como cancelada',
      icon: '❌',
      color: 'red'
    },
    {
      id: 'attend',
      label: 'Atender Emergencia',
      description: 'Marcar como en proceso de atención',
      icon: '👨‍⚕️',
      color: 'blue'
    },
    {
      id: 'assign',
      label: 'Asignar Operador',
      description: 'Asignar a un operador específico',
      icon: '👤',
      color: 'purple'
    }
  ];

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className={`${classes.bgPrimary} rounded-lg p-6 max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto border ${classes.borderPrimary} custom-scrollbar`}>
        <div className="flex justify-between items-center mb-4">
          <h2 className={`text-xl font-bold ${classes.textPrimary}`}>
            Gestionar Emergencia
          </h2>
          <button
            onClick={onClose}
            className={`${classes.textSecondary} ${classes.hoverText} text-2xl`}
          >
            ×
          </button>
        </div>

        <div className="space-y-4">
          {/* Información de la Emergencia */}
          <div className={`${classes.bgSecondary} p-3 rounded border ${classes.borderPrimary}`}>
            <div className={`text-sm ${classes.textSecondary}`}>Emergencia #{emergency.id.split('_').slice(1).join('_')}</div>
            <div className={`font-semibold ${classes.textPrimary}`}>{emergency.triggerType}</div>
            <div className={`text-xs ${classes.textTertiary}`}>
              Activada: {parseDate(emergency.activatedAt).toLocaleString('es-ES')}
            </div>
          </div>

          {/* Selección de Acción */}
          <div>
            <label className={`block text-sm font-medium ${classes.textPrimary} mb-2`}>
              Seleccionar Acción:
            </label>
            <div className="grid grid-cols-1 gap-2">
              {actions.map((actionItem) => (
                <button
                  key={actionItem.id}
                  onClick={() => setAction(actionItem.id)}
                  className={`p-3 rounded-lg border transition-all duration-200 text-left ${
                    action === actionItem.id
                      ? `${getActionColor(actionItem.id)} text-white border-transparent`
                      : `${classes.borderPrimary} ${classes.bgSecondary} ${classes.textPrimary} hover:bg-opacity-80`
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <span className="text-xl">{actionItem.icon}</span>
                    <div>
                      <div className="font-semibold">{actionItem.label}</div>
                      <div className={`text-xs ${action === actionItem.id ? 'text-white/80' : classes.textSecondary}`}>
                        {actionItem.description}
                      </div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Campo de Operador (para asignación) */}
          {action === 'assign' && (
            <div>
              <label className={`block text-sm font-medium ${classes.textPrimary} mb-2`}>
                Operador Asignado:
              </label>
              <input
                type="text"
                value={operator}
                onChange={(e) => setOperator(e.target.value)}
                placeholder="Nombre del operador"
                className={`w-full p-2 rounded border ${classes.borderPrimary} ${classes.bgSecondary} ${classes.textPrimary} focus:outline-none focus:ring-2 focus:ring-blue-500`}
              />
            </div>
          )}

          {/* Campo de Notas */}
          <div>
            <label className={`block text-sm font-medium ${classes.textPrimary} mb-2`}>
              Notas Adicionales:
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Agregar notas sobre la acción realizada..."
              rows={3}
              className={`w-full p-2 rounded border ${classes.borderPrimary} ${classes.bgSecondary} ${classes.textPrimary} focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none`}
            />
          </div>

          {/* Botones de Acción */}
          <div className="flex space-x-3 pt-4">
            <button
              onClick={onClose}
              className={`flex-1 px-4 py-2 rounded border ${classes.borderPrimary} ${classes.bgSecondary} ${classes.textPrimary} hover:bg-opacity-80 transition-colors`}
            >
              Cancelar
            </button>
            <button
              onClick={handleSubmit}
              disabled={!action || isSubmitting}
              className={`flex-1 px-4 py-2 rounded text-white transition-colors ${
                action && !isSubmitting
                  ? getActionColor(action)
                  : 'bg-gray-400 cursor-not-allowed'
              }`}
            >
              {isSubmitting ? 'Procesando...' : 'Ejecutar Acción'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmergencyActions;
