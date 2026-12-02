"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ComputedWorkflowStage,
  DEFAULT_WORKFLOW_STAGES,
  WorkflowStageConfig,
  calculateDeliveryPromise,
  computeWorkflowStageRanges,
  formatISODate,
} from "@/lib/business-days";
import {
  DEFAULT_TAX_PARAMETERS,
  ProjectCostsBreakdown,
  TaxParametersConfig,
  TaxRegime,
  calculateContractValue,
} from "@/lib/finance-calculator";
import {
  ClientPaymentState,
  DEFAULT_SUPPLIERS,
  DashboardMetricsSummary,
  SecondAdvanceTriggerStage,
  SupplierDirectoryItem,
  SupplierInvoice,
  WorkOrderRecord,
  buildContractorMilestones,
  calculateDashboardMetrics,
  createSeedWorkOrders,
  formatOrderCode,
  loadWorkOrders,
  saveWorkOrders,
  validateStageAdvancement,
} from "@/lib/work-orders";
import {
  ElearningModuleItem,
  INITIAL_ELEARNING_MODULES,
  INITIAL_PMO_TASKS,
  PmoDailyTask,
} from "@/components/role-views";
import {
  ClientEntity,
  ContractorInvoiceEntity,
  ContractorInvoiceStatus,
  ElearningProgressEntity,
  SiteReportEntity,
  Tenant,
  TenantPlan,
} from "@/types/tenant";
import { deleteProjectFiles } from "@/lib/supabase/storage";
import {
  COMPANY_OPERATIONAL_ROLES,
  PermissionKey,
  PlatformUserRole,
  ROLE_META,
  getDefaultRouteForRole,
  roleHasPermission,
} from "@/lib/rbac";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import {
  APP_BASE_PATH,
  buildPublicCertificateUrl,
  buildPublicLoginUrl,
} from "@/lib/app-url";

export { ROLE_META };
export type { PlatformUserRole, PermissionKey };

export interface PlatformUser {
  id: string;
  tenantId: string;
  username: string;
  password?: string;
  name: string;
  role: PlatformUserRole;
  roleLabel: string;
  email: string;
  phone: string;
  specialty: string;
  active: boolean;
  activeOrders: string[];
  certificationProgressPct: number;
}

export type TeamMemberItem = PlatformUser;

export interface LogisticsDispatchItem {
  id: string;
  tenantId: string;
  orderCode: string;
  clientName: string;
  originPointA: string;
  destinationPointB: string;
  driverName: string;
  vehiclePlate: string;
  scheduledDate: string;
  transportCost: number;
  status: "PROGRAMADO" | "EN_RUTA" | "ENTREGADO";
}

export interface CreateWorkOrderInput {
  clientName: string;
  clientDocument: string;
  clientAddress: string;
  clientPhone: string;
  clientEmail: string;
  saleDate: string;
  productPackage: string;
  observations: string;
  taxRegime: TaxRegime;
  valorBase: number;
  anticipo1Pct: number;
  hasSecondAdvance: boolean;
  anticipo2Pct: number;
  anticipo2Stage: SecondAdvanceTriggerStage;
  pagoFinalPct: number;
  costosProyectados: ProjectCostsBreakdown;
  fase0ContratoFirmadoFile: string;
  fase0CopiaOtEnviadaCliente: boolean;
}

export const TENANTS_STORAGE_KEY = "dr_project_tenants_v6";
export const PLATFORM_USERS_STORAGE_KEY = "dr_project_users_v6";
export const AUTH_SESSION_STORAGE_KEY = "dr_project_auth_session_v6";
export const ELEARNING_PROGRESS_STORAGE_KEY =
  "dr_project_elearning_progress_v6";
export const CONTRACTOR_INVOICES_STORAGE_KEY =
  "dr_project_contractor_invoices_v2";

const INITIAL_CONTRACTOR_INVOICES: ContractorInvoiceEntity[] = [];

function loadContractorInvoices(): ContractorInvoiceEntity[] {
  if (typeof window === "undefined") return INITIAL_CONTRACTOR_INVOICES;
  try {
    const raw = window.localStorage.getItem(CONTRACTOR_INVOICES_STORAGE_KEY);
    if (!raw) return INITIAL_CONTRACTOR_INVOICES;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return INITIAL_CONTRACTOR_INVOICES;
    return parsed as ContractorInvoiceEntity[];
  } catch {
    return INITIAL_CONTRACTOR_INVOICES;
  }
}

let saveInvoicesTimer: ReturnType<typeof setTimeout> | null = null;
function saveContractorInvoices(
  invoices: readonly ContractorInvoiceEntity[]
): void {
  if (typeof window === "undefined") return;
  if (saveInvoicesTimer) clearTimeout(saveInvoicesTimer);
  saveInvoicesTimer = setTimeout(() => {
    try {
      window.localStorage.setItem(
        CONTRACTOR_INVOICES_STORAGE_KEY,
        JSON.stringify(invoices)
      );
    } catch {
      // ignorar
    }
    saveInvoicesTimer = null;
  }, 250);
}

export const INITIAL_TENANTS: Tenant[] = [
  {
    id: "tenant-daniel",
    slug: "daniel-carpinteria",
    nombreComercial: "Daniel Carpintería Arquitectónica S.A.S.",
    nit: "901.482.110-4",
    plan: "Empresarial",
    activo: true,
    configuracionTiempos: DEFAULT_WORKFLOW_STAGES.map((s) => ({ ...s })),
    configuracionImpuestos: {
      ...DEFAULT_TAX_PARAMETERS,
      aiu: { ...DEFAULT_TAX_PARAMETERS.aiu },
    },
    consecutivoOT: 1,
  },
  {
    id: "tenant-demo",
    slug: "estudio-norte",
    nombreComercial: "Mobiliario Norte S.A.S.",
    nit: "900.819.305-2",
    plan: "MVP Pro",
    activo: true,
    configuracionTiempos: DEFAULT_WORKFLOW_STAGES.map((s) => ({ ...s })),
    configuracionImpuestos: {
      ...DEFAULT_TAX_PARAMETERS,
      aiu: { ...DEFAULT_TAX_PARAMETERS.aiu },
    },
    consecutivoOT: 2,
  },
];

export const INITIAL_PLATFORM_USERS: PlatformUser[] = [
  // PLATFORM ROOT: Super Administrador Global SaaS
  {
    id: "USR-SUPERADMIN",
    tenantId: "platform-root",
    username: "david.gonzalez",
    password: "SuperAdmin2026*",
    name: "David González",
    role: "SUPER_ADMIN",
    roleLabel: "SuperAdmin",
    email: "i.gonzalez.dsilva@gmail.com",
    phone: "310 000 2026",
    specialty: "Dirección Comercial SaaS, Aprovisionamiento de Tenants y Soporte",
    active: true,
    activeOrders: [],
    certificationProgressPct: 100,
  },

  // TENANT 1: tenant-daniel (Daniel Carpintería Arquitectónica S.A.S.)
  {
    id: "USR-01",
    tenantId: "tenant-daniel",
    username: "daniel",
    password: "Admin2026*",
    name: "Daniel González",
    role: "ADMINISTRADOR",
    roleLabel: "Administrador",
    email: "daniel.gonzalez@drproject.co",
    phone: "310 801 4410",
    specialty: "Dirección Técnica, Visita 0, Desarrollo y Aprobación de Pagos",
    active: true,
    activeOrders: ["OT-001", "OT-002", "OT-003"],
    certificationProgressPct: 100,
  },
  {
    id: "USR-02",
    tenantId: "tenant-daniel",
    username: "melissa",
    password: "Asistente2026*",
    name: "Melissa",
    role: "ASISTENTE",
    roleLabel: "Asistente",
    email: "melissa.pmo@drproject.co",
    phone: "312 490 8821",
    specialty: "Control Operativo PMO, Facturación, Compras y Cartera",
    active: true,
    activeOrders: ["OT-001", "OT-002", "OT-003"],
    certificationProgressPct: 100,
  },
  {
    id: "USR-03",
    tenantId: "tenant-daniel",
    username: "ramiro",
    password: "Taller2026*",
    name: "Maestro Ramiro Ospina",
    role: "CARPINTERO",
    roleLabel: "Carpintero",
    email: "ramiro.taller@drproject.co",
    phone: "315 622 1904",
    specialty: "Cocinas arquitectónicas, islas y enchapes en nogal/roble",
    active: true,
    activeOrders: ["OT-001", "OT-002"],
    certificationProgressPct: 85,
  },
  {
    id: "USR-04",
    tenantId: "tenant-daniel",
    username: "hernando",
    password: "Taller2026*",
    name: "Maestro Hernando Pardo",
    role: "CARPINTERO",
    roleLabel: "Carpintero",
    email: "hernando.carpinteria@drproject.co",
    phone: "316 741 5520",
    specialty: "Clósets, vestiers, mobiliario clínico y puertas",
    active: true,
    activeOrders: ["OT-003"],
    certificationProgressPct: 80,
  },
  {
    id: "USR-05",
    tenantId: "tenant-daniel",
    username: "julian",
    password: "Obra2026*",
    name: "Julián Arango",
    role: "INSTALADOR",
    roleLabel: "Instalador",
    email: "julian.obra@drproject.co",
    phone: "318 904 7123",
    specialty: "Instalación en obra, nivelación láser y cierre QR",
    active: true,
    activeOrders: ["OT-001", "OT-003"],
    certificationProgressPct: 90,
  },
  {
    id: "USR-06",
    tenantId: "tenant-daniel",
    username: "andres",
    password: "Obra2026*",
    name: "Andrés Felipe Ríos",
    role: "INSTALADOR",
    roleLabel: "Instalador",
    email: "andres.instalaciones@drproject.co",
    phone: "311 539 2088",
    specialty: "Montaje de carpintería corporativa y herrajes Blum",
    active: true,
    activeOrders: ["OT-002"],
    certificationProgressPct: 75,
  },

  // TENANT 2: tenant-demo (Mobiliario Norte S.A.S.)
  {
    id: "USR-07",
    tenantId: "tenant-demo",
    username: "admin.norte",
    password: "Norte2026*",
    name: "Arq. Camilo Valderrama",
    role: "ADMINISTRADOR",
    roleLabel: "Administrador",
    email: "gerencia@mobiliarionorte.co",
    phone: "314 700 1120",
    specialty: "Gerencia General y Aprobación Financiera — Mobiliario Norte",
    active: true,
    activeOrders: ["OT-001"],
    certificationProgressPct: 100,
  },
  {
    id: "USR-10",
    tenantId: "tenant-demo",
    username: "pmo.norte",
    password: "Norte2026*",
    name: "Laura Gómez",
    role: "ASISTENTE",
    roleLabel: "Asistente",
    email: "pmo@mobiliarionorte.co",
    phone: "314 700 2230",
    specialty: "Coordinación Operativa PMO y Cartera — Mobiliario Norte",
    active: true,
    activeOrders: ["OT-001"],
    certificationProgressPct: 90,
  },
  {
    id: "USR-08",
    tenantId: "tenant-demo",
    username: "taller.norte",
    password: "Norte2026*",
    name: "Maestro Jairo Quintero",
    role: "CARPINTERO",
    roleLabel: "Carpintero",
    email: "taller@mobiliarionorte.co",
    phone: "314 700 3340",
    specialty: "Carpintería hotelera en teca y paneles acústicos",
    active: true,
    activeOrders: ["OT-001"],
    certificationProgressPct: 85,
  },
  {
    id: "USR-09",
    tenantId: "tenant-demo",
    username: "obra.norte",
    password: "Norte2026*",
    name: "Esteban Morales",
    role: "INSTALADOR",
    roleLabel: "Instalador",
    email: "obra@mobiliarionorte.co",
    phone: "314 700 4450",
    specialty: "Instalación arquitectónica en proyectos hoteleros",
    active: true,
    activeOrders: ["OT-001"],
    certificationProgressPct: 85,
  },
];

const INITIAL_SUPPLIERS_MULTI_TENANT: SupplierDirectoryItem[] = [
  ...DEFAULT_SUPPLIERS.map((s) => ({ ...s, tenantId: "tenant-daniel" })),
  {
    id: "PROV-N01",
    tenantId: "tenant-demo",
    name: "Maderas y Chapillas del Caribe S.A.S.",
    nit: "900.512.880-3",
    category: "Tableros y Madera",
    phone: "605 385 1100",
  },
  {
    id: "PROV-N02",
    tenantId: "tenant-demo",
    name: "Herrajes Europeos Costa Norte",
    nit: "901.104.229-7",
    category: "Herrajes",
    phone: "605 310 9040",
  },
];

const INITIAL_DISPATCHES: LogisticsDispatchItem[] = [
  {
    id: "DSP-N01",
    tenantId: "tenant-demo",
    orderCode: "OT-001",
    clientName: "Hotel Boutique Casa del Mar S.A.S.",
    originPointA: "Planta Mobiliario Norte S.A.S.",
    destinationPointB: "Av. Santander # 44-18, Cartagena",
    driverName: "Robinson Pérez",
    vehiclePlate: "KLM-219",
    scheduledDate: "2026-11-29",
    transportCost: 850000,
    status: "PROGRAMADO",
  },
];

const INITIAL_TASKS_MULTI_TENANT: PmoDailyTask[] = [
  {
    id: "TASK-N01",
    tenantId: "tenant-demo",
    assignee: "Arq. Camilo Valderrama",
    roleTitle: "Administrador · Desarrollo",
    orderCode: "OT-001",
    title:
      "Aprobar explosión de insumos de teca para Suite Presidencial Hotel Casa del Mar",
    timeSlot: "09:30",
    priority: "ALTA",
    completed: false,
  },
  {
    id: "TASK-N02",
    tenantId: "tenant-demo",
    assignee: "Laura Gómez",
    roleTitle: "Asistente · Compras",
    orderCode: "OT-001",
    title:
      "Solicitar cotización de herrajes inoxidables para ambiente marino en Cartagena",
    timeSlot: "11:00",
    priority: "EN_TIEMPO",
    completed: false,
  },
];

function loadTenants(): Tenant[] {
  if (typeof window === "undefined") return INITIAL_TENANTS;
  try {
    const raw = window.localStorage.getItem(TENANTS_STORAGE_KEY);
    if (!raw) return INITIAL_TENANTS;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length === 0) return INITIAL_TENANTS;
    return parsed as Tenant[];
  } catch {
    return INITIAL_TENANTS;
  }
}

let saveTenantsTimer: ReturnType<typeof setTimeout> | null = null;
function saveTenants(tenants: readonly Tenant[]): void {
  if (typeof window === "undefined") return;
  if (saveTenantsTimer) clearTimeout(saveTenantsTimer);
  saveTenantsTimer = setTimeout(() => {
    try {
      window.localStorage.setItem(TENANTS_STORAGE_KEY, JSON.stringify(tenants));
    } catch {
      // ignorar
    }
    saveTenantsTimer = null;
  }, 250);
}

function loadPlatformUsers(): PlatformUser[] {
  if (typeof window === "undefined") return INITIAL_PLATFORM_USERS;
  try {
    const raw =
      window.localStorage.getItem(PLATFORM_USERS_STORAGE_KEY) ??
      window.localStorage.getItem("dr_project_users_v5");
    if (!raw) return INITIAL_PLATFORM_USERS;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return INITIAL_PLATFORM_USERS;
    }
    return parsed as PlatformUser[];
  } catch {
    return INITIAL_PLATFORM_USERS;
  }
}

let saveUsersTimer: ReturnType<typeof setTimeout> | null = null;
function savePlatformUsers(users: readonly PlatformUser[]): void {
  if (typeof window === "undefined") return;
  if (saveUsersTimer) clearTimeout(saveUsersTimer);
  saveUsersTimer = setTimeout(() => {
    try {
      window.localStorage.setItem(
        PLATFORM_USERS_STORAGE_KEY,
        JSON.stringify(users)
      );
    } catch {
      // ignorar
    }
    saveUsersTimer = null;
  }, 250);
}

export interface TenantDeliveryCredentials {
  tenantName: string;
  tenantSlug: string;
  tenantNit: string;
  tenantPlan: TenantPlan;
  accessUrl: string;
  adminName: string;
  adminUsername: string;
  adminEmail: string;
  adminPassword: string;
}

interface AppStoreContextValue {
  // Autenticación Multi-Tenant & RBAC
  isHydrated: boolean;
  dataSourceMode: "supabase" | "local";
  supabaseSyncStatus: "synced" | "saving" | "needs_sql" | "local";
  lastSyncedAt: string | null;
  currentUser: PlatformUser | null;
  currentTenant: Tenant;
  tenants: Tenant[];
  allUsersForDemoLogin: PlatformUser[];
  allUsersGlobal: PlatformUser[];
  allOrdersGlobal: WorkOrderRecord[];
  supportTenantId: string | null;
  enterSupportMode: (tenantId: string) => void;
  exitSupportMode: () => void;
  adminDemoMode: boolean;
  setAdminDemoMode: (enabled: boolean) => void;
  login: (
    identifier: string,
    passwordInput: string
  ) => {
    ok: boolean;
    error?: string;
    user?: PlatformUser;
    tenant?: Tenant;
    redirectTo?: string;
  };
  logout: () => void;
  hasPermission: (permission: PermissionKey) => boolean;

  // Acciones exclusivas SuperAdmin SaaS
  createTenantWithAdmin: (input: {
    nombreComercial: string;
    nit: string;
    slug: string;
    plan: TenantPlan;
    adminName: string;
    adminUsername: string;
    adminEmail: string;
    adminPhone: string;
    adminPassword: string;
  }) => {
    ok: boolean;
    error?: string;
    tenant?: Tenant;
    adminUser?: PlatformUser;
    credentials?: TenantDeliveryCredentials;
  };
  updateTenant: (
    tenantId: string,
    input: {
      nombreComercial: string;
      nit: string;
      slug: string;
      plan: TenantPlan;
      activo: boolean;
    }
  ) => { ok: boolean; error?: string };
  toggleTenantActive: (tenantId: string) => { ok: boolean; error?: string };
  createTenantAdmin: (
    tenantId: string,
    input: {
      name: string;
      username: string;
      email: string;
      phone: string;
      password: string;
      active: boolean;
    }
  ) => { ok: boolean; error?: string; user?: PlatformUser };
  updatePlatformUserAsSuperAdmin: (
    userId: string,
    input: {
      name?: string;
      username?: string;
      email?: string;
      phone?: string;
      password?: string;
      active?: boolean;
      tenantId?: string;
    }
  ) => { ok: boolean; error?: string };

  // Datos estrictamente aislados por el tenantId activo
  stagesConfig: WorkflowStageConfig[];
  computedStageRanges: ComputedWorkflowStage[];
  taxConfig: TaxParametersConfig;
  orders: WorkOrderRecord[];
  clients: ClientEntity[];
  siteReports: SiteReportEntity[];
  elearningProgress: ElearningProgressEntity[];
  dashboardMetrics: DashboardMetricsSummary;
  nextOrderMeta: { nextSequence: number; nextCode: string };
  pmoTasks: PmoDailyTask[];
  elearningModules: ElearningModuleItem[];
  suppliers: SupplierDirectoryItem[];
  dispatches: LogisticsDispatchItem[];
  users: PlatformUser[];
  teamMembers: PlatformUser[];
  activeOperatorId: string;
  setActiveOperatorId: (id: string) => void;
  globalSearchQuery: string;
  setGlobalSearchQuery: (q: string) => void;
  isNewOrderModalOpen: boolean;
  setIsNewOrderModalOpen: (open: boolean) => void;

  // Acciones CRUD aisladas por tenantId
  updateOrderByCode: (
    code: string,
    updater: (order: WorkOrderRecord) => WorkOrderRecord
  ) => void;
  createWorkOrder: (input: CreateWorkOrderInput) => WorkOrderRecord;
  editWorkOrder: (
    code: string,
    input: {
      clientName: string;
      clientDocument: string;
      clientAddress: string;
      clientPhone: string;
      clientEmail: string;
      saleDate: string;
      productPackage: string;
      observations: string;
      taxRegime: TaxRegime;
      valorBase: number;
      anticipo1Pct: number;
      hasSecondAdvance: boolean;
      anticipo2Pct: number;
      anticipo2Stage: SecondAdvanceTriggerStage;
      pagoFinalPct: number;
      costosProyectados: ProjectCostsBreakdown;
    }
  ) => { ok: boolean; error?: string };
  deleteWorkOrder: (code: string) => { ok: boolean; error?: string };
  contractorInvoices: ContractorInvoiceEntity[];
  nextContractorInvoiceCode: string;
  createContractorInvoice: (input: {
    orderCode: string;
    contractorId: string;
    contractorRole: "CARPINTERO" | "INSTALADOR";
    contractorDocument: string;
    contractorPhone: string;
    bankInfo: string;
    milestoneId: string;
    milestoneLabel: string;
    concept: string;
    amount: number;
    notes: string;
  }) => { ok: boolean; error?: string; invoice?: ContractorInvoiceEntity };
  updateContractorInvoiceStatus: (
    invoiceId: string,
    status: ContractorInvoiceStatus,
    paymentReference?: string
  ) => { ok: boolean; error?: string };
  deleteContractorInvoice: (invoiceId: string) => {
    ok: boolean;
    error?: string;
  };
  advanceOrderStage: (code: string) => boolean;
  updateClientPaymentStatus: (
    code: string,
    milestoneId: "ANTICIPO_1" | "ANTICIPO_2" | "PAGO_FINAL",
    newStatus: ClientPaymentState
  ) => void;
  addSupplierInvoice: (
    code: string,
    input: {
      supplierId: string;
      invoiceNumber: string;
      description: string;
      date: string;
      amount: number;
    }
  ) => void;
  toggleContractorPayment: (
    code: string,
    role: "CARPINTERO" | "INSTALADOR",
    paymentId: string
  ) => void;
  assignCarpenterToOrder: (orderCode: string, userId: string) => void;
  assignInstallerToOrder: (orderCode: string, userId: string) => void;
  signDigitalCertificate: (
    code: string,
    signerName: string,
    signerDoc: string,
    signatureDataUrl?: string
  ) => void;
  findOrderByPublicToken: (token: string) => {
    order: WorkOrderRecord;
    tenant: Tenant;
  } | null;
  signPublicCertificateByToken: (
    token: string,
    signerName: string,
    signerDoc: string,
    signatureDataUrl?: string
  ) => boolean;
  saveGlobalConfig: (
    newStages: WorkflowStageConfig[],
    newTax: TaxParametersConfig
  ) => void;
  resetSeedData: () => void;
  togglePmoTask: (taskId: string) => void;
  addPmoTask: (input: {
    assignee: string;
    roleTitle: string;
    orderCode: string;
    title: string;
    timeSlot: string;
    priority: "ALTA" | "MEDIA" | "EN_TIEMPO";
  }) => void;
  toggleElearningLesson: (moduleId: string, lessonId: string) => void;
  addLogisticsDispatch: (
    input: Omit<LogisticsDispatchItem, "id" | "tenantId">
  ) => void;
  cycleDispatchStatus: (dispatchId: string) => void;
  createUser: (input: {
    username: string;
    password?: string;
    name: string;
    role: PlatformUserRole;
    email: string;
    phone: string;
    specialty: string;
    active: boolean;
  }) => { ok: boolean; error?: string; user?: PlatformUser };
  updateUser: (
    userId: string,
    input: {
      username: string;
      password?: string;
      name: string;
      role: PlatformUserRole;
      email: string;
      phone: string;
      specialty: string;
      active: boolean;
    }
  ) => { ok: boolean; error?: string };
  toggleUserActive: (userId: string) => { ok: boolean; error?: string };
  deleteUser: (userId: string) => { ok: boolean; error?: string };
}

const AppStoreContext = createContext<AppStoreContextValue | null>(null);

export function AppStoreProvider({ children }: { children: React.ReactNode }) {
  const [isHydrated, setIsHydrated] = useState(false);
  const [tenants, setTenants] = useState<Tenant[]>(INITIAL_TENANTS);
  const [allOrders, setAllOrders] = useState<WorkOrderRecord[]>(() =>
    createSeedWorkOrders()
  );
  const [allUsers, setAllUsers] = useState<PlatformUser[]>(
    INITIAL_PLATFORM_USERS
  );
  const [allTasks, setAllTasks] = useState<PmoDailyTask[]>(
    INITIAL_TASKS_MULTI_TENANT
  );
  const [allSuppliers] = useState<SupplierDirectoryItem[]>(
    INITIAL_SUPPLIERS_MULTI_TENANT
  );
  const [allDispatches, setAllDispatches] =
    useState<LogisticsDispatchItem[]>(INITIAL_DISPATCHES);
  const [allContractorInvoices, setAllContractorInvoices] = useState<
    ContractorInvoiceEntity[]
  >(INITIAL_CONTRACTOR_INVOICES);

  // Mapa de progreso E-Learning por tenantId
  const [elearningByTenant, setElearningByTenant] = useState<
    Record<string, ElearningModuleItem[]>
  >({
    "tenant-daniel": INITIAL_ELEARNING_MODULES,
    "tenant-demo": INITIAL_ELEARNING_MODULES,
  });

  // Sesión autenticada (por defecto Daniel González del Tenant 1 para carga inmediata o persistida en localStorage)
  const [currentUserId, setCurrentUserId] = useState<string | null>("USR-01");
  const [supportTenantId, setSupportTenantId] = useState<string | null>(null);
  const [adminDemoMode, setAdminDemoMode] = useState<boolean>(false);
  const [globalSearchQuery, setGlobalSearchQuery] = useState<string>("");
  const [isNewOrderModalOpen, setIsNewOrderModalOpen] =
    useState<boolean>(false);
  const [supabaseSyncStatus, setSupabaseSyncStatus] = useState<
    "synced" | "saving" | "needs_sql" | "local"
  >(isSupabaseConfigured() ? "saving" : "local");
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const remoteReadyRef = useRef<boolean>(false);
  const remoteSyncTimersRef = useRef<
    Record<string, ReturnType<typeof setTimeout>>
  >({});
  const pendingPayloadsRef = useRef<Record<string, unknown>>({});

  const flushRemoteKey = useCallback((key: string, payload: unknown, keepalive = false) => {
    delete pendingPayloadsRef.current[key];
    void (async () => {
      try {
        const res = await fetch(`${APP_BASE_PATH}/api/store`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ key, payload }),
          keepalive,
        });
        const json = (await res.json()) as {
          ok?: boolean;
          saved?: boolean;
          needsSql?: boolean;
          updatedAt?: string;
          mode?: string;
        };
        if (json.mode === "local") {
          setSupabaseSyncStatus("local");
        } else if (json.needsSql || !res.ok) {
          setSupabaseSyncStatus("needs_sql");
        } else if (json.ok && json.saved) {
          setSupabaseSyncStatus("synced");
          if (json.updatedAt) setLastSyncedAt(json.updatedAt);
        }
      } catch {
        // conservar estado local sin interrumpir la UI
      }
    })();
  }, []);

  useEffect(() => {
    function handleBeforeUnload() {
      if (!remoteReadyRef.current) return;
      const entries = Object.entries(pendingPayloadsRef.current);
      for (const [key, payload] of entries) {
        const t = remoteSyncTimersRef.current[key];
        if (t) clearTimeout(t);
        flushRemoteKey(key, payload, true);
      }
    }
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [flushRemoteKey]);

  const scheduleRemoteSync = useCallback(
    (key: string, payload: unknown) => {
      if (!remoteReadyRef.current) return;
      pendingPayloadsRef.current[key] = payload;
      const prevTimer = remoteSyncTimersRef.current[key];
      if (prevTimer) clearTimeout(prevTimer);
      setSupabaseSyncStatus("saving");
      remoteSyncTimersRef.current[key] = setTimeout(() => {
        delete remoteSyncTimersRef.current[key];
        flushRemoteKey(key, payload, false);
      }, 250);
    },
    [flushRemoteKey]
  );

  useEffect(() => {
    const loadedTenants = loadTenants();
    const loadedOrders = loadWorkOrders();
    const loadedUsers = loadPlatformUsers();
    const loadedInvoices = loadContractorInvoices();
    setTenants(loadedTenants);
    setAllOrders(loadedOrders);
    setAllUsers(loadedUsers);
    setAllContractorInvoices(loadedInvoices);

    try {
      const savedSessionUserId = window.localStorage.getItem(
        AUTH_SESSION_STORAGE_KEY
      );
      if (savedSessionUserId === "LOGGED_OUT") {
        setCurrentUserId(null);
      } else if (
        savedSessionUserId &&
        loadedUsers.some((u) => u.id === savedSessionUserId && u.active)
      ) {
        setCurrentUserId(savedSessionUserId);
      }
      const savedSupportTenant = window.sessionStorage.getItem(
        "dr_project_support_tenant_v5"
      );
      if (
        savedSupportTenant &&
        loadedTenants.some((t) => t.id === savedSupportTenant)
      ) {
        setSupportTenantId(savedSupportTenant);
      }
    } catch {
      // mantener USR-01 por defecto
    }
    setIsHydrated(true);

    // Sincronización bidireccional segura vía /project/api/store (service_role)
    void (async () => {
      try {
        const res = await fetch(`${APP_BASE_PATH}/api/store`, {
          cache: "no-store",
        });
        const json = (await res.json()) as {
          ok?: boolean;
          mode?: string;
          connected?: boolean;
          needsSql?: boolean;
          lastUpdatedAt?: string | null;
          data?: Record<string, unknown>;
        };

        if (json.mode === "local") {
          setSupabaseSyncStatus("local");
          return;
        }
        if (json.needsSql) {
          setSupabaseSyncStatus("needs_sql");
          return;
        }
        if (json.ok && json.connected && json.data) {
          const remote = json.data;
          if (Array.isArray(remote.tenants) && remote.tenants.length > 0) {
            const rt = remote.tenants as Tenant[];
            setTenants(rt);
            saveTenants(rt);
          } else {
            void fetch(`${APP_BASE_PATH}/api/store`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ key: "tenants", payload: loadedTenants }),
            });
          }

          if (Array.isArray(remote.users) && remote.users.length > 0) {
            const ru = remote.users as PlatformUser[];
            setAllUsers(ru);
            savePlatformUsers(ru);
          } else {
            void fetch(`${APP_BASE_PATH}/api/store`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ key: "users", payload: loadedUsers }),
            });
          }

          if (Array.isArray(remote.work_orders)) {
            const ro = remote.work_orders as WorkOrderRecord[];
            setAllOrders(ro);
            saveWorkOrders(ro);
          } else {
            void fetch(`${APP_BASE_PATH}/api/store`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                key: "work_orders",
                payload: loadedOrders,
              }),
            });
          }

          if (Array.isArray(remote.contractor_invoices)) {
            const ri = remote.contractor_invoices as ContractorInvoiceEntity[];
            setAllContractorInvoices(ri);
            saveContractorInvoices(ri);
          }

          if (Array.isArray(remote.tasks)) {
            setAllTasks(remote.tasks as PmoDailyTask[]);
          }

          if (Array.isArray(remote.dispatches)) {
            setAllDispatches(remote.dispatches as LogisticsDispatchItem[]);
          }

          remoteReadyRef.current = true;
          setSupabaseSyncStatus("synced");
          setLastSyncedAt(json.lastUpdatedAt ?? new Date().toISOString());
        }
      } catch {
        setSupabaseSyncStatus("local");
      }
    })();
  }, []);

  // Auto-respaldo continuo en Supabase PostgreSQL ante cualquier cambio
  useEffect(() => {
    scheduleRemoteSync("tenants", tenants);
  }, [tenants, scheduleRemoteSync]);

  useEffect(() => {
    scheduleRemoteSync("users", allUsers);
  }, [allUsers, scheduleRemoteSync]);

  useEffect(() => {
    scheduleRemoteSync("work_orders", allOrders);
  }, [allOrders, scheduleRemoteSync]);

  useEffect(() => {
    scheduleRemoteSync("contractor_invoices", allContractorInvoices);
  }, [allContractorInvoices, scheduleRemoteSync]);

  useEffect(() => {
    scheduleRemoteSync("tasks", allTasks);
  }, [allTasks, scheduleRemoteSync]);

  useEffect(() => {
    scheduleRemoteSync("dispatches", allDispatches);
  }, [allDispatches, scheduleRemoteSync]);

  const currentUser = useMemo(() => {
    if (!currentUserId) return null;
    return allUsers.find((u) => u.id === currentUserId) ?? null;
  }, [allUsers, currentUserId]);

  const currentTenant = useMemo(() => {
    const resolvedTenantId =
      currentUser?.role === "SUPER_ADMIN"
        ? (supportTenantId ?? tenants[0]?.id ?? "tenant-daniel")
        : (currentUser?.tenantId ?? "tenant-daniel");
    return (
      tenants.find((t) => t.id === resolvedTenantId) ??
      tenants[0] ??
      INITIAL_TENANTS[0]!
    );
  }, [tenants, currentUser, supportTenantId]);

  const activeTenantId = currentTenant.id;
  const stagesConfig = currentTenant.configuracionTiempos;
  const taxConfig = currentTenant.configuracionImpuestos;

  const computedStageRanges = useMemo(
    () => computeWorkflowStageRanges(stagesConfig),
    [stagesConfig]
  );

  // Órdenes pertenecientes exclusivamente al tenantId activo
  const tenantOrders = useMemo(
    () =>
      allOrders.filter(
        (o) => (o.tenantId ?? "tenant-daniel") === activeTenantId
      ),
    [allOrders, activeTenantId]
  );

  // Filtrado por rol: Carpintero e Instalador solo ven las OTs de su tenant asignadas a su userId
  const roleScopedOrders = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === "CARPINTERO") {
      return tenantOrders.filter(
        (o) => o.assignedCarpenterId === currentUser.id
      );
    }
    if (currentUser.role === "INSTALADOR") {
      return tenantOrders.filter(
        (o) => o.assignedInstallerId === currentUser.id
      );
    }
    return tenantOrders;
  }, [tenantOrders, currentUser]);

  // Usuarios pertenecientes exclusivamente al tenantId activo
  const tenantUsers = useMemo(() => {
    return allUsers
      .filter((u) => u.tenantId === activeTenantId)
      .map((u) => {
        if (u.role === "CARPINTERO") {
          const assigned = tenantOrders
            .filter((o) => o.assignedCarpenterId === u.id)
            .map((o) => o.code);
          return { ...u, activeOrders: assigned };
        }
        if (u.role === "INSTALADOR") {
          const assigned = tenantOrders
            .filter((o) => o.assignedInstallerId === u.id)
            .map((o) => o.code);
          return { ...u, activeOrders: assigned };
        }
        return {
          ...u,
          activeOrders: tenantOrders.map((o) => o.code),
        };
      });
  }, [allUsers, activeTenantId, tenantOrders]);

  const tenantSuppliers = useMemo(
    () =>
      allSuppliers.filter(
        (s) => (s.tenantId ?? "tenant-daniel") === activeTenantId
      ),
    [allSuppliers, activeTenantId]
  );

  const tenantDispatches = useMemo(
    () => allDispatches.filter((d) => d.tenantId === activeTenantId),
    [allDispatches, activeTenantId]
  );

  const tenantContractorInvoices = useMemo(
    () =>
      allContractorInvoices.filter((inv) => inv.tenantId === activeTenantId),
    [allContractorInvoices, activeTenantId]
  );

  const nextContractorInvoiceCode = useMemo(() => {
    const maxNum = tenantContractorInvoices.reduce((max, inv) => {
      const m = inv.code.match(/(\d+)$/);
      const num = m ? Number(m[1]) : 0;
      return num > max ? num : max;
    }, 0);
    return `CC-${String(maxNum + 1).padStart(3, "0")}`;
  }, [tenantContractorInvoices]);

  const tenantTasks = useMemo(
    () =>
      allTasks.filter(
        (t) => (t.tenantId ?? "tenant-daniel") === activeTenantId
      ),
    [allTasks, activeTenantId]
  );

  const tenantElearningModules = useMemo(
    () => elearningByTenant[activeTenantId] ?? INITIAL_ELEARNING_MODULES,
    [elearningByTenant, activeTenantId]
  );

  const clients: ClientEntity[] = useMemo(
    () =>
      tenantOrders.map((o) => ({
        id: `CLI-${o.tenantId}-${o.code}`,
        tenantId: o.tenantId,
        name: o.clientName,
        document: o.clientDocument,
        address: o.clientAddress,
        phone: o.clientPhone,
        email: o.clientEmail,
      })),
    [tenantOrders]
  );

  const siteReports: SiteReportEntity[] = useMemo(
    () =>
      tenantOrders.map((o) => ({
        id: `ACTA-${o.tenantId}-${o.code}`,
        tenantId: o.tenantId,
        orderCode: o.code,
        fotosFile: o.gates.fase1FotosVisitaFile,
        videoFile: o.gates.fase1VideoVisitaFile,
        planoAxonometricoFile: o.gates.fase1PlanoAxonometricoFile,
        actaTexto: o.gates.fase1ActaObraTexto,
        visitaPreviaValidada: o.gates.fase5VisitaPreviaRectificacion,
        updatedAt: o.saleDate,
      })),
    [tenantOrders]
  );

  const elearningProgress: ElearningProgressEntity[] = useMemo(
    () =>
      tenantElearningModules.map((m) => ({
        id: `ELP-${activeTenantId}-${m.id}`,
        tenantId: activeTenantId,
        userId: currentUser?.id ?? "ANON",
        moduleId: m.id,
        completedLessonIds: m.lessons
          .filter((l) => l.completed)
          .map((l) => l.id),
      })),
    [tenantElearningModules, activeTenantId, currentUser]
  );

  const dashboardMetrics = useMemo(
    () => calculateDashboardMetrics(tenantOrders),
    [tenantOrders]
  );

  const nextOrderMeta = useMemo(() => {
    const maxSeqInTenant = tenantOrders.reduce(
      (max, o) => (o.sequenceNumber > max ? o.sequenceNumber : max),
      0
    );
    const nextSequence = Math.max(
      currentTenant.consecutivoOT,
      maxSeqInTenant + 1
    );
    return {
      nextSequence,
      nextCode: formatOrderCode(nextSequence),
    };
  }, [tenantOrders, currentTenant]);

  function login(identifier: string, passwordInput: string) {
    const cleanId = identifier.trim().toLowerCase();
    const cleanPass = passwordInput.trim();

    if (!cleanId || !cleanPass) {
      return {
        ok: false,
        error: "Ingresa tu usuario o correo electrónico y tu contraseña.",
      };
    }

    const matchedUser = allUsers.find(
      (u) =>
        u.username.toLowerCase() === cleanId ||
        u.email.toLowerCase() === cleanId
    );

    if (!matchedUser) {
      return {
        ok: false,
        error: "Credenciales inválidas. Verifica tu usuario o correo.",
      };
    }

    const expectedPassword = matchedUser.password ?? "Admin2026*";
    if (cleanPass !== expectedPassword) {
      return {
        ok: false,
        error: "Contraseña incorrecta. Verifica tus credenciales.",
      };
    }

    if (!matchedUser.active) {
      return {
        ok: false,
        error:
          "Tu cuenta de usuario se encuentra inactiva. Contacta al Administrador de tu empresa.",
      };
    }

    if (matchedUser.role === "SUPER_ADMIN") {
      setCurrentUserId(matchedUser.id);
      setSupportTenantId(null);
      setAdminDemoMode(false);
      setGlobalSearchQuery("");
      if (typeof window !== "undefined") {
        window.localStorage.setItem(AUTH_SESSION_STORAGE_KEY, matchedUser.id);
        window.sessionStorage.removeItem("dr_project_support_tenant_v5");
      }
      return {
        ok: true,
        user: matchedUser,
        redirectTo: getDefaultRouteForRole("SUPER_ADMIN"),
      };
    }

    const matchedTenant = tenants.find((t) => t.id === matchedUser.tenantId);
    if (!matchedTenant || !matchedTenant.activo) {
      return {
        ok: false,
        error:
          "La empresa asociada a tu cuenta se encuentra suspendida o inactiva. Contacta a soporte de Dr Project.",
      };
    }

    setCurrentUserId(matchedUser.id);
    setSupportTenantId(null);
    setAdminDemoMode(false);
    setGlobalSearchQuery("");
    if (typeof window !== "undefined") {
      window.localStorage.setItem(AUTH_SESSION_STORAGE_KEY, matchedUser.id);
      window.sessionStorage.removeItem("dr_project_support_tenant_v5");
    }

    return {
      ok: true,
      user: matchedUser,
      tenant: matchedTenant,
      redirectTo: getDefaultRouteForRole(matchedUser.role),
    };
  }

  function logout() {
    setCurrentUserId(null);
    setSupportTenantId(null);
    setAdminDemoMode(false);
    setGlobalSearchQuery("");
    if (typeof window !== "undefined") {
      window.localStorage.setItem(AUTH_SESSION_STORAGE_KEY, "LOGGED_OUT");
      window.sessionStorage.removeItem("dr_project_support_tenant_v5");
    }
  }

  function enterSupportMode(tenantId: string) {
    if (currentUser?.role !== "SUPER_ADMIN") return;
    if (!tenants.some((t) => t.id === tenantId)) return;
    setSupportTenantId(tenantId);
    setAdminDemoMode(false);
    setGlobalSearchQuery("");
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem("dr_project_support_tenant_v5", tenantId);
    }
  }

  function exitSupportMode() {
    setSupportTenantId(null);
    setAdminDemoMode(false);
    setGlobalSearchQuery("");
    if (typeof window !== "undefined") {
      window.sessionStorage.removeItem("dr_project_support_tenant_v5");
    }
  }

  function createTenantWithAdmin(input: {
    nombreComercial: string;
    nit: string;
    slug: string;
    plan: TenantPlan;
    adminName: string;
    adminUsername: string;
    adminEmail: string;
    adminPhone: string;
    adminPassword: string;
  }): {
    ok: boolean;
    error?: string;
    tenant?: Tenant;
    adminUser?: PlatformUser;
    credentials?: TenantDeliveryCredentials;
  } {
    if (currentUser?.role !== "SUPER_ADMIN") {
      return {
        ok: false,
        error: "Solo el SuperAdmin puede aprovisionar nuevas empresas.",
      };
    }

    const cleanName = input.nombreComercial.trim();
    const cleanNit = input.nit.trim();
    const cleanSlug = input.slug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-+|-+$/g, "");
    const cleanAdminName = input.adminName.trim();
    const cleanAdminUsername = input.adminUsername.trim().toLowerCase();
    const cleanAdminEmail = input.adminEmail.trim().toLowerCase();
    const cleanAdminPassword = input.adminPassword.trim();

    if (
      !cleanName ||
      !cleanNit ||
      !cleanSlug ||
      !cleanAdminName ||
      !cleanAdminUsername ||
      !cleanAdminEmail ||
      !cleanAdminPassword
    ) {
      return {
        ok: false,
        error:
          "Completa todos los campos obligatorios de la empresa y del Administrador Principal.",
      };
    }

    if (tenants.some((t) => t.slug.toLowerCase() === cleanSlug)) {
      return {
        ok: false,
        error: `El slug "${cleanSlug}" ya está asignado a otra empresa.`,
      };
    }

    if (
      allUsers.some(
        (u) =>
          u.username.toLowerCase() === cleanAdminUsername ||
          u.email.toLowerCase() === cleanAdminEmail
      )
    ) {
      return {
        ok: false,
        error:
          "El usuario (login) o correo del Administrador Principal ya existe en la plataforma.",
      };
    }

    const newTenantId = `tenant-${cleanSlug}-${Date.now().toString().slice(-4)}`;
    const newTenant: Tenant = {
      id: newTenantId,
      slug: cleanSlug,
      nombreComercial: cleanName,
      nit: cleanNit,
      plan: input.plan,
      activo: true,
      configuracionTiempos: DEFAULT_WORKFLOW_STAGES.map((s) => ({ ...s })),
      configuracionImpuestos: {
        ...DEFAULT_TAX_PARAMETERS,
        aiu: { ...DEFAULT_TAX_PARAMETERS.aiu },
      },
      consecutivoOT: 1,
    };

    const newAdmin: PlatformUser = {
      id: `USR-ADM-${Date.now()}`,
      tenantId: newTenantId,
      username: cleanAdminUsername,
      password: cleanAdminPassword,
      name: cleanAdminName,
      role: "ADMINISTRADOR",
      roleLabel: "Administrador",
      email: input.adminEmail.trim(),
      phone: input.adminPhone.trim() || "Sin teléfono",
      specialty: `Administrador Principal — ${cleanName}`,
      active: true,
      activeOrders: [],
      certificationProgressPct: 100,
    };

    setTenants((prev) => {
      const next = [newTenant, ...prev];
      saveTenants(next);
      return next;
    });

    setAllUsers((prev) => {
      const next = [...prev, newAdmin];
      savePlatformUsers(next);
      return next;
    });

    return {
      ok: true,
      tenant: newTenant,
      adminUser: newAdmin,
      credentials: {
        tenantName: newTenant.nombreComercial,
        tenantSlug: newTenant.slug,
        tenantNit: newTenant.nit,
        tenantPlan: newTenant.plan,
        accessUrl: buildPublicLoginUrl(),
        adminName: newAdmin.name,
        adminUsername: newAdmin.username,
        adminEmail: newAdmin.email,
        adminPassword: cleanAdminPassword,
      },
    };
  }

  function updateTenant(
    tenantId: string,
    input: {
      nombreComercial: string;
      nit: string;
      slug: string;
      plan: TenantPlan;
      activo: boolean;
    }
  ): { ok: boolean; error?: string } {
    if (currentUser?.role !== "SUPER_ADMIN") {
      return { ok: false, error: "Acción reservada al SuperAdmin." };
    }
    const cleanSlug = input.slug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-+|-+$/g, "");
    if (!input.nombreComercial.trim() || !input.nit.trim() || !cleanSlug) {
      return {
        ok: false,
        error: "Nombre Comercial, NIT y Slug son obligatorios.",
      };
    }
    if (
      tenants.some(
        (t) => t.id !== tenantId && t.slug.toLowerCase() === cleanSlug
      )
    ) {
      return {
        ok: false,
        error: `El slug "${cleanSlug}" ya está siendo usado por otra empresa.`,
      };
    }

    setTenants((prev) => {
      const next = prev.map((t) =>
        t.id === tenantId
          ? {
              ...t,
              nombreComercial: input.nombreComercial.trim(),
              nit: input.nit.trim(),
              slug: cleanSlug,
              plan: input.plan,
              activo: input.activo,
            }
          : t
      );
      saveTenants(next);
      return next;
    });

    return { ok: true };
  }

  function toggleTenantActive(tenantId: string): { ok: boolean; error?: string } {
    if (currentUser?.role !== "SUPER_ADMIN") {
      return { ok: false, error: "Acción reservada al SuperAdmin." };
    }
    setTenants((prev) => {
      const next = prev.map((t) =>
        t.id === tenantId ? { ...t, activo: !t.activo } : t
      );
      saveTenants(next);
      return next;
    });
    return { ok: true };
  }

  function createTenantAdmin(
    tenantId: string,
    input: {
      name: string;
      username: string;
      email: string;
      phone: string;
      password: string;
      active: boolean;
    }
  ): { ok: boolean; error?: string; user?: PlatformUser } {
    if (currentUser?.role !== "SUPER_ADMIN") {
      return {
        ok: false,
        error: "Solo el SuperAdmin puede crear Administradores de empresa.",
      };
    }
    const targetTenant = tenants.find((t) => t.id === tenantId);
    if (!targetTenant) {
      return { ok: false, error: "Selecciona una empresa válida." };
    }

    const cleanUsername = input.username.trim().toLowerCase();
    const cleanEmail = input.email.trim().toLowerCase();
    const cleanPassword = input.password.trim();
    if (!input.name.trim() || !cleanUsername || !cleanEmail || !cleanPassword) {
      return {
        ok: false,
        error: "Nombre, usuario, correo y contraseña inicial son obligatorios.",
      };
    }
    if (
      allUsers.some(
        (u) =>
          u.username.toLowerCase() === cleanUsername ||
          u.email.toLowerCase() === cleanEmail
      )
    ) {
      return {
        ok: false,
        error: "El usuario (login) o correo ya está registrado en la plataforma.",
      };
    }

    const created: PlatformUser = {
      id: `USR-ADM-${Date.now()}`,
      tenantId,
      username: cleanUsername,
      password: cleanPassword,
      name: input.name.trim(),
      role: "ADMINISTRADOR",
      roleLabel: "Administrador",
      email: input.email.trim(),
      phone: input.phone.trim() || "Sin teléfono",
      specialty: `Administrador — ${targetTenant.nombreComercial}`,
      active: input.active,
      activeOrders: [],
      certificationProgressPct: 100,
    };

    setAllUsers((prev) => {
      const next = [...prev, created];
      savePlatformUsers(next);
      return next;
    });

    return { ok: true, user: created };
  }

  function updatePlatformUserAsSuperAdmin(
    userId: string,
    input: {
      name?: string;
      username?: string;
      email?: string;
      phone?: string;
      password?: string;
      active?: boolean;
      tenantId?: string;
    }
  ): { ok: boolean; error?: string } {
    if (currentUser?.role !== "SUPER_ADMIN") {
      return { ok: false, error: "Acción reservada al SuperAdmin." };
    }
    const target = allUsers.find((u) => u.id === userId);
    if (!target) {
      return { ok: false, error: "Usuario no encontrado." };
    }

    const nextUsername = (input.username ?? target.username).trim().toLowerCase();
    const nextEmail = (input.email ?? target.email).trim().toLowerCase();

    if (!nextUsername || !nextEmail) {
      return { ok: false, error: "Usuario y correo no pueden estar vacíos." };
    }

    const duplicate = allUsers.find(
      (u) =>
        u.id !== userId &&
        (u.username.toLowerCase() === nextUsername ||
          u.email.toLowerCase() === nextEmail)
    );
    if (duplicate) {
      return {
        ok: false,
        error: "Ese usuario (login) o correo ya pertenece a otra cuenta.",
      };
    }

    if (userId === currentUser.id && input.active === false) {
      return {
        ok: false,
        error: "No puedes desactivar la cuenta SuperAdmin activa.",
      };
    }

    setAllUsers((prev) => {
      const next = prev.map((u) => {
        if (u.id !== userId) return u;
        return {
          ...u,
          name: input.name !== undefined ? input.name.trim() : u.name,
          username: nextUsername,
          email: input.email !== undefined ? input.email.trim() : u.email,
          phone: input.phone !== undefined ? input.phone.trim() : u.phone,
          password:
            input.password && input.password.trim()
              ? input.password.trim()
              : u.password,
          active: input.active !== undefined ? input.active : u.active,
          tenantId:
            input.tenantId !== undefined && u.role !== "SUPER_ADMIN"
              ? input.tenantId
              : u.tenantId,
        };
      });
      savePlatformUsers(next);
      return next;
    });

    return { ok: true };
  }

  function hasPermission(permission: PermissionKey): boolean {
    return roleHasPermission(currentUser?.role, permission);
  }

  function updateOrderByCode(
    code: string,
    updater: (order: WorkOrderRecord) => WorkOrderRecord
  ) {
    setAllOrders((prev) => {
      const updated = prev.map((item) =>
        item.code === code &&
        (item.tenantId ?? "tenant-daniel") === activeTenantId
          ? updater(item)
          : item
      );
      saveWorkOrders(updated);
      return updated;
    });
  }

  function assignCarpenterToOrder(orderCode: string, userId: string) {
    updateOrderByCode(orderCode, (o) => ({
      ...o,
      assignedCarpenterId: userId,
    }));
  }

  function assignInstallerToOrder(orderCode: string, userId: string) {
    updateOrderByCode(orderCode, (o) => ({
      ...o,
      assignedInstallerId: userId,
    }));
  }

  function createUser(input: {
    username: string;
    password?: string;
    name: string;
    role: PlatformUserRole;
    email: string;
    phone: string;
    specialty: string;
    active: boolean;
  }): { ok: boolean; error?: string; user?: PlatformUser } {
    const cleanUsername = input.username.trim().toLowerCase();
    const cleanEmail = input.email.trim().toLowerCase();

    if (!cleanUsername || !cleanEmail || !input.name.trim()) {
      return {
        ok: false,
        error: "Nombre completo, Usuario (login) y Correo son obligatorios.",
      };
    }

    if (!input.password || !input.password.trim()) {
      return {
        ok: false,
        error: "La contraseña es obligatoria al crear un nuevo usuario.",
      };
    }

    if (
      currentUser?.role !== "SUPER_ADMIN" &&
      !COMPANY_OPERATIONAL_ROLES.includes(input.role)
    ) {
      return {
        ok: false,
        error:
          "Como Administrador de empresa solo puedes crear roles operativos (Asistente, Carpintero o Instalador).",
      };
    }

    const duplicate = allUsers.find(
      (u) =>
        u.username.toLowerCase() === cleanUsername ||
        u.email.toLowerCase() === cleanEmail
    );
    if (duplicate) {
      return {
        ok: false,
        error:
          "Ya existe un usuario con ese nombre de usuario (login) o correo electrónico.",
      };
    }

    const newUser: PlatformUser = {
      id: `USR-${Date.now()}`,
      tenantId: activeTenantId,
      username: cleanUsername,
      password: input.password.trim(),
      name: input.name.trim(),
      role: input.role,
      roleLabel: ROLE_META[input.role].label,
      email: input.email.trim(),
      phone: input.phone.trim(),
      specialty: input.specialty.trim() || ROLE_META[input.role].label,
      active: input.active,
      activeOrders: [],
      certificationProgressPct: 100,
    };

    setAllUsers((prev) => {
      const next = [...prev, newUser];
      savePlatformUsers(next);
      return next;
    });

    return { ok: true, user: newUser };
  }

  function updateUser(
    userId: string,
    input: {
      username: string;
      password?: string;
      name: string;
      role: PlatformUserRole;
      email: string;
      phone: string;
      specialty: string;
      active: boolean;
    }
  ): { ok: boolean; error?: string } {
    if (userId === currentUser?.id && !input.active) {
      return {
        ok: false,
        error:
          "No puedes desactivar tu propio usuario Administrador con sesión activa.",
      };
    }

    const targetExistingUser = allUsers.find((u) => u.id === userId);
    let safeRole = input.role;
    if (currentUser?.role !== "SUPER_ADMIN") {
      if (userId === currentUser?.id) {
        safeRole = currentUser.role;
      } else if (
        targetExistingUser?.role === "ADMINISTRADOR" ||
        !COMPANY_OPERATIONAL_ROLES.includes(input.role)
      ) {
        return {
          ok: false,
          error:
            "Como Administrador solo puedes asignar roles operativos (Asistente, Carpintero o Instalador).",
        };
      }
    }

    const cleanUsername = input.username.trim().toLowerCase();
    const cleanEmail = input.email.trim().toLowerCase();

    const duplicate = allUsers.find(
      (u) =>
        u.id !== userId &&
        (u.username.toLowerCase() === cleanUsername ||
          u.email.toLowerCase() === cleanEmail)
    );
    if (duplicate) {
      return {
        ok: false,
        error: "El usuario (login) o correo ya está en uso por otro registro.",
      };
    }

    setAllUsers((prev) => {
      const next = prev.map((u) => {
        if (u.id !== userId || u.tenantId !== activeTenantId) return u;
        return {
          ...u,
          username: cleanUsername,
          password:
            input.password && input.password.trim()
              ? input.password.trim()
              : u.password,
          name: input.name.trim(),
          role: safeRole,
          roleLabel: ROLE_META[safeRole].label,
          email: input.email.trim(),
          phone: input.phone.trim(),
          specialty: input.specialty.trim(),
          active: input.active,
        };
      });
      savePlatformUsers(next);
      return next;
    });

    return { ok: true };
  }

  function toggleUserActive(userId: string): { ok: boolean; error?: string } {
    if (userId === currentUser?.id) {
      return {
        ok: false,
        error:
          "Seguridad RBAC: un Administrador no puede desactivarse a sí mismo.",
      };
    }

    setAllUsers((prev) => {
      const next = prev.map((u) =>
        u.id === userId && u.tenantId === activeTenantId
          ? { ...u, active: !u.active }
          : u
      );
      savePlatformUsers(next);
      return next;
    });

    return { ok: true };
  }

  function deleteUser(userId: string): { ok: boolean; error?: string } {
    if (userId === currentUser?.id) {
      return {
        ok: false,
        error:
          "Seguridad RBAC: un Administrador no puede eliminarse a sí mismo.",
      };
    }

    setAllUsers((prev) => {
      const next = prev.filter(
        (u) => !(u.id === userId && u.tenantId === activeTenantId)
      );
      savePlatformUsers(next);
      return next;
    });

    return { ok: true };
  }

  function createWorkOrder(input: CreateWorkOrderInput): WorkOrderRecord {
    const { nextSequence, nextCode } = nextOrderMeta;
    const schedule = calculateDeliveryPromise(input.saleDate, stagesConfig);
    const valuation = calculateContractValue(
      input.valorBase,
      input.taxRegime,
      taxConfig
    );
    const contractorMilestones = buildContractorMilestones(
      input.costosProyectados.fabricacionCarpintero,
      input.costosProyectados.instalacionInstalador
    );

    const ant1Amount = Math.round(
      input.valorBase * (input.anticipo1Pct / 100)
    );
    const ant2Amount = input.hasSecondAdvance
      ? Math.round(input.valorBase * (input.anticipo2Pct / 100))
      : 0;
    const finalAmount = Math.max(0, input.valorBase - ant1Amount - ant2Amount);

    const stageLabels: Record<SecondAdvanceTriggerStage, string> = {
      1: "Al finalizar Visita 0 (Fase 1)",
      2: "Al aprobar Desarrollo (Fase 2)",
      3: "En Compras y Logística (Fase 3)",
      4: "En Fabricación / Carpintero (Fase 4)",
    };

    const firstActiveCarpenter =
      tenantUsers.find((u) => u.role === "CARPINTERO" && u.active)?.id ?? "";
    const firstActiveInstaller =
      tenantUsers.find((u) => u.role === "INSTALADOR" && u.active)?.id ?? "";

    const now = new Date();
    const timestamp = `${formatISODate(now)} ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    const token = `${activeTenantId}-${nextCode.toLowerCase()}`;

    const created: WorkOrderRecord = {
      id: `WO-${activeTenantId}-${nextSequence}`,
      tenantId: activeTenantId,
      certificateToken: token,
      code: nextCode,
      sequenceNumber: nextSequence,
      createdAt: now.toISOString(),
      clientName: input.clientName.trim(),
      clientDocument: input.clientDocument.trim(),
      clientAddress:
        input.clientAddress.trim() || "Dirección por confirmar en Visita 0",
      clientPhone: input.clientPhone.trim() || "Pendiente",
      clientEmail: input.clientEmail.trim(),
      saleDate: input.saleDate,
      deliveryDate: schedule.fechaEntrega,
      productPackage: input.productPackage.trim(),
      observations: input.observations.trim(),
      taxRegime: input.taxRegime,
      valorBase: input.valorBase,
      impuestoMonto: valuation.impuestoTotal,
      valorTotalContrato: valuation.valorTotalContrato,
      hasSecondAdvance: input.hasSecondAdvance,
      secondAdvanceStage: input.anticipo2Stage,
      paymentMilestones: [
        {
          id: "ANTICIPO_1",
          label: `Anticipo de Inicio (${input.anticipo1Pct}%)`,
          percentage: input.anticipo1Pct,
          amount: ant1Amount,
          triggerStage: 0,
          triggerDescription: "Al firmar contrato (Fase 0)",
          enabled: true,
          status: "PENDIENTE",
          invoiceNumber: "",
          invoiceFile: "",
          invoicedAt: "",
          paymentSupportFile: "",
          paidAt: "",
        },
        {
          id: "ANTICIPO_2",
          label: `Segundo Anticipo de Avance (${input.hasSecondAdvance ? input.anticipo2Pct : 0}%)`,
          percentage: input.hasSecondAdvance ? input.anticipo2Pct : 0,
          amount: ant2Amount,
          triggerStage: input.anticipo2Stage,
          triggerDescription: input.hasSecondAdvance
            ? stageLabels[input.anticipo2Stage]
            : "No aplica",
          enabled: input.hasSecondAdvance,
          status: "PENDIENTE",
          invoiceNumber: "",
          invoiceFile: "",
          invoicedAt: "",
          paymentSupportFile: "",
          paidAt: "",
        },
        {
          id: "PAGO_FINAL",
          label: `Pago Final Contra Entrega (${input.pagoFinalPct}%)`,
          percentage: input.pagoFinalPct,
          amount: finalAmount,
          triggerStage: 5,
          triggerDescription: "Contra entrega e instalación (Fase 5)",
          enabled: true,
          status: "PENDIENTE",
          invoiceNumber: "",
          invoiceFile: "",
          invoicedAt: "",
          paymentSupportFile: "",
          paidAt: "",
        },
      ],
      costosProyectados: { ...input.costosProyectados },
      costosRealesBase: { ...input.costosProyectados },
      supplierInvoices: [],
      assignedCarpenterId: firstActiveCarpenter,
      assignedInstallerId: firstActiveInstaller,
      carpenterPayments: contractorMilestones.carpenterPayments,
      installerPayments: contractorMilestones.installerPayments,
      currentStage: 0,
      scheduleAlert: "EN_TIEMPO",
      gates: {
        fase0ContratoFirmadoFile: input.fase0ContratoFirmadoFile.trim(),
        fase0CopiaOtEnviadaCliente: input.fase0CopiaOtEnviadaCliente,
        fase1FotosVisitaFile: "",
        fase1VideoVisitaFile: "",
        fase1PlanoAxonometricoFile: "",
        fase1ActaObraTexto: "",
        fase2RenderFile: "",
        fase2PlanosCorteFile: "",
        fase2ListadoInsumosFile: "",
        fase4AvanceFabricacionPct: 0,
        fase5VisitaPreviaRectificacion: false,
        fase5AvanceInstalacionPct: 0,
        fase5CertificadoUrl: buildPublicCertificateUrl(token),
        fase5CertificadoFirmadoCliente: false,
        fase5CertificadoFirmadoPor: "",
        fase5CertificadoFirmadoCedula: "",
        fase5CertificadoFirmadoFecha: "",
        fase6PostventaSolicitada: false,
        fase6PostventaDetalle: "",
      },
      notifications: [
        {
          id: `NOTIF-${Date.now()}`,
          timestamp,
          recipientEmail: input.clientEmail.trim(),
          recipientName: input.clientName.trim(),
          fromStage: null,
          toStage: 0,
          subject: `[${currentTenant.nombreComercial} · ${nextCode}] Creación de Orden`,
          summary: `Se ha creado la orden ${nextCode} con fecha de entrega prometida ${schedule.fechaEntrega}.`,
        },
      ],
    };

    const nextOrders = [created, ...allOrders];
    setAllOrders(nextOrders);
    saveWorkOrders(nextOrders);

    // Incrementar el consecutivoOT independiente del tenant activo
    setTenants((prev) => {
      const updated = prev.map((t) =>
        t.id === activeTenantId
          ? { ...t, consecutivoOT: nextSequence + 1 }
          : t
      );
      saveTenants(updated);
      return updated;
    });

    return created;
  }

  function editWorkOrder(
    code: string,
    input: {
      clientName: string;
      clientDocument: string;
      clientAddress: string;
      clientPhone: string;
      clientEmail: string;
      saleDate: string;
      productPackage: string;
      observations: string;
      taxRegime: TaxRegime;
      valorBase: number;
      anticipo1Pct: number;
      hasSecondAdvance: boolean;
      anticipo2Pct: number;
      anticipo2Stage: SecondAdvanceTriggerStage;
      pagoFinalPct: number;
      costosProyectados: ProjectCostsBreakdown;
    }
  ): { ok: boolean; error?: string } {
    const target = tenantOrders.find((o) => o.code === code);
    if (!target) {
      return { ok: false, error: "Orden de trabajo no encontrada." };
    }
    const pctSum =
      input.anticipo1Pct +
      (input.hasSecondAdvance ? input.anticipo2Pct : 0) +
      input.pagoFinalPct;
    if (Math.round(pctSum * 100) / 100 !== 100) {
      return {
        ok: false,
        error: `La forma de pago debe sumar exactamente 100% (actual: ${pctSum}%).`,
      };
    }

    const schedule = calculateDeliveryPromise(input.saleDate, stagesConfig);
    const valuation = calculateContractValue(
      input.valorBase,
      input.taxRegime,
      taxConfig
    );
    const ant1Amount = Math.round(
      input.valorBase * (input.anticipo1Pct / 100)
    );
    const ant2Amount = input.hasSecondAdvance
      ? Math.round(input.valorBase * (input.anticipo2Pct / 100))
      : 0;
    const finalAmount = Math.max(0, input.valorBase - ant1Amount - ant2Amount);

    const stageLabels: Record<SecondAdvanceTriggerStage, string> = {
      1: "Al finalizar Visita 0 (Fase 1)",
      2: "Al aprobar Desarrollo (Fase 2)",
      3: "En Compras y Logística (Fase 3)",
      4: "En Fabricación / Carpintero (Fase 4)",
    };

    updateOrderByCode(code, (order) => ({
      ...order,
      clientName: input.clientName.trim(),
      clientDocument: input.clientDocument.trim(),
      clientAddress: input.clientAddress.trim(),
      clientPhone: input.clientPhone.trim(),
      clientEmail: input.clientEmail.trim(),
      saleDate: input.saleDate,
      deliveryDate: schedule.fechaEntrega,
      productPackage: input.productPackage.trim(),
      observations: input.observations.trim(),
      taxRegime: input.taxRegime,
      valorBase: input.valorBase,
      impuestoMonto: valuation.impuestoTotal,
      valorTotalContrato: valuation.valorTotalContrato,
      hasSecondAdvance: input.hasSecondAdvance,
      secondAdvanceStage: input.anticipo2Stage,
      costosProyectados: { ...input.costosProyectados },
      paymentMilestones: order.paymentMilestones.map((m) => {
        if (m.id === "ANTICIPO_1") {
          return {
            ...m,
            label: `Anticipo de Inicio (${input.anticipo1Pct}%)`,
            percentage: input.anticipo1Pct,
            amount: ant1Amount,
          };
        }
        if (m.id === "ANTICIPO_2") {
          return {
            ...m,
            label: `Segundo Anticipo de Avance (${input.hasSecondAdvance ? input.anticipo2Pct : 0}%)`,
            percentage: input.hasSecondAdvance ? input.anticipo2Pct : 0,
            amount: ant2Amount,
            triggerStage: input.anticipo2Stage,
            triggerDescription: input.hasSecondAdvance
              ? stageLabels[input.anticipo2Stage]
              : "No aplica",
            enabled: input.hasSecondAdvance,
          };
        }
        return {
          ...m,
          label: `Pago Final Contra Entrega (${input.pagoFinalPct}%)`,
          percentage: input.pagoFinalPct,
          amount: finalAmount,
        };
      }),
      carpenterPayments: order.carpenterPayments.map((p) => ({
        ...p,
        amount: Math.round(
          input.costosProyectados.fabricacionCarpintero *
            (p.percentageOfRoleCost / 100)
        ),
      })),
      installerPayments: order.installerPayments.map((p) => ({
        ...p,
        amount: Math.round(
          input.costosProyectados.instalacionInstalador *
            (p.percentageOfRoleCost / 100)
        ),
      })),
    }));

    return { ok: true };
  }

  function deleteWorkOrder(code: string): { ok: boolean; error?: string } {
    if (
      currentUser?.role !== "ADMINISTRADOR" &&
      currentUser?.role !== "SUPER_ADMIN"
    ) {
      return {
        ok: false,
        error: "Solo un Administrador o SuperAdmin puede eliminar una Orden de Trabajo.",
      };
    }

    const target = tenantOrders.find((o) => o.code === code);
    if (!target) {
      return { ok: false, error: "Orden de trabajo no encontrada." };
    }

    // Limpiar anexos en Supabase Storage si existen
    const storagePaths: string[] = [];
    for (const photo of target.gates.fase1FotosVisitaFiles ?? []) {
      if (photo.storagePath) storagePaths.push(photo.storagePath);
    }
    if (target.gates.fase1VideoVisitaMedia?.storagePath) {
      storagePaths.push(target.gates.fase1VideoVisitaMedia.storagePath);
    }
    if (target.gates.fase1PlanoAxonometricoMedia?.storagePath) {
      storagePaths.push(target.gates.fase1PlanoAxonometricoMedia.storagePath);
    }
    if (target.gates.fase1ActaObraMedia?.storagePath) {
      storagePaths.push(target.gates.fase1ActaObraMedia.storagePath);
    }
    if (storagePaths.length > 0) {
      void deleteProjectFiles(storagePaths);
    }

    setAllOrders((prev) => {
      const next = prev.filter(
        (o) =>
          !(
            o.code === code &&
            (o.tenantId ?? "tenant-daniel") === activeTenantId
          )
      );
      saveWorkOrders(next);
      return next;
    });

    setAllContractorInvoices((prev) => {
      const next = prev.filter(
        (inv) => !(inv.orderCode === code && inv.tenantId === activeTenantId)
      );
      saveContractorInvoices(next);
      return next;
    });

    return { ok: true };
  }

  function createContractorInvoice(input: {
    orderCode: string;
    contractorId: string;
    contractorRole: "CARPINTERO" | "INSTALADOR";
    contractorDocument: string;
    contractorPhone: string;
    bankInfo: string;
    milestoneId: string;
    milestoneLabel: string;
    concept: string;
    amount: number;
    notes: string;
  }): { ok: boolean; error?: string; invoice?: ContractorInvoiceEntity } {
    const contractor = tenantUsers.find((u) => u.id === input.contractorId);
    if (!contractor) {
      return { ok: false, error: "Selecciona un contratista válido." };
    }
    if (!input.orderCode || input.amount <= 0) {
      return {
        ok: false,
        error: "Selecciona una Orden de Trabajo y un valor mayor a $0.",
      };
    }

    const created: ContractorInvoiceEntity = {
      id: `CC-${Date.now()}`,
      tenantId: activeTenantId,
      code: nextContractorInvoiceCode,
      orderCode: input.orderCode,
      contractorId: contractor.id,
      contractorName: contractor.name,
      contractorRole: input.contractorRole,
      contractorDocument: input.contractorDocument.trim() || "Por confirmar",
      contractorPhone: input.contractorPhone.trim() || contractor.phone,
      bankInfo: input.bankInfo.trim() || "Cuenta bancaria por confirmar",
      milestoneId: input.milestoneId,
      milestoneLabel: input.milestoneLabel,
      concept:
        input.concept.trim() ||
        `${input.milestoneLabel} — ${input.orderCode}`,
      amount: Math.round(input.amount),
      status: "RADICADA",
      issuedAt: formatISODate(new Date()),
      paidAt: "",
      paymentReference: "",
      notes: input.notes.trim(),
    };

    setAllContractorInvoices((prev) => {
      const next = [created, ...prev];
      saveContractorInvoices(next);
      return next;
    });

    return { ok: true, invoice: created };
  }

  function updateContractorInvoiceStatus(
    invoiceId: string,
    status: ContractorInvoiceStatus,
    paymentReference?: string
  ): { ok: boolean; error?: string } {
    if (status === "PAGADA" && !hasPermission("APPROVE_FINAL_PAYMENTS")) {
      return {
        ok: false,
        error: "Solo un Administrador puede aprobar y marcar como pagada una cuenta de cobro.",
      };
    }

    const target = tenantContractorInvoices.find((i) => i.id === invoiceId);
    if (!target) {
      return { ok: false, error: "Cuenta de cobro no encontrada." };
    }

    const today = formatISODate(new Date());
    setAllContractorInvoices((prev) => {
      const next = prev.map((inv) => {
        if (inv.id !== invoiceId || inv.tenantId !== activeTenantId) return inv;
        return {
          ...inv,
          status,
          paidAt: status === "PAGADA" ? inv.paidAt || today : "",
          paymentReference:
            status === "PAGADA"
              ? paymentReference?.trim() ||
                inv.paymentReference ||
                `Egreso ${inv.code}`
              : inv.paymentReference,
        };
      });
      saveContractorInvoices(next);
      return next;
    });

    // Sincronizar automáticamente el hito del contratista en la OT al marcar PAGADA
    if (target.milestoneId) {
      updateOrderByCode(target.orderCode, (order) => {
        const nextStatus = status === "PAGADA" ? "PAGADO" : "PENDIENTE";
        if (target.contractorRole === "CARPINTERO") {
          return {
            ...order,
            carpenterPayments: order.carpenterPayments.map((p) =>
              p.id === target.milestoneId
                ? {
                    ...p,
                    status: nextStatus,
                    paidAt: nextStatus === "PAGADO" ? today : "",
                    supportReference:
                      nextStatus === "PAGADO"
                        ? paymentReference?.trim() || `Cuenta ${target.code}`
                        : "",
                  }
                : p
            ),
          };
        }
        return {
          ...order,
          installerPayments: order.installerPayments.map((p) =>
            p.id === target.milestoneId
              ? {
                  ...p,
                  status: nextStatus,
                  paidAt: nextStatus === "PAGADO" ? today : "",
                  supportReference:
                    nextStatus === "PAGADO"
                      ? paymentReference?.trim() || `Cuenta ${target.code}`
                      : "",
                }
              : p
          ),
        };
      });
    }

    return { ok: true };
  }

  function deleteContractorInvoice(invoiceId: string): {
    ok: boolean;
    error?: string;
  } {
    setAllContractorInvoices((prev) => {
      const next = prev.filter(
        (inv) => !(inv.id === invoiceId && inv.tenantId === activeTenantId)
      );
      saveContractorInvoices(next);
      return next;
    });
    return { ok: true };
  }

  function advanceOrderStage(code: string): boolean {
    const target = tenantOrders.find((o) => o.code === code);
    if (!target) return false;
    const validation = validateStageAdvancement(target, stagesConfig);
    if (!validation.canAdvance || validation.nextStage === null) return false;

    const nextStage = validation.nextStage;
    const stageName = validation.nextStageName;
    const now = new Date();
    const timestamp = `${formatISODate(now)} ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

    updateOrderByCode(code, (order) => ({
      ...order,
      currentStage: nextStage,
      scheduleAlert: "EN_TIEMPO",
      notifications: [
        {
          id: `NOTIF-${Date.now()}`,
          timestamp,
          recipientEmail: order.clientEmail,
          recipientName: order.clientName,
          fromStage: order.currentStage,
          toStage: nextStage,
          subject: `[${currentTenant.nombreComercial} · ${order.code}] Avance a Estado ${nextStage}: ${stageName}`,
          summary: `Notificación automática enviada a ${order.clientEmail}: Requisitos de Estado ${order.currentStage} validados al 100%. La orden pasa a ${stageName}.`,
        },
        ...order.notifications,
      ],
    }));
    return true;
  }

  function updateClientPaymentStatus(
    code: string,
    milestoneId: "ANTICIPO_1" | "ANTICIPO_2" | "PAGO_FINAL",
    newStatus: ClientPaymentState
  ) {
    const today = "2026-11-23";
    updateOrderByCode(code, (order) => ({
      ...order,
      paymentMilestones: order.paymentMilestones.map((m) => {
        if (m.id !== milestoneId) return m;
        if (newStatus === "PENDIENTE") {
          return { ...m, status: "PENDIENTE" };
        }
        if (newStatus === "FACTURADO") {
          return {
            ...m,
            status: "FACTURADO",
            invoiceNumber:
              m.invoiceNumber || `FE-${2150 + order.sequenceNumber}`,
            invoiceFile: m.invoiceFile || `Factura_${order.code}_${m.id}.pdf`,
            invoicedAt: m.invoicedAt || today,
          };
        }
        return {
          ...m,
          status: "COBRADO",
          invoiceNumber: m.invoiceNumber || `FE-${2150 + order.sequenceNumber}`,
          invoiceFile: m.invoiceFile || `Factura_${order.code}_${m.id}.pdf`,
          invoicedAt: m.invoicedAt || today,
          paymentSupportFile:
            m.paymentSupportFile || `Soporte_Pago_${order.code}_${m.id}.pdf`,
          paidAt: m.paidAt || today,
        };
      }),
    }));
  }

  function addSupplierInvoice(
    code: string,
    input: {
      supplierId: string;
      invoiceNumber: string;
      description: string;
      date: string;
      amount: number;
    }
  ) {
    const supplier =
      tenantSuppliers.find((s) => s.id === input.supplierId) ??
      tenantSuppliers[0]!;
    const newInvoice: SupplierInvoice = {
      id: `INV-${Date.now()}`,
      tenantId: activeTenantId,
      supplierId: supplier.id,
      supplierName: supplier.name,
      invoiceNumber: input.invoiceNumber.trim(),
      description:
        input.description.trim() || `Compra de insumos (${supplier.category})`,
      date: input.date,
      amount: Math.max(0, Math.round(input.amount)),
    };

    updateOrderByCode(code, (order) => {
      const updatedInvoices = [...order.supplierInvoices, newInvoice];
      const totalInvoices = updatedInvoices.reduce(
        (sum, item) => sum + item.amount,
        0
      );
      return {
        ...order,
        supplierInvoices: updatedInvoices,
        costosRealesBase: {
          ...order.costosRealesBase,
          materiasPrimas: totalInvoices,
        },
      };
    });
  }

  function toggleContractorPayment(
    code: string,
    role: "CARPINTERO" | "INSTALADOR",
    paymentId: string
  ) {
    if (!hasPermission("APPROVE_FINAL_PAYMENTS")) {
      return;
    }
    const today = "2026-11-23";
    updateOrderByCode(code, (order) => {
      if (role === "CARPINTERO") {
        return {
          ...order,
          carpenterPayments: order.carpenterPayments.map((p) => {
            if (p.id !== paymentId) return p;
            const nextStatus = p.status === "PAGADO" ? "PENDIENTE" : "PAGADO";
            return {
              ...p,
              status: nextStatus,
              paidAt: nextStatus === "PAGADO" ? today : "",
              supportReference:
                nextStatus === "PAGADO"
                  ? `Comprobante Egreso Carpintería ${order.code}`
                  : "",
            };
          }),
        };
      }
      return {
        ...order,
        installerPayments: order.installerPayments.map((p) => {
          if (p.id !== paymentId) return p;
          const nextStatus = p.status === "PAGADO" ? "PENDIENTE" : "PAGADO";
          return {
            ...p,
            status: nextStatus,
            paidAt: nextStatus === "PAGADO" ? today : "",
            supportReference:
              nextStatus === "PAGADO"
                ? `Comprobante Egreso Instalación ${order.code}`
                : "",
          };
        }),
      };
    });
  }

  function signDigitalCertificate(
    code: string,
    signerName: string,
    signerDoc: string,
    signatureDataUrl?: string
  ) {
    const now = new Date();
    const timestamp = `${formatISODate(now)} ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

    updateOrderByCode(code, (order) => ({
      ...order,
      gates: {
        ...order.gates,
        fase5CertificadoFirmadoCliente: true,
        fase5CertificadoFirmadoPor: signerName.trim() || order.clientName,
        fase5CertificadoFirmadoCedula: signerDoc.trim() || order.clientDocument,
        fase5CertificadoFirmadoFecha: timestamp,
        fase5CertificadoFirmaImagen:
          signatureDataUrl ?? order.gates.fase5CertificadoFirmaImagen,
      },
    }));
  }

  function findOrderByPublicToken(token: string): {
    order: WorkOrderRecord;
    tenant: Tenant;
  } | null {
    const cleanToken = decodeURIComponent(token).trim().toLowerCase();
    const foundOrder = allOrders.find(
      (o) =>
        (o.certificateToken &&
          o.certificateToken.toLowerCase() === cleanToken) ||
        o.gates.fase5CertificadoUrl.toLowerCase().endsWith(cleanToken) ||
        o.code.toLowerCase() === cleanToken
    );
    if (!foundOrder) return null;
    const foundTenant =
      tenants.find((t) => t.id === foundOrder.tenantId) ?? INITIAL_TENANTS[0]!;
    return { order: foundOrder, tenant: foundTenant };
  }

  function signPublicCertificateByToken(
    token: string,
    signerName: string,
    signerDoc: string,
    signatureDataUrl?: string
  ): boolean {
    const match = findOrderByPublicToken(token);
    if (!match) return false;

    const now = new Date();
    const timestamp = `${formatISODate(now)} ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

    setAllOrders((prev) => {
      const updated = prev.map((item) =>
        item.code === match.order.code && item.tenantId === match.order.tenantId
          ? {
              ...item,
              gates: {
                ...item.gates,
                fase5CertificadoFirmadoCliente: true,
                fase5CertificadoFirmadoPor:
                  signerName.trim() || item.clientName,
                fase5CertificadoFirmadoCedula:
                  signerDoc.trim() || item.clientDocument,
                fase5CertificadoFirmadoFecha: timestamp,
                fase5CertificadoFirmaImagen:
                  signatureDataUrl ?? item.gates.fase5CertificadoFirmaImagen,
              },
            }
          : item
      );
      saveWorkOrders(updated);
      return updated;
    });
    return true;
  }

  function saveGlobalConfig(
    newStages: WorkflowStageConfig[],
    newTax: TaxParametersConfig
  ) {
    setTenants((prev) => {
      const updated = prev.map((t) =>
        t.id === activeTenantId
          ? {
              ...t,
              configuracionTiempos: newStages,
              configuracionImpuestos: newTax,
            }
          : t
      );
      saveTenants(updated);
      return updated;
    });

    // Recalcular fechas de entrega solo para las órdenes del tenant activo
    setAllOrders((prev) => {
      const updated = prev.map((order) => {
        if ((order.tenantId ?? "tenant-daniel") !== activeTenantId) {
          return order;
        }
        const recalculated = calculateDeliveryPromise(
          order.saleDate,
          newStages
        );
        return {
          ...order,
          deliveryDate: recalculated.fechaEntrega,
        };
      });
      saveWorkOrders(updated);
      return updated;
    });
  }

  function resetSeedData() {
    const seededOrders = createSeedWorkOrders();
    setTenants(INITIAL_TENANTS);
    saveTenants(INITIAL_TENANTS);
    setAllOrders(seededOrders);
    saveWorkOrders(seededOrders);
    setAllUsers(INITIAL_PLATFORM_USERS);
    savePlatformUsers(INITIAL_PLATFORM_USERS);
    setAllTasks(INITIAL_TASKS_MULTI_TENANT);
  }

  function togglePmoTask(taskId: string) {
    setAllTasks((prev) =>
      prev.map((t) =>
        t.id === taskId && (t.tenantId ?? "tenant-daniel") === activeTenantId
          ? { ...t, completed: !t.completed }
          : t
      )
    );
  }

  function addPmoTask(input: {
    assignee: string;
    roleTitle: string;
    orderCode: string;
    title: string;
    timeSlot: string;
    priority: "ALTA" | "MEDIA" | "EN_TIEMPO";
  }) {
    const created: PmoDailyTask = {
      id: `TASK-${Date.now()}`,
      tenantId: activeTenantId,
      assignee: input.assignee,
      roleTitle: input.roleTitle,
      orderCode: input.orderCode,
      title: input.title,
      timeSlot: input.timeSlot,
      priority: input.priority,
      completed: false,
    };
    setAllTasks((prev) => [created, ...prev]);
  }

  function toggleElearningLesson(moduleId: string, lessonId: string) {
    setElearningByTenant((prev) => {
      const currentList = prev[activeTenantId] ?? INITIAL_ELEARNING_MODULES;
      const updatedList = currentList.map((mod) =>
        mod.id !== moduleId
          ? mod
          : {
              ...mod,
              lessons: mod.lessons.map((l) =>
                l.id === lessonId ? { ...l, completed: !l.completed } : l
              ),
            }
      );
      return {
        ...prev,
        [activeTenantId]: updatedList,
      };
    });
  }

  function addLogisticsDispatch(
    input: Omit<LogisticsDispatchItem, "id" | "tenantId">
  ) {
    const created: LogisticsDispatchItem = {
      ...input,
      id: `DSP-${Date.now()}`,
      tenantId: activeTenantId,
    };
    setAllDispatches((prev) => [created, ...prev]);
    updateOrderByCode(input.orderCode, (o) => ({
      ...o,
      costosRealesBase: {
        ...o.costosRealesBase,
        transporte: o.costosRealesBase.transporte + input.transportCost,
      },
    }));
  }

  function cycleDispatchStatus(dispatchId: string) {
    setAllDispatches((prev) =>
      prev.map((d) => {
        if (d.id !== dispatchId || d.tenantId !== activeTenantId) return d;
        const nextStatus =
          d.status === "PROGRAMADO"
            ? "EN_RUTA"
            : d.status === "EN_RUTA"
              ? "ENTREGADO"
              : "PROGRAMADO";
        return { ...d, status: nextStatus };
      })
    );
  }

  const dataSourceMode: "supabase" | "local" = isSupabaseConfigured()
    ? "supabase"
    : "local";

  const value: AppStoreContextValue = {
    isHydrated,
    dataSourceMode,
    supabaseSyncStatus,
    lastSyncedAt,
    currentUser,
    currentTenant,
    tenants,
    allUsersForDemoLogin: allUsers,
    allUsersGlobal: allUsers,
    allOrdersGlobal: allOrders,
    supportTenantId,
    enterSupportMode,
    exitSupportMode,
    adminDemoMode,
    setAdminDemoMode,
    login,
    logout,
    hasPermission,
    createTenantWithAdmin,
    updateTenant,
    toggleTenantActive,
    createTenantAdmin,
    updatePlatformUserAsSuperAdmin,
    stagesConfig,
    computedStageRanges,
    taxConfig,
    orders: roleScopedOrders,
    clients,
    siteReports,
    elearningProgress,
    dashboardMetrics,
    nextOrderMeta,
    pmoTasks: tenantTasks,
    elearningModules: tenantElearningModules,
    suppliers: tenantSuppliers,
    dispatches: tenantDispatches,
    users: tenantUsers,
    teamMembers: tenantUsers,
    activeOperatorId: currentUser?.id ?? "USR-01",
    setActiveOperatorId: (id) => {
      setCurrentUserId(id);
      if (typeof window !== "undefined") {
        window.localStorage.setItem(AUTH_SESSION_STORAGE_KEY, id);
      }
    },
    globalSearchQuery,
    setGlobalSearchQuery,
    isNewOrderModalOpen,
    setIsNewOrderModalOpen,
    updateOrderByCode,
    createWorkOrder,
    editWorkOrder,
    deleteWorkOrder,
    contractorInvoices: tenantContractorInvoices,
    nextContractorInvoiceCode,
    createContractorInvoice,
    updateContractorInvoiceStatus,
    deleteContractorInvoice,
    advanceOrderStage,
    updateClientPaymentStatus,
    addSupplierInvoice,
    toggleContractorPayment,
    assignCarpenterToOrder,
    assignInstallerToOrder,
    signDigitalCertificate,
    findOrderByPublicToken,
    signPublicCertificateByToken,
    saveGlobalConfig,
    resetSeedData,
    togglePmoTask,
    addPmoTask,
    toggleElearningLesson,
    addLogisticsDispatch,
    cycleDispatchStatus,
    createUser,
    updateUser,
    toggleUserActive,
    deleteUser,
  };

  return (
    <AppStoreContext.Provider value={value}>
      {children}
    </AppStoreContext.Provider>
  );
}

export function useAppStore(): AppStoreContextValue {
  const ctx = useContext(AppStoreContext);
  if (!ctx) {
    throw new Error("useAppStore must be used within an AppStoreProvider");
  }
  return ctx;
}
