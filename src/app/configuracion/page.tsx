"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Lock,
  Pencil,
  Plus,
  Power,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  Users,
  Wrench,
  X,
} from "lucide-react";
import {
  PlatformUser,
  PlatformUserRole,
  ROLE_META,
  useAppStore,
} from "@/context/AppStoreContext";
import {
  DEFAULT_WORKFLOW_STAGES,
  StageId,
  WorkflowStageConfig,
  calculateDeliveryPromise,
  calculateSalesPromiseDays,
  computeWorkflowStageRanges,
} from "@/lib/business-days";
import {
  DEFAULT_TAX_PARAMETERS,
  TaxParametersConfig,
  TaxRegime,
  calculateContractValue,
  formatCOP,
  formatPercentage,
} from "@/lib/finance-calculator";

type ConfigTabId = "TIEMPOS" | "USUARIOS" | "IMPUESTOS";

const EXACT_PHASE_NAMES: Record<StageId, string> = {
  0: "0 · Creación O.T.",
  1: "1 · Visita 0",
  2: "2 · Desarrollo",
  3: "3 · Compras",
  4: "4 · Fabricación",
  5: "5 · Instalación",
  6: "6 · Terminado",
};

export default function ConfiguracionGlobalPage() {
  const {
    currentUser,
    currentTenant,
    stagesConfig,
    taxConfig,
    saveGlobalConfig,
    users,
    createUser,
    updateUser,
    toggleUserActive,
    deleteUser,
  } = useAppStore();

  const [activeTab, setActiveTab] = useState<ConfigTabId>("TIEMPOS");

  // Estado Pestaña 1 y 3: Tiempos e Impuestos
  const [stages, setStages] = useState<WorkflowStageConfig[]>(() =>
    stagesConfig.map((s) => ({ ...s }))
  );
  const [localTax, setLocalTax] = useState<TaxParametersConfig>(() => ({
    ...taxConfig,
    aiu: { ...taxConfig.aiu },
  }));
  const [fechaVentaDemo, setFechaVentaDemo] = useState<string>("2026-11-23");
  const [valorBaseDemo, setValorBaseDemo] = useState<number>(18000000);
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);

  // Estado Pestaña 2: Usuarios y Roles
  const [userSearchQuery, setUserSearchQuery] = useState<string>("");
  const [roleFilter, setRoleFilter] = useState<PlatformUserRole | "ALL">("ALL");
  const [isUserModalOpen, setIsUserModalOpen] = useState<boolean>(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [actionAlert, setActionAlert] = useState<string | null>(null);

  // Campos del Modal de Usuario (incluye Usuario login, Contraseña y tenantId automático)
  const [formName, setFormName] = useState<string>("");
  const [formUsername, setFormUsername] = useState<string>("");
  const [formPassword, setFormPassword] = useState<string>("");
  const [formRole, setFormRole] = useState<PlatformUserRole>("CARPINTERO");
  const [formEmail, setFormEmail] = useState<string>("");
  const [formPhone, setFormPhone] = useState<string>("");
  const [formSpecialty, setFormSpecialty] = useState<string>("");
  const [formActive, setFormActive] = useState<boolean>(true);
  const [userFormError, setUserFormError] = useState<string | null>(null);

  useEffect(() => {
    setStages(stagesConfig.map((s) => ({ ...s })));
    setLocalTax({ ...taxConfig, aiu: { ...taxConfig.aiu } });
  }, [stagesConfig, taxConfig]);

  const computedStages = useMemo(
    () => computeWorkflowStageRanges(stages),
    [stages]
  );

  const totalPromesaDias = useMemo(
    () => calculateSalesPromiseDays(stages),
    [stages]
  );

  const deliverySchedule = useMemo(
    () => calculateDeliveryPromise(fechaVentaDemo, stages),
    [fechaVentaDemo, stages]
  );

  const contractIva = useMemo(
    () => calculateContractValue(valorBaseDemo, "IVA_GENERAL", localTax),
    [valorBaseDemo, localTax]
  );

  const contractAiu = useMemo(
    () => calculateContractValue(valorBaseDemo, "AIU", localTax),
    [valorBaseDemo, localTax]
  );

  const filteredUsers = useMemo(() => {
    const q = userSearchQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== "ALL" && u.role !== roleFilter) return false;
      if (q) {
        return (
          u.name.toLowerCase().includes(q) ||
          u.username.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.specialty.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [users, roleFilter, userSearchQuery]);

  function handleStageDaysChange(stageIndex: number, rawValue: string) {
    const parsed = Number(rawValue);
    const safeDays =
      Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : 0;

    setStages((prev) =>
      prev.map((item) =>
        item.stage === stageIndex && !item.isTerminal
          ? { ...item, businessDays: safeDays }
          : item
      )
    );
    setSaveSuccess(false);
  }

  function handleSaveParameters() {
    saveGlobalConfig(stages, localTax);
    setSaveSuccess(true);
  }

  function handleResetDefaultParameters() {
    const defaultStages = DEFAULT_WORKFLOW_STAGES.map((s) => ({ ...s }));
    const defaultTax: TaxParametersConfig = {
      ...DEFAULT_TAX_PARAMETERS,
      aiu: { ...DEFAULT_TAX_PARAMETERS.aiu },
    };
    setStages(defaultStages);
    setLocalTax(defaultTax);
    saveGlobalConfig(defaultStages, defaultTax);
    setSaveSuccess(true);
  }

  function openNewUserModal() {
    setEditingUserId(null);
    setFormName("");
    setFormUsername("");
    setFormPassword("");
    setFormRole("CARPINTERO");
    setFormEmail("");
    setFormPhone("");
    setFormSpecialty("");
    setFormActive(true);
    setUserFormError(null);
    setIsUserModalOpen(true);
  }

  function openEditUserModal(user: PlatformUser) {
    setEditingUserId(user.id);
    setFormName(user.name);
    setFormUsername(user.username);
    setFormPassword(""); // Opcional al editar
    setFormRole(user.role);
    setFormEmail(user.email);
    setFormPhone(user.phone);
    setFormSpecialty(user.specialty);
    setFormActive(user.active);
    setUserFormError(null);
    setIsUserModalOpen(true);
  }

  function handleUserFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    setUserFormError(null);

    if (
      !formName.trim() ||
      !formUsername.trim() ||
      !formEmail.trim() ||
      !formPhone.trim()
    ) {
      setUserFormError(
        "Nombre completo, Usuario (login), Correo electrónico y Teléfono son obligatorios."
      );
      return;
    }

    if (editingUserId) {
      const res = updateUser(editingUserId, {
        username: formUsername,
        password: formPassword,
        name: formName,
        role: formRole,
        email: formEmail,
        phone: formPhone,
        specialty: formSpecialty,
        active: formActive,
      });
      if (!res.ok) {
        setUserFormError(res.error ?? "No se pudo actualizar el usuario.");
        return;
      }
    } else {
      const res = createUser({
        username: formUsername,
        password: formPassword,
        name: formName,
        role: formRole,
        email: formEmail,
        phone: formPhone,
        specialty: formSpecialty,
        active: formActive,
      });
      if (!res.ok) {
        setUserFormError(res.error ?? "No se pudo crear el usuario.");
        return;
      }
    }

    setIsUserModalOpen(false);
  }

  function handleToggleActive(userId: string) {
    setActionAlert(null);
    const res = toggleUserActive(userId);
    if (!res.ok && res.error) {
      setActionAlert(res.error);
    }
  }

  function handleDeleteUser(userId: string) {
    setActionAlert(null);
    const res = deleteUser(userId);
    if (!res.ok && res.error) {
      setActionAlert(res.error);
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-6 py-8">
      {/* Encabezado y Barra Superior de 3 Pestañas (Segmented Control estilo Apple) */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight text-[#1D1D1F]">
              Configuración y Parametrización del Sistema
            </h1>
            <span className="inline-flex items-center gap-1 rounded-md border border-[#E5E5EA] bg-[#FFFFFF] px-2.5 py-0.5 text-xs font-medium text-[#6E6E73]">
              <Building2 className="h-3.5 w-3.5" />
              {currentTenant.nombreComercial}
            </span>
          </div>
          <p className="mt-0.5 text-sm text-[#6E6E73]">
            Parametrización aislada para{" "}
            <strong className="text-[#1D1D1F]">
              {currentTenant.nombreComercial}
            </strong>{" "}
            (Tenant ID: <code className="text-xs">{currentTenant.id}</code>).
          </p>
        </div>

        {/* Barra de 3 Pestañas (Segmented Control estilo Apple) */}
        <div
          role="tablist"
          aria-label="Pestañas de Configuración"
          className="inline-flex flex-wrap items-center rounded-xl border border-[#E5E5EA] bg-[#FFFFFF] p-1 text-xs"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "TIEMPOS"}
            onClick={() => setActiveTab("TIEMPOS")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 font-medium transition-colors ${
              activeTab === "TIEMPOS"
                ? "bg-[#1D1D1F] text-[#FFFFFF]"
                : "text-[#6E6E73] hover:text-[#1D1D1F]"
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            <span>Tiempos de Procesos</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "USUARIOS"}
            onClick={() => setActiveTab("USUARIOS")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 font-medium transition-colors tabular-nums ${
              activeTab === "USUARIOS"
                ? "bg-[#1D1D1F] text-[#FFFFFF]"
                : "text-[#6E6E73] hover:text-[#1D1D1F]"
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            <span>Usuarios y Roles ({users.length})</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "IMPUESTOS"}
            onClick={() => setActiveTab("IMPUESTOS")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 font-medium transition-colors ${
              activeTab === "IMPUESTOS"
                ? "bg-[#1D1D1F] text-[#FFFFFF]"
                : "text-[#6E6E73] hover:text-[#1D1D1F]"
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Impuestos (IVA / AIU)</span>
          </button>
        </div>
      </div>

      {/* =====================================================================
          PESTAÑA 1: PARAMETRIZACIÓN DE TIEMPOS POR PROCESO
         ===================================================================== */}
      {activeTab === "TIEMPOS" && (
        <section className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E5E5EA] bg-[#FFFFFF] p-5 tabular-nums">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-base font-semibold tracking-tight text-[#1D1D1F]">
                  Promesa de Venta Total: {totalPromesaDias} días hábiles
                </span>
                <span className="inline-flex items-center rounded-full border border-[#E5E5EA] bg-[#F5F5F7] px-2.5 py-0.5 text-xs font-medium text-[#1D1D1F]">
                  Lunes a Sábado · Los domingos se excluyen como días no hábiles
                </span>
              </div>
              <p className="text-xs text-[#6E6E73]">
                La sumatoria de los Estados 0 a 5 calcula automáticamente la
                Fecha Prometida de Entrega y las barras del Diagrama de Gantt.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {saveSuccess && (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-1 text-xs font-medium text-[#16A34A]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Parámetros guardados
                </span>
              )}

              <button
                type="button"
                onClick={handleResetDefaultParameters}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-3.5 py-2 text-xs font-medium text-[#1D1D1F] transition-colors hover:bg-[#F5F5F7]"
              >
                <RotateCcw className="h-3.5 w-3.5 text-[#6E6E73]" />
                Restablecer valores por defecto
              </button>

              <button
                type="button"
                onClick={handleSaveParameters}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D1D1F] px-4 py-2 text-xs font-medium text-[#FFFFFF] transition-colors hover:bg-[#333336]"
              >
                <Save className="h-3.5 w-3.5" />
                Guardar Parámetros
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-[#E5E5EA] bg-[#FFFFFF]">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E5EA] px-6 py-4 text-xs tabular-nums">
              <div className="font-semibold text-[#1D1D1F]">
                Tiempos Meta por Fase del Flujo Operativo (Estados 0 a 6)
              </div>

              <div className="flex items-center gap-2.5 rounded-lg border border-[#E5E5EA] bg-[#F5F5F7] px-3 py-1.5">
                <Calendar className="h-3.5 w-3.5 text-[#6E6E73]" />
                <span className="text-[#6E6E73]">Simular Fecha Venta:</span>
                <input
                  type="date"
                  value={fechaVentaDemo}
                  onChange={(e) => setFechaVentaDemo(e.target.value)}
                  className="rounded border border-[#E5E5EA] bg-[#FFFFFF] px-2 py-0.5 font-medium text-[#1D1D1F]"
                />
                <span className="text-[#6E6E73]">→ Entrega:</span>
                <strong className="font-semibold text-[#1D1D1F]">
                  {deliverySchedule.fechaEntrega}
                </strong>
                <span className="text-[#86868B]">
                  ({deliverySchedule.sundaysExcludedCount} dom. excluidos)
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs tabular-nums">
                <thead>
                  <tr className="border-b border-[#E5E5EA] bg-[#F5F5F7]/70 text-[#6E6E73]">
                    <th className="px-6 py-3.5 font-medium">Fase del Flujo</th>
                    <th className="px-4 py-3.5 font-medium">
                      Alcance y Bloqueo Operativo
                    </th>
                    <th className="px-4 py-3.5 font-medium">
                      Días Hábiles (Lun–Sáb)
                    </th>
                    <th className="px-4 py-3.5 font-medium">
                      Rango Meta Acumulado
                    </th>
                    <th className="px-6 py-3.5 text-right font-medium">
                      Ventana Estimada
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E5EA]">
                  {deliverySchedule.stages.map((item) => {
                    const computed = computedStages.find(
                      (c) => c.stage === item.stage
                    );
                    const rangeText = item.isTerminal
                      ? `Día ${computed?.startDay ?? 45}+`
                      : `Días ${computed?.startDay ?? 0} – ${computed?.endDay ?? 0}`;

                    return (
                      <tr
                        key={item.stage}
                        className="transition-colors hover:bg-[#F5F5F7]/40"
                      >
                        <td className="whitespace-nowrap px-6 py-4 font-semibold text-[#1D1D1F]">
                          {EXACT_PHASE_NAMES[item.stage]}
                        </td>
                        <td className="px-4 py-4 text-[#6E6E73]">
                          {item.isTerminal
                            ? "Hito de cierre y postventa"
                            : item.description}
                        </td>
                        <td className="whitespace-nowrap px-4 py-4">
                          {item.isTerminal ? (
                            <span className="inline-flex items-center gap-1 text-[#86868B]">
                              <Wrench className="h-3.5 w-3.5" />
                              Hito de cierre y postventa
                            </span>
                          ) : (
                            <div className="inline-flex items-center gap-2">
                              <input
                                type="number"
                                min={0}
                                max={365}
                                aria-label={`Días hábiles para ${EXACT_PHASE_NAMES[item.stage]}`}
                                value={item.businessDays}
                                onChange={(e) =>
                                  handleStageDaysChange(
                                    item.stage,
                                    e.target.value
                                  )
                                }
                                className="w-20 rounded-md border border-[#E5E5EA] bg-[#FFFFFF] px-2.5 py-1.5 text-right text-sm font-semibold text-[#1D1D1F] tabular-nums"
                              />
                              <span className="text-[#6E6E73]">
                                días hábiles
                              </span>
                            </div>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-4">
                          <span className="inline-flex rounded-md border border-[#E5E5EA] bg-[#F5F5F7] px-2.5 py-1 font-medium text-[#1D1D1F]">
                            {rangeText}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-right text-[#6E6E73]">
                          {item.isTerminal ? (
                            <span>
                              Desde{" "}
                              <strong className="text-[#1D1D1F]">
                                {item.startDate}
                              </strong>
                            </span>
                          ) : (
                            <span>
                              {item.startDate} →{" "}
                              <strong className="text-[#1D1D1F]">
                                {item.endDate}
                              </strong>
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="border-t border-[#E5E5EA] bg-[#F5F5F7] font-semibold text-[#1D1D1F]">
                    <td className="px-6 py-4" colSpan={2}>
                      Promesa de Venta Total (Sumatoria Estados 0 a 5)
                    </td>
                    <td className="px-4 py-4">
                      {totalPromesaDias} días hábiles
                    </td>
                    <td className="px-4 py-4">
                      Días 0 – {totalPromesaDias} (Terminado: Día{" "}
                      {totalPromesaDias}+)
                    </td>
                    <td className="px-6 py-4 text-right text-[#6E6E73]">
                      Domingos excluidos automáticamente
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* =====================================================================
          PESTAÑA 2: ADMINISTRACIÓN DE USUARIOS Y ROLES (MULTI-TENANT + RBAC)
         ===================================================================== */}
      {activeTab === "USUARIOS" && (
        <section className="space-y-6">
          {actionAlert && (
            <div className="flex items-center justify-between rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs font-medium text-[#DC2626]">
              <div className="flex items-center gap-2">
                <Lock className="h-4 w-4 shrink-0" />
                <span>{actionAlert}</span>
              </div>
              <button
                type="button"
                onClick={() => setActionAlert(null)}
                className="text-xs font-semibold underline"
              >
                Cerrar
              </button>
            </div>
          )}

          {/* Matriz Descriptiva de los 4 Roles Soportados */}
          <div className="grid grid-cols-1 divide-y divide-[#E5E5EA] overflow-hidden rounded-xl border border-[#E5E5EA] bg-[#FFFFFF] sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4 tabular-nums">
            {(
              [
                "ADMINISTRADOR",
                "ASISTENTE",
                "CARPINTERO",
                "INSTALADOR",
              ] as PlatformUserRole[]
            ).map((roleKey) => {
              const meta = ROLE_META[roleKey];
              const count = users.filter((u) => u.role === roleKey).length;
              const activeCount = users.filter(
                (u) => u.role === roleKey && u.active
              ).length;

              return (
                <div key={roleKey} className="p-4 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E5EA] bg-[#F5F5F7] px-2.5 py-0.5 font-semibold text-[#1D1D1F]">
                      <ShieldCheck className="h-3.5 w-3.5 text-[#1D1D1F]" />
                      {meta.label}
                    </span>
                    <span className="text-[11px] font-medium text-[#6E6E73]">
                      {activeCount}/{count} activos
                    </span>
                  </div>
                  <p className="mt-2 text-[11px] leading-relaxed text-[#6E6E73]">
                    {meta.permissionsSummary}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Barra Superior de Filtros + Buscador + Botón + Nuevo Usuario */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5E5EA] bg-[#FFFFFF] p-4 text-xs tabular-nums">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setRoleFilter("ALL")}
                className={`rounded-md px-3 py-1.5 font-medium transition-colors ${
                  roleFilter === "ALL"
                    ? "bg-[#1D1D1F] text-[#FFFFFF]"
                    : "text-[#6E6E73] hover:bg-[#F5F5F7] hover:text-[#1D1D1F]"
                }`}
              >
                Todos ({users.length})
              </button>
              {(
                [
                  "ADMINISTRADOR",
                  "ASISTENTE",
                  "CARPINTERO",
                  "INSTALADOR",
                ] as PlatformUserRole[]
              ).map((roleKey) => {
                const count = users.filter((u) => u.role === roleKey).length;
                return (
                  <button
                    key={roleKey}
                    type="button"
                    onClick={() => setRoleFilter(roleKey)}
                    className={`rounded-md px-3 py-1.5 font-medium transition-colors ${
                      roleFilter === roleKey
                        ? "bg-[#1D1D1F] text-[#FFFFFF]"
                        : "text-[#6E6E73] hover:bg-[#F5F5F7] hover:text-[#1D1D1F]"
                    }`}
                  >
                    {ROLE_META[roleKey].label} ({count})
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center rounded-lg border border-[#E5E5EA] bg-[#F5F5F7] px-2.5 py-1.5">
                <Search className="mr-1.5 h-3.5 w-3.5 text-[#86868B]" />
                <input
                  type="search"
                  value={userSearchQuery}
                  onChange={(e) => setUserSearchQuery(e.target.value)}
                  placeholder="Buscar por nombre, login o correo..."
                  className="w-52 bg-transparent text-xs text-[#1D1D1F] placeholder-[#86868B] focus:outline-none"
                />
              </div>

              <button
                type="button"
                onClick={openNewUserModal}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D1D1F] px-3.5 py-2 text-xs font-medium text-[#FFFFFF] transition-colors hover:bg-[#333336]"
              >
                <Plus className="h-3.5 w-3.5" />
                Nuevo Usuario
              </button>
            </div>
          </div>

          {/* Tabla de Usuarios del Tenant Actual */}
          <div className="overflow-hidden rounded-xl border border-[#E5E5EA] bg-[#FFFFFF]">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs tabular-nums">
                <thead>
                  <tr className="border-b border-[#E5E5EA] bg-[#F5F5F7]/70 text-[#6E6E73]">
                    <th className="px-6 py-3.5 font-medium">
                      Nombre / Especialidad
                    </th>
                    <th className="px-4 py-3.5 font-medium">
                      Usuario (Login) / Correo
                    </th>
                    <th className="px-4 py-3.5 font-medium">Rol</th>
                    <th className="px-4 py-3.5 font-medium">
                      Teléfono / WhatsApp
                    </th>
                    <th className="px-4 py-3.5 font-medium">Estado</th>
                    <th className="px-6 py-3.5 text-right font-medium">
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E5EA]">
                  {filteredUsers.map((user) => {
                    const isSelf = user.id === currentUser?.id;

                    return (
                      <tr
                        key={user.id}
                        className={`transition-colors hover:bg-[#F5F5F7]/50 ${
                          !user.active ? "opacity-60" : ""
                        }`}
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-[#1D1D1F]">
                              {user.name}
                            </span>
                            {isSelf && (
                              <span className="rounded border border-[#E5E5EA] bg-[#F5F5F7] px-1.5 py-0.5 text-[10px] font-semibold text-[#1D1D1F]">
                                Tú (En sesión)
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 text-[11px] text-[#6E6E73]">
                            {user.specialty}
                          </div>
                        </td>

                        <td className="whitespace-nowrap px-4 py-4">
                          <div className="font-semibold text-[#1D1D1F]">
                            @{user.username}
                          </div>
                          <div className="text-[11px] text-[#6E6E73]">
                            {user.email}
                          </div>
                        </td>

                        <td className="whitespace-nowrap px-4 py-4">
                          <span className="inline-flex rounded-md border border-[#E5E5EA] bg-[#F5F5F7] px-2.5 py-1 font-medium text-[#1D1D1F]">
                            {ROLE_META[user.role].label}
                          </span>
                        </td>

                        <td className="whitespace-nowrap px-4 py-4 font-medium text-[#1D1D1F]">
                          {user.phone}
                        </td>

                        <td className="whitespace-nowrap px-4 py-4">
                          <button
                            type="button"
                            onClick={() => handleToggleActive(user.id)}
                            disabled={isSelf}
                            title={
                              isSelf
                                ? "Un Administrador no puede desactivarse a sí mismo"
                                : "Cambiar estado Activo / Inactivo"
                            }
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors disabled:cursor-not-allowed ${
                              user.active
                                ? "border-[#BBF7D0] bg-[#F0FDF4] text-[#16A34A]"
                                : "border-[#E5E5EA] bg-[#F5F5F7] text-[#86868B]"
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                user.active ? "bg-[#16A34A]" : "bg-[#86868B]"
                              }`}
                            />
                            {user.active ? "Activo" : "Inactivo"}
                          </button>
                        </td>

                        <td className="whitespace-nowrap px-6 py-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditUserModal(user)}
                              className="inline-flex items-center gap-1 rounded-md border border-[#E5E5EA] bg-[#FFFFFF] px-2.5 py-1 text-xs font-medium text-[#1D1D1F] hover:bg-[#F5F5F7]"
                            >
                              <Pencil className="h-3 w-3 text-[#6E6E73]" />
                              Editar
                            </button>

                            <button
                              type="button"
                              disabled={isSelf}
                              onClick={() => handleToggleActive(user.id)}
                              title={
                                isSelf
                                  ? "No puedes desactivar tu propio usuario en sesión"
                                  : undefined
                              }
                              className="inline-flex items-center gap-1 rounded-md border border-[#E5E5EA] bg-[#FFFFFF] px-2.5 py-1 text-xs font-medium text-[#6E6E73] hover:bg-[#F5F5F7] hover:text-[#1D1D1F] disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              <Power className="h-3 w-3" />
                              {user.active ? "Desactivar" : "Activar"}
                            </button>

                            <button
                              type="button"
                              disabled={isSelf}
                              onClick={() => handleDeleteUser(user.id)}
                              title={
                                isSelf
                                  ? "No puedes eliminar tu propio usuario en sesión"
                                  : undefined
                              }
                              className="inline-flex items-center gap-1 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-1 text-xs font-medium text-[#DC2626] hover:bg-[#FECACA]/40 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              <Trash2 className="h-3 w-3" />
                              Eliminar
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Modal Estilo Apple para Crear / Editar Usuario Multi-Tenant */}
          {isUserModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1D1D1F]/30 p-4 backdrop-blur-xs">
              <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#E5E5EA] bg-[#FFFFFF]">
                <div className="flex items-center justify-between border-b border-[#E5E5EA] bg-[#F5F5F7] px-6 py-4">
                  <div>
                    <h2 className="text-base font-semibold tracking-tight text-[#1D1D1F]">
                      {editingUserId ? "Editar Usuario" : "Nuevo Usuario"}
                    </h2>
                    <p className="text-xs text-[#6E6E73]">
                      Empresa asignada automáticamente:{" "}
                      <strong className="text-[#1D1D1F]">
                        {currentTenant.nombreComercial}
                      </strong>{" "}
                      ({currentTenant.id})
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsUserModalOpen(false)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] text-[#6E6E73] hover:text-[#1D1D1F]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <form
                  onSubmit={handleUserFormSubmit}
                  className="space-y-4 p-6 text-xs"
                >
                  {userFormError && (
                    <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 font-medium text-[#DC2626]">
                      {userFormError}
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block font-medium text-[#1D1D1F]">
                        Nombre completo *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Ej. Maestro Carlos Ruiz"
                        value={formName}
                        onChange={(e) => setFormName(e.target.value)}
                        className="w-full rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1D1D1F]"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block font-medium text-[#1D1D1F]">
                        Usuario (login único) *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="ej. carlos.taller"
                        value={formUsername}
                        onChange={(e) => setFormUsername(e.target.value)}
                        className="w-full rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1D1D1F]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block font-medium text-[#1D1D1F]">
                        Correo electrónico (único) *
                      </label>
                      <input
                        type="email"
                        required
                        placeholder="usuario@drproject.co"
                        value={formEmail}
                        onChange={(e) => setFormEmail(e.target.value)}
                        className="w-full rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1D1D1F]"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block font-medium text-[#1D1D1F]">
                        {editingUserId
                          ? "Nueva Contraseña (opcional)"
                          : "Contraseña *"}
                      </label>
                      <input
                        type="password"
                        required={!editingUserId}
                        placeholder={
                          editingUserId
                            ? "Dejar vacío para conservar actual"
                            : "Mínimo 6 caracteres"
                        }
                        value={formPassword}
                        onChange={(e) => setFormPassword(e.target.value)}
                        className="w-full rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1D1D1F]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block font-medium text-[#1D1D1F]">
                        Rol *
                      </label>
                      <select
                        disabled={editingUserId === currentUser?.id}
                        value={formRole}
                        onChange={(e) =>
                          setFormRole(e.target.value as PlatformUserRole)
                        }
                        className="w-full rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-3 py-2 text-xs font-medium text-[#1D1D1F] disabled:bg-[#F5F5F7] disabled:text-[#6E6E73]"
                      >
                        {(editingUserId === currentUser?.id ||
                          currentUser?.role === "SUPER_ADMIN") && (
                          <option value="ADMINISTRADOR">Administrador</option>
                        )}
                        <option value="ASISTENTE">Asistente</option>
                        <option value="CARPINTERO">Carpintero</option>
                        <option value="INSTALADOR">Instalador</option>
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block font-medium text-[#1D1D1F]">
                        Teléfono / WhatsApp *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="315 800 1122"
                        value={formPhone}
                        onChange={(e) => setFormPhone(e.target.value)}
                        className="w-full rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1D1D1F] tabular-nums"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block font-medium text-[#1D1D1F]">
                        Estado
                      </label>
                      <select
                        disabled={editingUserId === currentUser?.id}
                        value={formActive ? "ACTIVO" : "INACTIVO"}
                        onChange={(e) =>
                          setFormActive(e.target.value === "ACTIVO")
                        }
                        className="w-full rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-3 py-2 text-xs font-medium text-[#1D1D1F] disabled:opacity-50"
                      >
                        <option value="ACTIVO">Activo</option>
                        <option value="INACTIVO">Inactivo</option>
                      </select>
                    </div>
                  </div>

                  <div className="rounded-lg border border-[#E5E5EA] bg-[#F5F5F7] px-3 py-2 text-[11px] text-[#6E6E73]">
                    <strong className="text-[#1D1D1F]">
                      Permisos de {ROLE_META[formRole].label}:
                    </strong>{" "}
                    {ROLE_META[formRole].permissionsSummary}
                  </div>

                  <div>
                    <label className="mb-1 block font-medium text-[#1D1D1F]">
                      Especialidad o Notas (opcional)
                    </label>
                    <input
                      type="text"
                      placeholder="Ej. Cocinas y clósets, Instalación en obra..."
                      value={formSpecialty}
                      onChange={(e) => setFormSpecialty(e.target.value)}
                      className="w-full rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1D1D1F]"
                    />
                  </div>

                  <div className="flex justify-end gap-2 border-t border-[#E5E5EA] pt-4">
                    <button
                      type="button"
                      onClick={() => setIsUserModalOpen(false)}
                      className="rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-4 py-2 font-medium text-[#6E6E73] hover:bg-[#F5F5F7]"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="rounded-lg bg-[#1D1D1F] px-5 py-2 font-medium text-[#FFFFFF] hover:bg-[#333336]"
                    >
                      {editingUserId ? "Guardar Cambios" : "Crear Usuario"}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </section>
      )}

      {/* =====================================================================
          PESTAÑA 3: IMPUESTOS (IVA / AIU)
         ===================================================================== */}
      {activeTab === "IMPUESTOS" && (
        <section className="overflow-hidden rounded-xl border border-[#E5E5EA] bg-[#FFFFFF] text-xs tabular-nums">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E5EA] px-6 py-4">
            <div>
              <h2 className="text-base font-semibold text-[#1D1D1F]">
                Parámetros Tributarios Editables (IVA General vs. Esquema AIU)
              </h2>
              <p className="text-xs text-[#6E6E73]">
                Define las tarifas para la liquidación de contratos y cálculo de
                P&G de {currentTenant.nombreComercial}.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex rounded-lg border border-[#E5E5EA] bg-[#F5F5F7] p-1">
                {(["IVA_GENERAL", "AIU"] as TaxRegime[]).map((reg) => (
                  <button
                    key={reg}
                    type="button"
                    onClick={() => {
                      setLocalTax((prev) => ({ ...prev, defaultRegime: reg }));
                      setSaveSuccess(false);
                    }}
                    className={`rounded-md px-3 py-1 font-medium ${
                      localTax.defaultRegime === reg
                        ? "bg-[#1D1D1F] text-[#FFFFFF]"
                        : "text-[#6E6E73]"
                    }`}
                  >
                    {reg === "IVA_GENERAL"
                      ? `IVA General (${localTax.ivaGeneralPct}%)`
                      : `Esquema AIU (${localTax.aiu.administracionPct}/${localTax.aiu.imprevistosPct}/${localTax.aiu.utilidadPct})`}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleSaveParameters}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D1D1F] px-4 py-2 text-xs font-medium text-[#FFFFFF] hover:bg-[#333336]"
              >
                <Save className="h-3.5 w-3.5" />
                Guardar Parámetros
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 divide-y divide-[#E5E5EA] lg:grid-cols-2 lg:divide-x lg:divide-y-0">
            <div className="space-y-4 p-6">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#1D1D1F]">
                  Tarifas de Impuestos
                </span>
                <SlidersHorizontal className="h-4 w-4 text-[#86868B]" />
              </div>

              <div className="flex items-center justify-between rounded-lg border border-[#E5E5EA] bg-[#F5F5F7]/60 p-3.5">
                <label className="font-medium text-[#1D1D1F]">
                  IVA General (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={localTax.ivaGeneralPct}
                  onChange={(e) =>
                    setLocalTax((prev) => ({
                      ...prev,
                      ivaGeneralPct: Number(e.target.value) || 0,
                    }))
                  }
                  className="w-24 rounded border border-[#E5E5EA] bg-[#FFFFFF] px-2.5 py-1 text-right font-semibold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 rounded-lg border border-[#E5E5EA] bg-[#F5F5F7]/60 p-3.5">
                <div>
                  <label className="block text-[11px] text-[#6E6E73]">
                    A% (Administración)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={localTax.aiu.administracionPct}
                    onChange={(e) =>
                      setLocalTax((prev) => ({
                        ...prev,
                        aiu: {
                          ...prev.aiu,
                          administracionPct: Number(e.target.value) || 0,
                        },
                      }))
                    }
                    className="mt-1 w-full rounded border border-[#E5E5EA] bg-[#FFFFFF] px-2.5 py-1 text-right font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#6E6E73]">
                    I% (Imprevistos)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={localTax.aiu.imprevistosPct}
                    onChange={(e) =>
                      setLocalTax((prev) => ({
                        ...prev,
                        aiu: {
                          ...prev.aiu,
                          imprevistosPct: Number(e.target.value) || 0,
                        },
                      }))
                    }
                    className="mt-1 w-full rounded border border-[#E5E5EA] bg-[#FFFFFF] px-2.5 py-1 text-right font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#6E6E73]">
                    U% (Utilidad)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={localTax.aiu.utilidadPct}
                    onChange={(e) =>
                      setLocalTax((prev) => ({
                        ...prev,
                        aiu: {
                          ...prev.aiu,
                          utilidadPct: Number(e.target.value) || 0,
                        },
                      }))
                    }
                    className="mt-1 w-full rounded border border-[#E5E5EA] bg-[#FFFFFF] px-2.5 py-1 text-right font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#6E6E73]">
                    IVA sobre Utilidad %
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={localTax.aiu.ivaSobreUtilidadPct}
                    onChange={(e) =>
                      setLocalTax((prev) => ({
                        ...prev,
                        aiu: {
                          ...prev.aiu,
                          ivaSobreUtilidadPct: Number(e.target.value) || 0,
                        },
                      }))
                    }
                    className="mt-1 w-full rounded border border-[#E5E5EA] bg-[#FFFFFF] px-2.5 py-1 text-right font-semibold"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-4 p-6">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#1D1D1F]">
                  Simulador de Liquidación ($18.000.000)
                </span>
                <input
                  type="number"
                  step={500000}
                  value={valorBaseDemo}
                  onChange={(e) =>
                    setValorBaseDemo(Number(e.target.value) || 0)
                  }
                  className="w-36 rounded border border-[#E5E5EA] bg-[#FFFFFF] px-2.5 py-1 text-right font-semibold"
                />
              </div>

              <table className="w-full border-collapse rounded-lg border border-[#E5E5EA] text-left">
                <thead>
                  <tr className="border-b border-[#E5E5EA] bg-[#F5F5F7] text-[#6E6E73]">
                    <th className="px-4 py-2 font-medium">Concepto</th>
                    <th className="px-4 py-2 text-right font-medium">
                      IVA General
                    </th>
                    <th className="px-4 py-2 text-right font-medium">
                      Esquema AIU
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E5EA]">
                  <tr>
                    <td className="px-4 py-2 font-medium">Valor Base Neto</td>
                    <td className="px-4 py-2 text-right">
                      {formatCOP(contractIva.valorBase)}
                    </td>
                    <td className="px-4 py-2 text-right">
                      {formatCOP(contractAiu.valorBase)}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2 text-[#6E6E73]">
                      Impuesto Liquidado
                    </td>
                    <td className="px-4 py-2 text-right">
                      {formatCOP(contractIva.impuestoTotal)} (
                      {formatPercentage(contractIva.tasaImpuestoEfectivaPct)})
                    </td>
                    <td className="px-4 py-2 text-right">
                      {formatCOP(contractAiu.impuestoTotal)} (
                      {formatPercentage(contractAiu.tasaImpuestoEfectivaPct, 2)}
                      )
                    </td>
                  </tr>
                  <tr className="bg-[#F5F5F7] font-semibold">
                    <td className="px-4 py-2.5">Valor Total Contrato</td>
                    <td className="px-4 py-2.5 text-right">
                      {formatCOP(contractIva.valorTotalContrato)}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      {formatCOP(contractAiu.valorTotalContrato)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
