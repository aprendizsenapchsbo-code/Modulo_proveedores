# Informe de auditoría de seguridad: Frontend Módulo Proveedores y su conexión con el backend

| | |
|---|---|
| **Fecha** | 2026-11-04 |
| **Nivel de riesgo general** | **Alto** |
| **Total de hallazgos** | 13 (Críticos: 0 · Altos: 1 · Medios: 5 · Bajos: 5 · Informativos: 2) |
| **Alcance** | Código del frontend (`Modulo_proveedores`) y las llamadas que hace al backend (`Modulo_proveedores_Backend`) |
| **Relacionado** | Complementa (no repite) `auditoria-seguridad-2026-11-03.md` (VULN-001 a VULN-022) y `auditoria-seguridad-2026-11-04.md` (VULN-F01 a VULN-F05) |

---

## 1. Resumen ejecutivo

El frontend está bien construido en lo básico (Vue 3 escapa el HTML por defecto y **no hay `v-html`, `innerHTML` ni `eval`**), pero tiene un problema grave de manejo de sesión: el JWT del usuario **sí queda guardado en `localStorage`**, aunque el código dice lo contrario. La causa es una opción (`paths`) que la versión instalada de `pinia-plugin-persistedstate` ya no reconoce, así que termina persistiendo todo el estado, incluido el token. Cualquier script que corra en el mismo origen (por ejemplo, otro plugin de WordPress, porque la app se compila dentro de un tema) puede leer ese token y usarlo hasta por una hora.

A eso se suman dos cosas: el token de invitación de proveedores también se guarda en `localStorage`, y varios tokens y datos personales se imprimen en la consola del navegador. Además, el frontend descarga la lista completa de proveedores desde un endpoint que el backend **no protege** (`/buscar`), y muestra datos de pre-registro a cualquier usuario autenticado (`/resumen`).

No se encontró XSS directo ni secretos `VITE_*` filtrados. El mayor riesgo no está en cómo se pinta la interfaz, sino en **dónde vive la sesión** y en **cuánto confía el cliente en endpoints que el backend no cierra**.

**Qué hacer primero:** dejar de persistir el JWT (o moverlo a una cookie `HttpOnly`), borrar los tokens de `localStorage`, quitar los `console.log` sensibles, y corregir en el backend la autorización de `/buscar` y `/resumen`.

---

## 2. Alcance y metodología

### Revisado
- `src/` completo: vistas (`Login`, `Dashboard`, `ViewProveedor`, `AprobarPreRegistro`, `ActivarCuenta`, `RegistroExitoso`, `ViewTokenExpirado`), stores de Pinia, router, servicio Axios, composables y componentes.
- `main.js`, `index.html`, `vite.config.js`, `package.json`, `package-lock.json`.
- Historial Git del frontend en busca de `.env`, credenciales o secretos versionados.
- `npm audit` en modo solo lectura (workspace local, no producción).
- Cruce de cada endpoint consumido contra `Modulo_proveedores_Backend/routes/`, `middlewares/validar-jwt.js` y `controllers/`.
- Configuración CORS de `Modulo_proveedores_Backend/app.js`.

### No revisado
- `node_modules/`, `dist/` y `.git/` (por regla de la auditoría).
- Cabeceras HTTP reales del hosting de WordPress, reglas del proxy/WAF y configuración CORS del portal de Azure App Service (**Por confirmar**).
- Configuración del tenant de Azure AD/Entra ID y del registro de aplicaciones (**Por confirmar**).
- Pruebas de penetración dinámicas, fuzzing y pruebas con archivos reales.
- Flujos de correo y SharePoint del backend (cubiertos en los informes anteriores).

### Método
Lectura de código y configuración, revisión de dependencias con `npm audit`, y checklist OWASP adaptado al stack. Cada hallazgo se verificó en el código; lo que depende de infraestructura quedó marcado como **Por confirmar**.

### Categorías que no aplican
- **Inyección SQL/NoSQL:** el frontend no accede a base de datos.
- **Inyección de comandos / deserialización:** no hay `eval`, `new Function` ni deserialización de datos no confiables.
- **CSRF clásico:** la autenticación viaja en el header `x-token`, no en cookies; no hay cookies de sesión.
- **Criptografía:** el frontend no implementa cifrado propio.
- **SSRF desde el navegador:** no aplica como tal; sí se revisó el envío del token a URLs ajenas (FE-007).

---

## 3. Stack detectado

| Capa | Tecnología |
|---|---|
| Frontend | Vue 3.5.29, Quasar 2.18.6, Pinia 3.0.4, Vue Router 4 (hash history), Vite 7.3.1 |
| Persistencia cliente | `localStorage` vía `pinia-plugin-persistedstate` 4.7.1 |
| Cliente HTTP | Axios 1.18.1 (instalado), custom header `x-token` |
| Backend | Node.js + Express 5, JWT propio (1 h), SharePoint/Graph API |
| Autenticación de usuarios | Email + contraseña contra `POST /api/usuario/login`; **no hay Azure AD/Entra ID para usuarios** |
| Autenticación con Azure | Solo *app-only* (client credentials) del backend contra Microsoft Graph (`services/authService.js`), no SSO de personas |
| Despliegue | Build con `base: '/wp-content/themes/popularfx/vue-app/'`; se sirve dentro de un sitio WordPress; API en `https://inst-sistemasproveedores-....azurewebsites.net/` (hardcodeada) |
| Pruebas | Vitest + Testing Library; `jest.config.cjs` quedó obsoleto (mezcla Jest/Vitest) |

---

## 4. Tabla resumen de hallazgos

| ID | Título | Severidad | Archivo | Estado |
|---|---|---|---|---|
| FE-001 | El JWT se guarda en `localStorage` porque `paths` ya no existe en la versión del plugin | **Alta** | `src/stores/usuario.js:25-29` | Confirmado |
| FE-002 | Token de invitación/actualización de proveedor persistido en `localStorage` | Media | `src/stores/proveedor.js:36` | Confirmado |
| FE-003 | Guards y roles de la UI se apoyan en `localStorage` manipulable; el guard solo comprueba que exista un token | Media | `src/routes/router.js:28-42`, `src/views/Dashboard.vue:319` | Confirmado |
| FE-004 | El frontend descarga la lista completa de proveedores desde `/buscar` (público) y consulta `/resumen` sin rol admin | Media | `src/composables/useProveedorPaginado.js:24`, `src/composables/useReenvioCorreo.js:43`, `src/views/Dashboard.vue:726` | Confirmado |
| FE-005 | No hay Azure AD/Entra ID ni MFA para usuarios; logout es solo del lado cliente | Media | `src/views/Login.vue:44-74`, `src/services/axios.js:10-18` | Confirmado |
| FE-006 | Dependencias del frontend con vulnerabilidades conocidas | Media | `package.json`, `package-lock.json` | Confirmado |
| FE-007 | Se envía el JWT a la URL de un documento sin validar que pertenezca a la API | Baja | `src/views/Dashboard.vue:397-401, 423-427` | Por confirmar (requiere URL manipulada) |
| FE-008 | Documentos abiertos en pestaña nueva sin `noopener` y sin forzar descarga | Baja | `src/views/Dashboard.vue:406`, `src/views/ViewProveedor.vue:1061` | Confirmado |
| FE-009 | Validaciones de archivos, NIT, correo y contraseña solo en el cliente | Baja | `src/views/ViewProveedor.vue:247-290`, `src/views/ActivarCuenta.vue:19-33, 94-95` | Confirmado |
| FE-010 | Tokens y datos personales impresos en la consola del navegador | Baja | `src/views/Login.vue:53`, `src/views/Dashboard.vue:540`, `src/stores/aprobarPreRegistro.js:31-32` | Confirmado |
| FE-011 | Sin CSP ni cabeceras de seguridad propias del frontend | Baja | `index.html` | Por confirmar (depende del hosting) |
| FE-012 | Manejo de errores inconsistente; se muestran mensajes internos y hay fallos silenciosos | Informativa | `src/views/ViewProveedor.vue:592-600`, `src/services/axios.js:29-48` | Confirmado |
| FE-013 | URL de API hardcodeada, sin variables `VITE_*`, y endpoint de actualización desalineado | Informativa | `src/services/axios.js:6`, `src/views/ViewProveedor.vue:732` | Confirmado |

---

## 5. Hallazgos detallados

### FE-001: El JWT se guarda en `localStorage` porque `paths` ya no existe en la versión del plugin

| | |
|---|---|
| **Severidad** | **Alta** |
| **Categoría** | OWASP A07:2021 Fallas de identificación y autenticación · CWE-522 Credenciales insuficientemente protegidas · CWE-539 Información sensible en almacenamiento persistente |
| **Probabilidad de explotación** | Media |
| **Impacto** | Alto (toma de sesión con rol admin) |
| **Estado** | Confirmado |

**Qué pasa (en simple):**
La intención del código era guardar solo el objeto `usuario` en `localStorage`, dejando el token únicamente en memoria. Pero la opción usada (`paths`) fue reemplazada por `pick`/`omit` en `pinia-plugin-persistedstate` v4. La versión instalada es 4.7.1, así que **ignora `paths` y persiste todo el estado del store: `usuario` y `token`**. El JWT termina en `localStorage['auth.store']`.

**Dónde está:**
`src/stores/usuario.js:25-29`
`node_modules/pinia-plugin-persistedstate/dist/index.js:120-121` (solo lee `pick` y `omit`)

**Código vulnerable:**
```js
persist: {
    key: 'auth.store',
    storage: localStorage,
    paths: ['usuario']  // ❌ en v4 esta opción se ignora
}
```

**Cómo podría aprovecharse:**
Cualquier JavaScript que se ejecute en el mismo origen puede leer `localStorage`. Esto incluye un XSS en la propia app, un plugin/tema de WordPress comprometido (la app se compila dentro de `/wp-content/themes/...`), una extensión del navegador con permisos, o alguien con acceso físico al equipo. Con el JWT en la mano, la persona puede llamar a la API como el usuario víctima, incluido un administrador, hasta que el token expire (1 hora). El logout del frontend solo borra el estado local: **no invalida el token en el servidor**.

**Impacto:**
Robo de sesión con permisos de administrador: lectura de datos de proveedores, aprobación/rechazo de pre-registros, invitaciones, edición, inactivación y cambio de la programación del cron. El token contiene `email`, `nombre` y `rol`, así que además revela información del usuario.

**Solución recomendada:**
1. Lo más seguro: mover la sesión a una cookie `HttpOnly; Secure; SameSite=Strict` emitida por el backend (requiere cambio coordinado y protección CSRF).
2. Si se mantiene el header `x-token`: no persistir el token y usar `pick` correctamente. Hay que asumir que al recargar se pierde la sesión salvo que se implemente *refresh*.
3. Limpiar las claves existentes en producción (`auth.store`, `proveedor`) al desplegar, para que los tokens ya guardados desaparezcan.
4. Añadir una CSP estricta (FE-011) como defensa en profundidad.

```js
// v4: nombre correcto de la opción
persist: {
    key: 'auth.store',
    storage: localStorage,
    pick: ['usuario']   // nunca 'token'
}
```

> Ojo: si solo se cambia `paths` por `pick`, la app dejará de mantener la sesión al recargar, porque el token está en memoria. Hay que decidir el diseño (cookie `HttpOnly` o re-login/refresh) antes de desplegar.

**Referencias:**
- OWASP A07:2021 – Identification and Authentication Failures
- CWE-522, CWE-539

---

### FE-002: Token de invitación/actualización de proveedor persistido en `localStorage`

| | |
|---|---|
| **Severidad** | Media |
| **Categoría** | OWASP A01:2021 Control de acceso roto · CWE-522 / CWE-798 Credenciales embebidas o almacenadas de forma insegura |
| **Probabilidad de explotación** | Media |
| **Impacto** | Alto (permite completar o sobrescribir el registro de un proveedor) |
| **Estado** | Confirmado |

**Qué pasa (en simple):**
El store `proveedor` usa `persist: true`, que guarda **todo** su estado, incluido `tokenRegistro`. Ese token es el enlace mágico que permite a un proveedor completar su registro o actualizar sus datos. Queda en `localStorage['proveedor']` de forma indefinida, sobrevive al cierre de sesión y a cualquier XSS. Además, el backend no le pone expiración real a esos tokens (VULN-006).

**Dónde está:**
`src/stores/proveedor.js:29-36`
`src/views/Dashboard.vue:532-540` (se guarda y se imprime)
`src/views/ViewProveedor.vue:560-590` (se usa para completar/actualizar)

**Código vulnerable:**
```js
return { tokenRegistro, setTokenRegistro, razonSocialProveedor, ... }
}, {
    persist: true   // ❌ persiste tokenRegistro en localStorage
})
```

**Cómo podría aprovecharse:**
Con acceso al navegador de un administrador (equipo compartido, XSS, extensión maliciosa) se lee `localStorage['proveedor']` y se obtiene el token de la última invitación enviada. Como el token no caduca ni se invalida al usarse, se puede abrir el formulario del proveedor y enviar datos en su nombre, o intentar sobrescribir su ficha. Es el mismo problema de fondo que VULN-006, pero con una copia extra en el cliente.

**Impacto:**
Suplantación del proveedor en el flujo de registro/actualización y alteración de datos comerciales. El token no debería vivir en el navegador del administrador: no se necesita para nada después de enviar la invitación.

**Solución recomendada:**
- No persistir el token: `persist: { pick: ['razonSocialProveedor'] }` o eliminar el store persistido.
- No guardar el token en el store después de la invitación; el enlace se envía por correo.
- Limpiar `localStorage['proveedor']` al hacer logout.
- En backend, dar expiración y uso único a los tokens (VULN-006).

**Referencias:**
- OWASP A01:2021 – Broken Access Control
- CWE-522, CWE-798

---

### FE-003: Guards y roles de la UI se apoyan en `localStorage` manipulable; el guard solo comprueba que exista un token

| | |
|---|---|
| **Severidad** | Media |
| **Categoría** | OWASP A01:2021 Control de acceso roto · CWE-602 Client-Side Enforcement of Server-Side Security · CWE-863 Autorización incorrecta |
| **Probabilidad de explotación** | Media |
| **Impacto** | Medio |
| **Estado** | Confirmado |

**Qué pasa (en simple):**
El guard del router solo verifica que `usuarioStore.token` sea "verdadero"; no valida la firma, la expiración ni el rol. El rol de administrador se decide con `usuarioStore.usuario?.rol`, que viene de `localStorage` y cualquiera puede editar. Un usuario puede ponerse `rol: "admin"` y un token cualquiera para que el guard lo deje entrar y la interfaz muestre los menús de administración.

**Dónde está:**
`src/routes/router.js:28-42`
`src/views/Dashboard.vue:319` (`esAdmin`)
`src/stores/usuario.js:4-6` (`estaAutenticado = !!token`)

**Código vulnerable:**
```js
const estaAutenticado = usuarioStore.estaAutenticado; // solo !!token
if (to.meta.requiresAuth && !estaAutenticado) { ... }
```
```js
const esAdmin = computed(() => usuarioStore.usuario?.rol === 'admin');
```

**Cómo podría aprovecharse (y qué NO se puede):**
Manipulando `localStorage['auth.store']`, la persona ve el dashboard y los botones de administración. **Las acciones críticas del backend sí están protegidas** con `validarJWT` + `esAdmin` (crear usuario, invitar, editar, inactivar, aprobar/rechazar, guardar cron), así que esas llamadas devuelven 403. El problema es que hay lecturas que **no** exigen admin:
- `GET /api/proveedor/resumen` solo exige `validarJWT` y devuelve la lista de pre-registros con datos personales.
- `GET /api/proveedor/admin/cron-config` solo exige `validarJWT`.
- `GET /api/proveedor/buscar` es público (VULN-001).

Por tanto, el guard no es la única protección para las acciones de escritura (bien), pero **sí lo es para la visibilidad y para dos lecturas sensibles** (mal).

**Impacto:**
Enumeración de proveedores y pre-registros por parte de cualquier usuario autenticado (o anónimo, vía `/buscar`), y falsa sensación de que ocultar botones es control de acceso. No se confirmó escalada a escritura porque el backend la bloquea.

**Solución recomendada:**
- No usar `localStorage` como fuente de rol. Obtener el perfil desde el backend (`GET /api/usuario/me`) y validar el token de verdad (firma/`exp`) al arrancar.
- Añadir `esAdmin` a `GET /resumen` y `GET /admin/cron-config`, y autenticación a `/buscar`.
- Manejar 403 en el interceptor (hoy solo se maneja 401) con un mensaje claro y sin dejar la UI en estado inconsistente.
- Recordar: ocultar un botón es UX, no seguridad.

**Referencias:**
- OWASP A01:2021 – Broken Access Control
- CWE-602, CWE-863

---

### FE-004: El frontend descarga la lista completa de proveedores desde `/buscar` (público) y consulta `/resumen` sin rol admin

| | |
|---|---|
| **Severidad** | Media |
| **Categoría** | OWASP A01:2021 Control de acceso roto · CWE-213 Exposición de información sensible · CWE-359 Exposición de información personal |
| **Probabilidad de explotación** | Alta (el endpoint es público) |
| **Impacto** | Medio (PII y tokens de invitación en el navegador) |
| **Estado** | Confirmado |

**Qué pasa (en simple):**
El dashboard pide la lista de proveedores a `GET /api/proveedor/buscar`, que en el backend **no tiene `validarJWT` ni `esAdmin`**. Además, el frontend envía `limit` y `skipToken`, pero el backend los ignora y devuelve **todos** los proveedores (recorre todas las páginas internamente, con `limit = 200`). El diálogo de "Reenviar correo" hace otra llamada a `/buscar` sin filtros solo para sacar correos, descargando igualmente todo. Como el backend devuelve también tokens de invitación/actualización (VULN-001), esos tokens quedan en la memoria y en la pestaña Network del navegador de cualquier usuario que abra el dashboard.

**Dónde está:**
- `src/composables/useProveedorPaginado.js:20-30` (pide `limit` y `skipToken`)
- `src/composables/useReenvioCorreo.js:43-64` (pide todo sin filtros)
- `src/views/Dashboard.vue:681` (búsqueda) y `:726` (`/resumen` cada 60 s)
- Backend: `routes/proveedores.js:10` (sin auth), `controllers/proveedores.js:127-148` (ignora `limit`/`skipToken`)

**Código vulnerable:**
```js
// Frontend
const response = await apiClient.get('/api/proveedor/buscar', { params, headers })
// params = { limit: 10, skipToken }  -> el backend no los usa
```
```js
// Backend
routes.get('/buscar', httpProveedor.buscarProveedores); // sin validarJWT
```

**Cómo podría aprovecharse:**
Un atacante sin cuenta llama directamente a `/buscar` y obtiene la lista completa; eso ya es VULN-001. Lo que aporta el frontend es que **también** la descarga cualquier usuario con sesión (aunque no sea admin, porque `/dashboard` solo exige estar autenticado) y la deja disponible en el navegador: datos de contacto, NIT, direcciones, representantes legales y tokens. Para el diálogo de reenvío ni siquiera hace falta ser admin a nivel de frontend para que se dispare la carga; el backend sí bloquea el envío, pero la lista ya se descargó.

**Impacto:**
Exposición masiva de datos personales de proveedores y de tokens que permiten abrir enlaces mágicos. Agrava VULN-001 y confirma que la paginación es aparente.

**Solución recomendada:**
- Backend: proteger `/buscar` con `validarJWT` + `esAdmin`, implementar paginación y **no devolver tokens ni campos innecesarios** (proyección).
- Backend: exigir `esAdmin` también en `/resumen` o limitar la respuesta a contadores sin PII.
- Frontend: consumir endpoints específicos y mínimos (`/proveedores/resumen`, `/proveedores/correos-pendientes`) en lugar de reutilizar el listado completo.
- Frontend: dejar de mandar `limit`/`skipToken` a un endpoint que no los soporta; implementar paginación real.

**Referencias:**
- OWASP A01:2021 – Broken Access Control
- OWASP A03:2021 – Injection (consumo de datos no confiables)
- CWE-213, CWE-359

---

### FE-005: No hay Azure AD/Entra ID ni MFA para usuarios; logout es solo del lado cliente

| | |
|---|---|
| **Severidad** | Media |
| **Categoría** | OWASP A07:2021 Fallas de identificación y autenticación · CWE-308 Uso de autenticación de un solo factor · CWE-613 Sesión sin expiración/revocación adecuada |
| **Probabilidad de explotación** | Media (phishing, credential stuffing, equipo desatendido) |
| **Impacto** | Alto (cuentas administrativas con acceso a PII) |
| **Estado** | Confirmado |

**Qué pasa (en simple):**
El frontend **no usa Azure AD/Entra ID ni MSAL**. El inicio de sesión es un formulario propio contra `POST /api/usuario/login` (email + contraseña) y el backend emite un JWT de 1 hora. La única integración con Azure es *app-only* del backend contra Microsoft Graph para SharePoint; no autentica personas. No hay MFA, ni SSO, ni bloqueo por intentos fallidos, ni refresh token, ni revocación: `logout()` solo borra el store local.

**Dónde está:**
`src/views/Login.vue:44-74`
`src/views/Dashboard.vue:477-482` (`logout`)
`src/services/axios.js:10-18` (header `x-token`)
Backend de referencia: `services/authService.js:4-11` (credencial de aplicación, no de usuario)

**Cómo podría aprovecharse:**
Campaña de phishing o reutilización de contraseñas filtradas contra el portal; sin MFA, una contraseña comprometida basta. Si el usuario cierra sesión, el token sigue siendo válido hasta 1 hora; si se desactiva la cuenta, el token también sigue funcionando hasta expirar (VULN-010 y VULN-017). En un equipo compartido, el JWT persistido (FE-001) permite continuar la sesión.

**Impacto:**
Acceso no autorizado al panel que gestiona datos de proveedores, con capacidad de aprobar, rechazar, invitar y editar si la cuenta es admin.

**Solución recomendada:**
- Para usuarios internos, migrar a Entra ID con MSAL (authorization code + PKCE) y políticas de Acceso Condicional/MFA.
- Mantener el flujo de enlace mágico solo para proveedores externos, separado del login interno.
- Implementar revocación/rotación de sesión en el backend y un endpoint de logout real.
- Añadir bloqueo progresivo y monitoreo de intentos (VULN-009).

**Referencias:**
- OWASP A07:2021
- CWE-308, CWE-613

---

### FE-006: Dependencias del frontend con vulnerabilidades conocidas

| | |
|---|---|
| **Severidad** | Media |
| **Categoría** | OWASP A06:2021 Componentes desactualizados y vulnerables · CWE-1104 Uso de componentes no mantenidos |
| **Probabilidad de explotación** | Baja |
| **Impacto** | Medio |
| **Estado** | Confirmado |

**Qué pasa (en simple):**
`npm audit` reporta **19 avisos: 1 crítico, 12 altos y 6 moderados**. No todos aplican a una SPA: varios son de SSR o de herramientas de desarrollo. Los relevantes para el runtime son:

| Paquete | Versión instalada | Aviso relevante | ¿Aplica? |
|---|---|---|---|
| `quasar` | 2.18.6 | XSS en `getHead()` (crítico, SSR), *prototype pollution* en `extend()` (moderado, `<=2.21.4`), *DOM clobbering* en `openURL()` (bajo) | El crítico es solo SSR; el de `extend()` sí podría alcanzar la app |
| `vue` | 3.5.29 | XSS vía `@vue/server-renderer` (alto, `<3.5.42`) | Solo SSR; esta app es CSR |
| `axios` | 1.18.1 | Varios de *prototype pollution* / inyección de cabeceras en el adaptador `fetch` (altos y moderados, `<1.20.0`) | Parcialmente; la app usa interceptores y el adaptador del navegador |
| `vite` | 7.3.1 | Ejecución de comandos en Windows vía `launch-editor` (alto), *path traversal* en dev server | Solo entorno de desarrollo/build |
| `happy-dom`, `vitest`, `jsdom` | — | Varios (alto/moderado) | Solo pruebas |

**Dónde está:**
`package.json`, `package-lock.json`

**Cómo podría aprovecharse:**
Un atacante necesitaría una cadena de *prototype pollution* que llegue a Axios/Quasar a través de datos controlables (por ejemplo, respuestas JSON con `__proto__`). No se confirmó una ruta explotable en este código, por eso la probabilidad es baja. El riesgo real hoy es la deuda: el proyecto queda con avisos altos y sin control automatizado.

**Impacto:**
Potencial manipulación de peticiones/cabeceras o denegación de servicio si se combina con otra entrada; y riesgo de que un aviso aplicable pase desapercibido entre el ruido.

**Solución recomendada:**
```bash
npm audit
npm update axios quasar vue
npm audit --audit-level=high   # en CI
```
- Actualizar `axios` a `>=1.20.0`, `quasar` a la última 2.x, `vue` a `>=3.5.42`.
- Separar dependencias de producción y desarrollo; no desplegar `vite`/`happy-dom`.
- Añadir Dependabot/Renovate y `npm audit` al pipeline.

**Referencias:**
- OWASP A06:2021
- CWE-1104

---

### FE-007: Se envía el JWT a la URL de un documento sin validar que pertenezca a la API

| | |
|---|---|
| **Severidad** | Baja |
| **Categoría** | OWASP A01:2021 / A10:2021 · CWE-200 Exposición de información · CWE-522 |
| **Probabilidad de explotación** | Baja |
| **Impacto** | Alto (si se materializa, robo de JWT admin) |
| **Estado** | Por confirmar (depende de que `doc.url` pueda ser manipulada) |

**Qué pasa (en simple):**
Para ver o descargar un documento, el dashboard toma `documento.url` (dato que viene del backend) y hace `fetch(url, { headers: { 'x-token': token } })`. No comprueba que esa URL pertenezca al dominio de la API. Si la URL apunta a otro host, el navegador enviará el JWT a ese host (después del preflight, que un atacante puede permitir).

**Dónde está:**
`src/views/Dashboard.vue:397-401` (ver) y `:423-427` (descargar)

**Código vulnerable:**
```js
const response = await fetch(url, {
    headers: { 'x-token': usuarioStore.token }
});
```

**Cómo podría aprovecharse:**
El backend construye las URLs de documentos con `BACKEND_URL` o, si falta, con `req.get('host')` (`controllers/proveedores.js:637, 805, 832, 966`). Si un atacante con un token de actualización guarda datos con un `Host` manipulado, o si `BACKEND_URL` está mal configurada, la URL almacenada puede apuntar a un dominio externo. Cuando un administrador abre el documento, el frontend envía su JWT a ese dominio. También basta con que un XSS modifique el dato en SharePoint.

**Impacto:**
Robo del JWT de un administrador y, con él, de la sesión completa (1 h).

**Solución recomendada:**
- No adjuntar el token a URLs que vengan de datos. Construir la URL con un origen fijo y un identificador de documento:
```js
const API_ORIGIN = new URL(apiClient.defaults.baseURL).origin;
const safeUrl = new URL(`/api/proveedor/${encodeURIComponent(razon)}/documentos/${encodeURIComponent(nombre)}`, API_ORIGIN);
```
- O mejor: pedir el documento por ID a un endpoint autenticado y devolver el binario.
- Endurecer el backend: fijar `BACKEND_URL` y no usar `req.get('host')` para construir URLs almacenadas.

**Referencias:**
- OWASP A01:2021, A10:2021
- CWE-200, CWE-522

---

### FE-008: Documentos abiertos en pestaña nueva sin `noopener` y sin forzar descarga

| | |
|---|---|
| **Severidad** | Baja |
| **Categoría** | OWASP A03:2021 Inyección (XSS almacenado) · CWE-79 / CWE-1022 Uso de ventana emergente sin `noopener` |
| **Probabilidad de explotación** | Baja |
| **Impacto** | Medio (robo de sesión si el documento se renderiza como HTML) |
| **Estado** | Confirmado |

**Qué pasa (en simple):**
El dashboard descarga el documento como *blob* y lo abre con `window.open(blobUrl, '_blank')` sin `noopener`. Una URL `blob:` hereda el origen del frontend, así que si el navegador llegara a interpretar el contenido como HTML (PDF *polyglot* o respuesta sin tipo fiable), el script correría en el mismo origen y podría leer `localStorage` (donde está el JWT, FE-001) y manipular la ventana que lo abrió. En el formulario del proveedor también hay un `<a target="_blank">` sin `rel="noopener noreferrer"` (`ViewProveedor.vue:1061`).

**Dónde está:**
`src/views/Dashboard.vue:406`
`src/views/ViewProveedor.vue:1061`
(En `AprobarPreRegistro.vue:218` sí se usa `noopener,noreferrer`: bien.)

**Código vulnerable:**
```js
window.open(blobUrl, '_blank');   // sin noopener
```
```html
<a :href="doc.urlExistente" target="_blank">{{ doc.nombreExistente }}</a>
```

**Cómo podría aprovecharse:**
Un proveedor sube un archivo que pasa las validaciones y por dentro es HTML/JS (VULN-F01/F02/F04). Un administrador pulsa "Ver"; si el navegador renderiza el contenido, el script se ejecuta con acceso al almacenamiento del frontend y a `window.opener`. La probabilidad es baja porque el backend sirve `Content-Type: application/pdf`, pero la defensa correcta es no confiar en ello.

**Impacto:**
Robo del JWT y acciones en nombre del administrador, además de *reverse tabnabbing* (redirigir la pestaña original a un sitio de phishing).

**Solución recomendada:**
- `window.open(blobUrl, '_blank', 'noopener,noreferrer')`; para el enlace, `rel="noopener noreferrer"`.
- Servir documentos como `attachment` con `X-Content-Type-Options: nosniff` (backend, VULN-F04).
- Mejor aún: visor aislado en otro origen o `<iframe sandbox>` sin `allow-scripts`.
- Validar el contenido real del PDF en el backend.

**Referencias:**
- OWASP A03:2021
- CWE-79, CWE-1022

---

### FE-009: Validaciones de archivos, NIT, correo y contraseña solo en el cliente

| | |
|---|---|
| **Severidad** | Baja |
| **Categoría** | OWASP A04:2021 Diseño inseguro · CWE-602 Aplicación de seguridad en el cliente · CWE-20 Validación de entrada incorrecta |
| **Probabilidad de explotación** | Media (basta llamar a la API directamente) |
| **Impacto** | Medio (se suben archivos no válidos o se aceptan datos incorrectos) |
| **Estado** | Confirmado |

**Qué pasa (en simple):**
El formulario del proveedor valida en el navegador que los archivos sean PDF y pesen máximo 10 MB, y el registro/activación valida formato de correo, NIT y longitud de contraseña. Esas reglas **no se aplican en el servidor** (o se aplican parcialmente). Un atacante puede saltarse la interfaz y enviar el cuerpo directamente.

**Dónde está:**
- `src/views/ViewProveedor.vue:247-290` (`validarArchivos`, `asignarCertificado`)
- `src/views/ViewProveedor.vue:309-340` (`validarDocumentosAntesDeEnviar`)
- `src/views/ActivarCuenta.vue:19-33, 94-95` (medidor de fuerza y mínimo 8)
- Backend relacionado: VULN-F01/VULN-F02 (tipo real de archivo), VULN-016 (política de contraseña)
- `MAX_FILE_SIZE` es una constante del frontend; el backend acepta un manifiesto sin verificar los archivos (VULN-F03).

**Cómo podría aprovecharse:**
Se envía `POST /api/proveedor/registro/completar-registro-carga-directa/:token` con un archivo que no es PDF o de tamaño mayor, sin pasar por el formulario. El backend actual guarda el manifiesto y confía en la extensión declarada. En la activación de cuenta, la contraseña `12345678` pasa ambas validaciones.

**Impacto:**
Documentos maliciosos almacenados como "oficiales", datos inconsistentes y cuentas con contraseñas débiles. El medidor de fuerza es solo cosmético.

**Solución recomendada:**
- Validar en el backend: bytes mágicos (`%PDF-`), tamaño real, cantidad, tipo permitido, límite por request, antivirus/entubado.
- Validar formato de NIT/correo y esquema del cuerpo con `express-validator`/Zod.
- Política de contraseña de 12+ caracteres y mensaje correcto; el frontend solo como ayuda visual.

**Referencias:**
- OWASP A04:2021
- CWE-602, CWE-20

---

### FE-010: Tokens y datos personales impresos en la consola del navegador

| | |
|---|---|
| **Severidad** | Baja |
| **Categoría** | OWASP A09:2021 Fallas de registro y monitoreo · CWE-532 Inserción de información sensible en logs |
| **Probabilidad de explotación** | Baja |
| **Impacto** | Medio |
| **Estado** | Confirmado |

**Qué pasa (en simple):**
Varias líneas imprimen en consola la respuesta completa del login (incluye el JWT), el token de invitación del proveedor y la ficha completa del proveedor (posible PII y tokens). También se registran errores con objetos de Axios que pueden incluir cabeceras y cuerpos.

**Dónde está:**
- `src/views/Login.vue:53` → `console.log("Login exitoso: ", r.data)` (incluye `token`)
- `src/views/Dashboard.vue:540` → `console.log('Token de registro guardado:', token)`
- `src/stores/aprobarPreRegistro.js:31-32` → respuesta completa del proveedor
- `src/views/AprobarPreRegistro.vue:75` → respuesta completa de la aprobación
- `src/views/Dashboard.vue:789-790` → usuario y rol

**Cómo podría aprovecharse:**
Extensiones del navegador, herramientas de soporte remoto, grabaciones de pantalla o cualquier persona con la consola abierta pueden leer el JWT y los tokens. En un equipo compartido o una sesión de soporte, el token queda visible.

**Impacto:**
Robo de sesión/tokens de invitación y exposición de datos personales.

**Solución recomendada:**
- Eliminar los `console.log` de producción o usar un logger que enmascare (`token: '***'`).
- Configurar `esbuild.drop: ['console']` en el build de producción (o `terserOptions`), manteniendo `console.error` controlado.
- Nunca registrar tokens, contraseñas ni cuerpos completos.

**Referencias:**
- OWASP A09:2021
- CWE-532

---

### FE-011: Sin CSP ni cabeceras de seguridad propias del frontend

| | |
|---|---|
| **Severidad** | Baja |
| **Categoría** | OWASP A05:2021 Configuración de seguridad incorrecta · CWE-693 Protección de mecanismos fallida |
| **Probabilidad de explotación** | Media (si aparece un XSS) |
| **Impacto** | Medio |
| **Estado** | Por confirmar (depende del hosting WordPress/Azure) |

**Qué pasa (en simple):**
`index.html` no define CSP, `Referrer-Policy`, `X-Content-Type-Options` ni `frame-ancestors`. Como la app se sirve dentro de un tema de WordPress, las cabeceras dependen del servidor y de los plugins; no hay nada en el repositorio que las garantice. Con el JWT en `localStorage` (FE-001), una CSP estricta es la principal red de seguridad contra XSS.

**Dónde está:**
`index.html` (sin `<meta http-equiv="Content-Security-Policy">`)
`vite.config.js:26` (`base` dentro de WordPress)

**Cómo podría aprovecharse:**
Si un plugin/tema de WordPress introduce un XSS, la ausencia de CSP permite cargar scripts externos, exfiltrar `localStorage` y conectarse a dominios no previstos. La falta de `frame-ancestors` permite *clickjacking* del panel.

**Impacto:**
Mayor facilidad para robar la sesión y para engañar al usuario con un iframe superpuesto.

**Solución recomendada:**
Definir en el servidor (WordPress/Nginx/Azure) o mediante plugin:
```
Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; connect-src 'self' https://inst-sistemasproveedores-....azurewebsites.net; frame-ancestors 'none'; base-uri 'self'; form-action 'self'
Strict-Transport-Security: max-age=31536000; includeSubDomains
X-Content-Type-Options: nosniff
Referrer-Policy: no-referrer
Permissions-Policy: camera=(), microphone=(), geolocation=()
```
> Nota: Quasar inyecta estilos en línea; habrá que ajustar `style-src` o usar *nonces*. Validar con report-only antes de bloquear.

**Referencias:**
- OWASP A05:2021
- CWE-693

---

### FE-012: Manejo de errores inconsistente; se muestran mensajes internos y hay fallos silenciosos

| | |
|---|---|
| **Severidad** | Informativa |
| **Categoría** | OWASP A09:2021 / A04:2021 · CWE-209 Generación de mensajes de error con información sensible · CWE-391 Errores no verificados |
| **Probabilidad de explotación** | Baja |
| **Impacto** | Bajo |
| **Estado** | Confirmado |

**Qué pasa (en simple):**
- Varios `catch` muestran directamente `error.response?.data?.msg` del backend, que puede incluir detalles internos (VULN-013).
- En `ViewProveedor.vue:592-600`, si el backend responde `success: false` sin excepción, la interfaz **no muestra nada**: el usuario pulsa "Guardar" y no pasa nada.
- `AprobarPreRegistro.vue` registra el objeto de error completo (puede incluir respuesta y cabeceras).
- El interceptor solo trata 401; un 403 deja al usuario en una pantalla sin explicación.
- `Login.vue:32-42` tiene una función `handleLogin()` muerta que llama a `usuarioStore.usuario(credentials)`, un método que no existe; si alguien la invoca, lanza excepción.
- `useProveedorPaginado.js:35-41` relanza el error y `onMounted` no lo captura, generando una promesa rechazada sin manejar.

**Dónde está:**
`src/views/ViewProveedor.vue:592-600`, `src/services/axios.js:29-48`, `src/views/AprobarPreRegistro.vue:75`, `src/views/Login.vue:32-42`, `src/composables/useProveedorPaginado.js:35-41`

**Cómo podría aprovecharse:**
No es explotable por sí solo. Un atacante puede usar los mensajes internos para entender la infraestructura; un usuario legítimo puede interpretar un fallo silencioso como "guardado" y reintentar, generando duplicados.

**Impacto:**
Poca información interna adicional y peor experiencia/operación. No compromete datos por sí mismo.

**Solución recomendada:**
- Mensaje genérico al usuario + ID de correlación; el detalle solo en logs del servidor.
- Comprobar siempre `response.data.success` y mostrar un error si es `false`.
- Manejar 401, 403, 404, 409, 429 y errores de red de forma diferenciada.
- Añadir un `app.config.errorHandler` global y limpiar el código muerto.

**Referencias:**
- OWASP A09:2021, A04:2021
- CWE-209, CWE-391

---

### FE-013: URL de API hardcodeada, sin variables `VITE_*`, y endpoint de actualización desalineado

| | |
|---|---|
| **Severidad** | Informativa |
| **Categoría** | OWASP A05:2021 Configuración de seguridad incorrecta · CWE-1059 Documentación/Configuración insuficiente |
| **Probabilidad de explotación** | Baja |
| **Impacto** | Bajo (riesgo operativo: apuntar a producción/pruebas equivocadas) |
| **Estado** | Confirmado |

**Qué pasa (en simple):**
- La URL del backend está escrita en el código (`axios.js:6`), no en una variable `VITE_*`. No hay ningún uso de `import.meta.env` en el proyecto ni archivo `.env`. Esto no filtra secretos (la URL es pública), pero impide separar entornos y hace fácil que un build de pruebas pegue contra producción.
- El frontend llama a `GET /api/proveedor/actualizacion-token/:token`, pero el backend expone `GET /api/proveedor/actualizacion/:token` (`routes/proveedores.js:12`). La llamada devuelve 404 siempre, así que el flujo de actualización nunca entra en modo `actualizacion` y los enlaces de actualización se tratan como inválidos. Es un fallo funcional, no una vulnerabilidad, pero afecta el ciclo de vida de los tokens y puede empujar a los proveedores a pedir enlaces nuevos.
- Quedan restos de código comentado que leían `localStorage.getItem('token')` (`AprobarPreRegistro.vue:106, 139`); conviene confirmar que no exista una clave `token` antigua en navegadores de producción.

**Dónde está:**
`src/services/axios.js:6`, `src/views/ViewProveedor.vue:732`, `backend/routes/proveedores.js:12`

**Cómo podría aprovecharse:**
No es un vector directo. El riesgo es operativo: un despliegue apuntando al backend equivocado, o una URL de API que cambie y obligue a reconstruir; también dificulta aplicar CSP con `connect-src` correcto.

**Impacto:**
Bajo. Principalmente errores de configuración y un flujo de actualización roto.

**Solución recomendada:**
```js
baseURL: import.meta.env.VITE_API_URL
```
- Validar al arrancar que `VITE_API_URL` existe y es HTTPS.
- Alinear la ruta del frontend con el backend (`/actualizacion/${token}`) o añadir la ruta que falta en el backend.
- Eliminar código muerto y documentar las variables en `.env.example`.

**Referencias:**
- OWASP A05:2021
- CWE-1059

---

## 6. Cruce con el backend y CORS

### 6.1 Endpoints que consume el frontend

| Endpoint consumido | Dónde | Protección en backend | Veredicto |
|---|---|---|---|
| `POST /api/usuario/login` | `Login.vue:48` | Público, sin rate limit | Correcto que sea público; falta VULN-009 |
| `POST /api/usuario/activar` | `ActivarCuenta.vue:50` | Público + token con expiración | Correcto; contraseña débil (VULN-016) |
| `POST /api/usuario` | `Dashboard.vue:490` | `validarJWT` + `esAdmin` | Bien; el frontend no comprueba rol aquí, pero el backend sí |
| `GET /api/proveedor/buscar` | `useProveedorPaginado.js:24`, `useReenvioCorreo.js:43`, `Dashboard.vue:681` | **Sin autenticación** | **VULN-001 (Crítica)**: el frontend descarga todo |
| `GET /api/proveedor/resumen` | `Dashboard.vue:726` | Solo `validarJWT`, no `esAdmin` | Devuelve PII de pre-registros a cualquier usuario autenticado |
| `GET /api/proveedor/:razonSocial` | `stores/aprobarPreRegistro.js:23` | `validarJWT` + `esAdmin` | Bien |
| `GET /api/proveedor/actualizacion-token/:token` | `ViewProveedor.vue:732` | **No existe** (backend: `/actualizacion/:token`) | 404; flujo de actualización roto (FE-013) |
| `GET /api/proveedor/verificar-token/:token` | `ViewProveedor.vue:757` | Público, token en URL | Correcto por diseño; VULN-018 |
| `POST /api/proveedor/registro` | `Dashboard.vue:520` | `validarJWT` + `esAdmin` | Bien |
| `POST /api/proveedor/solicitar-urls-carga/:token` | `ViewProveedor.vue:306` | Público, token de invitación | VULN-006 / VULN-F01 |
| `POST /api/proveedor/registro/completar-registro-carga-directa/:token` | `ViewProveedor.vue:564` | Público, token de invitación | VULN-006 / VULN-F01 / F03 |
| `PUT /api/proveedor/:token/actualizar-datos-carga-directa` | `ViewProveedor.vue:582` | Público, token de actualización | VULN-006 / VULN-F01 |
| `POST /api/proveedor/aprobar/pre-registro/:razonSocial` | `AprobarPreRegistro.vue:70` | `validarJWT` + `esAdmin` | Bien |
| `POST /api/proveedor/rechazar/pre-registro/:razonSocial` | `AprobarPreRegistro.vue:70` | `validarJWT` + `esAdmin` | Bien |
| `POST /api/proveedor/reenviar-correos` | `useReenvioCorreo.js:97` | `validarJWT` + `esAdmin` | Bien; pero la lista se obtuvo de `/buscar` |
| `PUT /api/proveedor/:razonSocial/solicitar-actualizacion` | `Dashboard.vue:660` | `validarJWT` + `esAdmin` | Bien |
| `PUT /api/proveedor/inactivar-proveedor/:razonSocial` | `Dashboard.vue:631` | `validarJWT` + `esAdmin` | Bien |
| `PUT /api/proveedor/:RazonSocial` | `Dashboard.vue:584, 592` | `validarJWT` + `esAdmin` | Bien |
| `GET /api/proveedor/admin/cron-config` | `Dashboard.vue:697` | Solo `validarJWT` | **VULN-019**; además el frontend lo pide para todos los usuarios |
| `PUT /api/proveedor/admin/cron-config` | `Dashboard.vue:708` | `validarJWT` + `esAdmin` | Bien |
| `GET /api/proveedor/:razonSocial/documentos/:nombre` | `AprobarPreRegistro.vue:218`, `Dashboard.vue:397-427` | Autenticación **comentada** | **VULN-002 (Crítica)**; el frontend depende de que sea pública |
| `PUT /api/proveedor/:token/actualizar-datos-carga-directa` | `ViewProveedor.vue:582` | Público, token | Correcto por diseño; depende de VULN-006 |

**Conclusión del cruce:** las acciones de escritura y administración están razonablemente protegidas en el backend (`validarJWT` + `esAdmin`), así que los guards del router **no son la única protección** para ellas. El problema está en las **lecturas**: `/buscar` (pública), `/resumen` (cualquier autenticado), `/cron-config` (cualquier autenticado) y `/documentos` (pública). El frontend consume esas lecturas como si fueran seguras y expone sus resultados en el navegador.

### 6.2 CORS revisado desde ambos lados

**Backend (`app.js:12-39`):**
- Lista blanca explícita: `FRONTEND_URL_PRODUCCION`, `URL_PRUEBAS`, `https://www.proveedor.pch-sbo.com`, `https://proveedor.pch-sbo.com`, `http://localhost:5173`, `http://localhost:3000`.
- Sin `origin: '*'`. `allowedHeaders` incluye `x-token`. Métodos amplios pero normales.
- `credentials: true` es innecesario porque no se usan cookies; si algún día se añaden, hay que revisar que ningún origen de la lista sea de pruebas.
- Peticiones sin `Origin` se permiten (normal para curl/Postman). Eso **no** es un control de acceso: los endpoints públicos siguen siendo públicos para cualquiera que no use navegador.

**Frontend:**
- Usa `https://inst-sistemasproveedores-....azurewebsites.net/` como `baseURL` y manda `x-token`, lo que obliga a preflight en cada llamada con ese header.
- El origen real del frontend debe ser exactamente uno de la lista. Si WordPress se sirve desde otro dominio/subdominio (por ejemplo, un entorno de staging), las llamadas fallarán por CORS.
- `base: '/wp-content/themes/popularfx/vue-app/'` confirma que la app vive dentro de WordPress; el origen es el del sitio, no un dominio propio de la SPA.

**Puntos a confirmar:**
- Valor real de `URL_PRUEBAS` y `FRONTEND_URL_PRODUCCION` (no se muestran aquí). Si `URL_PRUEBAS` es un comodín o un dominio amplio, se debilita la lista blanca.
- Configuración CORS del portal de Azure App Service: puede añadir orígenes adicionales que no se ven en el código.
- Cabeceras del hosting WordPress.

**Veredicto CORS:** la configuración del backend está bien planteada (lista blanca, sin comodín). No es la causa de los problemas; el riesgo viene de que CORS no sustituye autenticación y de que los endpoints públicos se pueden llamar sin navegador.

---

## 7. Buenas prácticas ya implementadas

- **Sin XSS directo en plantillas:** no se encontró `v-html`, `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `eval`, `new Function` ni `document.write` en `src/`. Vue escapa las interpolaciones por defecto.
- **Sin secretos en el frontend:** no hay `.env` versionado, ni claves, ni tokens hardcodeados en `src/`; el historial Git del frontend no muestra archivos de secretos. No se usan variables `VITE_*` (por tanto, no hay riesgo de filtrar una clave por el bundle).
- **Token en header, no en cookie:** el uso de `x-token` evita CSRF clásico. (El problema es que además se persiste en `localStorage`, FE-001).
- **CORS con lista blanca:** sin `*`, con `x-token` permitido y orígenes concretos.
- **Guards + backend:** para las acciones administrativas, el backend valida JWT y rol; los guards no son la única barrera.
- **Interceptor 401:** limpia el store y redirige al login guardando la ruta, con protección contra bucles.
- **`noopener,noreferrer`:** usado correctamente al abrir la pantalla de aprobación en pestaña nueva (`Dashboard.vue:475`) y al abrir documentos en `AprobarPreRegistro.vue:218`.
- **Validación de archivos como UX:** el filtro de PDF/tamaño en el cliente mejora la experiencia, aunque no sustituye al servidor (FE-009).
- **Manejo de loading/errores en la UI:** hay estados de carga, reintento y notificaciones; la intención es buena aunque sea inconsistente (FE-012).

---

## 8. Plan de remediación priorizado

### Urgente (esta semana)
- [ ] **FE-001:** dejar de persistir el token. Cambiar `paths` por `pick: ['usuario']` (o mover la sesión a cookie `HttpOnly`) y limpiar `auth.store` en producción. Definir antes el mecanismo de sesión al recargar.
- [ ] **FE-002:** no persistir `tokenRegistro`; limpiar `localStorage['proveedor']` al cerrar sesión.
- [ ] **FE-010:** eliminar los `console.log` de login, token de invitación y fichas de proveedor; activar el *drop* de `console` en el build.
- [ ] **FE-004 / VULN-001:** proteger `/buscar` en el backend y dejar de descargar la lista completa en el frontend; añadir `esAdmin` a `/resumen` y `/cron-config`.
- [ ] **FE-006:** actualizar `axios` (`>=1.20.0`), `quasar` y `vue`; ejecutar `npm audit` en CI.

### Corto plazo (1 a 4 semanas)
- [ ] **FE-005:** evaluar Entra ID + MFA para usuarios internos y revocación real de sesión.
- [ ] **FE-003:** no confiar en `localStorage` para el rol; validar el perfil contra el backend y manejar 403.
- [ ] **FE-007:** validar el origen de las URLs de documentos antes de enviar el token (o usar IDs).
- [ ] **FE-008:** añadir `noopener,noreferrer` y forzar descarga/visor aislado.
- [ ] **FE-009:** llevar todas las validaciones al backend (PDF real, tamaño, esquema, política de contraseña).
- [ ] **FE-011:** definir CSP y cabeceras de seguridad en el hosting.
- [ ] **FE-013:** alinear el endpoint de actualización y mover la URL de API a `VITE_API_URL`.

### Largo plazo (mejora continua)
- [ ] **FE-012:** estandarizar errores, logs y IDs de correlación; limpiar código muerto.
- [ ] Añadir pruebas E2E de autorización y de almacenamiento de sesión.
- [ ] Revisar el impacto de servir la SPA dentro de WordPress (plugins de terceros comparten origen).
- [ ] Añadir escaneo de dependencias y de secretos en el pipeline.

---

## 9. Pruebas recomendadas

- **Sesión:** tras iniciar sesión, comprobar que `localStorage` **no** contiene el JWT; tras cerrar sesión, que no queda ningún token; tras recargar, que el comportamiento de sesión es el diseñado.
- **Autorización:** un usuario con rol `usuario` (y un usuario anónimo) no puede obtener datos de `/buscar`, `/resumen` ni `/cron-config`.
- **Guard:** editar `auth.store` con un token falso y rol `admin`; la app no debe mostrar datos ni permitir acciones, y debe redirigir/limpiar la sesión.
- **XSS:** introducir `<img src=x onerror=...>` en `RazonSocial`, `comentario` y nombres de archivo; verificar que se muestran como texto.
- **Documentos:** abrir un PDF *polyglot* de prueba y verificar que no se ejecuta como HTML, que se descarga y que no hay `window.opener`.
- **Validación servidor:** enviar directamente a la API un archivo `.txt` renombrado a `.pdf`, uno de 20 MB y una contraseña `12345678`; deben rechazarse.
- **CORS:** desde un origen no listado, comprobar que el navegador bloquea; desde los orígenes listados, que funciona; y confirmar que `/buscar` sigue respondiendo a `curl` (lo que demuestra que CORS no es autenticación).
- **Dependencias:** `npm audit --audit-level=high` debe pasar en CI.

---

## 10. Limitaciones

- Esta auditoría se basa en lectura de código y configuración; no incluye pruebas de penetración en un entorno en ejecución.
- No se inspeccionaron las cabeceras reales del hosting WordPress, la configuración CORS del portal de Azure ni el tenant de Entra ID; los hallazgos que dependen de ello quedaron como **Por confirmar**.
- No se revisaron `node_modules/`, `dist/` ni `.git/` por regla de la auditoría.
- El análisis de dependencias se hizo con `npm audit` en el workspace local; los avisos de SSR y de herramientas de desarrollo no aplican necesariamente a producción.
- Puede haber vulnerabilidades que no se detectaron. Este informe no garantiza la ausencia de fallos.

---

## 11. ¿Cambia la severidad de alguna VULN existente?

**Respuesta corta:** ninguna VULN existente cambia de categoría de forma automática. La única reclassificación que recomiendo es **VULN-017 (Baja → Media)**, por el efecto combinado del logout solo en cliente y el JWT persistido en `localStorage`. Las demás se confirman o empeoran en probabilidad, pero no en severidad asignada.

| VULN existente | Severidad actual | ¿Cambia? | Motivo según el frontend |
|---|---|---|---|
| VULN-001 (`/buscar` público) | Crítica | No | Se confirma y se amplifica: el dashboard y el diálogo de reenvío descargan **toda** la lista (incluidos tokens) en el navegador de cualquier usuario autenticado. La severidad ya era la máxima. |
| VULN-002 (descarga sin auth) | Crítica | No | Se confirma: `AprobarPreRegistro.vue:218` abre la URL sin token y funciona precisamente porque el endpoint es público. Al corregir el backend habrá que actualizar el frontend; si no, se rompe la vista de documentos. |
| VULN-006 (tokens de invitación sin expiración) | Alta | No | Mayor exposición: el token se persiste en `localStorage` y se imprime en consola (FE-002/FE-010). Sube la probabilidad, no la categoría. |
| VULN-007 (tokens en logs) | Alta | No | Se suma logging en el cliente (FE-010). El hallazgo del backend sigue igual. |
| VULN-010 (login no verifica cuenta activa) | Media | No | El logout es solo local y el JWT dura 1 h; una cuenta desactivada conserva acceso hasta que expire. Refuerza el impacto, pero no cambia la categoría. |
| VULN-017 (JWT sin algoritmo/emisor/audiencia fijos y sin invalidación) | Baja | **Sí, recomiendo Media** | El "logout" no revoca nada y el token queda en `localStorage`; un token robado sirve hasta 1 h desde cualquier equipo. La falta de revocación deja de ser teórica. |
| VULN-019 (cron legible por cualquier autenticado) | Baja | No | Se confirma: `Dashboard.vue:788-798` llama a `cargarConfigCron()` para **todos** los usuarios, no solo admin. Sigue siendo información de baja sensibilidad. |
| VULN-016 (política de contraseñas débil) | Baja | No | El medidor de fuerza del frontend es cosmético; `12345678` pasa. Sin cambio. |
| VULN-009 (sin rate limiting) | Media | No | El frontend no añade bloqueo ni captcha; el login sigue expuesto a fuerza bruta. |
| VULN-008 (dependencias backend) | Media | No | Es independiente, pero FE-006 añade deuda equivalente en el frontend. |
| VULN-F04 (documentos `inline` sin `nosniff`) | Media | No | Se confirma la ruta de exposición: el dashboard abre documentos en pestaña nueva sin `noopener` (FE-008). |
| VULN-003 / VULN-004 / VULN-005 / VULN-011 / VULN-012 / VULN-013 / VULN-014 / VULN-015 / VULN-018 / VULN-020 / VULN-021 / VULN-022 | — | No | Sin relación directa con el frontend o ya cubiertas; no se repiten aquí. |

**Matiz importante sobre VULN-002:** hoy el frontend "se apoya" en que la descarga es pública. Si se corrige solo el backend (como debe hacerse), `AprobarPreRegistro.vue:218` dejará de funcionar. La corrección debe coordinarse: el frontend debe pedir el documento con el header `x-token` (como ya hace `Dashboard.vue`) y el backend debe validar el nombre contra la lista de documentos del proveedor.
