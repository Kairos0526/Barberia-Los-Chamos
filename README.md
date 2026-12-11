# Barbería Los Chamos · Mesetas, Meta (Colombia)

Aplicación web progresiva (PWA) para gestión de citas y administración de **Barbería Los Chamos** en Mesetas, Meta (cerca de Panadería El Campesino).

## Estructura del repositorio
- `index.html`: Interfaz principal para clientes (reservar cita y mis citas) y panel de administración.
- `manifest.json`: Configuración PWA e íconos (`icon-192.png` y `icon-512.png`).
- `styles.css`: Estilos visuales del tema oscuro, calendarios, tarjetas y comprobantes.
- `model.js`: Modelo de datos, reglas de horario (Lun–Dom 8:00 a. m.–1:00 p. m. y 2:00 p. m.–7:00 p. m., descanso fijo todos los martes, margen de 5 min entre cortes) y respaldo local.
- `view.js`: Renderizado de interfaz, calendario interactivo, servicios, comprobantes y escena 3D interactiva.
- `automatizador.js`: Recordatorios 10 minutos antes de la hora exacta, cancelación automática si no se confirma a tiempo y notificaciones locales.
- `controller.js`: Lógica de eventos, reservas, búsqueda de citas, administración y exportación/importación JSON.
- `sw.js`: Service Worker para caché y funcionamiento básico offline.
- `nequi-qr.png`: Código QR de pago por Nequi (`+57 315 819 7699`).

## Descarga APK
- Enlace directo: https://github.com/Kairos0526/Barberia-Los-Chamos/releases/download/v1.1/Los.Chamos.apk
