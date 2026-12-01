# Mis turnos

App para pasar la hoja mensual del cuadrante (PDF) a un calendario personal de turnos (mañana, tarde, noche).

- La web vive en `web/` (`src.html` + `parse.js`). `./build-web.sh` la copia a la app Android.
- Cada push a `main` compila la APK en GitHub Actions y la publica en **Releases** como `MisTurnos.apk`.
- La APK va firmada siempre con la misma clave de pruebas (`app/turnos.keystore`) para que cada versión se instale encima de la anterior sin perder datos.
