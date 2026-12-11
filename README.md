# LoboOS

Check-in y membresías de LOBO MMA. Next.js (App Router) + Tailwind + Supabase. Ver `CLAUDE.md` para el contexto y las decisiones.

## Puesta en marcha

1. Crea un proyecto en Supabase y ejecuta **en orden** los archivos de `supabase/migrations/` en el SQL Editor (o `supabase db push` con la CLI).
2. En Supabase → Authentication, **desactiva el registro público**.
3. Copia `.env.example` a `.env.local` y llena las llaves.
4. `npm install`
5. Crea el primer administrador (ver la regla completa en `CLAUDE.md` → *Regla: administrador del sistema*):
   ```bash
   npm run crear-admin -- correo@del-dueño.com "Nombre"
   ```
6. `npm run dev`
   - Sitio público del gym: http://localhost:3000
   - Quiosco del socio: http://localhost:3000/checkin (la tablet de recepción debe abrir esta dirección, no la raíz)
   - Panel del staff: http://localhost:3000/staff (entra con la cuenta del admin)

## Cuentas del staff

- **Admin**: la cuenta dueña (siempre debe haber al menos uno activo; para venderlo o traspasarlo ver `CLAUDE.md`). Crea las cuentas de recepción en *Equipo* con el correo de cada persona; la app genera una contraseña temporal que se muestra una sola vez y que se pide cambiar al primer inicio de sesión. También puede restablecer contraseñas y desactivar cuentas (pierden acceso al instante).
- **Recepción**: socios, pagos, alertas y entradas del día.
- Cada alta, edición, pago y resolución de alerta queda a nombre de quien lo hizo (tabla `audit_log`, solo lectura). Se ve en la ficha de cada socio.

## Publicar en Netlify (plan gratuito)

El plan gratuito de Netlify permite uso comercial, pero tiene un **límite de 300 créditos al mes**; si se acaban, el sitio se pausa hasta el mes siguiente. Por eso el panel de recepción recibe los check-ins por Supabase Realtime en vez de preguntar al servidor cada pocos segundos.

1. Aplica todas las migraciones de `supabase/migrations/` (la `0005` activa Realtime para los check-ins).
2. En Netlify: *Add new project* → *Import an existing project* → GitHub → este repositorio. La configuración de build sale de `netlify.toml`.
3. En *Project configuration → Environment variables* agrega (con todos los *scopes*):
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (márcala como secreta)
   - Opcional: `GMAIL_USER`, `GMAIL_APP_PASSWORD`
4. *Deploy*. Las variables `NEXT_PUBLIC_*` se incrustan al compilar: si las cambias, vuelve a desplegar.

**Cuidar los créditos:** cada despliegue a producción cuesta 15 créditos y cada `git push` a `main` despliega. Agrupa los cambios en pocos *push* al mes y revisa el consumo en Netlify → *Usage*. Las Deploy Previews no consumen créditos.

## Sitio público (eventos y coaches)

La raíz del dominio es la página del gym: inicio, **Eventos** (próximas peleas y resultados), **Peleadores** (los del gym, con los campeones primero: títulos, récord, historial de peleas y videos) y **Coaches** (perfil, entrenamiento personalizado, contacto por WhatsApp/Instagram y videos). No pide cuenta.

- Se edita desde el panel → **Sitio** (solo admin). Cada evento y perfil tiene la casilla *Publicar en el sitio*; sin ella queda como borrador y nadie de fuera lo ve.
- **Perfiles**: cada persona se captura una sola vez y se marca como *Coach*, *Peleador del gym* o ambas; aparece en las secciones que le toquen. Los peleadores con al menos un título (uno por línea) salen primero, con insignia 🏆. Cada perfil puede tener WhatsApp e Instagram, TikTok, Facebook y YouTube (se escribe el usuario o se pega el enlace del perfil).
- **Peleas de un evento**: se elige al peleador de la lista de perfiles (su nombre enlaza a su perfil y la pelea aparece en su historial) o se escribe el nombre si no tiene perfil.
- **Imágenes** (cartel del evento, foto del coach): se comprimen en el navegador y se suben directo a Supabase Storage (bucket `media`), sin pasar por Netlify. Al reemplazar o borrar, la imagen anterior se elimina.
- **Videos** (en cada coach y en cada evento): se pega el enlace de un reel o publicación de Instagram, de un video de TikTok (sirve el enlace corto de *Compartir*) o de un video/Short de YouTube (puede ser *no listado*); los reels, TikToks y Shorts se muestran en formato vertical. El video debe ser público para que se vea en el sitio. El video no se sube al sistema: subir archivos de video agotaría rápido el almacenamiento y la transferencia de los planes gratuitos.
- Las páginas públicas se guardan en caché y se actualizan al instante cuando el admin guarda un cambio, así que las visitas casi no consumen créditos de Netlify.
- Los cambios quedan en la bitácora (`audit_log`).

## Bienvenida con el código de socio

En la ficha del socio, *Bienvenida y código de acceso* abre WhatsApp con un mensaje de bienvenida que incluye su código (editable). WhatsApp solo recibe texto por este medio: para mandarle también el QR, usa *Descargar QR* y adjúntalo en el chat. Cada envío queda registrado igual que los recordatorios.

## Recordatorios de renovación

En la ficha de cada socio, la sección *Recordatorio de renovación* propone un mensaje según su situación (faltan N días, vence hoy, ya venció) que se puede editar antes de enviar. Cada envío queda registrado con el medio, quién lo envió y cuándo.

- **WhatsApp**: abre WhatsApp (app o WhatsApp Web) en el chat del socio con el mensaje listo; quien atiende solo toca *Enviar*. Sale del WhatsApp que esté abierto en ese dispositivo, así que conviene usar el del gym. Los teléfonos de 10 dígitos se toman como de México (+52).
- **Correo**: la app lo envía directo desde el Gmail del gym. Configuración (una sola vez):
  1. En la cuenta de Google del gym, activa la **verificación en dos pasos**.
  2. Entra a https://myaccount.google.com/apppasswords, crea una contraseña de aplicación (nombre: "LoboOS") y copia las 16 letras.
  3. En `.env.local` (y en las variables del hosting):
     ```
     GMAIL_USER=correo-del-gym@gmail.com
     GMAIL_APP_PASSWORD=abcd efgh ijkl mnop
     ```
  4. Reinicia la app. Gmail permite unos 500 correos al día.

  Si cambias la contraseña de la cuenta de Google, la contraseña de aplicación deja de funcionar y hay que crear otra.

## Estructura

```
supabase/migrations/      Esquema, vista member_status y funciones (check-in, renovación, alertas)
src/proxy.ts              Refresca la sesión y protege /staff
src/app/(sitio)/          Sitio público: inicio, eventos y coaches
src/app/checkin/          Quiosco del socio + server action
src/app/login/            Login del staff
src/app/staff/            Recepción (alertas y entradas del día) + actions
src/app/staff/socios/     Lista con filtros, alta, ficha con QR e historial, registrar pago
src/app/staff/equipo/     Cuentas del staff (solo admin)
src/app/staff/sitio/      Edición del sitio público: eventos, peleas, coaches y videos (solo admin)
src/app/staff/cuenta/     Cambio de contraseña propia
src/components/           Íconos, badges de estado, formularios, subida de imágenes
src/components/site/      Tarjetas y reproductor de video del sitio público
src/lib/                  Supabase (sesión y service role), auth, formato de fechas
src/types/                Tipos compartidos
scripts/create-admin.mjs  Crea o promueve un administrador (npm run crear-admin)
tailwind.config.ts     Tokens de color de la marca
```
