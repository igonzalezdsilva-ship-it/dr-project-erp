"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  Check,
  Copy,
  Eye,
  KeyRound,
  LogOut,
  Pencil,
  Plus,
  Power,
  Search,
  ShieldCheck,
  UserCog,
  X,
} from "lucide-react";
import {
  PlatformUser,
  TenantDeliveryCredentials,
  useAppStore,
} from "@/context/AppStoreContext";
import { Tenant, TenantPlan } from "@/types/tenant";

type SuperAdminSection = "tenants" | "admins";

function slugifyName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
}

export default function SuperAdminPage() {
  const router = useRouter();
  const {
    supabaseSyncStatus,
    currentUser,
    tenants,
    allUsersGlobal,
    allOrdersGlobal,
    logout,
    enterSupportMode,
    createTenantWithAdmin,
    updateTenant,
    toggleTenantActive,
    createTenantAdmin,
    updatePlatformUserAsSuperAdmin,
  } = useAppStore();

  const [activeSection, setActiveSection] =
    useState<SuperAdminSection>("tenants");
  const [searchQuery, setSearchQuery] = useState("");
  const [adminTenantFilter, setAdminTenantFilter] = useState<string>("ALL");

  // Modal: Nueva Empresa + Tarjeta de Confirmación de Entrega
  const [isNewTenantOpen, setIsNewTenantOpen] = useState(false);
  const [slugTouched, setSlugTouched] = useState(false);
  const [newTenantForm, setNewTenantForm] = useState({
    nombreComercial: "",
    nit: "",
    slug: "",
    plan: "MVP Pro" as TenantPlan,
    adminName: "",
    adminUsername: "",
    adminEmail: "",
    adminPhone: "",
    adminPassword: "",
  });
  const [newTenantError, setNewTenantError] = useState<string | null>(null);
  const [deliveryCredentials, setDeliveryCredentials] =
    useState<TenantDeliveryCredentials | null>(null);
  const [copiedCredentials, setCopiedCredentials] = useState(false);

  // Modal: Editar Empresa
  const [editingTenant, setEditingTenant] = useState<Tenant | null>(null);
  const [editTenantForm, setEditTenantForm] = useState({
    nombreComercial: "",
    nit: "",
    slug: "",
    plan: "MVP Pro" as TenantPlan,
    activo: true,
  });
  const [editTenantError, setEditTenantError] = useState<string | null>(null);

  // Modal: Crear / Editar Administrador de Empresa
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
  const [editingAdminUser, setEditingAdminUser] =
    useState<PlatformUser | null>(null);
  const [adminForm, setAdminForm] = useState({
    tenantId: tenants[0]?.id ?? "",
    name: "",
    username: "",
    email: "",
    phone: "",
    password: "",
    active: true,
  });
  const [adminFormError, setAdminFormError] = useState<string | null>(null);

  // Modal: Perfil SuperAdmin (cambio de contraseña)
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [profileForm, setProfileForm] = useState({
    name: currentUser?.name ?? "David González",
    email: currentUser?.email ?? "i.gonzalez.dsilva@gmail.com",
    password: "",
  });
  const [profileFeedback, setProfileFeedback] = useState<{
    type: "ok" | "error";
    text: string;
  } | null>(null);

  // KPIs ejecutivos globales
  const platformMetrics = useMemo(() => {
    const totalTenants = tenants.length;
    const activeTenants = tenants.filter((t) => t.activo).length;
    const suspendedTenants = totalTenants - activeTenants;
    const totalUsers = allUsersGlobal.filter(
      (u) => u.role !== "SUPER_ADMIN"
    ).length;
    const totalOrders = allOrdersGlobal.length;
    return {
      totalTenants,
      activeTenants,
      suspendedTenants,
      totalUsers,
      totalOrders,
    };
  }, [tenants, allUsersGlobal, allOrdersGlobal]);

  // Datos enriquecidos de cada tenant
  const enrichedTenants = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tenants
      .map((tenant) => {
        const tenantUsers = allUsersGlobal.filter(
          (u) => u.tenantId === tenant.id
        );
        const primaryAdmin =
          tenantUsers.find((u) => u.role === "ADMINISTRADOR") ?? null;
        const ordersCount = allOrdersGlobal.filter(
          (o) => (o.tenantId ?? "tenant-daniel") === tenant.id
        ).length;
        return {
          tenant,
          primaryAdmin,
          usersCount: tenantUsers.length,
          ordersCount,
        };
      })
      .filter((item) => {
        if (!q) return true;
        return (
          item.tenant.nombreComercial.toLowerCase().includes(q) ||
          item.tenant.slug.toLowerCase().includes(q) ||
          item.tenant.nit.toLowerCase().includes(q) ||
          (item.primaryAdmin?.name.toLowerCase().includes(q) ?? false) ||
          (item.primaryAdmin?.email.toLowerCase().includes(q) ?? false)
        );
      });
  }, [tenants, allUsersGlobal, allOrdersGlobal, searchQuery]);

  // Lista de todos los Administradores de empresa
  const tenantAdmins = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allUsersGlobal
      .filter((u) => u.role === "ADMINISTRADOR")
      .filter((u) =>
        adminTenantFilter === "ALL" ? true : u.tenantId === adminTenantFilter
      )
      .filter((u) => {
        if (!q) return true;
        const tenantName =
          tenants.find((t) => t.id === u.tenantId)?.nombreComercial ?? "";
        return (
          u.name.toLowerCase().includes(q) ||
          u.username.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          tenantName.toLowerCase().includes(q)
        );
      });
  }, [allUsersGlobal, adminTenantFilter, searchQuery, tenants]);

  function openNewTenantModal() {
    setSlugTouched(false);
    setNewTenantError(null);
    setDeliveryCredentials(null);
    setCopiedCredentials(false);
    setNewTenantForm({
      nombreComercial: "",
      nit: "",
      slug: "",
      plan: "MVP Pro",
      adminName: "",
      adminUsername: "",
      adminEmail: "",
      adminPhone: "",
      adminPassword: `DrProj${new Date().getFullYear()}*`,
    });
    setIsNewTenantOpen(true);
  }

  function handleCreateTenantSubmit(e: React.FormEvent) {
    e.preventDefault();
    setNewTenantError(null);
    const result = createTenantWithAdmin(newTenantForm);
    if (!result.ok) {
      setNewTenantError(result.error ?? "No se pudo crear la empresa.");
      return;
    }
    if (result.credentials) {
      setDeliveryCredentials(result.credentials);
    }
  }

  async function handleCopyDeliveryCredentials() {
    if (!deliveryCredentials) return;
    const text = [
      `DR PROJECT — CREDENCIALES DE ENTREGA`,
      `Empresa: ${deliveryCredentials.tenantName}`,
      `NIT: ${deliveryCredentials.tenantNit}`,
      `Identificador (Slug): ${deliveryCredentials.tenantSlug}`,
      `Plan: ${deliveryCredentials.tenantPlan}`,
      `URL de acceso: ${deliveryCredentials.accessUrl}`,
      `Administrador Principal: ${deliveryCredentials.adminName}`,
      `Usuario (login): ${deliveryCredentials.adminUsername}`,
      `Correo: ${deliveryCredentials.adminEmail}`,
      `Contraseña inicial: ${deliveryCredentials.adminPassword}`,
    ].join("\n");

    try {
      await navigator.clipboard.writeText(text);
      setCopiedCredentials(true);
      setTimeout(() => setCopiedCredentials(false), 2600);
    } catch {
      setCopiedCredentials(false);
    }
  }

  function openEditTenantModal(tenant: Tenant) {
    setEditingTenant(tenant);
    setEditTenantError(null);
    setEditTenantForm({
      nombreComercial: tenant.nombreComercial,
      nit: tenant.nit,
      slug: tenant.slug,
      plan: tenant.plan,
      activo: tenant.activo,
    });
  }

  function handleEditTenantSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingTenant) return;
    setEditTenantError(null);
    const result = updateTenant(editingTenant.id, editTenantForm);
    if (!result.ok) {
      setEditTenantError(result.error ?? "No se pudo actualizar la empresa.");
      return;
    }
    setEditingTenant(null);
  }

  function handleEnterSupportMode(tenantId: string) {
    enterSupportMode(tenantId);
    router.push("/");
  }

  function openCreateAdminModal() {
    setEditingAdminUser(null);
    setAdminFormError(null);
    setAdminForm({
      tenantId: tenants[0]?.id ?? "",
      name: "",
      username: "",
      email: "",
      phone: "",
      password: `Admin${new Date().getFullYear()}*`,
      active: true,
    });
    setIsAdminModalOpen(true);
  }

  function openEditAdminModal(user: PlatformUser) {
    setEditingAdminUser(user);
    setAdminFormError(null);
    setAdminForm({
      tenantId: user.tenantId,
      name: user.name,
      username: user.username,
      email: user.email,
      phone: user.phone,
      password: "",
      active: user.active,
    });
    setIsAdminModalOpen(true);
  }

  function handleAdminFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAdminFormError(null);
    if (editingAdminUser) {
      const result = updatePlatformUserAsSuperAdmin(editingAdminUser.id, {
        tenantId: adminForm.tenantId,
        name: adminForm.name,
        username: adminForm.username,
        email: adminForm.email,
        phone: adminForm.phone,
        password: adminForm.password || undefined,
        active: adminForm.active,
      });
      if (!result.ok) {
        setAdminFormError(
          result.error ?? "No se pudo actualizar el Administrador."
        );
        return;
      }
      setIsAdminModalOpen(false);
    } else {
      const result = createTenantAdmin(adminForm.tenantId, {
        name: adminForm.name,
        username: adminForm.username,
        email: adminForm.email,
        phone: adminForm.phone,
        password: adminForm.password,
        active: adminForm.active,
      });
      if (!result.ok) {
        setAdminFormError(result.error ?? "No se pudo crear el Administrador.");
        return;
      }
      setIsAdminModalOpen(false);
    }
  }

  function openProfileModal() {
    setProfileFeedback(null);
    setProfileForm({
      name: currentUser?.name ?? "David González",
      email: currentUser?.email ?? "i.gonzalez.dsilva@gmail.com",
      password: "",
    });
    setIsProfileModalOpen(true);
  }

  function handleProfileSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!currentUser) return;
    setProfileFeedback(null);
    const result = updatePlatformUserAsSuperAdmin(currentUser.id, {
      name: profileForm.name,
      email: profileForm.email,
      password: profileForm.password || undefined,
    });
    if (!result.ok) {
      setProfileFeedback({
        type: "error",
        text: result.error ?? "No se pudo actualizar tu perfil.",
      });
      return;
    }
    setProfileFeedback({
      type: "ok",
      text: "Perfil y contraseña actualizados correctamente.",
    });
    setProfileForm((prev) => ({ ...prev, password: "" }));
  }

  return (
    <div className="flex min-h-screen bg-[#F5F5F7] text-[#1D1D1F]">
      {/* Sidebar dedicado SuperAdmin (exactamente 2 secciones) */}
      <aside className="sticky top-0 flex h-screen w-64 shrink-0 flex-col border-r border-[#E5E5EA] bg-[#F5F5F7]">
        <div className="flex h-16 items-center gap-2.5 border-b border-[#E5E5EA] px-5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1D1D1F] text-white">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold tracking-tight text-[#1D1D1F]">
              Dr Project SaaS
            </p>
            <p className="truncate text-[11px] text-[#6E6E73]">
              Consola SuperAdmin
            </p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          <p className="px-2.5 pb-1.5 pt-1 text-[11px] font-medium uppercase tracking-wider text-[#86868B]">
            Administración Global
          </p>
          <button
            type="button"
            onClick={() => {
              setActiveSection("tenants");
              setSearchQuery("");
            }}
            className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-[13px] transition ${
              activeSection === "tenants"
                ? "border border-[#E5E5EA] bg-white font-medium text-[#1D1D1F] shadow-2xs"
                : "border border-transparent text-[#6E6E73] hover:bg-white/60 hover:text-[#1D1D1F]"
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Building2 className="h-4 w-4" />
              Empresas (Tenants)
            </span>
            <span className="rounded-md bg-[#F5F5F7] px-1.5 py-0.5 text-[11px] text-[#6E6E73] tabular-nums">
              {platformMetrics.totalTenants}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveSection("admins");
              setSearchQuery("");
            }}
            className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-[13px] transition ${
              activeSection === "admins"
                ? "border border-[#E5E5EA] bg-white font-medium text-[#1D1D1F] shadow-2xs"
                : "border border-transparent text-[#6E6E73] hover:bg-white/60 hover:text-[#1D1D1F]"
            }`}
          >
            <span className="flex items-center gap-2.5">
              <UserCog className="h-4 w-4" />
              Administradores
            </span>
            <span className="rounded-md bg-[#F5F5F7] px-1.5 py-0.5 text-[11px] text-[#6E6E73] tabular-nums">
              {
                allUsersGlobal.filter((u) => u.role === "ADMINISTRADOR")
                  .length
              }
            </span>
          </button>
        </nav>

        {/* Perfil SuperAdmin y Cerrar Sesión */}
        <div className="border-t border-[#E5E5EA] p-3">
          <div className="rounded-xl border border-[#E5E5EA] bg-white p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-[#1D1D1F]">
                  {currentUser?.name ?? "David González"}
                </p>
                <p className="truncate text-[11px] text-[#6E6E73]">
                  {currentUser?.email ?? "i.gonzalez.dsilva@gmail.com"}
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-[#1D1D1F] px-2 py-0.5 text-[10px] font-medium text-white">
                SuperAdmin
              </span>
            </div>
            <div className="mt-2.5 flex items-center gap-1.5">
              <button
                type="button"
                onClick={openProfileModal}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#E5E5EA] bg-[#F5F5F7] px-2 py-1.5 text-[11px] font-medium text-[#1D1D1F] transition hover:bg-[#EBEBF0]"
              >
                <KeyRound className="h-3 w-3" />
                Clave
              </button>
              <button
                type="button"
                onClick={() => {
                  logout();
                  router.replace("/login");
                }}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#E5E5EA] bg-white px-2 py-1.5 text-[11px] font-medium text-[#DC2626] transition hover:bg-[#FEF2F2]"
              >
                <LogOut className="h-3 w-3" />
                Salir
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Contenido Principal */}
      <main className="min-w-0 flex-1 px-5 py-6 lg:px-7">
        <div className="mx-auto max-w-7xl space-y-6">
          {/* Header de página */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-semibold tracking-tight text-[#1D1D1F]">
                  {activeSection === "tenants"
                    ? "Empresas (Tenants)"
                    : "Administradores de Empresa"}
                </h1>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                    supabaseSyncStatus === "synced"
                      ? "border-[#BBF7D0] bg-[#F0FDF4] text-[#16A34A]"
                      : supabaseSyncStatus === "needs_sql"
                        ? "border-[#FDE68A] bg-[#FFFBEB] text-[#D97706]"
                        : "border-[#E5E5EA] bg-white text-[#6E6E73]"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      supabaseSyncStatus === "synced"
                        ? "bg-[#16A34A]"
                        : supabaseSyncStatus === "needs_sql"
                          ? "bg-[#D97706]"
                          : "bg-[#86868B]"
                    }`}
                  />
                  {supabaseSyncStatus === "synced"
                    ? "Supabase · Respaldo Activo"
                    : supabaseSyncStatus === "saving"
                      ? "Sincronizando Supabase..."
                      : supabaseSyncStatus === "needs_sql"
                        ? "Falta ejecutar SQL de respaldo"
                        : "Modo: Local"}
                </span>
              </div>
              <p className="mt-1 text-sm text-[#6E6E73]">
                {activeSection === "tenants"
                  ? "Aprovisionamiento comercial multi-tenant, estado de suscripción y acceso en Modo Soporte."
                  : "Control de credenciales, restablecimiento de contraseñas y asignación de administradores por empresa."}
              </p>
            </div>

            {activeSection === "tenants" ? (
              <button
                type="button"
                onClick={openNewTenantModal}
                className="inline-flex items-center gap-2 rounded-xl bg-[#1D1D1F] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#333336]"
              >
                <Plus className="h-4 w-4" />
                Nueva Empresa
              </button>
            ) : (
              <button
                type="button"
                onClick={openCreateAdminModal}
                className="inline-flex items-center gap-2 rounded-xl bg-[#1D1D1F] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#333336]"
              >
                <Plus className="h-4 w-4" />
                Nuevo Administrador
              </button>
            )}
          </div>

          {/* Resumen Ejecutivo Global (KPIs) */}
          <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-[#E5E5EA] bg-white p-4">
              <p className="text-xs font-medium text-[#6E6E73]">
                Total Empresas Registradas
              </p>
              <p className="mt-2 text-2xl font-semibold text-[#1D1D1F] tabular-nums">
                {platformMetrics.totalTenants}
              </p>
              <p className="mt-1 text-[11px] text-[#86868B]">
                Instancias aisladas por tenantId
              </p>
            </div>

            <div className="rounded-2xl border border-[#E5E5EA] bg-white p-4">
              <p className="text-xs font-medium text-[#6E6E73]">
                Empresas Activas vs. Suspendidas
              </p>
              <div className="mt-2 flex items-baseline gap-2 tabular-nums">
                <span className="text-2xl font-semibold text-[#16A34A]">
                  {platformMetrics.activeTenants}
                </span>
                <span className="text-sm text-[#86868B]">/</span>
                <span
                  className={`text-2xl font-semibold ${
                    platformMetrics.suspendedTenants > 0
                      ? "text-[#DC2626]"
                      : "text-[#86868B]"
                  }`}
                >
                  {platformMetrics.suspendedTenants}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-[#86868B]">
                Activas operando · Suspendidas bloqueadas
              </p>
            </div>

            <div className="rounded-2xl border border-[#E5E5EA] bg-white p-4">
              <p className="text-xs font-medium text-[#6E6E73]">
                Total Usuarios en Plataforma
              </p>
              <p className="mt-2 text-2xl font-semibold text-[#1D1D1F] tabular-nums">
                {platformMetrics.totalUsers}
              </p>
              <p className="mt-1 text-[11px] text-[#86868B]">
                Administradores, PMO, carpinteros e instaladores
              </p>
            </div>

            <div className="rounded-2xl border border-[#E5E5EA] bg-white p-4">
              <p className="text-xs font-medium text-[#6E6E73]">
                Total Órdenes de Trabajo (OT)
              </p>
              <p className="mt-2 text-2xl font-semibold text-[#1D1D1F] tabular-nums">
                {platformMetrics.totalOrders}
              </p>
              <p className="mt-1 text-[11px] text-[#86868B]">
                Gestionadas globalmente en SaaS
              </p>
            </div>
          </section>

          {/* Barra de búsqueda / filtros */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#86868B]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  activeSection === "tenants"
                    ? "Buscar por empresa, slug, NIT o administrador..."
                    : "Buscar administrador por nombre, usuario o correo..."
                }
                className="w-full rounded-xl border border-[#E5E5EA] bg-white py-2 pl-9 pr-3 text-sm text-[#1D1D1F] placeholder:text-[#86868B] focus:border-[#1D1D1F] focus:outline-none"
              />
            </div>

            {activeSection === "admins" && (
              <select
                value={adminTenantFilter}
                onChange={(e) => setAdminTenantFilter(e.target.value)}
                className="rounded-xl border border-[#E5E5EA] bg-white px-3 py-2 text-sm text-[#1D1D1F] focus:border-[#1D1D1F] focus:outline-none"
              >
                <option value="ALL">Todas las empresas</option>
                {tenants.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nombreComercial}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* SECCIÓN 1: TABLA DE EMPRESAS (TENANTS) */}
          {activeSection === "tenants" && (
            <section className="overflow-hidden rounded-2xl border border-[#E5E5EA] bg-white">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E5E5EA] bg-[#F5F5F7]/70 text-[10px] font-medium uppercase tracking-wider text-[#6E6E73]">
                      <th className="px-3.5 py-3">Empresa / Slug / NIT</th>
                      <th className="px-2.5 py-3">Plan</th>
                      <th className="px-2.5 py-3">Admin Principal</th>
                      <th className="px-2.5 py-3 text-right">Usr</th>
                      <th className="px-2.5 py-3 text-right">OTs</th>
                      <th className="px-2.5 py-3">Estado</th>
                      <th className="px-3.5 py-3 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E5EA]">
                    {enrichedTenants.map(
                      ({ tenant, primaryAdmin, usersCount, ordersCount }) => (
                        <tr
                          key={tenant.id}
                          className="transition hover:bg-[#F5F5F7]/40"
                        >
                          <td className="px-3.5 py-3">
                            <p className="text-[13px] font-medium text-[#1D1D1F]">
                              {tenant.nombreComercial}
                            </p>
                            <p className="mt-0.5 text-[11px] text-[#86868B] tabular-nums">
                              {tenant.slug} · NIT {tenant.nit}
                            </p>
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-3">
                            <span className="inline-flex rounded-lg border border-[#E5E5EA] bg-[#F5F5F7] px-2 py-0.5 text-[11px] font-medium text-[#1D1D1F]">
                              {tenant.plan}
                            </span>
                          </td>
                          <td className="px-2.5 py-3">
                            {primaryAdmin ? (
                              <div>
                                <p className="text-xs font-medium text-[#1D1D1F]">
                                  {primaryAdmin.name}
                                </p>
                                <p className="text-[11px] text-[#6E6E73]">
                                  {primaryAdmin.email}
                                </p>
                              </div>
                            ) : (
                              <span className="text-xs text-[#86868B]">
                                Sin asignar
                              </span>
                            )}
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-3 text-right text-xs font-medium text-[#1D1D1F] tabular-nums">
                            {usersCount}
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-3 text-right text-xs font-medium text-[#1D1D1F] tabular-nums">
                            {ordersCount}
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-3">
                            {tenant.activo ? (
                              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#BBF7D0] bg-[#F0FDF4] px-2 py-0.5 text-[11px] font-medium text-[#16A34A]">
                                <span className="h-1.5 w-1.5 rounded-full bg-[#16A34A]" />
                                Activa
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FECACA] bg-[#FEF2F2] px-2 py-0.5 text-[11px] font-medium text-[#DC2626]">
                                <span className="h-1.5 w-1.5 rounded-full bg-[#DC2626]" />
                                Suspendida
                              </span>
                            )}
                          </td>
                          <td className="whitespace-nowrap px-3.5 py-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEditTenantModal(tenant)}
                                className="inline-flex items-center gap-1 rounded-lg border border-[#E5E5EA] bg-white px-2 py-1 text-[11px] font-medium text-[#1D1D1F] transition hover:bg-[#F5F5F7]"
                                title="Editar empresa"
                              >
                                <Pencil className="h-3 w-3" />
                                Editar
                              </button>
                              <button
                                type="button"
                                onClick={() => toggleTenantActive(tenant.id)}
                                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium transition ${
                                  tenant.activo
                                    ? "border-[#FECACA] bg-[#FEF2F2] text-[#DC2626] hover:bg-[#FEE2E2]"
                                    : "border-[#BBF7D0] bg-[#F0FDF4] text-[#16A34A] hover:bg-[#DCFCE7]"
                                }`}
                              >
                                <Power className="h-3 w-3" />
                                {tenant.activo ? "Suspender" : "Activar"}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleEnterSupportMode(tenant.id)
                                }
                                className="inline-flex items-center gap-1 rounded-lg bg-[#1D1D1F] px-2.5 py-1 text-[11px] font-medium text-white transition hover:bg-[#333336]"
                              >
                                <Eye className="h-3 w-3" />
                                Auditar / Soporte
                              </button>
                            </div>
                          </td>
                        </tr>
                      )
                    )}
                    {enrichedTenants.length === 0 && (
                      <tr>
                        <td
                          colSpan={7}
                          className="px-4 py-10 text-center text-sm text-[#86868B]"
                        >
                          No se encontraron empresas con ese criterio de
                          búsqueda.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* SECCIÓN 2: TABLA DE ADMINISTRADORES */}
          {activeSection === "admins" && (
            <section className="overflow-hidden rounded-2xl border border-[#E5E5EA] bg-white">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E5E5EA] bg-[#F5F5F7]/70 text-[11px] font-medium uppercase tracking-wider text-[#6E6E73]">
                      <th className="px-4 py-3">Administrador</th>
                      <th className="px-4 py-3">Usuario / Correo</th>
                      <th className="px-4 py-3">Empresa Asignada</th>
                      <th className="px-4 py-3">Teléfono</th>
                      <th className="px-4 py-3">Estado</th>
                      <th className="px-4 py-3 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E5EA]">
                    {tenantAdmins.map((admin) => {
                      const company = tenants.find(
                        (t) => t.id === admin.tenantId
                      );
                      return (
                        <tr
                          key={admin.id}
                          className="transition hover:bg-[#F5F5F7]/40"
                        >
                          <td className="px-4 py-3.5">
                            <p className="font-medium text-[#1D1D1F]">
                              {admin.name}
                            </p>
                            <p className="text-[11px] text-[#86868B]">
                              Rol: Administrador
                            </p>
                          </td>
                          <td className="px-4 py-3.5">
                            <p className="text-xs font-medium text-[#1D1D1F]">
                              {admin.username}
                            </p>
                            <p className="text-[11px] text-[#6E6E73]">
                              {admin.email}
                            </p>
                          </td>
                          <td className="px-4 py-3.5">
                            <p className="text-xs font-medium text-[#1D1D1F]">
                              {company?.nombreComercial ?? admin.tenantId}
                            </p>
                            {company && (
                              <p className="text-[11px] text-[#86868B] tabular-nums">
                                {company.slug} · {company.plan}
                              </p>
                            )}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3.5 text-xs text-[#6E6E73] tabular-nums">
                            {admin.phone}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3.5">
                            {admin.active ? (
                              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#BBF7D0] bg-[#F0FDF4] px-2.5 py-0.5 text-[11px] font-medium text-[#16A34A]">
                                <span className="h-1.5 w-1.5 rounded-full bg-[#16A34A]" />
                                Activo
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-0.5 text-[11px] font-medium text-[#DC2626]">
                                <span className="h-1.5 w-1.5 rounded-full bg-[#DC2626]" />
                                Inactivo
                              </span>
                            )}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3.5 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEditAdminModal(admin)}
                                className="inline-flex items-center gap-1 rounded-lg border border-[#E5E5EA] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1D1D1F] transition hover:bg-[#F5F5F7]"
                              >
                                <KeyRound className="h-3.5 w-3.5" />
                                Editar / Clave
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  updatePlatformUserAsSuperAdmin(admin.id, {
                                    active: !admin.active,
                                  })
                                }
                                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                                  admin.active
                                    ? "border-[#FECACA] bg-[#FEF2F2] text-[#DC2626] hover:bg-[#FEE2E2]"
                                    : "border-[#BBF7D0] bg-[#F0FDF4] text-[#16A34A] hover:bg-[#DCFCE7]"
                                }`}
                              >
                                <Power className="h-3.5 w-3.5" />
                                {admin.active ? "Desactivar" : "Activar"}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                    {tenantAdmins.length === 0 && (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-4 py-10 text-center text-sm text-[#86868B]"
                        >
                          No hay Administradores que coincidan con el filtro
                          actual.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      </main>

      {/* MODAL: + NUEVA EMPRESA (2 BLOQUES + TARJETA DE ENTREGA) */}
      {isNewTenantOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#E5E5EA] bg-white p-6">
            <div className="flex items-start justify-between gap-4 border-b border-[#E5E5EA] pb-4">
              <div>
                <h2 className="text-lg font-semibold text-[#1D1D1F]">
                  {deliveryCredentials
                    ? "Empresa aprovisionada y lista para entrega"
                    : "Alta Comercial de Nueva Empresa (Tenant)"}
                </h2>
                <p className="mt-0.5 text-xs text-[#6E6E73]">
                  {deliveryCredentials
                    ? "Copia las credenciales de entrega para compartirlas con el Administrador Principal."
                    : "Se inicializará automáticamente con consecutivo OT-001, 45 días hábiles e IVA 19% / AIU."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsNewTenantOpen(false)}
                className="rounded-lg p-1.5 text-[#6E6E73] transition hover:bg-[#F5F5F7] hover:text-[#1D1D1F]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {deliveryCredentials ? (
              <div className="mt-5 space-y-5">
                <div className="rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4] p-4">
                  <p className="text-sm font-semibold text-[#16A34A]">
                    Tenant creado exitosamente
                  </p>
                  <p className="mt-0.5 text-xs text-[#1D1D1F]/80">
                    La instancia de{" "}
                    <strong>{deliveryCredentials.tenantName}</strong> quedó
                    aislada y lista para iniciar sesión en la plataforma.
                  </p>
                </div>

                <div className="rounded-2xl border border-[#E5E5EA] bg-[#F5F5F7] p-4">
                  <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                    <div>
                      <p className="text-[#6E6E73]">Empresa</p>
                      <p className="mt-0.5 font-semibold text-[#1D1D1F]">
                        {deliveryCredentials.tenantName}
                      </p>
                    </div>
                    <div>
                      <p className="text-[#6E6E73]">Slug / Plan</p>
                      <p className="mt-0.5 font-medium text-[#1D1D1F] tabular-nums">
                        {deliveryCredentials.tenantSlug} ·{" "}
                        {deliveryCredentials.tenantPlan}
                      </p>
                    </div>
                    <div className="sm:col-span-2">
                      <p className="text-[#6E6E73]">URL de acceso</p>
                      <p className="mt-0.5 font-mono text-xs text-[#1D1D1F]">
                        {deliveryCredentials.accessUrl}
                      </p>
                    </div>
                    <div>
                      <p className="text-[#6E6E73]">Administrador Principal</p>
                      <p className="mt-0.5 font-semibold text-[#1D1D1F]">
                        {deliveryCredentials.adminName}
                      </p>
                    </div>
                    <div>
                      <p className="text-[#6E6E73]">Usuario (login)</p>
                      <p className="mt-0.5 font-mono font-semibold text-[#1D1D1F]">
                        {deliveryCredentials.adminUsername}
                      </p>
                    </div>
                    <div>
                      <p className="text-[#6E6E73]">Correo electrónico</p>
                      <p className="mt-0.5 font-medium text-[#1D1D1F]">
                        {deliveryCredentials.adminEmail}
                      </p>
                    </div>
                    <div>
                      <p className="text-[#6E6E73]">Contraseña inicial</p>
                      <p className="mt-0.5 font-mono font-semibold text-[#1D1D1F]">
                        {deliveryCredentials.adminPassword}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#E5E5EA] pt-4">
                  <button
                    type="button"
                    onClick={handleCopyDeliveryCredentials}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#1D1D1F] px-4 py-2.5 text-xs font-medium text-white transition hover:bg-[#333336]"
                  >
                    {copiedCredentials ? (
                      <>
                        <Check className="h-4 w-4 text-[#4ADE80]" />
                        Credenciales copiadas
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" />
                        Copiar credenciales de entrega
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsNewTenantOpen(false)}
                    className="rounded-xl border border-[#E5E5EA] bg-white px-4 py-2.5 text-xs font-medium text-[#1D1D1F] transition hover:bg-[#F5F5F7]"
                  >
                    Finalizar
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleCreateTenantSubmit}
                className="mt-5 space-y-5"
              >
                {newTenantError && (
                  <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-xs text-[#DC2626]">
                    {newTenantError}
                  </div>
                )}

                {/* Bloque 1: Datos de la Empresa */}
                <div className="space-y-3 rounded-2xl border border-[#E5E5EA] bg-[#F5F5F7]/60 p-4">
                  <p className="text-xs font-semibold text-[#1D1D1F]">
                    1. Datos de la Empresa (Tenant)
                  </p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-medium text-[#6E6E73]">
                        Nombre Comercial *
                      </label>
                      <input
                        type="text"
                        required
                        value={newTenantForm.nombreComercial}
                        onChange={(e) => {
                          const val = e.target.value;
                          setNewTenantForm((prev) => ({
                            ...prev,
                            nombreComercial: val,
                            slug: slugTouched ? prev.slug : slugifyName(val),
                          }));
                        }}
                        placeholder="Ej. Taller Roble & Arquitectura S.A.S."
                        className="w-full rounded-xl border border-[#E5E5EA] bg-white px-3 py-2 text-sm text-[#1D1D1F] focus:border-[#1D1D1F] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[#6E6E73]">
                        NIT *
                      </label>
                      <input
                        type="text"
                        required
                        value={newTenantForm.nit}
                        onChange={(e) =>
                          setNewTenantForm((prev) => ({
                            ...prev,
                            nit: e.target.value,
                          }))
                        }
                        placeholder="Ej. 901.555.230-1"
                        className="w-full rounded-xl border border-[#E5E5EA] bg-white px-3 py-2 text-sm text-[#1D1D1F] tabular-nums focus:border-[#1D1D1F] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[#6E6E73]">
                        Plan Comercial *
                      </label>
                      <select
                        value={newTenantForm.plan}
                        onChange={(e) =>
                          setNewTenantForm((prev) => ({
                            ...prev,
                            plan: e.target.value as TenantPlan,
                          }))
                        }
                        className="w-full rounded-xl border border-[#E5E5EA] bg-white px-3 py-2 text-sm text-[#1D1D1F] focus:border-[#1D1D1F] focus:outline-none"
                      >
                        <option value="MVP Pro">MVP Pro</option>
                        <option value="Empresarial">Empresarial</option>
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-medium text-[#6E6E73]">
                        Slug identificador (editable) *
                      </label>
                      <input
                        type="text"
                        required
                        value={newTenantForm.slug}
                        onChange={(e) => {
                          setSlugTouched(true);
                          setNewTenantForm((prev) => ({
                            ...prev,
                            slug: e.target.value,
                          }));
                        }}
                        placeholder="ej. taller-roble-arquitectura"
                        className="w-full rounded-xl border border-[#E5E5EA] bg-white px-3 py-2 font-mono text-xs text-[#1D1D1F] focus:border-[#1D1D1F] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Bloque 2: Usuario Administrador Principal */}
                <div className="space-y-3 rounded-2xl border border-[#E5E5EA] bg-[#F5F5F7]/60 p-4">
                  <p className="text-xs font-semibold text-[#1D1D1F]">
                    2. Usuario Administrador Principal
                  </p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-medium text-[#6E6E73]">
                        Nombre completo del Administrador *
                      </label>
                      <input
                        type="text"
                        required
                        value={newTenantForm.adminName}
                        onChange={(e) =>
                          setNewTenantForm((prev) => ({
                            ...prev,
                            adminName: e.target.value,
                          }))
                        }
                        placeholder="Ej. Carolina Mendoza"
                        className="w-full rounded-xl border border-[#E5E5EA] bg-white px-3 py-2 text-sm text-[#1D1D1F] focus:border-[#1D1D1F] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[#6E6E73]">
                        Usuario (login único) *
                      </label>
                      <input
                        type="text"
                        required
                        value={newTenantForm.adminUsername}
                        onChange={(e) =>
                          setNewTenantForm((prev) => ({
                            ...prev,
                            adminUsername: e.target.value,
                          }))
                        }
                        placeholder="Ej. carolina.roble"
                        className="w-full rounded-xl border border-[#E5E5EA] bg-white px-3 py-2 text-sm text-[#1D1D1F] focus:border-[#1D1D1F] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[#6E6E73]">
                        Correo electrónico (único) *
                      </label>
                      <input
                        type="email"
                        required
                        value={newTenantForm.adminEmail}
                        onChange={(e) =>
                          setNewTenantForm((prev) => ({
                            ...prev,
                            adminEmail: e.target.value,
                          }))
                        }
                        placeholder="gerencia@tallerroble.co"
                        className="w-full rounded-xl border border-[#E5E5EA] bg-white px-3 py-2 text-sm text-[#1D1D1F] focus:border-[#1D1D1F] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[#6E6E73]">
                        Teléfono / WhatsApp
                      </label>
                      <input
                        type="text"
                        value={newTenantForm.adminPhone}
                        onChange={(e) =>
                          setNewTenantForm((prev) => ({
                            ...prev,
                            adminPhone: e.target.value,
                          }))
                        }
                        placeholder="310 555 0199"
                        className="w-full rounded-xl border border-[#E5E5EA] bg-white px-3 py-2 text-sm text-[#1D1D1F] tabular-nums focus:border-[#1D1D1F] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[#6E6E73]">
                        Contraseña inicial *
                      </label>
                      <input
                        type="text"
                        required
                        value={newTenantForm.adminPassword}
                        onChange={(e) =>
                          setNewTenantForm((prev) => ({
                            ...prev,
                            adminPassword: e.target.value,
                          }))
                        }
                        className="w-full rounded-xl border border-[#E5E5EA] bg-white px-3 py-2 font-mono text-xs text-[#1D1D1F] focus:border-[#1D1D1F] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2.5 border-t border-[#E5E5EA] pt-4">
                  <button
                    type="button"
                    onClick={() => setIsNewTenantOpen(false)}
                    className="rounded-xl border border-[#E5E5EA] bg-white px-4 py-2 text-xs font-medium text-[#1D1D1F] transition hover:bg-[#F5F5F7]"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="rounded-xl bg-[#1D1D1F] px-4 py-2 text-xs font-medium text-white transition hover:bg-[#333336]"
                  >
                    Crear Empresa y Administrador
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* MODAL: EDITAR EMPRESA */}
      {editingTenant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-[#E5E5EA] bg-white p-6">
            <div className="flex items-center justify-between border-b border-[#E5E5EA] pb-4">
              <h2 className="text-base font-semibold text-[#1D1D1F]">
                Editar Empresa
              </h2>
              <button
                type="button"
                onClick={() => setEditingTenant(null)}
                className="rounded-lg p-1.5 text-[#6E6E73] hover:bg-[#F5F5F7]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleEditTenantSubmit} className="mt-4 space-y-3.5">
              {editTenantError && (
                <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#DC2626]">
                  {editTenantError}
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-[#6E6E73]">
                  Nombre Comercial
                </label>
                <input
                  type="text"
                  required
                  value={editTenantForm.nombreComercial}
                  onChange={(e) =>
                    setEditTenantForm((prev) => ({
                      ...prev,
                      nombreComercial: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-[#E5E5EA] px-3 py-2 text-sm text-[#1D1D1F] focus:border-[#1D1D1F] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#6E6E73]">
                    NIT
                  </label>
                  <input
                    type="text"
                    required
                    value={editTenantForm.nit}
                    onChange={(e) =>
                      setEditTenantForm((prev) => ({
                        ...prev,
                        nit: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-[#E5E5EA] px-3 py-2 text-sm text-[#1D1D1F] tabular-nums focus:border-[#1D1D1F] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#6E6E73]">
                    Plan
                  </label>
                  <select
                    value={editTenantForm.plan}
                    onChange={(e) =>
                      setEditTenantForm((prev) => ({
                        ...prev,
                        plan: e.target.value as TenantPlan,
                      }))
                    }
                    className="w-full rounded-xl border border-[#E5E5EA] bg-white px-3 py-2 text-sm text-[#1D1D1F] focus:border-[#1D1D1F] focus:outline-none"
                  >
                    <option value="MVP Pro">MVP Pro</option>
                    <option value="Empresarial">Empresarial</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#6E6E73]">
                  Slug
                </label>
                <input
                  type="text"
                  required
                  value={editTenantForm.slug}
                  onChange={(e) =>
                    setEditTenantForm((prev) => ({
                      ...prev,
                      slug: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-[#E5E5EA] px-3 py-2 font-mono text-xs text-[#1D1D1F] focus:border-[#1D1D1F] focus:outline-none"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-[#1D1D1F]">
                <input
                  type="checkbox"
                  checked={editTenantForm.activo}
                  onChange={(e) =>
                    setEditTenantForm((prev) => ({
                      ...prev,
                      activo: e.target.checked,
                    }))
                  }
                  className="h-4 w-4 rounded border-[#E5E5EA]"
                />
                Empresa activa (desmarcar para suspender el acceso a sus
                usuarios)
              </label>

              <div className="flex justify-end gap-2 border-t border-[#E5E5EA] pt-4">
                <button
                  type="button"
                  onClick={() => setEditingTenant(null)}
                  className="rounded-xl border border-[#E5E5EA] px-4 py-2 text-xs font-medium text-[#1D1D1F] hover:bg-[#F5F5F7]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#1D1D1F] px-4 py-2 text-xs font-medium text-white hover:bg-[#333336]"
                >
                  Guardar Cambios
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: CREAR / EDITAR ADMINISTRADOR DE EMPRESA */}
      {isAdminModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-[#E5E5EA] bg-white p-6">
            <div className="flex items-center justify-between border-b border-[#E5E5EA] pb-4">
              <h2 className="text-base font-semibold text-[#1D1D1F]">
                {editingAdminUser
                  ? "Editar Administrador de Empresa"
                  : "Nuevo Administrador de Empresa"}
              </h2>
              <button
                type="button"
                onClick={() => setIsAdminModalOpen(false)}
                className="rounded-lg p-1.5 text-[#6E6E73] hover:bg-[#F5F5F7]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAdminFormSubmit} className="mt-4 space-y-3.5">
              {adminFormError && (
                <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#DC2626]">
                  {adminFormError}
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-[#6E6E73]">
                  Empresa destino (Tenant) *
                </label>
                <select
                  value={adminForm.tenantId}
                  onChange={(e) =>
                    setAdminForm((prev) => ({
                      ...prev,
                      tenantId: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-[#E5E5EA] bg-white px-3 py-2 text-sm text-[#1D1D1F] focus:border-[#1D1D1F] focus:outline-none"
                >
                  {tenants.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.nombreComercial} ({t.slug})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#6E6E73]">
                  Nombre completo *
                </label>
                <input
                  type="text"
                  required
                  value={adminForm.name}
                  onChange={(e) =>
                    setAdminForm((prev) => ({ ...prev, name: e.target.value }))
                  }
                  className="w-full rounded-xl border border-[#E5E5EA] px-3 py-2 text-sm text-[#1D1D1F] focus:border-[#1D1D1F] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#6E6E73]">
                    Usuario (login) *
                  </label>
                  <input
                    type="text"
                    required
                    value={adminForm.username}
                    onChange={(e) =>
                      setAdminForm((prev) => ({
                        ...prev,
                        username: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-[#E5E5EA] px-3 py-2 text-sm text-[#1D1D1F] focus:border-[#1D1D1F] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#6E6E73]">
                    Teléfono
                  </label>
                  <input
                    type="text"
                    value={adminForm.phone}
                    onChange={(e) =>
                      setAdminForm((prev) => ({
                        ...prev,
                        phone: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-[#E5E5EA] px-3 py-2 text-sm text-[#1D1D1F] tabular-nums focus:border-[#1D1D1F] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#6E6E73]">
                  Correo electrónico *
                </label>
                <input
                  type="email"
                  required
                  value={adminForm.email}
                  onChange={(e) =>
                    setAdminForm((prev) => ({ ...prev, email: e.target.value }))
                  }
                  className="w-full rounded-xl border border-[#E5E5EA] px-3 py-2 text-sm text-[#1D1D1F] focus:border-[#1D1D1F] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#6E6E73]">
                  {editingAdminUser
                    ? "Restablecer contraseña (dejar vacío para mantener la actual)"
                    : "Contraseña inicial *"}
                </label>
                <input
                  type="text"
                  required={!editingAdminUser}
                  value={adminForm.password}
                  onChange={(e) =>
                    setAdminForm((prev) => ({
                      ...prev,
                      password: e.target.value,
                    }))
                  }
                  placeholder={editingAdminUser ? "Nueva contraseña..." : ""}
                  className="w-full rounded-xl border border-[#E5E5EA] px-3 py-2 font-mono text-xs text-[#1D1D1F] focus:border-[#1D1D1F] focus:outline-none"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-[#1D1D1F]">
                <input
                  type="checkbox"
                  checked={adminForm.active}
                  onChange={(e) =>
                    setAdminForm((prev) => ({
                      ...prev,
                      active: e.target.checked,
                    }))
                  }
                  className="h-4 w-4 rounded border-[#E5E5EA]"
                />
                Cuenta activa
              </label>

              <div className="flex justify-end gap-2 border-t border-[#E5E5EA] pt-4">
                <button
                  type="button"
                  onClick={() => setIsAdminModalOpen(false)}
                  className="rounded-xl border border-[#E5E5EA] px-4 py-2 text-xs font-medium text-[#1D1D1F] hover:bg-[#F5F5F7]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#1D1D1F] px-4 py-2 text-xs font-medium text-white hover:bg-[#333336]"
                >
                  {editingAdminUser
                    ? "Guardar Cambios"
                    : "Crear Administrador"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: PERFIL SUPERADMIN (CAMBIAR CONTRASEÑA) */}
      {isProfileModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#E5E5EA] bg-white p-6">
            <div className="flex items-center justify-between border-b border-[#E5E5EA] pb-4">
              <h2 className="text-base font-semibold text-[#1D1D1F]">
                Perfil SuperAdmin
              </h2>
              <button
                type="button"
                onClick={() => setIsProfileModalOpen(false)}
                className="rounded-lg p-1.5 text-[#6E6E73] hover:bg-[#F5F5F7]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleProfileSubmit} className="mt-4 space-y-3.5">
              {profileFeedback && (
                <div
                  className={`rounded-xl border px-3 py-2 text-xs ${
                    profileFeedback.type === "ok"
                      ? "border-[#BBF7D0] bg-[#F0FDF4] text-[#16A34A]"
                      : "border-[#FECACA] bg-[#FEF2F2] text-[#DC2626]"
                  }`}
                >
                  {profileFeedback.text}
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-[#6E6E73]">
                  Nombre
                </label>
                <input
                  type="text"
                  required
                  value={profileForm.name}
                  onChange={(e) =>
                    setProfileForm((prev) => ({
                      ...prev,
                      name: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-[#E5E5EA] px-3 py-2 text-sm text-[#1D1D1F] focus:border-[#1D1D1F] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#6E6E73]">
                  Correo electrónico
                </label>
                <input
                  type="email"
                  required
                  value={profileForm.email}
                  onChange={(e) =>
                    setProfileForm((prev) => ({
                      ...prev,
                      email: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-[#E5E5EA] px-3 py-2 text-sm text-[#1D1D1F] focus:border-[#1D1D1F] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#6E6E73]">
                  Nueva contraseña (opcional)
                </label>
                <input
                  type="password"
                  value={profileForm.password}
                  onChange={(e) =>
                    setProfileForm((prev) => ({
                      ...prev,
                      password: e.target.value,
                    }))
                  }
                  placeholder="Dejar vacío para conservar la actual"
                  className="w-full rounded-xl border border-[#E5E5EA] px-3 py-2 text-sm text-[#1D1D1F] focus:border-[#1D1D1F] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-[#E5E5EA] pt-4">
                <button
                  type="button"
                  onClick={() => setIsProfileModalOpen(false)}
                  className="rounded-xl border border-[#E5E5EA] px-4 py-2 text-xs font-medium text-[#1D1D1F] hover:bg-[#F5F5F7]"
                >
                  Cerrar
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#1D1D1F] px-4 py-2 text-xs font-medium text-white hover:bg-[#333336]"
                >
                  Guardar Perfil
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
