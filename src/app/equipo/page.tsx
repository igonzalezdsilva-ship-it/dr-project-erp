"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Lock,
  Mail,
  Pencil,
  Phone,
  Plus,
  Power,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import {
  PlatformUser,
  PlatformUserRole,
  ROLE_META,
  useAppStore,
} from "@/context/AppStoreContext";

export default function EquipoYTecnicosPage() {
  const {
    currentUser,
    currentTenant,
    hasPermission,
    users,
    createUser,
    updateUser,
    toggleUserActive,
    deleteUser,
  } = useAppStore();

  const canManageUsers = hasPermission("MANAGE_CONFIG_USERS");

  const [roleFilter, setRoleFilter] = useState<PlatformUserRole | "ALL">("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [formName, setFormName] = useState("");
  const [formUsername, setFormUsername] = useState("");
  const [formPassword, setFormPassword] = useState("");
  const [formRole, setFormRole] = useState<PlatformUserRole>("CARPINTERO");
  const [formEmail, setFormEmail] = useState("");
  const [formPhone, setFormPhone] = useState("");
  const [formSpecialty, setFormSpecialty] = useState("");
  const [formActive, setFormActive] = useState(true);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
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
  }, [users, roleFilter, searchQuery]);

  function openNewModal() {
    setEditingUserId(null);
    setFormName("");
    setFormUsername("");
    setFormPassword("");
    setFormRole("CARPINTERO");
    setFormEmail("");
    setFormPhone("");
    setFormSpecialty("");
    setFormActive(true);
    setFormError(null);
    setIsModalOpen(true);
  }

  function openEditModal(u: PlatformUser) {
    setEditingUserId(u.id);
    setFormName(u.name);
    setFormUsername(u.username);
    setFormPassword("");
    setFormRole(u.role);
    setFormEmail(u.email);
    setFormPhone(u.phone);
    setFormSpecialty(u.specialty);
    setFormActive(u.active);
    setFormError(null);
    setIsModalOpen(true);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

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
        setFormError(res.error ?? "Error al actualizar.");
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
        setFormError(res.error ?? "Error al crear.");
        return;
      }
    }
    setIsModalOpen(false);
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-6 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#1D1D1F]">
            Equipo y Técnicos ({currentTenant.nombreComercial})
          </h1>
          <p className="mt-0.5 text-sm text-[#6E6E73]">
            Directorio de usuarios activos de la empresa, carga de O.T.
            asignadas y estado por rol.
          </p>
        </div>

        {canManageUsers && (
          <div className="flex items-center gap-2.5">
            <Link
              href="/configuracion"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-3.5 py-2 text-xs font-medium text-[#1D1D1F] hover:bg-[#F5F5F7]"
            >
              <Settings className="h-3.5 w-3.5 text-[#6E6E73]" />
              Ir a Configuración Global
            </Link>

            <button
              type="button"
              onClick={openNewModal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D1D1F] px-3.5 py-2 text-xs font-medium text-[#FFFFFF] hover:bg-[#333336]"
            >
              <Plus className="h-3.5 w-3.5" />
              Nuevo Usuario
            </button>
          </div>
        )}
      </div>

      {/* Filtros por Rol + Buscador */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5E5EA] bg-[#FFFFFF] p-4 text-xs tabular-nums">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setRoleFilter("ALL")}
            className={`rounded-md px-3 py-1.5 font-medium ${
              roleFilter === "ALL"
                ? "bg-[#1D1D1F] text-[#FFFFFF]"
                : "text-[#6E6E73] hover:bg-[#F5F5F7]"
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
          ).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRoleFilter(r)}
              className={`rounded-md px-3 py-1.5 font-medium ${
                roleFilter === r
                  ? "bg-[#1D1D1F] text-[#FFFFFF]"
                  : "text-[#6E6E73] hover:bg-[#F5F5F7]"
              }`}
            >
              {ROLE_META[r].label} ({users.filter((u) => u.role === r).length})
            </button>
          ))}
        </div>

        <div className="flex items-center rounded-lg border border-[#E5E5EA] bg-[#F5F5F7] px-2.5 py-1.5">
          <Search className="mr-1.5 h-3.5 w-3.5 text-[#86868B]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar usuario o correo..."
            className="w-48 bg-transparent text-xs text-[#1D1D1F] placeholder-[#86868B] focus:outline-none"
          />
        </div>
      </div>

      <section className="overflow-hidden rounded-xl border border-[#E5E5EA] bg-[#FFFFFF]">
        <table className="w-full border-collapse text-left text-xs tabular-nums">
          <thead>
            <tr className="border-b border-[#E5E5EA] bg-[#F5F5F7] text-[#6E6E73]">
              <th className="px-6 py-3.5 font-medium">Integrante / Notas</th>
              <th className="px-4 py-3.5 font-medium">Rol</th>
              <th className="px-4 py-3.5 font-medium">Usuario / Contacto</th>
              <th className="px-4 py-3.5 font-medium">O.T. Asignadas</th>
              <th className="px-4 py-3.5 font-medium">Estado</th>
              {canManageUsers && (
                <th className="px-6 py-3.5 text-right font-medium">Acciones</th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E5EA]">
            {filteredUsers.map((member) => {
              const isSelf = member.id === currentUser?.id;
              return (
                <tr
                  key={member.id}
                  className={`hover:bg-[#F5F5F7]/50 ${
                    !member.active ? "opacity-60" : ""
                  }`}
                >
                  <td className="px-6 py-4">
                    <div className="text-sm font-semibold text-[#1D1D1F]">
                      {member.name}
                    </div>
                    <div className="text-[11px] text-[#6E6E73]">
                      {member.specialty}
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <span className="inline-flex items-center gap-1 rounded-md border border-[#E5E5EA] bg-[#F5F5F7] px-2.5 py-1 font-medium text-[#1D1D1F]">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      {ROLE_META[member.role].label}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-[11px] text-[#6E6E73]">
                    <div className="font-semibold text-[#1D1D1F]">
                      @{member.username}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Mail className="h-3 w-3" />
                      <span>{member.email}</span>
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5">
                      <Phone className="h-3 w-3" />
                      <span>{member.phone}</span>
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex flex-wrap gap-1.5">
                      {member.activeOrders.map((code) => (
                        <Link
                          key={code}
                          href={`/ordenes/${code}`}
                          className="rounded border border-[#E5E5EA] bg-[#F5F5F7] px-2 py-0.5 font-semibold text-[#1D1D1F] hover:bg-[#E5E5EA]"
                        >
                          {code}
                        </Link>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-semibold ${
                        member.active
                          ? "border-[#BBF7D0] bg-[#F0FDF4] text-[#16A34A]"
                          : "border-[#E5E5EA] bg-[#F5F5F7] text-[#86868B]"
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {member.active ? "Activo" : "Inactivo"}
                    </span>
                  </td>
                  {canManageUsers && (
                    <td className="px-6 py-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(member)}
                          className="rounded border border-[#E5E5EA] bg-[#FFFFFF] px-2.5 py-1 font-medium text-[#1D1D1F] hover:bg-[#F5F5F7]"
                        >
                          <Pencil className="inline h-3 w-3" /> Editar
                        </button>
                        <button
                          type="button"
                          disabled={isSelf}
                          onClick={() => toggleUserActive(member.id)}
                          className="rounded border border-[#E5E5EA] bg-[#FFFFFF] px-2.5 py-1 font-medium text-[#6E6E73] hover:bg-[#F5F5F7] disabled:opacity-40"
                        >
                          <Power className="inline h-3 w-3" />{" "}
                          {member.active ? "Desactivar" : "Activar"}
                        </button>
                        <button
                          type="button"
                          disabled={isSelf}
                          onClick={() => deleteUser(member.id)}
                          className="rounded border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-1 font-medium text-[#DC2626] disabled:opacity-40"
                        >
                          <Trash2 className="inline h-3 w-3" />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      {isModalOpen && canManageUsers && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1D1D1F]/30 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#E5E5EA] bg-[#FFFFFF]">
            <div className="flex items-center justify-between border-b border-[#E5E5EA] bg-[#F5F5F7] px-6 py-4">
              <h2 className="text-base font-semibold text-[#1D1D1F]">
                {editingUserId ? "Editar Usuario" : "Nuevo Usuario"}
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] text-[#6E6E73]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4 p-6 text-xs">
              {formError && (
                <div className="flex items-center gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-[#DC2626]">
                  <Lock className="h-3.5 w-3.5" />
                  <span>{formError}</span>
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-medium text-[#1D1D1F]">
                    Nombre completo *
                  </label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="w-full rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-[#1D1D1F]">
                    Usuario (login) *
                  </label>
                  <input
                    type="text"
                    required
                    value={formUsername}
                    onChange={(e) => setFormUsername(e.target.value)}
                    className="w-full rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-3 py-2"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-medium text-[#1D1D1F]">
                    Correo electrónico *
                  </label>
                  <input
                    type="email"
                    required
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    className="w-full rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-[#1D1D1F]">
                    {editingUserId ? "Contraseña (opcional)" : "Contraseña *"}
                  </label>
                  <input
                    type="password"
                    required={!editingUserId}
                    value={formPassword}
                    onChange={(e) => setFormPassword(e.target.value)}
                    className="w-full rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-3 py-2"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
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
                    className="w-full rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-3 py-2 disabled:bg-[#F5F5F7] disabled:text-[#6E6E73]"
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
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    className="w-full rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-3 py-2 tabular-nums"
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
                    className="w-full rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-3 py-2"
                  >
                    <option value="ACTIVO">Activo</option>
                    <option value="INACTIVO">Inactivo</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block font-medium text-[#1D1D1F]">
                  Especialidad o Notas
                </label>
                <input
                  type="text"
                  value={formSpecialty}
                  onChange={(e) => setFormSpecialty(e.target.value)}
                  className="w-full rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-3 py-2"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-4 py-2"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#1D1D1F] px-5 py-2 font-medium text-[#FFFFFF]"
                >
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
