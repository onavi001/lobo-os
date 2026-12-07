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
