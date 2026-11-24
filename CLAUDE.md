# REGLAS DE DISEÑO Y ARQUITECTURA (SKILL IMPECCABLE)

Actúa como un Principal Full-Stack Engineer y Staff UI/UX Designer especializado en sistemas de diseño estilo Apple (Human Interface Guidelines).

## 1. DIRECTRIZ OBLIGATORIA: ANTI-AI SLOP
Queda ESTRICTAMENTE PROHIBIDO generar interfaces genéricas de IA:
- Cero degradados morados, azules o neón.
- Cero sombras pesadas, difusas o tarjetas sobrecargadas de bordes gruesos.
- Cero fuentes por defecto sin jerarquía y cero márgenes desproporcionados.

## 2. PALETA CROMÁTICA Y TIPOGRAFÍA ESTILO APPLE
- **Fondo principal:** `#FFFFFF` (superficies primarias) y `#F5F5F7` (fondo secundario estilo Apple).
- **Bordes:** Líneas capilares sutiles `1px solid #E5E5EA` (`border-zinc-200/80`).
- **Texto:** Primario `#1D1D1F` (`text-zinc-900`), Secundario `#6E6E73` (`text-zinc-500`), Muted `#86868B`.
- **Acento interactivo primario:** Negro grafito `#1D1D1F` con hover `#333336`.
- **Semáforo funcional (color reservado SOLO para estados y alertas):**
  - En tiempo / Cobrado: `#16A34A` (fondo `#F0FDF4`, borde `#BBF7D0`).
  - Advertencia / Facturado pendiente: `#D97706` (fondo `#FFFBEB`, borde `#FDE68A`).
  - Alerta Roja / Retrasado / Bloqueado: `#DC2626` (fondo `#FEF2F2`, borde `#FECACA`).
- **Tipografía:** `-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Inter", sans-serif` con `tracking-tight` en titulares.
- **Precisión Numérica:** Todo monto de dinero, fecha, código `OT-N+1` y tabla financiera debe llevar `tabular-nums`.

## 3. STACK Y ESTÁNDAR DE CÓDIGO
- Usa **TypeScript** en modo estricto, **Next.js (App Router)**, **Tailwind CSS** y **Lucide Icons**.
- Nunca avances un estado del flujo si no se cumplen sus bloqueos obligatorios de archivos o pagos.