import { getAuthHeaders } from '../utils/apiUtils';

const SETTINGS_URL = '/api/settings';

export const settingsService = {
  /**
   * Obtiene todas las configuraciones del sistema
   */
  getSettings: async () => {
    try {
      const response = await fetch(SETTINGS_URL, { headers: getAuthHeaders() });
      if (!response.ok) throw new Error('Failed to fetch settings');
      return await response.json();
    } catch (error) {
      console.error('Error fetching settings:', error);
      throw error;
    }
  },

  /**
   * Obtiene una configuración específica
   */
  getSetting: async (key: string) => {
    try {
      const response = await fetch(`${SETTINGS_URL}/${key}`, { headers: getAuthHeaders() });
      if (!response.ok) throw new Error('Failed to fetch setting');
      return await response.json();
    } catch (error) {
      console.error(`Error fetching setting ${key}:`, error);
      throw error;
    }
  },

  /**
   * Actualiza una configuración
   */
  updateSetting: async (key: string, value: any) => {
    try {
      const response = await fetch(`${SETTINGS_URL}/${key}`, {
        method: 'PUT',
        headers: {
          ...getAuthHeaders(),
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ value })
      });
      if (!response.ok) throw new Error('Failed to update setting');
      return await response.json();
    } catch (error) {
      console.error(`Error updating setting ${key}:`, error);
      throw error;
    }
  }
};
