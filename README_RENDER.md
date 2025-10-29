# Despliegue en Render

## Instrucciones para desplegar el Emergency Dashboard en Render

### Opción 1: Despliegue desde GitHub (Recomendado)

1. **Conecta tu repositorio a Render:**
   - Ve a https://render.com
   - Haz clic en "New +" → "Web Service"
   - Conecta tu repositorio de GitHub
   - Selecciona el repositorio `emergency-dashboard`

2. **Configuración del servicio:**
   - **Name:** emergency-dashboard
   - **Environment:** Node
   - **Build Command:** `cd emergency-dashboard-v2 && npm install && npm run build`
   - **Start Command:** `cd emergency-dashboard-v2 && node server.js`
   - **Plan:** Free (o el que prefieras)

3. **Variables de entorno (opcional):**
   - `NODE_ENV=production`
   - `PORT=10000` (Render asignará uno automáticamente)

4. **Haz clic en "Create Web Service"**

### Opción 2: Despliegue usando Render CLI

```bash
# Instalar Render CLI
npm install -g render

# Login
render login

# Desplegar
cd emergency-dashboard-v2
render deploy
```

### Configuración de WebSocket

Render soporta WebSockets en su plan gratuito. El servidor está configurado para:
- Escuchar en el puerto asignado por Render
- Manejar conexiones WebSocket tanto para dashboard como para apps móviles
- Servir el frontend build desde la carpeta `build/`

### URLs

Una vez desplegado, tendrás:
- **Dashboard:** `https://tu-servicio.onrender.com`
- **WebSocket:** `wss://tu-servicio.onrender.com`
- **API:** `https://tu-servicio.onrender.com/api/...`

### Base de Datos

El sistema usa SQLite local. Para producción, considera migrar a:
- PostgreSQL (Render Postgres)
- MongoDB Atlas
- Firebase

### Importante

- El primer despliegue puede tardar varios minutos
- Render puede poner el servicio en "sleep" tras inactividad (solo en plan gratuito)
- Las conexiones WebSocket se mantendrán activas mientras el servicio esté despierto
- Para producción real, considera el plan de pago

