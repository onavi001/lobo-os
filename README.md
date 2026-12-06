# LoboOS

Check-in y membresías de LOBO MMA. Next.js (App Router) + Tailwind + Supabase. Ver `CLAUDE.md` para el contexto y las decisiones.

## Puesta en marcha

1. Crea un proyecto en Supabase y ejecuta **en orden** los archivos de `supabase/migrations/` en el SQL Editor (o `supabase db push` con la CLI).
2. En Supabase → Authentication, **desactiva el registro público** (solo el staff tiene cuenta).
3. Crea las cuentas del staff en Authentication → Users → *Add user* (correo y contraseña, marcando *Auto Confirm*).
4. Copia `.env.example` a `.env.local` y llena las llaves.
5. `npm install && npm run dev`
   - Quiosco del socio: http://localhost:3000/checkin
   - Panel del staff: http://localhost:3000/staff

## Estructura

```
supabase/migrations/      Esquema, vista member_status y funciones (check-in, renovación, alertas)
src/proxy.ts              Refresca la sesión y protege /staff
src/app/checkin/          Quiosco del socio + server action
src/app/login/            Login del staff
src/app/staff/            Recepción (alertas y entradas del día) + actions
src/app/staff/socios/     Lista con filtros, alta, ficha con QR, registrar pago
src/components/           Íconos, badges de estado, formularios, auto-refresco
src/lib/                  Supabase (sesión y service role), auth, formato de fechas
src/types/                Tipos compartidos
tailwind.config.ts     Tokens de color de la marca
```
