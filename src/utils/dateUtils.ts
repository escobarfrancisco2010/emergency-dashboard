
/**
 * Utilidades para el manejo de fechas en el Dashboard.
 * Maneja de forma robusta diferentes formatos que pueden venir del backend:
 * - ISO Strings: "2024-03-24T..."
 * - Firestore Timestamps: { _seconds: number, _nanoseconds: number }
 * - JavaScript Date objects
 * - Números (timestamps en ms)
 */

export const parseDate = (dateValue: any): Date => {
  if (!dateValue) return new Date();

  // 1. Si ya es una instancia de Date
  if (dateValue instanceof Date) {
    return isNaN(dateValue.getTime()) ? new Date() : dateValue;
  }

  // 2. Si es un Firestore Timestamp (objeto con _seconds o seconds)
  if (typeof dateValue === 'object') {
    if (typeof dateValue._seconds === 'number') {
      return new Date(dateValue._seconds * 1000);
    }
    if (typeof dateValue.seconds === 'number') {
      return new Date(dateValue.seconds * 1000);
    }
    // Si tiene un método toDate() (instancia real del SDK si estuviera presente)
    if (typeof dateValue.toDate === 'function') {
      return dateValue.toDate();
    }
  }

  // 3. Si es un string o número
  const date = new Date(dateValue);
  if (!isNaN(date.getTime())) {
    return date;
  }

  // Fallback final
  console.warn('❌ parseDate: Valor de fecha inválido recibido:', dateValue);
  return new Date();
};

/**
 * Formatea una fecha de forma segura
 */
export const safeFormat = (dateValue: any, formatFn: (date: Date) => string): string => {
  try {
    const date = parseDate(dateValue);
    return formatFn(date);
  } catch (error) {
    console.error('❌ Error formateando fecha:', error);
    return '--:--';
  }
};
