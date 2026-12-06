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
- Los estados (vigente / por vencer / vencida) se calculan a partir de las fechas, no se guardan como campo editable.
- Zona horaria: America/Mexico_City (cuidar que el check-in no caiga en otro día).

## Modelo de datos (mínimo)
- `members`: id, nombre, teléfono, foto (opcional), código de socio / QR, activo
- `memberships`: member_id, fecha_inicio, fecha_fin, monto, método de pago
- `checkins`: member_id, timestamp, resultado (`vigente` | `autorizada_por_recepcion` | `rechazada`)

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
Recordatorios por WhatsApp o correo, portal del socio, reportes (asistencia por hora/día, ingresos por mes), planes distintos, clases y horarios.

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
