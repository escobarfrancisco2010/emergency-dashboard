/**
 * Utilidades para manejar peticiones API y errores de autenticación
 */

/**
 * Verifica si la respuesta de la API indica que el token ha expirado o es inválido.
 * @param response Objeto Response de fetch
 * @param data Cuerpo de la respuesta parseado como JSON
 * @returns true si hay un error de autenticación, false en caso contrario
 */
export const isAuthError = (response: Response, data?: any): boolean => {
  // Error 401 Unauthorized
  if (response.status === 401) return true;

  // Comprobar mensaje específico en el body
  const errorMessage = (data?.error || data?.message || '').toLowerCase();
  if (
    errorMessage.includes('jwt expired') || 
    errorMessage.includes('token expired') || 
    errorMessage.includes('token inválido') ||
    errorMessage.includes('acceso denegado') ||
    errorMessage.includes('not authenticated')
  ) {
    return true;
  }

  return false;
};

/**
 * Limpia el estado de la sesión y recarga la página para activar la redirección al login.
 */
export const handleGlobalLogout = (): void => {
  console.warn('🚨 Sesión expirada Detectada. Forzando redirección al login...');
  
  // Limpiar localStorage
  localStorage.removeItem('authToken');
  localStorage.removeItem('currentUser');
  localStorage.removeItem('userSession');

  // Recargar la aplicación para resetear todos los contextos y stores
  // Esto hará que App.tsx vea que no hay currentUser y renderice <Login />
  window.location.href = '/'; 
};

/**
 * Helper para obtener los headers de autorización estándar
 */
export const getAuthHeaders = (contentType: string = 'application/json'): HeadersInit => {
  const token = localStorage.getItem('authToken');
  const headers: HeadersInit = {
    'Content-Type': contentType
  };
  
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  
  return headers;
};
