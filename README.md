# MEXCY STUDIO · sitio web (Cloudflare Pages)

Sitio oficial de MEXCY STUDIO en **mexcy.com.mx**, sin insignias de terceros.

## Estructura
- `public/` → lo que se publica (página, imágenes, video, tipografías y `_headers` de seguridad).
- `functions/api/contacto.js` → función del formulario (`POST /api/contacto`): valida, guarda la solicitud y la aceptación en Supabase y avisa por correo con Resend.
- `backend/` → esquema de la base de datos, respaldo y pruebas (no se publica).

## Despliegue en Cloudflare
El repositorio trae `wrangler.jsonc` (Worker con archivos estáticos de `public/` y el formulario en `worker/index.js`). En Cloudflare: Create application → From Git repository → deploy command `npx wrangler deploy`.

### Alternativa: Cloudflare Pages
- Framework preset: **None**
- Build command: *(vacío)*
- Build output directory: **public**

## Formulario (sin claves externas)
El formulario funciona con servicios de la misma cuenta de Cloudflare, declarados en `wrangler.jsonc`:
- `EMAIL` (Cloudflare Email Service): manda el aviso de cada solicitud a mexcystudio@gmail.com desde cotizaciones@mexcy.com.mx. El dominio está dado de alta en Email Sending y el correo de destino debe estar verificado en Email Routing → Destination addresses.
- `SOLICITUDES` (Workers KV, «mexcy-solicitudes»): guarda cada solicitud y su registro de aceptación (`sol:<folio>`), el límite anti-abuso y una sal aleatoria para el hash de IP.
Si el envío falla, la página ofrece mandar la misma solicitud por WhatsApp o copiarla para correo.

## Alternativa: Supabase + Resend (opcional, no activa)
### Variables y secretos (Settings → Variables and Secrets)
Nunca van en el código. Se crean en Cloudflare cuando el formulario se active:
`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, `RESEND_FROM`, `CONTACT_TO`, `IP_SALT`, `ALLOWED_ORIGINS` (`https://mexcy.com.mx,https://www.mexcy.com.mx`).

Mientras no existan, el formulario responde con un error honesto (no simula envíos).

## Pruebas
`node backend/tests/contacto.test.mjs`

## Actualizar el sitio
Cada cambio que se sube a la rama `main` de GitHub se publica solo en mexcy.com.mx en uno o dos minutos.
