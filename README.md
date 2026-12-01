# Mis turnos

Pasa la hoja mensual del cuadrante (PDF) a tu calendario de turnos: mañanas, tardes y noches.

**Ábrela en el móvil en https://losdelasclaras.github.io/turnos-112/** y elige «Instalar» (Android, en Chrome) o «Compartir → Añadir a pantalla de inicio» (iPhone, en Safari).

- El PDF se lee en el propio móvil: no se sube a ningún sitio. Cada uno guarda sus turnos en su teléfono.
- Funciona sin conexión.
- En Android puedes compartir el PDF desde WhatsApp o el correo con «Mis turnos».

## Para quien toque el código
- Fuente: `web/src.html` + `web/parse.js`. `./build-web.sh` genera `index.html` (web) y `app/src/main/assets/index.html` (APK).
- La APK (opcional) se compila en GitHub Actions al cambiar `app/` o `web/` y se publica en Releases.
