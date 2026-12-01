# Manual de Usuario — Dr Project

Guía rápida de operación y explicación de menús para el control operativo, cronograma y gestión financiera de proyectos de carpintería y mobiliario en **Dr Project**.

---

## 1. Ingreso y Roles de Usuario

Ingresa por **`https://doctorpyme.co/project/login`** (o `http://localhost:3002/project/login` en pruebas locales) usando tu **usuario** o **correo electrónico** y tu **contraseña**.

El sistema redirige automáticamente a cada persona según su rol:

| Rol | Qué puede ver y hacer | Pantalla de inicio |
| --- | --- | --- |
| **SuperAdmin** | Crea y administra empresas (*Tenants*), gestiona sus Administradores principales y entra en *Modo Soporte* para auditar cualquier empresa. | `/superadmin` |
| **Administrador** | Control total de su empresa: Dashboard, Órdenes de Trabajo, P&G, aprobación de pagos, Reportes, Configuración de tiempos/impuestos y creación de usuarios operativos (`Asistente`, `Carpintero`, `Instalador`). | `/` (Dashboard) |
| **Asistente (PMO)** | Seguimiento diario de Órdenes de Trabajo, Cronograma Gantt, Visitas y Actas, Compras/Logística, Cartera y Clientes. No accede a Configuración ni a Reportes gerenciales de utilidad neta. | `/` (Dashboard) |
| **Carpintero** | Vista móvil simplificada con sus proyectos asignados, paquete de desarrollo (renders, planos de corte, listado de insumos) y estado de sus pagos (50% / 50%). | `/app/carpintero` |
| **Instalador** | Vista móvil simplificada con sus proyectos asignados, *Visita Previa*, reporte de avances (30% / 70% / 100%) y pantalla de **Firma Digital del Cliente (QR/URL)**. | `/app/instalador` |

---

## 2. Flujo Operativo de una Orden de Trabajo (Fases 0 a 6)

Cada proyecto se gestiona como una **Orden de Trabajo (`OT-001`, `OT-002`...)** con una promesa estándar de **45 días hábiles** (excluyendo domingos, personalizable en *Configuración*).

El sistema **bloquea automáticamente** el avance de fase si falta algún requisito obligatorio:

| Fase | Nombre | Meta por defecto | Requisitos obligatorios para avanzar |
| --- | --- | --- | --- |
| **0** | Creación O.T. | Días 0 – 2 (2 d) | Contrato firmado cargado + copia de OT enviada al cliente. |
| **1** | Visita 0 | Días 2 – 7 (5 d) | Fotos de Visita 0 (máx. 3), Video recorrido, Plano Axonométrico (PDF) y Acta de Obra registrada. |
| **2** | Desarrollo | Días 7 – 15 (8 d) | Renders aprobados, Planos de corte/despiece y Listado de insumos cargados. |
| **3** | Compras | Días 15 – 22 (7 d) | Anticipo cobrado y facturas/insumos registrados para liberar taller. |
| **4** | Fabricación | Días 22 – 35 (13 d) | Avance de fabricación al 100% y validación de taller. |
| **5** | Instalación | Días 35 – 45 (10 d) | Visita previa de rectificación, avance al 100% y **Certificado de Entrega y Garantía firmado digitalmente por el cliente**. |
| **6** | Terminado | Día 45+ | Cierre administrativo, archivo de garantías y registro de postventa si aplica. |

---

## 3. Explicación de Menús (Panel Admin / PMO)

### PRINCIPAL
- **Dashboard (`/`):** Vista ejecutiva diaria. Muestra los KPIs clave del negocio (OTs activas, alertas rojas por atraso, cartera por cobrar, utilidad proyectada vs. real), la agenda diaria de tareas del equipo PMO y acceso directo a las órdenes con atención prioritaria. El número rojo en el menú indica alertas activas.

### OPERACIÓN
- **Órdenes de Trabajo (`/ordenes`):** Listado maestro de todos los proyectos de la empresa. Desde aquí puedes:
  - Crear una nueva orden con el botón **`+ Nueva Orden`** (calcula automáticamente el consecutivo `OT-N+1`, fecha prometida de entrega e IVA/AIU).
  - Filtrar por estado o buscar por cliente/código.
  - Entrar al **Detalle de la OT (`/ordenes/[id]`)** para gestionar sus requisitos de fase, avanzar estados, asignar carpintero/instalador, registrar facturas, consultar su P&G individual y abrir su Certificado QR.
- **Cronograma Gantt (`/cronograma`):** Diagrama visual de 2 ejes (Fases 0–6 en el eje vertical vs. línea de tiempo real en el eje horizontal desde la fecha de venta hasta la entrega prometida). Permite detectar de un vistazo retrasos y fechas límite por fase.
- **Visitas y Actas (`/visitas`):** Centro documental de campo sincronizado con cada OT. Permite subir, previsualizar, reemplazar o eliminar los 4 soportes de Visita 0:
  1. **Fotos de Visita 0** (hasta 3 imágenes JPG/PNG/WEBP con visor ampliado).
  2. **Video de Visita 0** (MP4/MOV/WEBM con reproductor integrado).
  3. **Plano Axonométrico** (exclusivamente PDF con visor).
  4. **Acta de Obra** (notas técnicas + soporte en PDF o imagen).
- **Compras y Logística (`/compras`):** Control de facturas de compra de proveedores (que alimentan los costos reales del P&G de cada OT) y programación de despachos/transporte del taller a la obra (`Programado` → `En Ruta` → `Entregado`).

### ADMINISTRACIÓN
- **Finanzas y Cartera (`/finanzas`):** Control de cobros al cliente (Anticipo de inicio, Segundo anticipo opcional y Pago final contra entrega) con estados `Pendiente`, `Facturado` y `Cobrado`, además del control de pagos a carpinteros (50%/50%) e instaladores (30%/40%/30%).
- **Clientes (`/clientes`):** Directorio consolidado de clientes de la empresa con cédula/NIT, dirección de obra, teléfono, correo y órdenes asociadas.
- **Reportes (`/reportes`)** *(solo Administrador)*: Análisis comparativo de rentabilidad, presupuesto proyectado vs. costo real y utilidad neta (P&G) consolidada por proyecto.

### ECOSISTEMA
- **Equipo y Técnicos (`/equipo`):** Directorio del equipo de la empresa (Administradores, Asistentes, Carpinteros e Instaladores), carga de OTs asignadas y gestión rápida de usuarios operativos.
- **E-Learning (`/elearning`):** Catálogo de capacitación operativa por rol (Visita 0, Estándares de despiece, Gestión PMO e Instalación/Garantías) con barra de progreso por módulo.

### CONFIGURACIÓN *(solo Administrador)*
- **Configuración (`/configuracion`):** Organizada en 3 pestañas:
  1. **Tiempos de Procesos:** Permite ajustar los días hábiles de cada fase (0–5) y recalcular en vivo la promesa de entrega total.
  2. **Usuarios y Roles:** Creación, edición y activación/desactivación de usuarios operativos de la empresa (`Asistente`, `Carpintero`, `Instalador`).
  3. **Impuestos (IVA / AIU):** Parametrización de IVA General (19%) y esquema AIU (A%, I%, U% e IVA sobre Utilidad) con simulador en vivo.

---

## 4. Uso de las Apps Móviles y Firma Digital del Cliente

- **App Móvil Carpintero (`/app/carpintero`):** El carpintero inicia sesión desde su celular, ve únicamente las OTs que tiene asignadas, descarga el paquete de *Desarrollo* (renders, planos de corte y despiece), actualiza su porcentaje de avance y consulta el estado de sus dos pagos (50% inicio / 50% entrega).
- **App Móvil Instalador (`/app/instalador`):** El instalador ve sus OTs asignadas, marca la *Visita Previa* de rectificación, reporta sus cortes de avance (30% / 70% / 100%) y abre la pantalla de **Certificado Digital de Entrega y Garantía (QR/URL)** para que el cliente firme a satisfacción desde su propio teléfono o en el dispositivo del instalador.
- **Enlace público del Cliente (`/cert/[token]`):** No requiere iniciar sesión. Muestra los datos del proyecto y permite al cliente registrar su nombre, cédula y firma digital de entrega y garantía, desbloqueando el cierre de la Fase 5.

---

## 5. Consola SuperAdmin (`/superadmin`)

Exclusiva para el propietario comercial de la plataforma (**David González**):
- **Empresas (Tenants):** Permite dar de alta nuevas empresas con **`+ Nueva Empresa`** (crea la empresa y su Administrador Principal en un solo paso y genera la **Tarjeta de Credenciales de Entrega** lista para copiar), editar datos, suspender/activar cuentas y entrar en **`Auditar / Soporte`** para revisar la operación de cualquier empresa cliente.
- **Administradores:** Gestiona los usuarios `Administrador` de todas las empresas registradas, permitiendo crear administradores adicionales o restablecer sus contraseñas.
- **Indicador de entorno:** Muestra en la parte superior si la plataforma opera en **`Modo: Supabase Producción`** o **`Modo: Local`**.
