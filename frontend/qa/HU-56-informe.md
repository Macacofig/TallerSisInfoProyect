HU-56 — Frontend UniHub, implementación y verificación local

Fecha: 13 de diciembre de 2026. Rama: `mateoC/HU-56-frontend`.

1. **Resultado.** Flujo de recuperación mediante correo implementado y conectado al contrato REST del backend existente localmente. Se sustituyó la recuperación directa. No se modificó backend, base de datos ni configuración de producción. No se realizaron commits, push, PR, merge, rebase ni cambios de rama.

2. **Solicitud.** `/recuperar-contrasena` solicita solamente correo institucional, normaliza espacios y mayúsculas, valida obligatoriedad, formato y dominio `@ucb.edu.bo`. Incluye carga, bloqueo de envíos duplicados, errores de red/timeout/servidor, confirmación neutral y regreso al Login. Nunca confirma la existencia de una cuenta.

3. **Restablecimiento.** La ruta pública `/reset-password?token=...` captura el token, lo mantiene en memoria del componente y lo retira del historial visible mediante `Location.replaceState`. No lo guarda en localStorage/sessionStorage ni lo imprime. No realiza prevalidación ni afirma que el enlace sea válido. El formulario aparece cuando hay token; el backend lo comprueba al confirmar.

4. **Confirmación y éxito.** Campos de nueva contraseña y confirmación, controles independientes de visibilidad con etiquetas accesibles y estados de carga. Solamente una respuesta HTTP exitosa oculta el formulario y muestra la confirmación. Se borran token y contraseñas; no se inicia sesión ni se vuelve a enviar automáticamente. Incluye botón de regreso al Login y enlace para solicitar otra recuperación cuando corresponde.

5. **Contrato revisado.** Se consultaron `EstudianteService`, `EstudianteController`, `ConfirmarRecuperacionRequest`, `SolicitarRecuperacionRequest`, `CorreoConstants`, `GlobalExceptionHandler`, `PasswordRecoveryTokenService` y configuración local. El código correspondiente al PR #149 ya está disponible en el repositorio; no fue necesario consultar ni modificar GitHub.

   - `POST /api/estudiantes/recuperar-contrasena/solicitar`: `{ correoElectronico }`.
   - `POST /api/estudiantes/recuperar-contrasena/confirmar`: `{ token, nuevaContrasena, confirmarNuevaContrasena }`.
   - Ambos métodos de AuthService retornan `Observable<RecuperacionResponse>` con `{ mensaje: string }` y conservan el timeout y mapeo de errores existentes.
   - El backend devuelve HTTP 400 con texto para enlaces inválidos/expirados y utilizados/invalidados. La UI presenta un mensaje traducido que cubre esas causas y permite solicitar otro enlace. No infiere la causa exacta ni usa un endpoint de prevalidación inexistente.

6. **Validaciones y traducciones.** Se reutilizan los validadores de registro. Contraseña mínima de ocho caracteres, mayúscula, número, carácter especial y coincidencia exacta. Se corrigió el validador compartido para que un espacio no cuente como carácter especial, conforme al regex del backend. Etiquetas, ayuda, validaciones, carga, errores y éxito disponibles en español e inglés; los mensajes del servidor no se muestran directamente.

7. **Archivos creados.**

   - `src/app/pages/reset-password/reset-password.ts`
   - `src/app/pages/reset-password/reset-password.html`
   - `src/app/pages/reset-password/reset-password.spec.ts`
   - `qa/hu56-browser.cjs`
   - `qa/HU-56-informe.md`

8. **Archivos modificados.**

   - `src/app/app.routes.ts`
   - `src/app/app.routes.spec.ts`
   - `src/app/config/app-config.ts`
   - `src/app/models/recuperar-contrasena.ts`
   - `src/app/services/auth.service.ts`
   - `src/app/services/auth.service.spec.ts`
   - `src/app/pages/recuperar-contrasena/recuperar-contrasena.ts`
   - `src/app/pages/recuperar-contrasena/recuperar-contrasena.html`
   - `src/app/pages/recuperar-contrasena/recuperar-contrasena.css`
   - `src/app/pages/recuperar-contrasena/recuperar-contrasena.spec.ts`
   - `src/app/pages/registro/registro.validators.ts`
   - `src/app/strings/recuperar-contrasena/recuperar-contrasena.messages.ts`
   - `src/app/strings/recuperar-contrasena/recuperar-contrasena-ingles.messages.ts`
   - `src/environments/environment.ts`
   - `src/index.html`

9. **Pruebas unitarias e integración Angular.** Se usa HttpTestingController sobre las peticiones de AuthService, sin reemplazarlo por mocks propios. Cobertura de campos, validaciones, JSON y rutas exactas, cabeceras, respuesta neutral, loading, duplicados, red/servidor, cancelación al destruir componentes, timeout sin reintentos, visibilidad de contraseñas, enlaces rechazados, éxito, idioma y navegación pública mediante RouterTestingHarness.

   Ejecución específica de cinco archivos: **100 aprobadas, 0 fallidas**. Incluye recuperación, restablecimiento, AuthService, rutas y Login. Suite completa: **49 archivos, 643 aprobadas, 0 fallidas**; incluye las 100 anteriores, no deben sumarse. Se ejecutaron también las comprobaciones de TypeScript de aplicación y pruebas, ambas con salida 0.

   Comandos ejecutados desde `frontend/`:

   ```powershell
   npm.cmd test -- --watch=false --include=src/app/pages/recuperar-contrasena/recuperar-contrasena.spec.ts --include=src/app/pages/reset-password/reset-password.spec.ts --include=src/app/services/auth.service.spec.ts --include=src/app/app.routes.spec.ts --include=src/app/pages/login/login.spec.ts
   npm.cmd test -- --watch=false
   node node_modules/typescript/bin/tsc --noEmit -p tsconfig.app.json
   node node_modules/typescript/bin/tsc --noEmit -p tsconfig.spec.json
   npm.cmd run build -- --configuration production
   ```

10. **Build.** Producción correcta, salida `dist/frontend/`; bundle inicial 979.19 kB, transferencia estimada 192.00 kB. Se restauraron dependencias ya declaradas con `npm.cmd install --ignore-scripts --no-audit --no-fund`; no se agregaron librerías ni se modificaron package.json/package-lock.json. Los tests emiten una advertencia existente de compatibilidad entre el builder de pruebas Angular y `@ngx-env/builder:application`; compilan y pasan.

11. **Prueba de navegador.** Script `qa/hu56-browser.cjs` ejecutado satisfactoriamente contra el build de producción servido localmente. Usa Chrome headless mediante CDP, con respuestas HTTP simuladas y bloqueo de otros destinos externos. Comprueba solicitud, carga y duplicados, contrato JSON de confirmación, enlaces ausentes/inválidos/expirados/usados, éxito, regreso a Login, cambio ES/EN, ausencia de layout y de excepciones de JavaScript. Verifica que el token se retire de la dirección y no se persista.

    Para repetir: servir `dist/frontend/browser` en `http://127.0.0.1:4200` con fallback a index.html, abrir una instancia aislada de Chrome headless con CDP en 9223 y ejecutar `node qa/hu56-browser.cjs`. Opcional: establecer `HU56_SCREENSHOTS` a una carpeta local para guardar las capturas. El script requiere Node con WebSocket y fetch globales; se utilizó Node 24.19.0. La sesión temporal de Chrome y el servidor utilizados se cierran al finalizar el trabajo.

12. **Responsive y accesibilidad.** Ambas pantallas verificadas a 1440×900, 768×1024, 375×812 y 320×740, sin desbordamiento horizontal. Revisión visual de capturas de escritorio y móvil. Prueba de Tab desde contraseña al control de visibilidad, foco visible, labels, aria-invalid, aria-describedby, aria-pressed, aria-busy y mensajes con roles status/alert. Se separaron los enlaces de navegación para evitar que aparezcan pegados en móvil.

13. **Errores encontrados y corregidos.** Además del endpoint antiguo y las dependencias locales ausentes, Chrome detectó una pantalla en blanco al acceder a `import.meta.env.BACKEND_URL` sin `frontend/.env`. Se corrigió con acceso opcional para aplicar los valores por defecto existentes. No se cambiaron URLs ni variables de producción. Se añadió `Referrer-Policy` mediante meta `no-referrer` para que la URL del enlace no salga como Referer.

    La primera suite completa corrió junto al build y tuvo 641 aprobadas y dos fallidas en Horarios: timeout de 5 segundos y una aserción posterior de generación PDF. Se repitió sola y aprobó 643/643 en tres ejecuciones completas posteriores, sin modificar Horarios ni sus pruebas. La evidencia no permite asegurar la causa del fallo inicial; no quedan fallos reproducidos.

14. **Integración real pendiente.** No se detectó backend escuchando en localhost:8080/8081. No se iniciaron servicios que escriban en la base de datos ni se usaron cuentas reales. No se verificó envío/recepción de Gmail ni un cambio real de contraseña. QA de correo y token válido real queda pendiente de un entorno de pruebas autorizado con SMTP y backend actualizados.

    La recarga de la dirección ya saneada muestra el estado sin token y permite pedir otro enlace; reabrir el enlace original del correo vuelve a cargar el formulario. Esto evita persistir el token. La reescritura SPA existente en `public/_redirects` se conserva; un hosting que no interprete ese archivo necesita su propio fallback a index.html para accesos directos.

15. **Git.** Todos los cambios permanecen locales dentro de frontend, en la rama indicada. `git diff --check` sin errores. Quince archivos existentes modificados y cinco nuevos. Los avisos LF/CRLF corresponden a la configuración de Git para Windows. No se modificaron archivos backend ni se realizaron operaciones de escritura en Git.
