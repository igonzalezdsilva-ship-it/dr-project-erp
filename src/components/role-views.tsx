"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  FileText,
  Lock,
  MapPin,
  Phone,
  QrCode,
  ShieldCheck,
  Smartphone,
  UserCheck,
  Wrench,
} from "lucide-react";
import {
  WorkOrderRecord,
  formatCOP,
  formatStageShortLabel,
  validateStageAdvancement,
} from "@/lib/work-orders";
import { WorkflowStageConfig, formatISODate } from "@/lib/business-days";

export type AppRoleView = "ADMIN_PMO" | "CARPINTERO" | "INSTALADOR" | "ELEARNING";

export interface PmoDailyTask {
  id: string;
  tenantId?: string;
  assignee: string;
  roleTitle: string;
  orderCode: string;
  title: string;
  timeSlot: string;
  priority: "ALTA" | "MEDIA" | "EN_TIEMPO";
  completed: boolean;
}

export const INITIAL_PMO_TASKS: PmoDailyTask[] = [
  {
    id: "TASK-01",
    assignee: "Melissa",
    roleTitle: "Asistente · Cartera y Facturación",
    orderCode: "OT-001",
    title:
      "Conciliar recaudo del Pago Final (20% · $3.600.000) de Edwin Gutiérrez (Factura FE-2140)",
    timeSlot: "09:00",
    priority: "ALTA",
    completed: false,
  },
  {
    id: "TASK-02",
    assignee: "Daniel González",
    roleTitle: "Administrador · Obra",
    orderCode: "OT-001",
    title:
      "Validar cierre de instalación al 100% y firma digital QR del Certificado con Edwin Gutiérrez",
    timeSlot: "10:30",
    priority: "EN_TIEMPO",
    completed: false,
  },
  {
    id: "TASK-03",
    assignee: "Daniel González",
    roleTitle: "Administrador · Visita 0",
    orderCode: "OT-003",
    title:
      "Subir Plano Axonométrico pendiente del consultorio Dra. Carolina Mendoza para desbloquear Fase 2",
    timeSlot: "11:45",
    priority: "ALTA",
    completed: false,
  },
  {
    id: "TASK-04",
    assignee: "Melissa",
    roleTitle: "Asistente · Cartera y Compras",
    orderCode: "OT-002",
    title:
      "Seguimiento a pago de Factura FE-2122 (2do Anticipo 25% · $8.500.000) de Constructora Reserva del Parque",
    timeSlot: "14:30",
    priority: "MEDIA",
    completed: false,
  },
  {
    id: "TASK-05",
    assignee: "Daniel González",
    roleTitle: "Administrador · Control Calidad",
    orderCode: "OT-002",
    title:
      "Inspección de enchape en nogal en taller (avance actual 65%) antes de habilitar 2do pago carpintero",
    timeSlot: "16:00",
    priority: "EN_TIEMPO",
    completed: true,
  },
];

export interface ElearningModuleItem {
  id: string;
  code: string;
  title: string;
  targetRole: string;
  durationMinutes: number;
  summary: string;
  keyStandard: string;
  lessons: Array<{
    id: string;
    title: string;
    deliverable: string;
    completed: boolean;
  }>;
}

export const INITIAL_ELEARNING_MODULES: ElearningModuleItem[] = [
  {
    id: "MOD-01",
    code: "DRP-101",
    title: "Toma de medidas Visita 0",
    targetRole: "Dirección Técnica y Arquitectos",
    durationMinutes: 35,
    summary:
      "Protocolo de levantamiento milimétrico con distanciómetro láser, verificación de plomos, escuadras, puntos hidrosanitarios/eléctricos y registro audiovisual.",
    keyStandard:
      "Bloqueo Fase 1: Fotos de Visita + Video de Visita + Plano Axonométrico + Acta de Obra firmada.",
    lessons: [
      {
        id: "L-101-1",
        title: "Calibración láser y verificación de muros a plomo y escuadra",
        deliverable: "Checklist dimensional de vanos y alturas",
        completed: true,
      },
      {
        id: "L-101-2",
        title: "Captura estandarizada de Fotos y Video de Visita 0",
        deliverable: "Archivo .zip de fotos y recorrido .mp4",
        completed: true,
      },
      {
        id: "L-101-3",
        title: "Elaboración del Plano Axonométrico y registro de Acta de Obra",
        deliverable: "Plano Axonométrico PDF y Acta validada",
        completed: true,
      },
    ],
  },
  {
    id: "MOD-02",
    code: "DRP-102",
    title: "Estándares de despiece",
    targetRole: "Desarrollo e Ingeniería de Carpintería",
    durationMinutes: 45,
    summary:
      "Criterios de modulación estructural, optimización de corte en tableros RH/MDF, descuento de tapacantos PVC y explosión exacta de herrajes.",
    keyStandard:
      "Bloqueo Fase 2: Render aprobado + Planos de Corte + Listado de Insumos antes de pasar a Compras.",
    lessons: [
      {
        id: "L-102-1",
        title: "Tolerancias de corte, fibra/veta y espesores de canto rígido",
        deliverable: "Matriz de despiece estandarizada",
        completed: true,
      },
      {
        id: "L-102-2",
        title: "Especificación de herrajes de cierre lento y perforaciones",
        deliverable: "Listado de Insumos (.xlsx) sin faltantes",
        completed: true,
      },
      {
        id: "L-102-3",
        title: "Validación cruzada entre Render aprobado y Planos de Corte",
        deliverable: "Paquete técnico liberado para planta",
        completed: false,
      },
    ],
  },
  {
    id: "MOD-03",
    code: "DRP-103",
    title: "Gestión logística PMO",
    targetRole: "Daniel y Melissa (Admin / PMO)",
    durationMinutes: 40,
    summary:
      "Administración del cronograma de 45 días hábiles (lunes a sábado), trazabilidad de cartera en 3 estados, compras a proveedores y control del P&G Real.",
    keyStandard:
      "Cero avances de estado sin cumplimiento del 100% de soportes documentales y recaudo en firme.",
    lessons: [
      {
        id: "L-103-1",
        title: "Control de la Promesa de Venta (lunes a sábado, excluyendo domingos)",
        deliverable: "Monitoreo diario del Diagrama de Gantt",
        completed: true,
      },
      {
        id: "L-103-2",
        title: "Trazabilidad de Cartera: Pendiente, Facturado y Cobrado",
        deliverable: "Conciliación de anticipos con soporte bancario",
        completed: true,
      },
      {
        id: "L-103-3",
        title: "Imputación de facturas de proveedores al Costo Real y P&G",
        deliverable: "Cierre financiero sin desviación de margen",
        completed: false,
      },
    ],
  },
  {
    id: "MOD-04",
    code: "DRP-104",
    title: "Instalación y Garantías",
    targetRole: "Instaladores y Líderes de Entrega",
    durationMinutes: 50,
    summary:
      "Rectificación en Visita Previa, protocolo de montaje limpio, cortes de pago (30% / 40% / 30%) y firma digital del Certificado de Entrega y Garantía con QR.",
    keyStandard:
      "Bloqueo Fase 5 a Terminado: Visita Previa + 100% avance + Certificado firmado digitalmente + Pago Final Cobrado.",
    lessons: [
      {
        id: "L-104-1",
        title: "Ejecución obligatoria de la Visita Previa de rectificación en obra",
        deliverable: "Check de Visita Previa habilitado antes de despacho",
        completed: true,
      },
      {
        id: "L-104-2",
        title: "Reportes de avance en obra (30% y 70%) y nivelación fina de frentes",
        deliverable: "Evidencia para cortes 1 (30%) y 2 (40%)",
        completed: false,
      },
      {
        id: "L-104-3",
        title: "Firma Digital en línea (QR/URL) del Certificado de Entrega y Garantía",
        deliverable: "Certificado firmado y liberación del 30% final",
        completed: false,
      },
    ],
  },
];

/**
 * Agenda Diaria de Tareas y Alertas para el Panel Admin / PMO (Daniel y Melissa)
 */
export function AdminPmoDailyAgenda({
  tasks,
  onToggleTask,
  onSelectOrder,
  availableUsers = [],
  orderCodes = ["OT-001", "OT-002", "OT-003"],
  onAddTask,
}: {
  tasks: PmoDailyTask[];
  onToggleTask: (taskId: string) => void;
  onSelectOrder: (orderCode: string) => void;
  availableUsers?: Array<{
    id: string;
    name: string;
    roleLabel: string;
    active: boolean;
  }>;
  orderCodes?: string[];
  onAddTask?: (input: {
    assignee: string;
    roleTitle: string;
    orderCode: string;
    title: string;
    timeSlot: string;
    priority: "ALTA" | "MEDIA" | "EN_TIEMPO";
  }) => void;
}) {
  const [assigneeFilter, setAssigneeFilter] = useState<string>("ALL");
  const [newTaskAssignee, setNewTaskAssignee] = useState<string>("");
  const [newTaskOrder, setNewTaskOrder] = useState<string>("OT-001");
  const [newTaskTitle, setNewTaskTitle] = useState<string>("");

  const activeUsersList =
    availableUsers.filter((u) => u.active).length > 0
      ? availableUsers.filter((u) => u.active)
      : [
          {
            id: "USR-01",
            name: "Daniel González",
            roleLabel: "Administrador",
            active: true,
          },
          {
            id: "USR-02",
            name: "Melissa",
            roleLabel: "Asistente",
            active: true,
          },
        ];

  const filteredTasks =
    assigneeFilter === "ALL"
      ? tasks
      : tasks.filter(
          (t) =>
            t.assignee === assigneeFilter ||
            t.assignee.startsWith(assigneeFilter)
        );

  const pendingCount = tasks.filter((t) => !t.completed).length;

  function handleAddQuickTask(e: React.FormEvent) {
    e.preventDefault();
    if (!onAddTask || !newTaskTitle.trim()) return;
    const chosenUser =
      activeUsersList.find((u) => u.name === newTaskAssignee) ??
      activeUsersList[0]!;
    onAddTask({
      assignee: chosenUser.name,
      roleTitle: chosenUser.roleLabel,
      orderCode: newTaskOrder,
      title: newTaskTitle.trim(),
      timeSlot: "12:00",
      priority: "ALTA",
    });
    setNewTaskTitle("");
  }

  return (
    <section className="overflow-hidden rounded-xl border border-[#E5E5EA] bg-[#FFFFFF]">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E5EA] px-6 py-4">
        <div>
          <h2 className="text-base font-semibold tracking-tight text-[#1D1D1F]">
            Agenda Diaria de Tareas y Responsables
          </h2>
          <p className="mt-0.5 text-xs text-[#6E6E73]">
            Coordinación diaria conectada al directorio de Usuarios y Roles (
            {pendingCount} pendientes hoy).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-[#E5E5EA] bg-[#F5F5F7] p-1 text-xs tabular-nums">
          <button
            type="button"
            onClick={() => setAssigneeFilter("ALL")}
            className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
              assigneeFilter === "ALL"
                ? "bg-[#1D1D1F] text-[#FFFFFF]"
                : "text-[#6E6E73] hover:text-[#1D1D1F]"
            }`}
          >
            Todos ({tasks.length})
          </button>
          {activeUsersList.map((u) => {
            const count = tasks.filter(
              (t) => t.assignee === u.name || t.assignee.startsWith(u.name)
            ).length;
            const isSelected = assigneeFilter === u.name;
            return (
              <button
                key={u.id}
                type="button"
                onClick={() => setAssigneeFilter(u.name)}
                className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                  isSelected
                    ? "bg-[#1D1D1F] text-[#FFFFFF]"
                    : "text-[#6E6E73] hover:text-[#1D1D1F]"
                }`}
              >
                {u.name} · {u.roleLabel} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {onAddTask && (
        <form
          onSubmit={handleAddQuickTask}
          className="flex flex-wrap items-center gap-2 border-b border-[#E5E5EA] bg-[#F5F5F7]/60 px-6 py-3 text-xs tabular-nums"
        >
          <select
            aria-label="Asignar usuario responsable"
            value={newTaskAssignee || activeUsersList[0]?.name || ""}
            onChange={(e) => setNewTaskAssignee(e.target.value)}
            className="rounded-md border border-[#E5E5EA] bg-[#FFFFFF] px-2.5 py-1.5 font-medium text-[#1D1D1F]"
          >
            {activeUsersList.map((u) => (
              <option key={u.id} value={u.name}>
                {u.name} ({u.roleLabel})
              </option>
            ))}
          </select>

          <select
            aria-label="Orden vinculada"
            value={newTaskOrder}
            onChange={(e) => setNewTaskOrder(e.target.value)}
            className="rounded-md border border-[#E5E5EA] bg-[#FFFFFF] px-2.5 py-1.5 font-semibold text-[#1D1D1F]"
          >
            {orderCodes.map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={newTaskTitle}
            onChange={(e) => setNewTaskTitle(e.target.value)}
            placeholder="Asignar nueva tarea operativa al usuario seleccionado..."
            className="min-w-[240px] flex-1 rounded-md border border-[#E5E5EA] bg-[#FFFFFF] px-3 py-1.5 text-xs text-[#1D1D1F]"
          />

          <button
            type="submit"
            className="rounded-md bg-[#1D1D1F] px-3.5 py-1.5 font-medium text-[#FFFFFF] hover:bg-[#333336]"
          >
            + Asignar Tarea
          </button>
        </form>
      )}

      <div className="divide-y divide-[#E5E5EA] text-xs tabular-nums">
        {filteredTasks.map((task) => (
          <div
            key={task.id}
            className={`flex flex-wrap items-center justify-between gap-4 px-6 py-3.5 transition-colors hover:bg-[#F5F5F7]/50 ${
              task.completed ? "bg-[#F5F5F7]/30 opacity-65" : ""
            }`}
          >
            <div className="flex items-start gap-3">
              <input
                type="checkbox"
                checked={task.completed}
                onChange={() => onToggleTask(task.id)}
                className="mt-0.5 h-4 w-4 accent-[#1D1D1F]"
                aria-label={`Marcar tarea ${task.title}`}
              />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-[#1D1D1F]">
                    {task.timeSlot}
                  </span>
                  <span className="rounded border border-[#E5E5EA] bg-[#F5F5F7] px-2 py-0.5 text-[11px] font-semibold text-[#1D1D1F]">
                    {task.assignee}
                  </span>
                  <span className="text-[11px] text-[#86868B]">
                    {task.roleTitle}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectOrder(task.orderCode)}
                    className="rounded border border-[#E5E5EA] bg-[#FFFFFF] px-2 py-0.5 text-[11px] font-semibold text-[#1D1D1F] hover:bg-[#F5F5F7]"
                  >
                    Ir a {task.orderCode} →
                  </button>
                </div>
                <p
                  className={`mt-1 text-xs font-medium ${
                    task.completed
                      ? "line-through text-[#86868B]"
                      : "text-[#1D1D1F]"
                  }`}
                >
                  {task.title}
                </p>
              </div>
            </div>

            <div>
              {task.completed ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#BBF7D0] bg-[#F0FDF4] px-2.5 py-0.5 text-[11px] font-medium text-[#16A34A]">
                  <CheckCircle2 className="h-3 w-3" />
                  Completada
                </span>
              ) : task.priority === "ALTA" ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-0.5 text-[11px] font-medium text-[#DC2626]">
                  <Lock className="h-3 w-3" />
                  Prioridad Alta · Bloqueante
                </span>
              ) : task.priority === "MEDIA" ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-0.5 text-[11px] font-medium text-[#D97706]">
                  <AlertTriangle className="h-3 w-3" />
                  Cobro Pendiente
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#BBF7D0] bg-[#F0FDF4] px-2.5 py-0.5 text-[11px] font-medium text-[#16A34A]">
                  <CheckCircle2 className="h-3 w-3" />
                  En agenda
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/**
 * 2. APP MÓVIL CARPINTERO (Vista simplificada táctil)
 */
export function CarpenterMobileAppView({
  orders,
  selectedOrder,
  onSelectOrder,
  onUpdateFabricationProgress,
}: {
  orders: WorkOrderRecord[];
  selectedOrder: WorkOrderRecord;
  onSelectOrder: (code: string) => void;
  onUpdateFabricationProgress: (code: string, pct: number) => void;
}) {
  const totalCarpintero = selectedOrder.carpenterPayments.reduce(
    (acc, p) => acc + p.amount,
    0
  );
  const totalPagadoCarpintero = selectedOrder.carpenterPayments
    .filter((p) => p.status === "PAGADO")
    .reduce((acc, p) => acc + p.amount, 0);

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      {/* Selector lateral de órdenes asignadas al taller */}
      <div className="space-y-4 lg:col-span-5">
        <div className="overflow-hidden rounded-xl border border-[#E5E5EA] bg-[#FFFFFF]">
          <div className="border-b border-[#E5E5EA] px-5 py-4">
            <h2 className="text-base font-semibold tracking-tight text-[#1D1D1F]">
              Proyectos Asignados a Taller (Carpintería)
            </h2>
            <p className="mt-0.5 text-xs text-[#6E6E73]">
              Selecciona una Orden de Trabajo para consultar planos de corte,
              despiece y reportar avance en planta.
            </p>
          </div>

          <div className="divide-y divide-[#E5E5EA] tabular-nums">
            {orders.map((order) => {
              const isSelected = order.code === selectedOrder.code;
              const progress = order.gates.fase4AvanceFabricacionPct;
              const paidCount = order.carpenterPayments.filter(
                (p) => p.status === "PAGADO"
              ).length;

              return (
                <button
                  key={order.code}
                  type="button"
                  onClick={() => onSelectOrder(order.code)}
                  className={`flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors ${
                    isSelected ? "bg-[#F5F5F7]" : "hover:bg-[#F5F5F7]/50"
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-[#1D1D1F] px-2 py-0.5 text-xs font-semibold text-[#FFFFFF]">
                        {order.code}
                      </span>
                      <span className="text-sm font-semibold text-[#1D1D1F]">
                        {order.clientName}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#6E6E73]">
                      {order.productPackage}
                    </p>
                    <div className="mt-1.5 flex items-center gap-3 text-[11px] text-[#86868B]">
                      <span>Entrega: {order.deliveryDate}</span>
                      <span>·</span>
                      <span>Pagos: {paidCount}/2 liquidados</span>
                    </div>
                  </div>

                  <div className="text-right">
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                        progress === 100
                          ? "border-[#BBF7D0] bg-[#F0FDF4] text-[#16A34A]"
                          : progress >= 50
                            ? "border-[#FDE68A] bg-[#FFFBEB] text-[#D97706]"
                            : "border-[#E5E5EA] bg-[#FFFFFF] text-[#1D1D1F]"
                      }`}
                    >
                      {progress}% Planta
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Dispositivo Móvil Táctil del Carpintero */}
      <div className="lg:col-span-7">
        <div className="mx-auto max-w-md overflow-hidden rounded-3xl border border-[#E5E5EA] bg-[#FFFFFF]">
          {/* Barra de estado móvil */}
          <div className="flex items-center justify-between border-b border-[#E5E5EA] bg-[#1D1D1F] px-6 py-4 text-[#FFFFFF] tabular-nums">
            <div className="flex items-center gap-2">
              <Smartphone className="h-4 w-4 text-[#86868B]" />
              <span className="text-xs font-semibold tracking-tight">
                App Móvil Carpintero · Planta
              </span>
            </div>
            <span className="rounded bg-[#333336] px-2.5 py-0.5 text-xs font-semibold">
              {selectedOrder.code}
            </span>
          </div>

          <div className="space-y-6 p-6 text-xs tabular-nums">
            {/* Cabecera del proyecto activo */}
            <div className="border-b border-[#E5E5EA] pb-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#6E6E73]">
                  { formatStageShortLabel(selectedOrder.currentStage) }
                </span>
                <span className="text-xs font-semibold text-[#1D1D1F]">
                  Meta entrega: {selectedOrder.deliveryDate}
                </span>
              </div>
              <h3 className="mt-1 text-lg font-semibold tracking-tight text-[#1D1D1F]">
                {selectedOrder.clientName}
              </h3>
              <p className="mt-0.5 text-xs text-[#6E6E73]">
                {selectedOrder.productPackage}
              </p>
            </div>

            {/* 1. Paquete de Desarrollo del Proyecto (Renders, Planos, Despiece) */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#1D1D1F]">
                  1. Paquete Técnico de Desarrollo del Proyecto
                </span>
                <span className="text-[11px] text-[#6E6E73]">
                  Solo lectura en taller
                </span>
              </div>

              <div className="divide-y divide-[#E5E5EA] overflow-hidden rounded-xl border border-[#E5E5EA] bg-[#F5F5F7]/60">
                {[
                  {
                    label: "Render 3D Aprobado",
                    file: selectedOrder.gates.fase2RenderFile,
                  },
                  {
                    label: "Planos de Corte y Modulación",
                    file: selectedOrder.gates.fase2PlanosCorteFile,
                  },
                  {
                    label: "Despiece y Listado de Insumos",
                    file: selectedOrder.gates.fase2ListadoInsumosFile,
                  },
                  {
                    label: "Plano Axonométrico (Visita 0)",
                    file: selectedOrder.gates.fase1PlanoAxonometricoFile,
                  },
                ].map((doc, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between px-3.5 py-3"
                  >
                    <div className="flex items-center gap-2.5">
                      <FileText className="h-4 w-4 shrink-0 text-[#1D1D1F]" />
                      <div>
                        <div className="font-medium text-[#1D1D1F]">
                          {doc.label}
                        </div>
                        <div className="text-[11px] text-[#6E6E73]">
                          {doc.file || "Pendiente de cargue en Fase 2"}
                        </div>
                      </div>
                    </div>
                    {doc.file ? (
                      <span className="inline-flex items-center gap-1 rounded-md border border-[#BBF7D0] bg-[#F0FDF4] px-2.5 py-1 text-[11px] font-medium text-[#16A34A]">
                        Disponible
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-1 text-[11px] font-medium text-[#DC2626]">
                        Pendiente
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* 2. Control Táctil de Avance de Fabricación */}
            <div className="space-y-3 rounded-xl border border-[#E5E5EA] bg-[#F5F5F7]/60 p-4">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#1D1D1F]">
                  2. Reportar Avance de Fabricación en Taller
                </span>
                <span className="text-sm font-semibold text-[#1D1D1F]">
                  {selectedOrder.gates.fase4AvanceFabricacionPct}%
                </span>
              </div>

              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E5E5EA]">
                <div
                  className="h-full bg-[#1D1D1F] transition-all"
                  style={{
                    width: `${selectedOrder.gates.fase4AvanceFabricacionPct}%`,
                  }}
                />
              </div>

              <div className="grid grid-cols-4 gap-2 pt-1">
                {[0, 50, 75, 100].map((pct) => {
                  const active =
                    selectedOrder.gates.fase4AvanceFabricacionPct === pct;
                  return (
                    <button
                      key={pct}
                      type="button"
                      onClick={() =>
                        onUpdateFabricationProgress(selectedOrder.code, pct)
                      }
                      className={`rounded-lg border py-2.5 text-center text-xs font-semibold transition-colors ${
                        active
                          ? "border-[#1D1D1F] bg-[#1D1D1F] text-[#FFFFFF]"
                          : "border-[#E5E5EA] bg-[#FFFFFF] text-[#1D1D1F] hover:bg-[#F5F5F7]"
                      }`}
                    >
                      {pct}%
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Estado de Pagos del Carpintero (50% / 50%) */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#1D1D1F]">
                  3. Estado de Pagos del Carpintero (50% / 50%)
                </span>
                <span className="text-xs font-semibold text-[#16A34A]">
                  Pagado: {formatCOP(totalPagadoCarpintero)} /{" "}
                  {formatCOP(totalCarpintero)}
                </span>
              </div>

              <div className="space-y-2.5">
                {selectedOrder.carpenterPayments.map((payment) => {
                  const unlocked =
                    selectedOrder.gates.fase4AvanceFabricacionPct >=
                    payment.requiredProgressPct;
                  return (
                    <div
                      key={payment.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#E5E5EA] bg-[#FFFFFF] p-3.5"
                    >
                      <div>
                        <div className="font-semibold text-[#1D1D1F]">
                          {payment.label}
                        </div>
                        <div className="mt-0.5 text-xs font-semibold text-[#1D1D1F]">
                          {formatCOP(payment.amount)}
                        </div>
                        <div className="mt-0.5 text-[11px] text-[#6E6E73]">
                          {payment.status === "PAGADO"
                            ? `${payment.supportReference} (${payment.paidAt})`
                            : `Requiere ${payment.requiredProgressPct}% de avance en taller`}
                        </div>
                      </div>

                      {payment.status === "PAGADO" ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-1 text-xs font-semibold text-[#16A34A]">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Pagado (50%)
                        </span>
                      ) : unlocked ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-3 py-1 text-xs font-semibold text-[#D97706]">
                          Listo para desembolso
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#FECACA] bg-[#FEF2F2] px-3 py-1 text-xs font-semibold text-[#DC2626]">
                          <Lock className="h-3.5 w-3.5" />
                           En retención
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * 3. APP MÓVIL INSTALADOR (Vista táctil con Visita Previa, Cortes 30%/70%/100% y Firma Digital QR)
 */
export function InstallerMobileAppView({
  orders,
  selectedOrder,
  onSelectOrder,
  onTogglePreVisit,
  onUpdateInstallationProgress,
  onSignCertificate,
}: {
  orders: WorkOrderRecord[];
  selectedOrder: WorkOrderRecord;
  onSelectOrder: (code: string) => void;
  onTogglePreVisit: (code: string, checked: boolean) => void;
  onUpdateInstallationProgress: (code: string, pct: number) => void;
  onSignCertificate: (code: string, signerName: string, signerDoc: string) => void;
}) {
  const [showQrScreen, setShowQrScreen] = useState<boolean>(false);
  const [signerName, setSignerName] = useState<string>("");
  const [signerDoc, setSignerDoc] = useState<string>("");

  function handleSubmitDigitalSign(e: React.FormEvent) {
    e.preventDefault();
    onSignCertificate(
      selectedOrder.code,
      signerName.trim() || selectedOrder.clientName,
      signerDoc.trim() || selectedOrder.clientDocument
    );
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      {/* Lista lateral de obras asignadas */}
      <div className="space-y-4 lg:col-span-5">
        <div className="overflow-hidden rounded-xl border border-[#E5E5EA] bg-[#FFFFFF]">
          <div className="border-b border-[#E5E5EA] px-5 py-4">
            <h2 className="text-base font-semibold tracking-tight text-[#1D1D1F]">
              Obras Asignadas a Instalación
            </h2>
            <p className="mt-0.5 text-xs text-[#6E6E73]">
              Selecciona una orden para registrar Visita Previa, cortes de
              avance (30% / 70% / 100%) y Firma Digital del Certificado.
            </p>
          </div>

          <div className="divide-y divide-[#E5E5EA] tabular-nums">
            {orders.map((order) => {
              const isSelected = order.code === selectedOrder.code;
              const instPct = order.gates.fase5AvanceInstalacionPct;
              const signed = order.gates.fase5CertificadoFirmadoCliente;

              return (
                <button
                  key={order.code}
                  type="button"
                  onClick={() => {
                    onSelectOrder(order.code);
                    setShowQrScreen(false);
                  }}
                  className={`flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors ${
                    isSelected ? "bg-[#F5F5F7]" : "hover:bg-[#F5F5F7]/50"
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-[#1D1D1F] px-2 py-0.5 text-xs font-semibold text-[#FFFFFF]">
                        {order.code}
                      </span>
                      <span className="text-sm font-semibold text-[#1D1D1F]">
                        {order.clientName}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-1 text-xs text-[#6E6E73]">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-[#86868B]" />
                      <span>{order.clientAddress}</span>
                    </div>
                  </div>

                  <div className="text-right">
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                        signed
                          ? "border-[#BBF7D0] bg-[#F0FDF4] text-[#16A34A]"
                          : instPct > 0
                            ? "border-[#FDE68A] bg-[#FFFBEB] text-[#D97706]"
                            : "border-[#E5E5EA] bg-[#FFFFFF] text-[#1D1D1F]"
                      }`}
                    >
                      {signed ? "Firmado ✓" : `${instPct}% Obra`}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Dispositivo Móvil Táctil del Instalador */}
      <div className="lg:col-span-7">
        <div className="mx-auto max-w-md overflow-hidden rounded-3xl border border-[#E5E5EA] bg-[#FFFFFF]">
          {/* Barra superior móvil */}
          <div className="flex items-center justify-between border-b border-[#E5E5EA] bg-[#1D1D1F] px-6 py-4 text-[#FFFFFF] tabular-nums">
            <div className="flex items-center gap-2">
              <Smartphone className="h-4 w-4 text-[#86868B]" />
              <span className="text-xs font-semibold tracking-tight">
                App Móvil Instalador · Obra
              </span>
            </div>
            <span className="rounded bg-[#333336] px-2.5 py-0.5 text-xs font-semibold">
              {selectedOrder.code}
            </span>
          </div>

          {showQrScreen ? (
            /* PANTALLA DE FIRMA DIGITAL DEL CLIENTE (QR / URL) */
            <div className="space-y-5 p-6 text-xs tabular-nums">
              <div className="flex items-center justify-between border-b border-[#E5E5EA] pb-3">
                <div>
                  <h3 className="text-base font-semibold tracking-tight text-[#1D1D1F]">
                    Certificado de Entrega y Garantía
                  </h3>
                  <p className="text-[11px] text-[#6E6E73]">
                    Orden {selectedOrder.code} · {selectedOrder.clientName}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowQrScreen(false)}
                  className="rounded-lg border border-[#E5E5EA] bg-[#F5F5F7] px-3 py-1.5 text-xs font-medium text-[#1D1D1F]"
                >
                  ← Volver
                </button>
              </div>

              <div className="flex flex-col items-center rounded-2xl border border-[#E5E5EA] bg-[#F5F5F7] p-5 text-center">
                <div className="flex h-32 w-32 items-center justify-center rounded-xl border border-[#E5E5EA] bg-[#FFFFFF] p-3">
                  <QrCode className="h-24 w-24 text-[#1D1D1F]" />
                </div>
                <p className="mt-3 text-xs font-semibold text-[#1D1D1F]">
                  Escanea el QR o firma directamente en pantalla
                </p>
                <p className="mt-1 break-all text-[11px] text-[#6E6E73]">
                  {selectedOrder.gates.fase5CertificadoUrl}
                </p>
              </div>

              <div className="rounded-xl border border-[#E5E5EA] bg-[#FFFFFF] p-3.5 text-[11px] text-[#6E6E73]">
                Certifico que el paquete{" "}
                <strong className="text-[#1D1D1F]">
                  {selectedOrder.productPackage}
                </strong>{" "}
                ha sido instalado a entera satisfacción en{" "}
                <strong className="text-[#1D1D1F]">
                  {selectedOrder.clientAddress}
                </strong>
                , activando la garantía oficial de Dr Project.
              </div>

              {selectedOrder.gates.fase5CertificadoFirmadoCliente ? (
                <div className="space-y-1.5 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-4 text-[#16A34A]">
                  <div className="flex items-center gap-1.5 text-xs font-semibold">
                    <UserCheck className="h-4 w-4" />
                    Certificado Firmado Digitalmente
                  </div>
                  <div className="text-xs">
                    Recibido por:{" "}
                    <strong>
                      {selectedOrder.gates.fase5CertificadoFirmadoPor}
                    </strong>{" "}
                    (C.C./NIT:{" "}
                    {selectedOrder.gates.fase5CertificadoFirmadoCedula})
                  </div>
                  <div className="text-[11px]">
                    Estampa de tiempo:{" "}
                    {selectedOrder.gates.fase5CertificadoFirmadoFecha}
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmitDigitalSign} className="space-y-3">
                  <div>
                    <label className="mb-1 block font-medium text-[#1D1D1F]">
                      Nombre completo de quien recibe a satisfacción
                    </label>
                    <input
                      type="text"
                      placeholder={selectedOrder.clientName}
                      value={signerName}
                      onChange={(e) => setSignerName(e.target.value)}
                      className="w-full rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-medium text-[#1D1D1F]">
                      Cédula / NIT del firmante
                    </label>
                    <input
                      type="text"
                      placeholder={selectedOrder.clientDocument}
                      value={signerDoc}
                      onChange={(e) => setSignerDoc(e.target.value)}
                      className="w-full rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-3 py-2 text-xs tabular-nums"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full rounded-xl bg-[#1D1D1F] py-3 text-xs font-semibold text-[#FFFFFF] transition-colors hover:bg-[#333336]"
                  >
                    Estampar Firma Digital del Cliente y Activar Garantía
                  </button>
                </form>
              )}
            </div>
          ) : (
            /* VISTA PRINCIPAL TÁCTIL DEL INSTALADOR */
            <div className="space-y-6 p-6 text-xs tabular-nums">
              <div className="border-b border-[#E5E5EA] pb-4">
                <h3 className="text-lg font-semibold tracking-tight text-[#1D1D1F]">
                  {selectedOrder.clientName}
                </h3>
                <div className="mt-1 flex items-center gap-1.5 text-xs text-[#6E6E73]">
                  <MapPin className="h-3.5 w-3.5 shrink-0" />
                  <span>{selectedOrder.clientAddress}</span>
                </div>
                <div className="mt-1 flex items-center gap-1.5 text-xs text-[#6E6E73]">
                  <Phone className="h-3.5 w-3.5 shrink-0" />
                  <span>{selectedOrder.clientPhone}</span>
                </div>
              </div>

              {/* 1. Check de Visita Previa y Planos */}
              <div className="space-y-3 rounded-xl border border-[#E5E5EA] bg-[#F5F5F7]/60 p-4">
                <div className="font-semibold text-[#1D1D1F]">
                  1. Visita Previa y Planos de Montaje
                </div>

                <label className="flex cursor-pointer items-center justify-between rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] p-3">
                  <span className="font-medium text-[#1D1D1F]">
                    Check Visita Previa (Rectificación de medidas)
                  </span>
                  <input
                    type="checkbox"
                    checked={selectedOrder.gates.fase5VisitaPreviaRectificacion}
                    onChange={(e) =>
                      onTogglePreVisit(selectedOrder.code, e.target.checked)
                    }
                    className="h-4 w-4 accent-[#1D1D1F]"
                  />
                </label>

                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] p-2.5">
                    <div className="text-[11px] text-[#6E6E73]">
                      Plano Axonométrico
                    </div>
                    <div className="mt-0.5 truncate font-semibold text-[#1D1D1F]">
                      {selectedOrder.gates.fase1PlanoAxonometricoFile ||
                        "Pendiente"}
                    </div>
                  </div>
                  <div className="rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] p-2.5">
                    <div className="text-[11px] text-[#6E6E73]">
                      Render de Obra
                    </div>
                    <div className="mt-0.5 truncate font-semibold text-[#1D1D1F]">
                      {selectedOrder.gates.fase2RenderFile || "Pendiente"}
                    </div>
                  </div>
                </div>
              </div>

              {/* 2. Reporte Táctil de Cortes de Avance (30% / 70% / 100%) */}
              <div className="space-y-3 rounded-xl border border-[#E5E5EA] bg-[#F5F5F7]/60 p-4">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#1D1D1F]">
                    2. Reporte de Cortes de Avance (30% / 70% / 100%)
                  </span>
                  <span className="text-sm font-semibold text-[#1D1D1F]">
                    {selectedOrder.gates.fase5AvanceInstalacionPct}%
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {[
                    { pct: 30, label: "30% · 1er Corte" },
                    { pct: 70, label: "70% · 2do Corte" },
                    { pct: 100, label: "100% · Entrega" },
                  ].map((item) => {
                    const isCurrent =
                      selectedOrder.gates.fase5AvanceInstalacionPct ===
                      item.pct;
                    return (
                      <button
                        key={item.pct}
                        type="button"
                        onClick={() =>
                          onUpdateInstallationProgress(
                            selectedOrder.code,
                            item.pct
                          )
                        }
                        className={`rounded-lg border py-2.5 text-center text-xs font-semibold transition-colors ${
                          isCurrent
                            ? "border-[#1D1D1F] bg-[#1D1D1F] text-[#FFFFFF]"
                            : "border-[#E5E5EA] bg-[#FFFFFF] text-[#1D1D1F] hover:bg-[#F5F5F7]"
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-2 pt-1">
                  {selectedOrder.installerPayments.map((payment) => (
                    <div
                      key={payment.id}
                      className="flex items-center justify-between rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-3 py-2"
                    >
                      <div>
                        <div className="font-medium text-[#1D1D1F]">
                          {payment.label}
                        </div>
                        <div className="font-semibold text-[#6E6E73]">
                          {formatCOP(payment.amount)}
                        </div>
                      </div>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                          payment.status === "PAGADO"
                            ? "border-[#BBF7D0] bg-[#F0FDF4] text-[#16A34A]"
                            : "border-[#E5E5EA] bg-[#F5F5F7] text-[#6E6E73]"
                        }`}
                      >
                        {payment.status === "PAGADO" ? "Pagado ✓" : "Pendiente"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* 3. Botón para abrir la pantalla de Firma Digital del Cliente (QR / URL) */}
              <button
                type="button"
                onClick={() => setShowQrScreen(true)}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1D1D1F] px-4 py-3.5 text-xs font-semibold text-[#FFFFFF] transition-colors hover:bg-[#333336]"
              >
                <QrCode className="h-4 w-4" />
                Abrir Pantalla de Firma Digital del Cliente (QR / URL)
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * 4. MÓDULO E-LEARNING (Estilo Doctor PyME)
 */
export function ElearningAcademyView({
  modules,
  onToggleLesson,
}: {
  modules: ElearningModuleItem[];
  onToggleLesson: (moduleId: string, lessonId: string) => void;
}) {
  const totalLessons = modules.reduce((acc, m) => acc + m.lessons.length, 0);
  const completedLessons = modules.reduce(
    (acc, m) => acc + m.lessons.filter((l) => l.completed).length,
    0
  );
  const globalProgressPct =
    totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Encabezado y Barra de Progreso Global */}
      <section className="overflow-hidden rounded-xl border border-[#E5E5EA] bg-[#FFFFFF] p-6 tabular-nums">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-[#1D1D1F]">
              Academia Operativa Dr Project (E-Learning estilo Doctor PyME)
            </h2>
            <p className="mt-1 max-w-[70ch] text-sm text-[#6E6E73]">
              Estandarización técnica obligatoria por rol: Toma de medidas
              Visita 0, Estándares de despiece, Gestión logística PMO e
              Instalación y Garantías.
            </p>
          </div>

          <div className="text-right">
            <div className="text-xs font-medium text-[#6E6E73]">
              Avance de Certificación Operativa
            </div>
            <div className="mt-0.5 text-2xl font-semibold text-[#1D1D1F]">
              {globalProgressPct}%{" "}
              <span className="text-xs font-normal text-[#6E6E73]">
                ({completedLessons} de {totalLessons} unidades completadas)
              </span>
            </div>
          </div>
        </div>

        <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-[#F5F5F7]">
          <div
            className="h-full bg-[#16A34A] transition-all"
            style={{ width: `${globalProgressPct}%` }}
          />
        </div>
      </section>

      {/* Catálogo de los 4 Módulos Operativos */}
      <section className="divide-y divide-[#E5E5EA] overflow-hidden rounded-xl border border-[#E5E5EA] bg-[#FFFFFF] tabular-nums">
        {modules.map((mod) => {
          const modDone = mod.lessons.filter((l) => l.completed).length;
          const modTotal = mod.lessons.length;
          const modPct =
            modTotal > 0 ? Math.round((modDone / modTotal) * 100) : 0;

          return (
            <div key={mod.id} className="p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="max-w-3xl">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="rounded bg-[#1D1D1F] px-2.5 py-0.5 text-xs font-semibold text-[#FFFFFF]">
                      {mod.code}
                    </span>
                    <h3 className="text-base font-semibold text-[#1D1D1F]">
                      {mod.title}
                    </h3>
                    <span className="rounded-md border border-[#E5E5EA] bg-[#F5F5F7] px-2.5 py-0.5 text-xs font-medium text-[#6E6E73]">
                      Rol: {mod.targetRole}
                    </span>
                    <span className="text-xs text-[#86868B]">
                      {mod.durationMinutes} min
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-[#6E6E73]">{mod.summary}</p>
                  <div className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-[#E5E5EA] bg-[#F5F5F7] px-3 py-1 text-xs font-medium text-[#1D1D1F]">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#16A34A]" />
                    <span>{mod.keyStandard}</span>
                  </div>
                </div>

                <div className="w-full sm:w-48">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#6E6E73]">
                      Progreso del módulo
                    </span>
                    <span
                      className={`font-semibold ${
                        modPct === 100 ? "text-[#16A34A]" : "text-[#1D1D1F]"
                      }`}
                    >
                      {modPct}% ({modDone}/{modTotal})
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#F5F5F7]">
                    <div
                      className={`h-full transition-all ${
                        modPct === 100 ? "bg-[#16A34A]" : "bg-[#1D1D1F]"
                      }`}
                      style={{ width: `${modPct}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Lista de lecciones interactivas */}
              <div className="mt-4 divide-y divide-[#E5E5EA] overflow-hidden rounded-lg border border-[#E5E5EA] bg-[#F5F5F7]/50 text-xs">
                {mod.lessons.map((lesson) => (
                  <label
                    key={lesson.id}
                    className="flex cursor-pointer items-center justify-between gap-4 px-4 py-2.5 transition-colors hover:bg-[#FFFFFF]"
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={lesson.completed}
                        onChange={() => onToggleLesson(mod.id, lesson.id)}
                        className="h-4 w-4 accent-[#1D1D1F]"
                      />
                      <span
                        className={`font-medium ${
                          lesson.completed
                            ? "text-[#1D1D1F]"
                            : "text-[#6E6E73]"
                        }`}
                      >
                        {lesson.title}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-[11px] text-[#86868B]">
                        Entregable: {lesson.deliverable}
                      </span>
                      {lesson.completed ? (
                        <span className="rounded-full border border-[#BBF7D0] bg-[#F0FDF4] px-2 py-0.5 text-[10px] font-semibold text-[#16A34A]">
                          Completado
                        </span>
                      ) : (
                        <span className="rounded-full border border-[#E5E5EA] bg-[#FFFFFF] px-2 py-0.5 text-[10px] font-medium text-[#6E6E73]">
                          Pendiente
                        </span>
                      )}
                    </div>
                  </label>
                ))}
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}
