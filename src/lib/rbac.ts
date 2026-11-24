export type UserRole =
  | "SuperAdmin"
  | "Administrador"
  | "Asistente"
  | "Carpintero"
  | "Instalador";

export type PlatformUserRole =
  | "SUPER_ADMIN"
  | "ADMINISTRADOR"
  | "ASISTENTE"
  | "CARPINTERO"
  | "INSTALADOR";

export type PermissionKey =
  | "MANAGE_PLATFORM_SAAS"
  | "VIEW_DASHBOARD"
  | "VIEW_PYG_NET_PROFIT"
  | "APPROVE_FINAL_PAYMENTS"
  | "MANAGE_CONFIG_USERS"
  | "VIEW_EXECUTIVE_REPORTS"
  | "MANAGE_OPERATIONS"
  | "ACCESS_CARPENTER_APP"
  | "ACCESS_INSTALLER_APP";

export const ROLE_META: Record<
  PlatformUserRole,
  { label: UserRole; permissionsSummary: string }
> = {
  SUPER_ADMIN: {
    label: "SuperAdmin",
    permissionsSummary:
      "Consola SaaS Multi-Tenant: creación y suspensión de empresas (tenants), administradores principales y Modo Soporte.",
  },
  ADMINISTRADOR: {
    label: "Administrador",
    permissionsSummary:
      "Acceso total en su empresa: Dashboard, OTs, P&G, Finanzas, Configuración y gestión de roles operativos.",
  },
  ASISTENTE: {
    label: "Asistente",
    permissionsSummary:
      "Control operativo PMO: cronogramas, alertas, visitas, compras, facturas, logística y cartera.",
  },
  CARPINTERO: {
    label: "Carpintero",
    permissionsSummary:
      "Acceso exclusivo a App Móvil Carpintero: proyectos asignados, planos/despieces y seguimiento de pagos 50/50.",
  },
  INSTALADOR: {
    label: "Instalador",
    permissionsSummary:
      "Acceso exclusivo a App Móvil Instalador: proyectos asignados, Visita Previa, cortes de avance 30/40/30 y generación de certificado QR.",
  },
};

export const COMPANY_OPERATIONAL_ROLES: readonly PlatformUserRole[] = [
  "ASISTENTE",
  "CARPINTERO",
  "INSTALADOR",
];

export const ROLE_PERMISSIONS: Record<
  PlatformUserRole,
  readonly PermissionKey[]
> = {
  SUPER_ADMIN: [
    "MANAGE_PLATFORM_SAAS",
    "VIEW_DASHBOARD",
    "VIEW_PYG_NET_PROFIT",
    "APPROVE_FINAL_PAYMENTS",
    "MANAGE_CONFIG_USERS",
    "VIEW_EXECUTIVE_REPORTS",
    "MANAGE_OPERATIONS",
    "ACCESS_CARPENTER_APP",
    "ACCESS_INSTALLER_APP",
  ],
  ADMINISTRADOR: [
    "VIEW_DASHBOARD",
    "VIEW_PYG_NET_PROFIT",
    "APPROVE_FINAL_PAYMENTS",
    "MANAGE_CONFIG_USERS",
    "VIEW_EXECUTIVE_REPORTS",
    "MANAGE_OPERATIONS",
    "ACCESS_CARPENTER_APP",
    "ACCESS_INSTALLER_APP",
  ],
  ASISTENTE: ["VIEW_DASHBOARD", "MANAGE_OPERATIONS"],
  CARPINTERO: ["ACCESS_CARPENTER_APP"],
  INSTALADOR: ["ACCESS_INSTALLER_APP"],
};

export function roleHasPermission(
  role: PlatformUserRole | null | undefined,
  permission: PermissionKey
): boolean {
  if (!role) return false;
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

export function getDefaultRouteForRole(role: PlatformUserRole): string {
  switch (role) {
    case "SUPER_ADMIN":
      return "/superadmin";
    case "ADMINISTRADOR":
    case "ASISTENTE":
      return "/";
    case "CARPINTERO":
      return "/app/carpintero";
    case "INSTALADOR":
      return "/app/instalador";
  }
}

export function isPublicRoute(pathname: string): boolean {
  return pathname === "/login" || pathname.startsWith("/cert/");
}

/**
 * Evalúa si un rol autenticado tiene permiso para acceder a una ruta determinada.
 */
export function canRoleAccessRoute(
  role: PlatformUserRole,
  pathname: string,
  adminDemoMode = false,
  superAdminSupportMode = false
): boolean {
  if (isPublicRoute(pathname)) return true;

  const isSuperAdminRoute =
    pathname === "/superadmin" || pathname.startsWith("/superadmin/");

  if (isSuperAdminRoute) {
    return role === "SUPER_ADMIN";
  }

  if (role === "SUPER_ADMIN") {
    if (!superAdminSupportMode) {
      return false;
    }
    if (pathname.startsWith("/app/")) {
      return adminDemoMode;
    }
    return true;
  }

  if (role === "ADMINISTRADOR") {
    // El Administrador tiene acceso a todas las rutas administrativas de su empresa, y si activa Modo Demo también a /app/*
    if (pathname.startsWith("/app/")) {
      return adminDemoMode;
    }
    return true;
  }

  if (role === "ASISTENTE") {
    // Bloqueado: /configuracion, /reportes y apps móviles /app/*
    if (
      pathname === "/configuracion" ||
      pathname.startsWith("/configuracion/") ||
      pathname === "/reportes" ||
      pathname.startsWith("/reportes/") ||
      pathname.startsWith("/app/")
    ) {
      return false;
    }
    return true;
  }

  if (role === "CARPINTERO") {
    return (
      pathname === "/app/carpintero" ||
      pathname.startsWith("/app/carpintero/")
    );
  }

  if (role === "INSTALADOR") {
    return (
      pathname === "/app/instalador" ||
      pathname.startsWith("/app/instalador/")
    );
  }

  return false;
}
