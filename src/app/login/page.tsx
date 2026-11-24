"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  ShieldCheck,
} from "lucide-react";
import { PlatformUser, useAppStore } from "@/context/AppStoreContext";
import { ROLE_META } from "@/lib/rbac";

export default function LoginPage() {
  const router = useRouter();
  const { login, allUsersForDemoLogin, tenants, currentUser } = useAppStore();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showQuickAccess, setShowQuickAccess] = useState(true);

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    const result = login(identifier, password);
    if (!result.ok) {
      setErrorMsg(result.error ?? "No fue posible iniciar sesión.");
      return;
    }
    router.push(result.redirectTo ?? "/");
  }

  function handleQuickDemoLogin(user: PlatformUser) {
    setErrorMsg(null);
    const pass = user.password ?? "Admin2026*";
    setIdentifier(user.username);
    setPassword(pass);
    const result = login(user.username, pass);
    if (!result.ok) {
      setErrorMsg(result.error ?? "Usuario inactivo o credenciales inválidas.");
      return;
    }
    router.push(result.redirectTo ?? "/");
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F5F5F7] px-4 py-10 text-[#1D1D1F]">
      <div className="w-full max-w-md space-y-5">
        {/* Tarjeta Principal de Ingreso estilo Apple */}
        <div className="rounded-2xl border border-[#E5E5EA] bg-[#FFFFFF] p-8">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1D1D1F] text-sm font-semibold text-[#FFFFFF]">
              DP
            </span>
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-[#1D1D1F]">
                Dr Project
              </h1>
              <p className="text-xs text-[#6E6E73]">
                Plataforma Multi-Tenant de Control Operativo y Financiero
              </p>
            </div>
          </div>

          {currentUser && (
            <div className="mt-5 flex items-center justify-between rounded-xl border border-[#E5E5EA] bg-[#F5F5F7] px-3.5 py-2.5 text-xs">
              <div>
                <span className="text-[#6E6E73]">Sesión actual: </span>
                <strong className="font-semibold text-[#1D1D1F]">
                  {currentUser.name}
                </strong>{" "}
                <span className="text-[#6E6E73]">
                  ({ROLE_META[currentUser.role].label})
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  router.push(
                    currentUser.role === "SUPER_ADMIN"
                      ? "/superadmin"
                      : currentUser.role === "CARPINTERO"
                        ? "/app/carpintero"
                        : currentUser.role === "INSTALADOR"
                          ? "/app/instalador"
                          : "/"
                  )
                }
                className="font-semibold text-[#1D1D1F] underline"
              >
                Continuar →
              </button>
            </div>
          )}

          <form onSubmit={handleFormSubmit} className="mt-6 space-y-4 text-xs">
            {errorMsg && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-3 text-xs font-medium text-[#DC2626]"
              >
                <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="login-identifier"
                className="mb-1.5 block font-medium text-[#1D1D1F]"
              >
                Usuario o Correo electrónico
              </label>
              <input
                id="login-identifier"
                type="text"
                required
                autoComplete="username"
                placeholder="ej. daniel o daniel.gonzalez@drproject.co"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className="w-full rounded-xl border border-[#E5E5EA] bg-[#FFFFFF] px-3.5 py-2.5 text-xs text-[#1D1D1F] placeholder-[#86868B] focus:border-[#1D1D1F] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="mb-1.5 block font-medium text-[#1D1D1F]"
              >
                Contraseña
              </label>
              <div className="relative flex items-center">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  placeholder="Ingresa tu contraseña"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-[#E5E5EA] bg-[#FFFFFF] py-2.5 pr-10 pl-3.5 text-xs text-[#1D1D1F] placeholder-[#86868B] focus:border-[#1D1D1F] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword
                      ? "Ocultar contraseña"
                      : "Mostrar contraseña"
                  }
                  className="absolute right-3 text-[#6E6E73] hover:text-[#1D1D1F]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1D1D1F] px-4 py-3 text-xs font-semibold text-[#FFFFFF] transition-colors hover:bg-[#333336]"
            >
              <LogIn className="h-4 w-4" />
              <span>Iniciar sesión</span>
            </button>
          </form>
        </div>

        {/* Panel Colapsable de Accesos Rápidos de Prueba (4 Roles y 2 Tenants) */}
        <div className="overflow-hidden rounded-2xl border border-[#E5E5EA] bg-[#FFFFFF] text-xs tabular-nums">
          <button
            type="button"
            onClick={() => setShowQuickAccess((prev) => !prev)}
            className="flex w-full items-center justify-between bg-[#F5F5F7]/70 px-5 py-3.5 text-left font-semibold text-[#1D1D1F] transition-colors hover:bg-[#F5F5F7]"
          >
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#1D1D1F]" />
              <span>Accesos Rápidos de Prueba (SuperAdmin · Empresas)</span>
            </div>
            {showQuickAccess ? (
              <ChevronUp className="h-4 w-4 text-[#6E6E73]" />
            ) : (
              <ChevronDown className="h-4 w-4 text-[#6E6E73]" />
            )}
          </button>

          {showQuickAccess && (
            <div className="divide-y divide-[#E5E5EA] p-4">
              {/* Primera opción destacada: SuperAdmin SaaS */}
              {allUsersForDemoLogin
                .filter((u) => u.role === "SUPER_ADMIN")
                .map((superAdmin) => (
                  <div key={superAdmin.id} className="pb-3">
                    <div className="mb-2 flex items-center justify-between">
                      <div className="flex items-center gap-1.5 font-semibold text-[#1D1D1F]">
                        <ShieldCheck className="h-3.5 w-3.5 text-[#1D1D1F]" />
                        <span>Consola SaaS Multi-Tenant</span>
                      </div>
                      <span className="rounded bg-[#1D1D1F] px-2 py-0.5 text-[10px] font-medium text-[#FFFFFF]">
                        Global
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleQuickDemoLogin(superAdmin)}
                      className="flex w-full items-center justify-between rounded-xl border border-[#1D1D1F] bg-[#F5F5F7] px-3.5 py-2.5 text-left transition-colors hover:bg-[#EBEBF0]"
                    >
                      <div>
                        <div className="font-semibold text-[#1D1D1F]">
                          {superAdmin.name}
                        </div>
                        <div className="text-[11px] text-[#6E6E73]">
                          Usuario: <strong>{superAdmin.username}</strong> ·{" "}
                          {superAdmin.email}
                        </div>
                        <div className="text-[11px] text-[#6E6E73]">
                          Clave: <strong>{superAdmin.password}</strong>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-md bg-[#1D1D1F] px-2.5 py-1 text-[10px] font-semibold text-[#FFFFFF]">
                        SuperAdmin →
                      </span>
                    </button>
                  </div>
                ))}

              {tenants.map((tenant) => {
                const tenantUsers = allUsersForDemoLogin.filter(
                  (u) => u.tenantId === tenant.id
                );
                return (
                  <div
                    key={tenant.id}
                    className="space-y-2.5 py-3 last:pb-0"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 font-semibold text-[#1D1D1F]">
                        <Building2 className="h-3.5 w-3.5 text-[#6E6E73]" />
                        <span>{tenant.nombreComercial}</span>
                      </div>
                      <span className="rounded border border-[#E5E5EA] bg-[#F5F5F7] px-2 py-0.5 text-[10px] font-medium text-[#6E6E73]">
                        {tenant.slug}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-1.5">
                      {tenantUsers.map((user) => (
                        <button
                          key={user.id}
                          type="button"
                          onClick={() => handleQuickDemoLogin(user)}
                          className="flex items-center justify-between rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-3 py-2 text-left transition-colors hover:bg-[#F5F5F7]"
                        >
                          <div>
                            <div className="font-semibold text-[#1D1D1F]">
                              {user.name}
                            </div>
                            <div className="text-[11px] text-[#6E6E73]">
                              Usuario: <strong>{user.username}</strong> · Clave:{" "}
                              <strong>{user.password}</strong>
                            </div>
                          </div>
                          <span className="rounded-md border border-[#E5E5EA] bg-[#F5F5F7] px-2 py-0.5 text-[10px] font-semibold text-[#1D1D1F]">
                            {ROLE_META[user.role].label} →
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
