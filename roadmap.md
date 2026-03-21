Roadmap de Mejoras: Command Center - Web

1. Rediseño de Interfaz y Experiencia de Usuario (UI/UX)

Modularización de Acciones del Operador: Extraer las funciones de gestión (comentarios, respuestas rápidas, botones de cierre/cancelación) del modal de detalles actual. Implementar un nuevo panel flotante independiente para estas acciones, manteniendo el modal de información estático a la derecha.

Simplificación de Navegación en Modales: Eliminar el botón "Cerrar" del cuerpo del modal de detalles, centralizando la acción de salida exclusivamente en el icono "X" de la cabecera.

Actualización de Identidad Visual en Mapa: * Sustituir o eliminar el icono de vehículo en emergencias activas.

Implementar un sistema de indicadores simples (puntos de color: Rojo para activo, Naranja en proceso, Verde resuelto).

Corregir la paleta de colores de los radios de influencia: Cambiar Cian por Rojo para alertas activas y Naranja para casos en gestión.

Cuando hay foco en el text area ahi hacer visible, tanto los botones de transmitir, como los botones de solicitar cierre o cancelar. cuando no hay foco, ocultar los botones de transmitir, solicitar cierre o cancelar.


Adaptar en modo light los paneles detalle, el mapa  y gestion.

2. Reactividad y Sincronización en Tiempo Real

Optimización del Flujo de Estados: Corregir el fallo de actualización automática en el panel de estados, mapa y estadísticas cuando una emergencia cambia a "Resuelta" o "Cancelada". El sistema debe reflejar los cambios sin necesidad de recargar la página (revisar suscripciones a Firebase).

Verificación de Consistencia: Validar que el flujo de cancelación replique el mismo comportamiento de actualización que el de resolución.

Notificaciones del Sistema: Investigar la factibilidad técnica para la personalización de Toast Notifications a nivel de sistema operativo (fuera del contenedor del navegador).

3. Historial, Cronología y Trazabilidad

Registro de Inicio de Gestión: Implementar el guardado automático de metadatos (Fecha, Hora y Usuario) en el momento exacto en que un operador inicia la atención de una emergencia.

Corrección de Logs en Cronología: * Asegurar que las "Notas de Gestión" se visualicen correctamente en la línea de tiempo.

Incluir el @user_name del operador en el registro de envío de respuestas rápidas.

Persistencia de Comunicación Externa: Registrar y persistir en Firebase el envío de correos electrónicos desde la app, asegurando que se visualicen en el historial de detalles de la emergencia.

4. Integración de Datos y Firebase

Enriquecimiento de Localización: Configurar la lectura y visualización automática desde la base de datos para los siguientes campos:

Punto de Referencia Exacto.

Jurisdicción / Ciudad.

Barrio / Zona.

Sincronización de Mapa y Detalle: Garantizar que los datos de localización mencionados se reflejen en tiempo real en la vista de mapa al abrir el detalle de una alerta.

5. Lógica de Negocio y Procesos (Sugerencias)

Reconceptualización del "Refuerzo": Cambiar la semántica de "Pedido de Refuerzo" a "Alerta/Ping de Prioridad". La decisión de despacho de unidades adicionales debe ser una prerrogativa de la policía en campo, no una orden directa desde la app.

Protocolo de Cierre de Emergencia:

Propuesta: El cierre definitivo será una acción bidireccional para garantizar que el ciudadano esté a salvo.

Flujo sugerido: Cuando el operador marca la emergencia como "Resuelta" o "Cancelada", el sistema enviará una notificación push de confirmación al usuario.

Ventana de tiempo (Tiempo Agotado): Se establece un margen de 20 a 30 minutos. Si el usuario no confirma el cierre ni solicita seguir con la gestión en ese lapso, el sistema realizará el cierre automático por inactividad, registrando que fue un "Cierre por Tiempo Agotado".