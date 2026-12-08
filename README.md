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
   - Quiosco del socio: http://localhost:3000/checkin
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
src/app/checkin/          Quiosco del socio + server action
src/app/login/            Login del staff
src/app/staff/            Recepción (alertas y entradas del día) + actions
src/app/staff/socios/     Lista con filtros, alta, ficha con QR e historial, registrar pago
src/app/staff/equipo/     Cuentas del staff (solo admin)
src/app/staff/cuenta/     Cambio de contraseña propia
src/components/           Íconos, badges de estado, formularios, auto-refresco
src/lib/                  Supabase (sesión y service role), auth, formato de fechas
src/types/                Tipos compartidos
scripts/create-admin.mjs  Crea o promueve un administrador (npm run crear-admin)
tailwind.config.ts     Tokens de color de la marca
```
