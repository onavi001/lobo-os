# LoboOS — Sistema de check-in y membresías para LOBO MMA

## Contexto
Gimnasio local en Jalisco (LOBO MMA, Team Grasso), de 100 a 200 socios. Se reemplaza por completo la página actual (https://lobogym.netlify.app); no se conserva nada de ella. Instagram del gym: https://www.instagram.com/lobogymma/

**Objetivo:** que el socio registre su entrada con QR o código de socio, y que el staff controle cuándo vence la mensualidad de cada uno.

## Stack propuesto
Next.js (App Router) + TypeScript + Tailwind CSS + Supabase (Postgres + Auth). Despliegue en Vercel o Netlify. Sin microservicios.

## Decisiones tomadas
- Una sola membresía estándar, sin planes distintos.
- El check-in lo hace el propio socio (QR o código de socio).
- Si el socio llega con la membresía vencida, la recepcionista decide qué hacer.
- Login solo para staff; el socio no tiene cuenta.
- **Sitio público** en la raíz del dominio (inicio, Eventos, Coaches), editable solo por el admin desde *Sitio*. Imágenes comprimidas en el navegador y subidas a Supabase Storage (bucket `media`); videos solo como enlaces. Páginas en caché (`"use cache"`) que se invalidan con `updateTag` al guardar.
- En formularios con server actions, el id del registro va en un **campo oculto**, nunca con `.bind(null, id)`: en Next 16.5, si se envía antes de que la página termine de cargar, la acción con argumentos ligados deja la página en "Cargando…" y el servidor en un bucle de CPU. El quiosco vive en `/checkin` (la raíz ya no redirige ahí).
- Los estados (vigente / por vencer / vencida) se calculan a partir de las fechas, no se guardan como campo editable.
- Zona horaria: America/Mexico_City (cuidar que el check-in no caiga en otro día).
- Cuentas del staff con dos roles: **admin** (la cuenta dueña del sistema) y **recepción**. Solo el admin crea, restablece y desactiva cuentas, desde la sección *Equipo*. No hay registro público.
- Recordatorios de renovación **manuales** desde la ficha del socio: WhatsApp abre el chat con el mensaje listo (enlace wa.me, sin API de Meta); el correo se envía desde el Gmail del gym (contraseña de aplicación). Cada envío queda en `reminders` con medio, autor y fecha.
- Mensaje de **bienvenida** con el código de socio por WhatsApp desde la ficha (mismo mecanismo wa.me; el QR se descarga y se adjunta a mano). Queda en `reminders` con `kind = bienvenida`.
- Todo cambio a socios, pagos y cuentas queda en `audit_log` a nombre de quien lo hizo; la bitácora la escriben triggers de la base y nadie puede editarla.

## Hosting
- Netlify, **plan gratuito** (permite uso comercial; el Hobby de Vercel no). Límite duro de 300 créditos/mes: si se agotan, el sitio se pausa.
- Por eso: nada de *polling* frecuente. El panel de recepción usa Supabase Realtime (`checkins`) con un respaldo cada 60 s. Cualquier pantalla nueva que necesite datos "en vivo" debe usar Realtime, no consultas periódicas.
- Cada despliegue a producción cuesta 15 créditos: agrupar cambios antes de hacer *push* a `main`.

## Regla: administrador del sistema
Debe existir **siempre al menos un admin activo** (la base de datos lo impide si se intenta desactivar al último).

**Instalación nueva** (o venta del sistema a un tercero con su propio proyecto de Supabase):
1. Aplicar en orden todas las migraciones de `supabase/migrations/`.
2. Desactivar el registro público en Supabase → Authentication.
3. Llenar `.env.local` (ver `.env.example`) y correr `npm install`.
4. Crear el primer admin con el comando del proyecto — nunca dándolo de alta a mano en Auth sin su fila en `staff`, porque una cuenta sin esa fila no tiene acceso:
   `npm run crear-admin -- correo@del-dueño.com "Nombre"`
   - Si el correo no tiene cuenta, la crea con contraseña temporal (se imprime una vez y se pide cambiarla al entrar).
   - Si ya tiene cuenta, solo la registra como admin sin cambiar su contraseña.
5. El admin entra al panel y crea las cuentas de recepción en *Equipo*.

**Traspaso del mismo sistema a un nuevo dueño** (mismo proyecto de Supabase):
1. El admin actual crea en *Equipo* una cuenta con rol **Administrador** para el nuevo dueño (o se usa `npm run crear-admin`).
2. El nuevo dueño entra y cambia su contraseña temporal.
3. El nuevo dueño desactiva la cuenta del admin anterior en *Equipo*.
4. Entregar también el acceso al proyecto de Supabase y al hosting, y **rotar** la `SUPABASE_SERVICE_ROLE_KEY` (Supabase → Project Settings → API) para que el dueño anterior ya no pueda usarla.

No guardar correos ni datos personales del dueño en el repositorio (es público).

## Modelo de datos (mínimo)
- `members`: id, nombre, teléfono, correo (opcional), foto (opcional), código de socio / QR, activo
- `memberships`: member_id, fecha_inicio, fecha_fin, monto, método de pago
- `checkins`: member_id, timestamp, resultado (`vigente` | `pendiente` | `autorizada_por_recepcion` | `rechazada`), resuelto_por
- `staff`: user_id (Supabase Auth), nombre, correo, rol (`admin` | `recepcion`), activo, debe_cambiar_contraseña
- `audit_log`: tabla, registro, acción, quién, cuándo, cambios (antes → después)
- `reminders`: member_id, medio (`whatsapp` | `correo`), tipo (`renovacion` | `bienvenida`), mensaje, días restantes al enviarlo, quién, cuándo
- `events` (+ `event_fights`, `event_videos`): eventos de peleadores del gym para el sitio público — fecha, lugar, cartel, boletos, peleas (peleador en texto libre, rival, resultado), publicado
- `coaches` (+ `coach_videos`): **perfiles** del sitio — coach, peleador del gym o ambos (`is_coach`, `is_fighter`); títulos, peso, récord, entrenamiento personalizado, WhatsApp y redes (Instagram, TikTok, Facebook, YouTube), foto, videos como enlaces (YouTube/Instagram/TikTok), publicado. `event_fights.profile_id` liga (opcional) una pelea al perfil del peleador

El historial de pagos va en `memberships`; no se sobrescribe la fecha de vencimiento.

## Alcance
### Fase 1
**Socio**
- Pantalla de check-in con QR o código.
- Vigente: verde, con días restantes. Vencida: "Pasa con recepción", sin más detalle.

**Staff**
- Alta y edición de socios.
- Registro de pago y renovación.
- Lista de vencimientos próximos y de socios vencidos.
- Historial de entradas del día con su resultado.
- Alerta cuando entra un socio vencido, con acciones: **Dejar pasar / Renovar ahora / Rechazar**.

**Acceso:** login solo para staff.

### Fase 2 (opcional, después)
Recordatorios **automáticos** (los manuales ya existen), portal del socio, reportes (asistencia por hora/día, ingresos por mes), planes distintos, clases y horarios.

## Flujo de socio vencido
1. El socio escanea o teclea su código.
2. Vigente → verde con días restantes y se registra la entrada.
3. Vencida → su pantalla dice "Pasa con recepción".
4. El panel del staff muestra alerta con nombre y días vencidos.
5. La recepcionista elige Dejar pasar, Renovar ahora o Rechazar.
6. Se registra la entrada con su resultado, para revisión posterior.

## Identidad visual (tema oscuro)
Naranja y negro muestreados del logo; el resto son propuestas.

| Uso | Hex |
|---|---|
| Fondo | `#0A0A0A` |
| Superficie (tarjetas) | `#141414` |
| Superficie elevada | `#1F1F1F` |
| Borde | `#2A2A2A` |
| Acento principal (naranja del logo) | `#E87028` |
| Texto | `#F5F5F5` |
| Texto secundario (plata) | `#A3A3A3` |
| Vigente | `#22C55E` |
| Vencida | `#EF4444` |
| Por vencer | `#FACC15` |

Reglas:
- Texto **negro** sobre el naranja (≈6.8:1); blanco no pasa AA.
- "Por vencer" en amarillo, no naranja, para no confundirlo con el acento de marca.
- Los estados llevan texto e ícono, no solo color.
- Interfaz pensada para móvil y para un quiosco/tablet en recepción.
- Logo: https://lobogym.netlify.app/marcas/lobo/logo.png

## Pendientes por definir con el gym
1. Renovación de un socio vencido: ¿el nuevo mes cuenta desde la fecha de vencimiento o desde el día del pago?
2. Dispositivo del check-in: ¿tablet/quiosco en la entrada o el teléfono del socio? (un QR estático se puede compartir; considerar código único más quiosco, o QR rotativo).
3. Cobros: ¿solo registrar pagos (efectivo/transferencia) o cobro en línea? Lo segundo es otro proyecto.
4. Datos actuales: ¿socios en Excel o libreta? Define si hay migración inicial.
5. Panel del staff: quién lo usa y desde qué dispositivo.
6. Qué hacer si falla el internet en recepción.

## Primer prompt sugerido para Claude Code
"Lee este CLAUDE.md. Inicializa un proyecto Next.js con TypeScript y Tailwind, configura los tokens de color de la tabla en `tailwind.config`, crea el esquema SQL de Supabase para `members`, `memberships` y `checkins`, y arma la pantalla de check-in (código de socio → resultado vigente/vencida). Antes de escribir código, proponme la estructura de carpetas."
