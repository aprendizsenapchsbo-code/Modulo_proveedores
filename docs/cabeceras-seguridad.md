# Cabeceras de seguridad del frontend (FE-011)

> **Estado: propuesta, sin activar.** Este documento no cambia el código ni la
> configuración del servidor. Sirve para que quien administre el hosting
> (LiteSpeed + WordPress) aplique y valide las cabeceras en una ventana de
> mantenimiento.

## Contexto

La aplicación Vue 3 + Quasar se compila dentro de un tema/sitio WordPress y se
sirve desde LiteSpeed. Las cabeceras de seguridad dependen del servidor, del
tema y de los plugins; hoy no hay nada en el repositorio que las garantice.

Riesgo principal: si un plugin o tema introduce un XSS, la falta de CSP facilita
cargar scripts externos, leer el almacenamiento del navegador y conectarse a
dominios no previstos. `frame-ancestors` reduce el riesgo de *clickjacking*.

## Cabeceras recomendadas

```
Content-Security-Policy-Report-Only: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data:; connect-src 'self' https://inst-sistemasproveedores-ajcue3g5hkh5dpd2.canadacentral-01.azurewebsites.net; frame-ancestors 'self'; base-uri 'self'; form-action 'self'; object-src 'none'
Strict-Transport-Security: max-age=31536000; includeSubDomains
X-Content-Type-Options: nosniff
Referrer-Policy: no-referrer
Permissions-Policy: camera=(), microphone=(), geolocation=()
```

Notas:

- Empezar con `Content-Security-Policy-Report-Only`, **nunca** con la cabecera
  que bloquea (`Content-Security-Policy`) de una vez.
- Quasar inyecta estilos en línea: por eso `style-src` lleva
  `'unsafe-inline'`. Antes de pasar a modo bloqueo, evaluar *nonces* o *hashes*
  y revisar los reportes.
- `connect-src` debe incluir el dominio real de la API. Si cambia el backend,
  actualizar esta lista. Si el frontend y la API quedan en el mismo dominio,
  basta `'self'`.
- `frame-ancestors`: usar `'self'` si el sitio incrusta la app en un iframe
  propio; `'none'` si nunca debe incrustarse. Confirmar con el equipo de
  WordPress antes de bloquear.
- `img-src https:` es amplio a propósito por logos y contenido del tema.
  Ajustar cuando se conozcan los dominios reales.
- HSTS solo tiene efecto por HTTPS y no se puede revertir rápido: aplicarlo
  cuando el sitio ya funcione siempre por HTTPS.

## Cómo aplicarlo en LiteSpeed (ejemplo)

LiteSpeed respeta las directivas `Header` de Apache si `mod_headers` está
disponible. Colocar en el `.htaccess` del sitio (o del subdirectorio donde vive
la app), **después** de las reglas de WordPress:

```apache
<IfModule mod_headers.c>
    Header always set Content-Security-Policy-Report-Only "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data:; connect-src 'self' https://inst-sistemasproveedores-ajcue3g5hkh5dpd2.canadacentral-01.azurewebsites.net; frame-ancestors 'self'; base-uri 'self'; form-action 'self'; object-src 'none'"
    Header always set Strict-Transport-Security "max-age=31536000; includeSubDomains"
    Header always set X-Content-Type-Options "nosniff"
    Header always set Referrer-Policy "no-referrer"
    Header always set Permissions-Policy "camera=(), microphone=(), geolocation=()"
</IfModule>
```

Advertencias:

- No duplicar cabeceras que ya envíe WordPress o un plugin. Verificar primero
  con `curl -I https://<dominio>/<ruta-de-la-app>` y eliminar la fuente
  duplicada.
- Algunos paneles de LiteSpeed no permiten `Header` en `.htaccess`; en ese caso
  se configura en el panel (Listeners → Header operations) o se pide al
  proveedor.
- Las reglas del `.htaccess` pueden afectar a todo WordPress, no solo a la app.
  Probar en un entorno de staging.

## Validación

1. `curl -I` y comprobar que aparecen las cabeceras una sola vez.
2. Abrir la app con la consola del navegador y revisar los reportes de CSP:
   no debe haber bloqueos de recursos legítimos.
3. Probar login, dashboard, carga de documentos y descargas.
4. Revisar reportes durante al menos una semana.
5. Solo entonces cambiar `Content-Security-Policy-Report-Only` por
   `Content-Security-Policy` y repetir las pruebas.

## Pendiente / fuera de este documento

- Endpoint para recolectar reportes CSP (`report-uri`/`report-to`): no se
  incluye para no agregar rutas ni dependencias.
- Activar las cabeceras: lo hace quien administra el hosting, no el equipo de
  desarrollo.
- Rotar el JWT a cookie `HttpOnly` (fases 1-2 de D2) reduciría aún más el
  impacto de un XSS; queda aparcado hasta probar el sistema real.
