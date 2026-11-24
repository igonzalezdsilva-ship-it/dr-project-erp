import { WorkflowStageConfig } from "@/lib/business-days";
import { TaxParametersConfig } from "@/lib/finance-calculator";

export type TenantPlan =
  | "MVP Pro"
  | "Empresarial"
  | "ENTERPRISE"
  | "PRO"
  | "STARTER";

export interface Tenant {
  id: string;
  slug: string;
  nombreComercial: string;
  nit: string;
  plan: TenantPlan;
  activo: boolean;
  configuracionTiempos: WorkflowStageConfig[];
  configuracionImpuestos: TaxParametersConfig;
  consecutivoOT: number;
}

export interface ClientEntity {
  id: string;
  tenantId: string;
  name: string;
  document: string;
  address: string;
  phone: string;
  email: string;
}

export interface SiteReportEntity {
  id: string;
  tenantId: string;
  orderCode: string;
  fotosFile: string;
  videoFile: string;
  planoAxonometricoFile: string;
  actaTexto: string;
  visitaPreviaValidada: boolean;
  updatedAt: string;
}

export interface ElearningProgressEntity {
  id: string;
  tenantId: string;
  userId: string;
  moduleId: string;
  completedLessonIds: string[];
}
