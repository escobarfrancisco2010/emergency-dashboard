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
  // 401 Unauthorized: El token NO es válido o expiró
  if (response.status === 401) return true;

  // Comprobar mensajes de expiración o invalidez del token
  const errorMessage = (data?.error || data?.message || '').toLowerCase();
  const criticalAuthErrors = [
    'jwt expired', 
    'token expired', 
    'token inválido',
    'not authenticated',
    'authentication error'
  ];

  if (criticalAuthErrors.some(msg => errorMessage.includes(msg))) {
    return true;
  }

  // Nota: Error 403 (Forbidden) NO es un error de autenticación, 
  // sino de permisos. No debe disparar logout automático.
  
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
