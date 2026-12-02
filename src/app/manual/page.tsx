"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BookOpen,
  Lightbulb,
  Printer,
  Search,
  X,
  ZoomIn,
} from "lucide-react";
import { APP_BASE_PATH } from "@/lib/app-url";

interface ManualSection {
  id: string;
  number: string;
  shortTitle: string;
  title: string;
  menuPath: string;
  href: string;
  roles: string;
  whatIsIt: string;
  imageFile: string;
  imageAlt: string;
  steps: string[];
  goldenRule: string;
  keywords: string[];
}

const MANUAL_SECTIONS: ManualSection[] = [
  {
    id: "ingreso",
    number: "01",
    shortTitle: "Ingreso y Roles",
    title: "Cómo entrar a Dr Project y qué ve cada persona",
    menuPath: "Pantalla de inicio · /login",
    href: "/login",
    roles: "Todos los roles",
    whatIsIt:
      "Es la puerta de entrada con llave de tu empresa. Cada persona entra con su usuario y contraseña, y la aplicación le abre automáticamente solo las herramientas que necesita para su trabajo.",
    imageFile: "01-login.webp",
    imageAlt: "Pantalla de inicio de sesión de Dr Project",
    steps: [
      "Escribe tu usuario (por ejemplo daniel) o tu correo electrónico en la primera casilla.",
      "Escribe tu contraseña en la segunda casilla (puedes tocar el ícono del ojo si quieres ver lo que escribiste).",
      "Presiona el botón negro «Iniciar sesión».",
      "Según tu rol, la app te lleva sola a tu lugar: el Administrador y la Asistente ven la oficina completa; el Carpintero y el Instalador ven su pantalla sencilla para el celular.",
    ],
    goldenRule:
      "Cada empresa está completamente separada de las demás. Nadie de otra carpintería puede ver tus clientes, precios ni planos.",
    keywords: [
      "entrar",
      "login",
      "clave",
      "contraseña",
      "usuario",
      "roles",
      "carpintero",
      "instalador",
      "administrador",
      "asistente",
    ],
  },
  {
    id: "dashboard",
    number: "02",
    shortTitle: "Dashboard",
    title: "Dashboard: el tablero de control de tu día",
    menuPath: "PRINCIPAL → Dashboard",
    href: "/",
    roles: "Administrador y Asistente (PMO)",
    whatIsIt:
      "Es como el tablero de un carro: con una sola mirada en 5 segundos sabes cuántos proyectos están andando, si hay alguna luz roja de atraso, cuánto dinero falta por cobrar y qué tareas hay para hoy.",
    imageFile: "02-dashboard.webp",
    imageAlt: "Dashboard ejecutivo diario de Dr Project",
    steps: [
      "Mira los cuadros de arriba para ver tus números del día: proyectos activos, dinero contratado, dinero cobrado y alertas.",
      "Si el menú «Dashboard» tiene un círculo rojo con un número, significa que hay órdenes con bloqueos o atrasos por atender.",
      "En la parte de abajo revisa la «Agenda Diaria PMO»: marca con chulito las tareas que ya terminaste o agrega una nueva tarea para hoy.",
      "Usa el botón negro «+ Nueva O.T.» arriba a la derecha cuando cierres una nueva venta.",
    ],
    goldenRule:
      "Verde significa que todo va a tiempo, amarillo es aviso para estar pendiente y rojo significa que falta un requisito obligatorio.",
    keywords: [
      "dashboard",
      "inicio",
      "resumen",
      "alertas",
      "tareas",
      "agenda",
      "kpi",
      "numeros",
    ],
  },
  {
    id: "ordenes",
    number: "03",
    shortTitle: "Órdenes de Trabajo",
    title: "Órdenes de Trabajo: tu lista de todos los proyectos",
    menuPath: "OPERACIÓN → Órdenes de Trabajo",
    href: "/ordenes",
    roles: "Administrador y Asistente (PMO)",
    whatIsIt:
      "Es la carpeta donde vive cada trabajo que te compra un cliente. Cada proyecto recibe un número en orden (OT-001, OT-002, OT-003...) para que nada se pierda ni se confunda.",
    imageFile: "03-ordenes.webp",
    imageAlt: "Listado de Órdenes de Trabajo con botones de acción",
    steps: [
      "Haz clic en «+ Crear Orden» para registrar una venta nueva: llena el nombre del cliente, qué muebles compró, el valor, cómo va a pagar (debe sumar 100%) y el presupuesto de costos.",
      "Desde la misma tabla puedes elegir quién será el Carpintero y quién será el Instalador de cada orden.",
      "A la derecha de cada fila tienes 4 botones rápidos: «Detalle» para abrir todo el proyecto, el ícono verde del Certificado PDF, el lápiz para Editar datos y la papelera roja para Eliminar (solo Administrador).",
      "Usa los botones de arriba («Todas», «0 · Creación», «1 · Visita 0»...) para filtrar y encontrar cualquier orden al instante.",
    ],
    goldenRule:
      "Al crear una orden, la app calcula solita la fecha prometida de entrega sumando 45 días hábiles y saltándose todos los domingos.",
    keywords: [
      "orden",
      "ot",
      "crear",
      "editar",
      "eliminar",
      "borrar",
      "nueva venta",
      "carpintero",
      "instalador",
    ],
  },
  {
    id: "expediente",
    number: "04",
    shortTitle: "Expediente y 7 Fases",
    title: "Dentro de una Orden: las 7 fases con candados de protección",
    menuPath: "OPERACIÓN → Órdenes de Trabajo → Detalle",
    href: "/ordenes",
    roles: "Administrador y Asistente (PMO)",
    whatIsIt:
      "Cada orden funciona como un camino de 7 estaciones (del 0 al 6): 0 Creación → 1 Visita 0 → 2 Desarrollo → 3 Compras → 4 Fabricación → 5 Instalación → 6 Terminado. No puedes saltarte pasos importantes.",
    imageFile: "04-orden-detalle.webp",
    imageAlt: "Expediente detallado de una Orden de Trabajo",
    steps: [
      "Abre una orden haciendo clic en «Detalle». Verás 4 pestañas ordenadas: 1. Flujo y Bloqueos, 2. Finanzas y P&G, 3. Paquete Técnico y 4. Historial.",
      "Revisa qué requisitos faltan en la fase actual (por ejemplo: contrato firmado, fotos y plano de Visita 0, o renders de Desarrollo).",
      "Cuando todos los chulitos estén en verde, el botón negro de arriba a la derecha («Avanzar a Estado...») se enciende para pasar el proyecto a la siguiente fase.",
      "Cada vez que avanzas una fase, el sistema registra automáticamente una notificación en el Historial para mantener informado al cliente.",
    ],
    goldenRule:
      "Si ves un candado rojo, la aplicación te está cuidando: te dice exactamente qué documento falta antes de mandar a fabricar o instalar y evitar errores costosos.",
    keywords: [
      "fases",
      "estados",
      "bloqueo",
      "candado",
      "avanzar",
      "expediente",
      "detalle",
      "historial",
    ],
  },
  {
    id: "cronograma",
    number: "05",
    shortTitle: "Cronograma Gantt",
    title: "Cronograma Gantt: el calendario visual de barras",
    menuPath: "OPERACIÓN → Cronograma Gantt",
    href: "/cronograma",
    roles: "Administrador y Asistente (PMO)",
    whatIsIt:
      "Es un calendario dibujado con barras horizontales de colores. Te muestra desde el día que vendiste el proyecto hasta el día que prometiste entregarlo, fase por fase.",
    imageFile: "05-cronograma.webp",
    imageAlt: "Cronograma Gantt de 2 ejes con tarjeta de fechas al pasar el cursor",
    steps: [
      "En la parte superior elige la Orden de Trabajo que quieres revisar (por ejemplo OT-001).",
      "A la izquierda verás las 7 fases en fila; hacia la derecha verás los días del mes (los domingos aparecen en gris claro porque no se cuentan).",
      "Pasa el cursor del mouse por encima de cualquier barra para abrir una tarjeta negra con la fecha exacta de inicio, la fecha límite y los días que lleva.",
      "La línea vertical marcada como «Hoy» te muestra exactamente en qué día estás parado frente al plan.",
    ],
    goldenRule:
      "Si una barra está verde vas a tiempo; si está amarilla significa que esa fase se pasó de sus días meta y hay que acelerar.",
    keywords: [
      "gantt",
      "cronograma",
      "fechas",
      "tiempos",
      "calendario",
      "domingos",
      "atraso",
      "entrega",
    ],
  },
  {
    id: "visitas",
    number: "06",
    shortTitle: "Visitas y Actas",
    title: "Visitas y Actas: guardar fotos, video, plano y acta de obra",
    menuPath: "OPERACIÓN → Visitas y Actas",
    href: "/visitas",
    roles: "Administrador y Asistente (PMO)",
    whatIsIt:
      "Es la mochila digital de tu visita técnica a la casa u oficina del cliente. Aquí guardas las 4 pruebas obligatorias de Visita 0 para que el diseñador y el carpintero tengan medidas exactas.",
    imageFile: "06-visitas.webp",
    imageAlt: "Módulo de Visitas y Actas con los 4 bloques de carga de archivos",
    steps: [
      "1. Fotos de Visita 0: toca «Subir fotografías» o el botón «+» para cargar hasta 3 fotos (la app las comprime solita para que no pesen casi nada).",
      "2. Video de Visita 0: toca «Subir video» para cargar el recorrido en MP4, MOV o WEBM; luego puedes reproducirlo ahí mismo.",
      "3. Plano Axonométrico: toca «Subir PDF» para adjuntar el plano con medidas en formato PDF y verlo cuando quieras.",
      "4. Acta de Obra: escribe las notas importantes (plomos, tomas de luz, accesos) y si tienes el acta firmada en PDF o foto, súbela con «Subir Acta».",
    ],
    goldenRule:
      "Todo lo que subes aquí se comprime automáticamente y queda respaldado en la nube (Supabase), sincronizado al instante dentro de la Orden de Trabajo.",
    keywords: [
      "visita",
      "fotos",
      "video",
      "plano",
      "pdf",
      "acta",
      "subir",
      "archivos",
      "comprimir",
    ],
  },
  {
    id: "compras",
    number: "07",
    shortTitle: "Compras y Logística",
    title: "Compras y Logística: facturas de materiales y transporte",
    menuPath: "OPERACIÓN → Compras y Logística",
    href: "/compras",
    roles: "Administrador y Asistente (PMO)",
    whatIsIt:
      "Es el cuaderno donde anotas cada factura de madera, herrajes o insumos que compras, y donde coordinas el camión que lleva los muebles del taller hasta la obra.",
    imageFile: "07-compras.webp",
    imageAlt: "Módulo de Compras de Proveedores y Logística de Despachos",
    steps: [
      "En «Registrar Factura de Proveedor» elige a qué OT pertenece la compra, selecciona el proveedor, escribe el número de factura y el valor, y guarda.",
      "Cada factura que registras se suma automáticamente al costo real del proyecto (así sabes siempre si te estás pasando del presupuesto).",
      "En «Programación Logística» anota el punto de salida, la dirección de destino, el conductor y el valor del flete.",
      "Haz clic sobre el estado del despacho para cambiarlo fácilmente: Programado → En Ruta → Entregado.",
    ],
    goldenRule:
      "Registrar todas las facturas de compra aquí es el secreto para que tu reporte de ganancias (P&G) sea 100% real y no aproximado.",
    keywords: [
      "compras",
      "facturas",
      "proveedores",
      "madera",
      "herrajes",
      "logistica",
      "transporte",
      "despacho",
      "flete",
    ],
  },
  {
    id: "finanzas",
    number: "08",
    shortTitle: "Finanzas y Cuentas de Cobro",
    title: "Finanzas, Cartera y Cuentas de Cobro (Carpintero e Instalador)",
    menuPath: "ADMINISTRACIÓN → Finanzas y Cartera",
    href: "/finanzas",
    roles: "Administrador (completo) · Asistente (cartera y cuentas)",
    whatIsIt:
      "Es la caja registradora y contabilidad sencilla de tu empresa: controlas lo que te deben los clientes, ves cuánto ganaste de verdad en cada obra y generas Cuentas de Cobro oficiales para pagarle a tus carpinteros e instaladores.",
    imageFile: "08-finanzas-cuentas.webp",
    imageAlt: "Módulo de Finanzas y Cartera con pestaña Cuentas de Cobro para contratistas",
    steps: [
      "En la pestaña «Cartera y P&G» cambia el estado de cada pago del cliente con un clic: Pendiente → Facturado → Cobrado.",
      "Abajo (solo para Administrador) verás la tabla de Utilidad Real (P&G), comparando lo que pensabas gastar contra lo que realmente gastaste.",
      "Cambia a la pestaña «Cuentas de Cobro (Contratistas)» y presiona «+ Nueva Cuenta de Cobro (CC-001)» para elegir Carpintero (50/50) o Instalador (30/40/30), seleccionar la OT y el hito: el valor se llena solo.",
      "Toca «Ver / PDF» para imprimir o descargar la Cuenta de Cobro formal lista para firmar, y cuando transfieras el dinero toca «Marcar Pagada» (esto actualiza automáticamente la OT).",
    ],
    goldenRule:
      "Una Cuenta de Cobro marcada como Pagada sincroniza al instante el pago del contratista dentro del expediente de la orden.",
    keywords: [
      "finanzas",
      "cartera",
      "dinero",
      "cobro",
      "cuenta de cobro",
      "contratista",
      "carpintero",
      "instalador",
      "pyg",
      "utilidad",
      "ganancia",
      "pagar",
    ],
  },
  {
    id: "equipo-config",
    number: "09",
    shortTitle: "Clientes, Equipo y Ajustes",
    title: "Clientes, Reportes, Equipo, E-Learning y Configuración",
    menuPath: "ADMINISTRACIÓN / ECOSISTEMA / SISTEMA",
    href: "/configuracion",
    roles: "Administrador (Configuración y Reportes) · Todos (directorio)",
    whatIsIt:
      "Es el cuarto de herramientas de tu empresa: aquí guardas el directorio de clientes, creas los usuarios de tu equipo, los capacitas con cursos cortos y ajustas tus reglas de tiempo e impuestos.",
    imageFile: "09-configuracion.webp",
    imageAlt: "Módulo de Configuración con pestañas de Tiempos, Usuarios e Impuestos",
    steps: [
      "En «Clientes» encuentras el directorio automático de todas las personas a las que les has vendido; en «Reportes» (solo Admin) ves la rentabilidad total.",
      "En «Equipo y Técnicos» o en «Configuración → Usuarios y Roles» puedes crear cuentas para tu Asistente, tus Carpinteros y tus Instaladores.",
      "En «Configuración → Tiempos de Procesos» puedes cambiar cuántos días hábiles dura cada fase (por defecto suman 45 días) y guardar con «Guardar Parámetros».",
      "En «Configuración → Impuestos (IVA / AIU)» ajustas el porcentaje de IVA (19%) o los porcentajes de AIU con un simulador en vivo.",
    ],
    goldenRule:
      "También tienes «E-Learning» en el menú Ecosistema con lecciones prácticas por rol para que cualquier empleado nuevo aprenda el proceso paso a paso.",
    keywords: [
      "clientes",
      "reportes",
      "equipo",
      "usuarios",
      "elearning",
      "cursos",
      "configuracion",
      "dias",
      "iva",
      "aiu",
      "impuestos",
    ],
  },
  {
    id: "apps-certificado",
    number: "10",
    shortTitle: "Apps Móviles y Certificado",
    title: "Apps Móviles (Carpintero e Instalador) y Certificado Digital PDF",
    menuPath: "App Móvil y Enlace Público · /cert/[token]",
    href: "/ordenes",
    roles: "Carpintero, Instalador y Cliente final",
    whatIsIt:
      "Son las pantallas simplificadas pensadas para el celular en el taller y en la obra, más el Certificado Oficial donde el cliente firma con el dedo confirmando que recibió sus muebles a satisfacción.",
    imageFile: "10-apps-y-certificado.webp",
    imageAlt: "Certificado Digital de Entrega a Satisfacción y Garantía con firma manuscrita",
    steps: [
      "El Carpintero entra desde su celular y ve únicamente los muebles que le asignaron, sus planos de corte y cómo van sus pagos (50% al iniciar y 50% al entregar).",
      "El Instalador ve sus obras, marca la «Visita Previa», reporta su avance (30% / 70% / 100%) y abre el enlace o código QR del Certificado de Entrega.",
      "El cliente abre el Certificado (no necesita usuario ni contraseña), lee el alcance entregado y la garantía de 12 meses, escribe su nombre y cédula y dibuja su firma con el dedo o el mouse.",
      "Al presionar «Firmar Constancia de Entrega y Activar Garantía», se desbloquea el cierre de la orden y cualquiera puede tocar «Descargar / Imprimir Certificado PDF» para guardar la constancia.",
    ],
    goldenRule:
      "El último pago del instalador y el cierre final del proyecto quedan protegidos hasta que el cliente firme digitalmente su constancia de entrega a satisfacción.",
    keywords: [
      "certificado",
      "garantia",
      "firma",
      "qr",
      "entrega",
      "satisfaccion",
      "pdf",
      "app movil",
      "celular",
      "carpintero",
      "instalador",
    ],
  },
];

export default function UserManualPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [lightboxImage, setLightboxImage] = useState<{
    src: string;
    title: string;
    alt: string;
  } | null>(null);

  const filteredSections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return MANUAL_SECTIONS;
    return MANUAL_SECTIONS.filter(
      (sec) =>
        sec.title.toLowerCase().includes(q) ||
        sec.shortTitle.toLowerCase().includes(q) ||
        sec.whatIsIt.toLowerCase().includes(q) ||
        sec.goldenRule.toLowerCase().includes(q) ||
        sec.steps.some((s) => s.toLowerCase().includes(q)) ||
        sec.keywords.some((k) => k.toLowerCase().includes(q))
    );
  }, [searchQuery]);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-6 py-8 print:max-w-none print:px-2 print:py-2">
      {/* Cabecera del Manual */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#1D1D1F] text-[#FFFFFF]">
              <BookOpen className="h-4 w-4" />
            </span>
            <h1 className="text-2xl font-semibold tracking-tight text-[#1D1D1F]">
              Manual Visual de Usuario
            </h1>
          </div>
          <p className="mt-1 text-sm text-[#6E6E73]">
            Guía paso a paso con capturas reales, explicada de forma sencilla
            para dominar cada módulo de Dr Project en pocos minutos.
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#1D1D1F] px-4 py-2.5 text-xs font-medium text-[#FFFFFF] transition-colors hover:bg-[#333336] print:hidden"
        >
          <Printer className="h-3.5 w-3.5" />
          Imprimir / Guardar Manual PDF
        </button>
      </div>

      {/* Buscador Instantáneo + Índice Rápido de Saltos */}
      <div className="space-y-3 rounded-xl border border-[#E5E5EA] bg-[#FFFFFF] p-4 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#86868B]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Busca una duda rápida: crear orden, subir fotos, cuenta de cobro, firma..."
              className="w-full rounded-xl border border-[#E5E5EA] bg-[#F5F5F7] py-2 pr-3 pl-9 text-xs text-[#1D1D1F] placeholder:text-[#86868B] focus:border-[#1D1D1F] focus:bg-[#FFFFFF] focus:outline-none"
            />
          </div>
          <span className="text-xs text-[#6E6E73] tabular-nums">
            Mostrando <strong className="text-[#1D1D1F]">{filteredSections.length}</strong> de{" "}
            {MANUAL_SECTIONS.length} guías
          </span>
        </div>

        {/* Índice Rápido */}
        <div className="flex flex-wrap gap-1.5 border-t border-[#E5E5EA] pt-3 text-xs tabular-nums">
          {MANUAL_SECTIONS.map((sec) => (
            <a
              key={sec.id}
              href={`#manual-${sec.id}`}
              className="inline-flex items-center gap-1 rounded-lg border border-[#E5E5EA] bg-[#F5F5F7] px-2.5 py-1 text-[11px] font-medium text-[#1D1D1F] transition-colors hover:bg-[#E5E5EA]"
            >
              <span className="text-[#86868B]">{sec.number}</span>
              <span>{sec.shortTitle}</span>
            </a>
          ))}
        </div>
      </div>

      {/* Lista de Módulos Explicados */}
      <div className="space-y-6">
        {filteredSections.map((sec) => {
          const imgSrc = `${APP_BASE_PATH}/manual/${sec.imageFile}`;
          return (
            <article
              key={sec.id}
              id={`manual-${sec.id}`}
              className="scroll-mt-20 overflow-hidden rounded-2xl border border-[#E5E5EA] bg-[#FFFFFF] print:break-inside-avoid"
            >
              {/* Encabezado de Sección */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E5EA] bg-[#F5F5F7]/70 px-6 py-4">
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#1D1D1F] text-xs font-semibold text-[#FFFFFF] tabular-nums">
                    {sec.number}
                  </span>
                  <div>
                    <h2 className="text-base font-semibold tracking-tight text-[#1D1D1F]">
                      {sec.title}
                    </h2>
                    <p className="text-[11px] text-[#6E6E73]">
                      Dónde está: <strong className="text-[#1D1D1F]">{sec.menuPath}</strong>{" "}
                      · Quién lo usa: {sec.roles}
                    </p>
                  </div>
                </div>

                <Link
                  href={sec.href}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-3 py-1.5 text-xs font-medium text-[#1D1D1F] transition-colors hover:bg-[#F5F5F7] print:hidden"
                >
                  <span>Abrir módulo</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#6E6E73]" />
                </Link>
              </div>

              {/* Cuerpo en 2 Columnas: Explicación Fácil + Captura Real */}
              <div className="grid grid-cols-1 gap-6 p-6 lg:grid-cols-12">
                {/* Columna Izquierda: Explicación Sencilla y Pasos */}
                <div className="space-y-4 text-xs lg:col-span-6">
                  <div className="rounded-xl border border-[#E5E5EA] bg-[#F5F5F7]/60 p-4">
                    <div className="font-semibold text-[#1D1D1F]">
                      ¿Qué es esto?
                    </div>
                    <p className="mt-1 leading-relaxed text-[#6E6E73]">
                      {sec.whatIsIt}
                    </p>
                  </div>

                  <div>
                    <h3 className="mb-2.5 text-xs font-semibold text-[#1D1D1F]">
                      Cómo se usa en pasos fáciles:
                    </h3>
                    <ol className="space-y-2.5">
                      {sec.steps.map((step, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2.5 leading-relaxed text-[#1D1D1F]"
                        >
                          <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#E5E5EA] bg-[#F5F5F7] text-[11px] font-semibold text-[#1D1D1F] tabular-nums">
                            {idx + 1}
                          </span>
                          <span className="text-[#1D1D1F]/90">{step}</span>
                        </li>
                      ))}
                    </ol>
                  </div>

                  <div className="flex items-start gap-2.5 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-3.5 text-[#15803D]">
                    <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]" />
                    <div className="leading-relaxed">
                      <strong className="font-semibold text-[#16A34A]">
                        Regla de oro:{" "}
                      </strong>
                      <span>{sec.goldenRule}</span>
                    </div>
                  </div>
                </div>

                {/* Columna Derecha: Captura Real Optimizada (.webp) */}
                <div className="flex flex-col justify-center lg:col-span-6">
                  <div className="group relative overflow-hidden rounded-xl border border-[#E5E5EA] bg-[#F5F5F7]">
                    <img
                      src={imgSrc}
                      alt={sec.imageAlt}
                      loading="lazy"
                      className="h-auto w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxImage({
                          src: imgSrc,
                          title: `${sec.number} · ${sec.title}`,
                          alt: sec.imageAlt,
                        })
                      }
                      className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-lg border border-[#E5E5EA] bg-[#FFFFFF]/95 px-3 py-1.5 text-[11px] font-medium text-[#1D1D1F] transition-colors hover:bg-[#1D1D1F] hover:text-[#FFFFFF] print:hidden"
                    >
                      <ZoomIn className="h-3.5 w-3.5" />
                      Ver pantalla grande
                    </button>
                  </div>
                  <p className="mt-2 text-center text-[11px] text-[#86868B]">
                    Captura real: {sec.imageAlt}
                  </p>
                </div>
              </div>
            </article>
          );
        })}

        {filteredSections.length === 0 && (
          <div className="rounded-2xl border border-[#E5E5EA] bg-[#FFFFFF] p-10 text-center text-sm text-[#6E6E73]">
            No encontramos un módulo con &ldquo;{searchQuery}&rdquo;. Prueba con
            palabras como <strong>orden</strong>, <strong>fotos</strong>,{" "}
            <strong>gantt</strong>, <strong>cuenta de cobro</strong> o{" "}
            <strong>firma</strong>.
          </div>
        )}
      </div>

      {/* Modal Lightbox para ampliar capturas */}
      {lightboxImage && (
        <div
          onClick={() => setLightboxImage(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1D1D1F]/65 p-4 print:hidden"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-5xl overflow-hidden rounded-2xl border border-[#E5E5EA] bg-[#FFFFFF]"
          >
            <div className="flex items-center justify-between border-b border-[#E5E5EA] bg-[#F5F5F7] px-5 py-3.5">
              <div className="text-xs font-semibold text-[#1D1D1F]">
                {lightboxImage.title}
              </div>
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                aria-label="Cerrar imagen ampliada"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] text-[#1D1D1F] hover:bg-[#F5F5F7]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-[80vh] overflow-auto bg-[#F5F5F7] p-4">
              <img
                src={lightboxImage.src}
                alt={lightboxImage.alt}
                className="mx-auto h-auto max-w-full rounded-lg border border-[#E5E5EA]"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
