# Configuración para Render

## Configuración Manual en Render Dashboard

Cuando crees el servicio en Render, usa esta configuración:

### Build Settings:
- **Build Command:** `npm install && npm run build`
- **Start Command:** `node server.js`

### Environment Variables:
- `NODE_ENV`: `production`

### Advanced Settings:
- **Root Directory:** `.` (raíz del repositorio)

**NOTA:** NO uses `cd emergency-dashboard-v2` porque este repositorio ya está en la carpeta correcta.

