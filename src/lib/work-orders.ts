import {
  DEFAULT_WORKFLOW_STAGES,
  StageId,
  WorkflowStageConfig,
  calculateDeliveryPromise,
} from "./business-days";
import {
  DEFAULT_TAX_PARAMETERS,
  ProjectCostsBreakdown,
  TaxParametersConfig,
  TaxRegime,
  calculateContractValue,
  calculatePyGComparison,
  formatCOP,
} from "./finance-calculator";

export type ClientPaymentState = "PENDIENTE" | "FACTURADO" | "COBRADO";

export type SecondAdvanceTriggerStage = 1 | 2 | 3 | 4;

export interface ClientPaymentMilestone {
  id: "ANTICIPO_1" | "ANTICIPO_2" | "PAGO_FINAL";
  label: string;
  percentage: number;
  amount: number;
  triggerStage: StageId;
  triggerDescription: string;
  enabled: boolean;
  status: ClientPaymentState;
  invoiceNumber: string;
  invoiceFile: string;
  invoicedAt: string;
  paymentSupportFile: string;
  paidAt: string;
}

export interface SupplierDirectoryItem {
  id: string;
  tenantId?: string;
  name: string;
  nit: string;
  category: "Tableros y Madera" | "Herrajes" | "Pinturas y Acabados" | "Superficies y Cuarzo" | "Logística";
  phone: string;
}

export interface SupplierInvoice {
  id: string;
  tenantId?: string;
  supplierId: string;
  supplierName: string;
  invoiceNumber: string;
  description: string;
  date: string;
  amount: number;
}

export interface ContractorMilestonePayment {
  id: string;
  contractorRole: "CARPINTERO" | "INSTALADOR";
  label: string;
  percentageOfRoleCost: number;
  requiredProgressPct: number;
  requiresCertificateSignature: boolean;
  amount: number;
  status: "PENDIENTE" | "PAGADO";
  paidAt: string;
  supportReference: string;
}

export interface UploadedMediaFile {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  originalSizeBytes?: number;
  savedPct?: number;
  previewUrl: string;
  storagePath?: string;
  uploadedAt: string;
}

export interface StageGatesState {
  // Fase 0: Creación O.T.
  fase0ContratoFirmadoFile: string;
  fase0CopiaOtEnviadaCliente: boolean;

  // Fase 1: Visita 0 (sincronizado con carga real de archivos)
  fase1FotosVisitaFile: string;
  fase1FotosVisitaFiles?: UploadedMediaFile[];
  fase1VideoVisitaFile: string;
  fase1VideoVisitaMedia?: UploadedMediaFile | null;
  fase1PlanoAxonometricoFile: string;
  fase1PlanoAxonometricoMedia?: UploadedMediaFile | null;
  fase1ActaObraTexto: string;
  fase1ActaObraMedia?: UploadedMediaFile | null;

  // Fase 2: Desarrollo del Proyecto
  fase2RenderFile: string;
  fase2PlanosCorteFile: string;
  fase2ListadoInsumosFile: string;

  // Fase 4: Fabricación / Carpintero
  fase4AvanceFabricacionPct: number;

  // Fase 5: Instalación / Instalador
  fase5VisitaPreviaRectificacion: boolean;
  fase5AvanceInstalacionPct: number;
  fase5CertificadoUrl: string;
  fase5CertificadoFirmadoCliente: boolean;
  fase5CertificadoFirmadoPor: string;
  fase5CertificadoFirmadoCedula: string;
  fase5CertificadoFirmadoFecha: string;
  fase5CertificadoFirmaImagen?: string;

  // Fase 6: Terminado & Postventa
  fase6PostventaSolicitada: boolean;
  fase6PostventaDetalle: string;
}

export interface ClientEmailNotification {
  id: string;
  timestamp: string;
  recipientEmail: string;
  recipientName: string;
  fromStage: StageId | null;
  toStage: StageId;
  subject: string;
  summary: string;
}

export interface WorkOrderRecord {
  id?: string;
  tenantId: string;
  certificateToken?: string;
  code: string; // OT-001, OT-002, ..., OT-N+1
  sequenceNumber: number;
  createdAt: string;

  // Datos del Cliente y Venta
  clientName: string;
  clientDocument: string;
  clientAddress: string;
  clientPhone: string;
  clientEmail: string;
  saleDate: string;
  deliveryDate: string;
  productPackage: string;
  observations: string;

  // Régimen y Valores de Contrato
  taxRegime: TaxRegime;
  valorBase: number; // Ingreso Neto antes de impuestos
  impuestoMonto: number;
  valorTotalContrato: number;

  // Forma de Pago del Cliente
  hasSecondAdvance: boolean;
  secondAdvanceStage: SecondAdvanceTriggerStage;
  paymentMilestones: ClientPaymentMilestone[];

  // Presupuesto Proyectado vs Real (P&G)
  costosProyectados: ProjectCostsBreakdown;
  costosRealesBase: ProjectCostsBreakdown; // Materias primas se sincroniza con facturas si hay compras cargadas
  supplierInvoices: SupplierInvoice[];

  // Pagos a Contratistas y Asignación de Responsables
  assignedCarpenterId?: string;
  assignedInstallerId?: string;
  carpenterPayments: ContractorMilestonePayment[];
  installerPayments: ContractorMilestonePayment[];

  // Estado Actual y Bloqueos
  currentStage: StageId;
  scheduleAlert: "EN_TIEMPO" | "ADVERTENCIA" | "RETRASADO";
  gates: StageGatesState;
  notifications: ClientEmailNotification[];
}

export const WORK_ORDERS_STORAGE_KEY = "dr_project_work_orders_v6";
export const SUPPLIERS_STORAGE_KEY = "dr_project_suppliers_v4";

function makeSeedPhotoDataUrl(title: string, subtitle: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420" viewBox="0 0 640 420"><rect width="640" height="420" fill="#F5F5F7"/><rect x="28" y="28" width="584" height="364" rx="14" fill="#FFFFFF" stroke="#E5E5EA" stroke-width="2"/><path d="M90 310 L210 190 L330 270 L450 155 L550 250 L550 340 L90 340 Z" fill="#F5F5F7" stroke="#D1D1D6" stroke-width="2"/><circle cx="170" cy="135" r="24" fill="#E5E5EA"/><text x="320" y="96" font-family="-apple-system, BlinkMacSystemFont, sans-serif" font-size="22" font-weight="600" fill="#1D1D1F" text-anchor="middle">${title}</text><text x="320" y="126" font-family="-apple-system, BlinkMacSystemFont, sans-serif" font-size="14" fill="#6E6E73" text-anchor="middle">${subtitle}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const DEFAULT_SUPPLIERS: SupplierDirectoryItem[] = [
  {
    id: "PROV-01",
    name: "Madecentro Colombia S.A.S.",
    nit: "800.145.920-1",
    category: "Tableros y Madera",
    phone: "601 742 8000",
  },
  {
    id: "PROV-02",
    name: "Blum / Herrajes Arquitectónicos S.A.S.",
    nit: "900.412.331-4",
    category: "Herrajes",
    phone: "601 310 4520",
  },
  {
    id: "PROV-03",
    name: "Tablemac / Duratex Distribución",
    nit: "890.903.522-8",
    category: "Tableros y Madera",
    phone: "604 360 1200",
  },
  {
    id: "PROV-04",
    name: "Recubrimientos y Poliuretanos Industriales",
    nit: "901.022.118-3",
    category: "Pinturas y Acabados",
    phone: "315 840 9921",
  },
  {
    id: "PROV-05",
    name: "Mármoles, Sinterizados y Cuarzos del Norte",
    nit: "900.781.604-9",
    category: "Superficies y Cuarzo",
    phone: "310 219 4080",
  },
];

export function buildContractorMilestones(
  carpinteroBudget: number,
  instaladorBudget: number
): {
  carpenterPayments: ContractorMilestonePayment[];
  installerPayments: ContractorMilestonePayment[];
} {
  const carp50_1 = Math.round(carpinteroBudget * 0.5);
  const carp50_2 = Math.max(0, carpinteroBudget - carp50_1);

  const inst30_1 = Math.round(instaladorBudget * 0.3);
  const inst40_2 = Math.round(instaladorBudget * 0.4);
  const inst30_3 = Math.max(0, instaladorBudget - inst30_1 - inst40_2);

  return {
    carpenterPayments: [
      {
        id: "CARP-1",
        contractorRole: "CARPINTERO",
        label: "1er Pago Carpintero (50% al alcanzar 50% de avance)",
        percentageOfRoleCost: 50,
        requiredProgressPct: 50,
        requiresCertificateSignature: false,
        amount: carp50_1,
        status: "PENDIENTE",
        paidAt: "",
        supportReference: "",
      },
      {
        id: "CARP-2",
        contractorRole: "CARPINTERO",
        label: "2do Pago Carpintero (50% contra entrega en taller)",
        percentageOfRoleCost: 50,
        requiredProgressPct: 100,
        requiresCertificateSignature: false,
        amount: carp50_2,
        status: "PENDIENTE",
        paidAt: "",
        supportReference: "",
      },
    ],
    installerPayments: [
      {
        id: "INST-1",
        contractorRole: "INSTALADOR",
        label: "1er Pago Instalador (30% al alcanzar 30% de avance)",
        percentageOfRoleCost: 30,
        requiredProgressPct: 30,
        requiresCertificateSignature: false,
        amount: inst30_1,
        status: "PENDIENTE",
        paidAt: "",
        supportReference: "",
      },
      {
        id: "INST-2",
        contractorRole: "INSTALADOR",
        label: "2do Pago Instalador (40% al alcanzar 70% de avance)",
        percentageOfRoleCost: 40,
        requiredProgressPct: 70,
        requiresCertificateSignature: false,
        amount: inst40_2,
        status: "PENDIENTE",
        paidAt: "",
        supportReference: "",
      },
      {
        id: "INST-3",
        contractorRole: "INSTALADOR",
        label: "Pago Final Instalador (30% contra firma de Certificado)",
        percentageOfRoleCost: 30,
        requiredProgressPct: 100,
        requiresCertificateSignature: true,
        amount: inst30_3,
        status: "PENDIENTE",
        paidAt: "",
        supportReference: "",
      },
    ],
  };
}

/**
 * Calcula los costos reales efectivos de una O.T.:
 * - Si existen facturas de proveedores registradas en Fase 3, el rubro Materias Primas Real
 *   es la suma automática de las facturas cargadas.
 * - Los pagos ejecutados o costos reales de Carpintero, Instalador y Transporte se consolidan.
 */
export function getEffectiveRealCosts(
  order: WorkOrderRecord
): ProjectCostsBreakdown {
  const invoiceSum = order.supplierInvoices.reduce(
    (acc, inv) => acc + (Number.isFinite(inv.amount) ? inv.amount : 0),
    0
  );

  const materiasPrimas =
    order.supplierInvoices.length > 0
      ? invoiceSum
      : order.costosRealesBase.materiasPrimas;

  return {
    materiasPrimas,
    fabricacionCarpintero: order.costosRealesBase.fabricacionCarpintero,
    instalacionInstalador: order.costosRealesBase.instalacionInstalador,
    transporte: order.costosRealesBase.transporte,
  };
}

export interface StageGateValidationResult {
  canAdvance: boolean;
  nextStage: StageId | null;
  nextStageName: string;
  missingRequirements: string[];
}

/**
 * Valida de forma estricta todos los requisitos documentales, técnicos y de pagos
 * antes de permitir avanzar del estado actual al siguiente (Regla de Oro CLAUDE.md).
 */
export function validateStageAdvancement(
  order: WorkOrderRecord,
  stagesConfig: readonly WorkflowStageConfig[] = DEFAULT_WORKFLOW_STAGES
): StageGateValidationResult {
  if (order.currentStage >= 6) {
    return {
      canAdvance: false,
      nextStage: null,
      nextStageName: "Terminado",
      missingRequirements: [],
    };
  }

  const nextStage = (order.currentStage + 1) as StageId;
  const nextStageObj = stagesConfig.find((s) => s.stage === nextStage);
  const nextStageName = nextStageObj ? nextStageObj.name : `Estado ${nextStage}`;
  const missing: string[] = [];

  const anticipo1 = order.paymentMilestones.find((m) => m.id === "ANTICIPO_1");
  const anticipo2 = order.paymentMilestones.find(
    (m) => m.id === "ANTICIPO_2" && m.enabled
  );
  const pagoFinal = order.paymentMilestones.find((m) => m.id === "PAGO_FINAL");

  // Regla transversal: si hay un Segundo Anticipo configurado para cobrarse en la fase actual, debe estar COBRADO
  if (
    anticipo2 &&
    anticipo2.triggerStage === order.currentStage &&
    anticipo2.status !== "COBRADO"
  ) {
    missing.push(
      `Segundo Anticipo de Avance (${anticipo2.percentage}%) debe estar en estado Cobrado con soporte.`
    );
  }

  switch (order.currentStage) {
    case 0: {
      if (!order.gates.fase0ContratoFirmadoFile.trim()) {
        missing.push("Cargar archivo de Contrato Firmado.");
      }
      if (!order.gates.fase0CopiaOtEnviadaCliente) {
        missing.push("Confirmar envío de copia de O.T. al cliente.");
      }
      if (!anticipo1 || anticipo1.status !== "COBRADO") {
        missing.push(
          "El Anticipo de Inicio debe estar en estado Cobrado con soporte de pago."
        );
      }
      break;
    }

    case 1: {
      if (!order.gates.fase1FotosVisitaFile.trim()) {
        missing.push("Subir archivo de Fotos de Visita 0.");
      }
      if (!order.gates.fase1VideoVisitaFile.trim()) {
        missing.push("Subir archivo de Video de Visita 0.");
      }
      if (!order.gates.fase1PlanoAxonometricoFile.trim()) {
        missing.push("Subir Plano Axonométrico.");
      }
      if (!order.gates.fase1ActaObraTexto.trim()) {
        missing.push("Registrar Acta de Obra de Visita 0.");
      }
      break;
    }

    case 2: {
      if (!order.gates.fase2RenderFile.trim()) {
        missing.push("Subir Render aprobado.");
      }
      if (!order.gates.fase2PlanosCorteFile.trim()) {
        missing.push("Subir Planos de Corte.");
      }
      if (!order.gates.fase2ListadoInsumosFile.trim()) {
        missing.push("Subir Listado de Insumos.");
      }
      break;
    }

    case 3: {
      if (order.supplierInvoices.length === 0) {
        missing.push(
          "Registrar al menos una Factura de Proveedor en el Módulo de Compras."
        );
      }
      break;
    }

    case 4: {
      if (order.gates.fase4AvanceFabricacionPct < 100) {
        missing.push(
          `El avance de Fabricación / Carpintero debe estar al 100% (actual: ${order.gates.fase4AvanceFabricacionPct}%).`
        );
      }
      const unpaidCarpenter = order.carpenterPayments.filter(
        (p) => p.status !== "PAGADO"
      );
      if (unpaidCarpenter.length > 0) {
        missing.push(
          "Liquidar y registrar los pagos del Carpintero (50% avance + 50% contra entrega)."
        );
      }
      break;
    }

    case 5: {
      if (!order.gates.fase5VisitaPreviaRectificacion) {
        missing.push(
          "Marcar check de Visita Previa (rectificación de medidas en obra)."
        );
      }
      if (order.gates.fase5AvanceInstalacionPct < 100) {
        missing.push(
          `El avance de Instalación debe estar al 100% (actual: ${order.gates.fase5AvanceInstalacionPct}%).`
        );
      }
      if (!order.gates.fase5CertificadoFirmadoCliente) {
        missing.push(
          "Obtener Firma Digital del cliente en el Certificado de Entrega y Garantía."
        );
      }
      if (!pagoFinal || pagoFinal.status !== "COBRADO") {
        missing.push(
          "El Pago Final Contra Entrega del cliente debe estar en estado Cobrado."
        );
      }
      const unpaidInstaller = order.installerPayments.filter(
        (p) => p.status !== "PAGADO"
      );
      if (unpaidInstaller.length > 0) {
        missing.push(
          "Completar los 3 pagos del Instalador (30% + 40% + 30% contra firma del certificado)."
        );
      }
      break;
    }

    default:
      break;
  }

  return {
    canAdvance: missing.length === 0,
    nextStage,
    nextStageName,
    missingRequirements: missing,
  };
}

/**
 * Construye los 3 proyectos reales precargados (incluyendo el caso real de Edwin Gutiérrez por $18.000.000).
 */
export function createSeedWorkOrders(
  stagesConfig: readonly WorkflowStageConfig[] = DEFAULT_WORKFLOW_STAGES,
  taxConfig: TaxParametersConfig = DEFAULT_TAX_PARAMETERS
): WorkOrderRecord[] {
  // 1. PROYECTO INSIGNIA REAL: Edwin Gutiérrez — $18.000.000
  const edwinSaleDate = "2026-10-05";
  const edwinSchedule = calculateDeliveryPromise(edwinSaleDate, stagesConfig);
  const edwinValorBase = 18000000;
  const edwinValuation = calculateContractValue(
    edwinValorBase,
    "AIU",
    taxConfig
  );
  const edwinContractors = buildContractorMilestones(3200000, 1600000);

  const ot001Edwin: WorkOrderRecord = {
    id: "WO-DANIEL-001",
    tenantId: "tenant-daniel",
    certificateToken: "OT-001-edwin-gutierrez",
    code: "OT-001",
    sequenceNumber: 1,
    createdAt: "2026-10-05T09:15:00",
    clientName: "Edwin Gutiérrez",
    clientDocument: "79.845.112",
    clientAddress: "Calle 114 # 15-28 Apto 502, Bogotá",
    clientPhone: "310 482 9104",
    clientEmail: "edwin.gutierrez@clientes-drproject.co",
    saleDate: edwinSaleDate,
    deliveryDate: edwinSchedule.fechaEntrega,
    productPackage:
      "Paquete Integral Cocina Arquitectónica, Isla en Cuarzo y Closets",
    observations:
      "Cliente prioritario. Herrajes cierre lento Blum y mesón sinterizado blanco.",
    taxRegime: "AIU",
    valorBase: edwinValorBase, // $18.000.000
    impuestoMonto: edwinValuation.impuestoTotal, // $342.000 (IVA 19% sobre U 10%)
    valorTotalContrato: edwinValuation.valorTotalContrato, // $18.342.000
    hasSecondAdvance: true,
    secondAdvanceStage: 3,
    paymentMilestones: [
      {
        id: "ANTICIPO_1",
        label: "Anticipo de Inicio (50%)",
        percentage: 50,
        amount: 9000000,
        triggerStage: 0,
        triggerDescription: "Al firmar contrato (Fase 0)",
        enabled: true,
        status: "COBRADO",
        invoiceNumber: "FE-2041",
        invoiceFile: "Factura_FE_2041_Edwin_Gutierrez.pdf",
        invoicedAt: "2026-10-05",
        paymentSupportFile: "Comprobante_Bancolombia_9000000_Edwin.pdf",
        paidAt: "2026-10-05",
      },
      {
        id: "ANTICIPO_2",
        label: "Segundo Anticipo de Avance (30%)",
        percentage: 30,
        amount: 5400000,
        triggerStage: 3,
        triggerDescription: "En Compras y Logística (Fase 3)",
        enabled: true,
        status: "COBRADO",
        invoiceNumber: "FE-2089",
        invoiceFile: "Factura_FE_2089_Edwin_Gutierrez.pdf",
        invoicedAt: "2026-10-22",
        paymentSupportFile: "Transferencia_PSE_5400000_Edwin.pdf",
        paidAt: "2026-10-23",
      },
      {
        id: "PAGO_FINAL",
        label: "Pago Final Contra Entrega (20%)",
        percentage: 20,
        amount: 3600000,
        triggerStage: 5,
        triggerDescription: "Contra entrega e instalación (Fase 5)",
        enabled: true,
        status: "FACTURADO",
        invoiceNumber: "FE-2140",
        invoiceFile: "Factura_FE_2140_Saldo_Final_Edwin.pdf",
        invoicedAt: "2026-11-16",
        paymentSupportFile: "",
        paidAt: "",
      },
    ],
    costosProyectados: {
      materiasPrimas: 6400000,
      fabricacionCarpintero: 3200000,
      instalacionInstalador: 1600000,
      transporte: 550000,
    },
    costosRealesBase: {
      materiasPrimas: 6580000,
      fabricacionCarpintero: 3200000,
      instalacionInstalador: 1600000,
      transporte: 580000,
    },
    supplierInvoices: [
      {
        id: "INV-101",
        supplierId: "PROV-01",
        supplierName: "Madecentro Colombia S.A.S.",
        invoiceNumber: "MC-88412",
        description: "Tableros RH 18mm Roble Ahumado y cantos PVC",
        date: "2026-10-21",
        amount: 3850000,
      },
      {
        id: "INV-102",
        supplierId: "PROV-02",
        supplierName: "Blum / Herrajes Arquitectónicos S.A.S.",
        invoiceNumber: "BL-19204",
        description: "Bisagras clip top Blumotion y correderas tándem",
        date: "2026-10-23",
        amount: 1480000,
      },
      {
        id: "INV-103",
        supplierId: "PROV-05",
        supplierName: "Mármoles, Sinterizados y Cuarzos del Norte",
        invoiceNumber: "MS-4410",
        description: "Mesón cuarzo blanco polar e isla central",
        date: "2026-10-26",
        amount: 1250000,
      },
    ],
    carpenterPayments: [
      {
        ...edwinContractors.carpenterPayments[0]!,
        status: "PAGADO",
        paidAt: "2026-11-02",
        supportReference: "Egreso #4102 - 50% Avance Taller",
      },
      {
        ...edwinContractors.carpenterPayments[1]!,
        status: "PAGADO",
        paidAt: "2026-11-11",
        supportReference: "Egreso #4148 - Entrega total carpintería",
      },
    ],
    assignedCarpenterId: "USR-03",
    assignedInstallerId: "USR-05",
    installerPayments: [
      {
        ...edwinContractors.installerPayments[0]!,
        status: "PAGADO",
        paidAt: "2026-11-13",
        supportReference: "Egreso #4170 - 30% Avance Instalación",
      },
      {
        ...edwinContractors.installerPayments[1]!,
        status: "PAGADO",
        paidAt: "2026-11-17",
        supportReference: "Egreso #4195 - 70% Avance Instalación",
      },
      {
        ...edwinContractors.installerPayments[2]!,
        status: "PENDIENTE",
        paidAt: "",
        supportReference: "",
      },
    ],
    currentStage: 5,
    scheduleAlert: "EN_TIEMPO",
    gates: {
      fase0ContratoFirmadoFile: "Contrato_Firmado_OT001_Edwin_Gutierrez.pdf",
      fase0CopiaOtEnviadaCliente: true,
      fase1FotosVisitaFile: "2 fotografías cargadas (2/3)",
      fase1FotosVisitaFiles: [
        {
          id: "IMG-EDW-1",
          name: "Cocina_Muro_Hidraulico_OT001.jpg",
          mimeType: "image/jpeg",
          sizeBytes: 1843200,
          previewUrl: makeSeedPhotoDataUrl(
            "Visita 0 · Muro Hidráulico",
            "OT-001 · Edwin Gutiérrez · Calle 114 # 15-28"
          ),
          uploadedAt: "2026-10-08",
        },
        {
          id: "IMG-EDW-2",
          name: "Area_Isla_Cuarzo_OT001.jpg",
          mimeType: "image/jpeg",
          sizeBytes: 2150400,
          previewUrl: makeSeedPhotoDataUrl(
            "Visita 0 · Área Isla Central",
            "OT-001 · Verificación de plomo y puntos eléctricos"
          ),
          uploadedAt: "2026-10-08",
        },
      ],
      fase1VideoVisitaFile: "Recorrido_Obra_Visita0_Edwin.mp4",
      fase1VideoVisitaMedia: {
        id: "VID-EDW-1",
        name: "Recorrido_Obra_Visita0_Edwin.mp4",
        mimeType: "video/mp4",
        sizeBytes: 14889779,
        previewUrl: "",
        uploadedAt: "2026-10-08",
      },
      fase1PlanoAxonometricoFile: "Axonometrico_Cocina_Closets_V1.pdf",
      fase1PlanoAxonometricoMedia: {
        id: "PDF-EDW-1",
        name: "Axonometrico_Cocina_Closets_V1.pdf",
        mimeType: "application/pdf",
        sizeBytes: 3420160,
        previewUrl: "",
        uploadedAt: "2026-10-09",
      },
      fase1ActaObraTexto:
        "Puntos hidráulicos y eléctricos verificados. Muros a plomo listos para modulación.",
      fase1ActaObraMedia: {
        id: "ACT-EDW-1",
        name: "Acta_Obra_Firmada_OT001_Edwin.pdf",
        mimeType: "application/pdf",
        sizeBytes: 912400,
        previewUrl: "",
        uploadedAt: "2026-10-09",
      },
      fase2RenderFile: "Render_Final_Aprobado_Edwin_Gutierrez.pdf",
      fase2PlanosCorteFile: "Planos_Despiece_Corte_OT001.pdf",
      fase2ListadoInsumosFile: "Explosion_Insumos_Herrajes_OT001.xlsx",
      fase4AvanceFabricacionPct: 100,
      fase5VisitaPreviaRectificacion: true,
      fase5AvanceInstalacionPct: 85,
      fase5CertificadoUrl: "/cert/OT-001-edwin-gutierrez",
      fase5CertificadoFirmadoCliente: false,
      fase5CertificadoFirmadoPor: "",
      fase5CertificadoFirmadoCedula: "",
      fase5CertificadoFirmadoFecha: "",
      fase6PostventaSolicitada: false,
      fase6PostventaDetalle: "",
    },
    notifications: [
      {
        id: "NOTIF-01",
        timestamp: "2026-10-05 09:20",
        recipientEmail: "edwin.gutierrez@clientes-drproject.co",
        recipientName: "Edwin Gutiérrez",
        fromStage: 0,
        toStage: 1,
        subject: "[Dr Project · OT-001] Orden activa y programación de Visita 0",
        summary:
          "Contrato y anticipo inicial validados. Tu proyecto avanza a Estado 1: Visita 0.",
      },
      {
        id: "NOTIF-02",
        timestamp: "2026-10-12 16:40",
        recipientEmail: "edwin.gutierrez@clientes-drproject.co",
        recipientName: "Edwin Gutiérrez",
        fromStage: 1,
        toStage: 2,
        subject: "[Dr Project · OT-001] Levantamiento completado · En Desarrollo",
        summary:
          "Visita 0 y plano axonométrico registrados. Iniciamos Estado 2: Desarrollo del Proyecto.",
      },
      {
        id: "NOTIF-03",
        timestamp: "2026-10-20 11:10",
        recipientEmail: "edwin.gutierrez@clientes-drproject.co",
        recipientName: "Edwin Gutiérrez",
        fromStage: 2,
        toStage: 3,
        subject: "[Dr Project · OT-001] Diseño aprobado · Compras y Logística",
        summary:
          "Render y planos de corte aprobados. Tu orden avanza a Estado 3: Compras y Logística.",
      },
      {
        id: "NOTIF-04",
        timestamp: "2026-10-28 08:30",
        recipientEmail: "edwin.gutierrez@clientes-drproject.co",
        recipientName: "Edwin Gutiérrez",
        fromStage: 3,
        toStage: 4,
        subject: "[Dr Project · OT-001] Materiales en planta · Inicio de Fabricación",
        summary:
          "Insumos recibidos en taller. Tu proyecto inicia Estado 4: Fabricación / Carpintero.",
      },
      {
        id: "NOTIF-05",
        timestamp: "2026-11-12 14:15",
        recipientEmail: "edwin.gutierrez@clientes-drproject.co",
        recipientName: "Edwin Gutiérrez",
        fromStage: 4,
        toStage: 5,
        subject: "[Dr Project · OT-001] Mobiliario despachado · En Instalación",
        summary:
          "Fabricación terminada al 100%. Iniciamos Estado 5: Instalación en obra.",
      },
    ],
  };

  // 2. PROYECTO 2: Constructora Reserva del Parque S.A.S. — $34.000.000 (En Fase 4 Fabricación)
  const reservaSaleDate = "2026-10-22";
  const reservaSchedule = calculateDeliveryPromise(
    reservaSaleDate,
    stagesConfig
  );
  const reservaValorBase = 34000000;
  const reservaValuation = calculateContractValue(
    reservaValorBase,
    "IVA_GENERAL",
    taxConfig
  );
  const reservaContractors = buildContractorMilestones(6200000, 3100000);

  const ot002Reserva: WorkOrderRecord = {
    id: "WO-DANIEL-002",
    tenantId: "tenant-daniel",
    certificateToken: "OT-002-reserva-parque",
    code: "OT-002",
    sequenceNumber: 2,
    createdAt: "2026-10-22T10:30:00",
    clientName: "Constructora Reserva del Parque S.A.S.",
    clientDocument: "900.614.882-5",
    clientAddress: "Cra. 7 # 142-60 Torre B Piso 8, Bogotá",
    clientPhone: "601 640 2210",
    clientEmail: "interventoria@reservadelparque.co",
    saleDate: reservaSaleDate,
    deliveryDate: reservaSchedule.fechaEntrega,
    productPackage:
      "Dotación Integral de Carpintería para Salas de Juntas y Recepción",
    observations:
      "Enchape en chapilla natural de nogal con iluminación LED empotrada.",
    taxRegime: "IVA_GENERAL",
    valorBase: reservaValorBase,
    impuestoMonto: reservaValuation.impuestoTotal,
    valorTotalContrato: reservaValuation.valorTotalContrato,
    hasSecondAdvance: true,
    secondAdvanceStage: 4,
    paymentMilestones: [
      {
        id: "ANTICIPO_1",
        label: "Anticipo de Inicio (50%)",
        percentage: 50,
        amount: 17000000,
        triggerStage: 0,
        triggerDescription: "Al firmar contrato (Fase 0)",
        enabled: true,
        status: "COBRADO",
        invoiceNumber: "FE-2065",
        invoiceFile: "Factura_FE_2065_ReservaParque.pdf",
        invoicedAt: "2026-10-22",
        paymentSupportFile: "Recibo_Caja_17000000_Reserva.pdf",
        paidAt: "2026-10-23",
      },
      {
        id: "ANTICIPO_2",
        label: "Segundo Anticipo de Avance (25%)",
        percentage: 25,
        amount: 8500000,
        triggerStage: 4,
        triggerDescription: "Durante Fabricación (Fase 4)",
        enabled: true,
        status: "FACTURADO",
        invoiceNumber: "FE-2122",
        invoiceFile: "Factura_FE_2122_Avance_Reserva.pdf",
        invoicedAt: "2026-11-14",
        paymentSupportFile: "",
        paidAt: "",
      },
      {
        id: "PAGO_FINAL",
        label: "Pago Final Contra Entrega (25%)",
        percentage: 25,
        amount: 8500000,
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
    costosProyectados: {
      materiasPrimas: 12800000,
      fabricacionCarpintero: 6200000,
      instalacionInstalador: 3100000,
      transporte: 950000,
    },
    costosRealesBase: {
      materiasPrimas: 12450000,
      fabricacionCarpintero: 6200000,
      instalacionInstalador: 3100000,
      transporte: 950000,
    },
    supplierInvoices: [
      {
        id: "INV-201",
        supplierId: "PROV-03",
        supplierName: "Tablemac / Duratex Distribución",
        invoiceNumber: "TB-55210",
        description: "Lotes láminas MDF 18mm y chapilla nogal seleccionada",
        date: "2026-11-06",
        amount: 8900000,
      },
      {
        id: "INV-202",
        supplierId: "PROV-04",
        supplierName: "Recubrimientos y Poliuretanos Industriales",
        invoiceNumber: "RP-9102",
        description: "Catalizadores, selladores y laca poliuretano mate",
        date: "2026-11-08",
        amount: 3550000,
      },
    ],
    carpenterPayments: [
      {
        ...reservaContractors.carpenterPayments[0]!,
        status: "PAGADO",
        paidAt: "2026-11-15",
        supportReference: "Egreso #4182 - 50% Avance Carpintería",
      },
      {
        ...reservaContractors.carpenterPayments[1]!,
        status: "PENDIENTE",
        paidAt: "",
        supportReference: "",
      },
    ],
    assignedCarpenterId: "USR-03",
    assignedInstallerId: "USR-06",
    installerPayments: reservaContractors.installerPayments,
    currentStage: 4,
    scheduleAlert: "ADVERTENCIA",
    gates: {
      fase0ContratoFirmadoFile: "Contrato_Marco_OT002_Reserva.pdf",
      fase0CopiaOtEnviadaCliente: true,
      fase1FotosVisitaFile: "3 fotografías cargadas (3/3)",
      fase1FotosVisitaFiles: [
        {
          id: "IMG-RES-1",
          name: "TorreB_Piso8_Recepcion.jpg",
          mimeType: "image/jpeg",
          sizeBytes: 2048000,
          previewUrl: makeSeedPhotoDataUrl(
            "Visita 0 · Recepción Torre B",
            "OT-002 · Constructora Reserva del Parque"
          ),
          uploadedAt: "2026-10-25",
        },
        {
          id: "IMG-RES-2",
          name: "TorreB_Piso8_SalaJuntas.jpg",
          mimeType: "image/jpeg",
          sizeBytes: 1920000,
          previewUrl: makeSeedPhotoDataUrl(
            "Visita 0 · Sala de Juntas",
            "OT-002 · Anclajes y cielo raso verificado"
          ),
          uploadedAt: "2026-10-25",
        },
        {
          id: "IMG-RES-3",
          name: "TorreB_Piso8_AccesoMontacarga.jpg",
          mimeType: "image/jpeg",
          sizeBytes: 1650000,
          previewUrl: makeSeedPhotoDataUrl(
            "Visita 0 · Acceso y Montacarga",
            "OT-002 · Logística de ingreso de paneles"
          ),
          uploadedAt: "2026-10-25",
        },
      ],
      fase1VideoVisitaFile: "Video_Levantamiento_TorreB.mp4",
      fase1VideoVisitaMedia: {
        id: "VID-RES-1",
        name: "Video_Levantamiento_TorreB.mp4",
        mimeType: "video/mp4",
        sizeBytes: 22400000,
        previewUrl: "",
        uploadedAt: "2026-10-25",
      },
      fase1PlanoAxonometricoFile: "Axonometrico_Salas_Recepcion.pdf",
      fase1PlanoAxonometricoMedia: {
        id: "PDF-RES-1",
        name: "Axonometrico_Salas_Recepcion.pdf",
        mimeType: "application/pdf",
        sizeBytes: 4180000,
        previewUrl: "",
        uploadedAt: "2026-10-26",
      },
      fase1ActaObraTexto: "Obra gris terminada, cielo raso listo para anclajes.",
      fase1ActaObraMedia: {
        id: "ACT-RES-1",
        name: "Acta_Obra_TorreB_OT002.pdf",
        mimeType: "application/pdf",
        sizeBytes: 780000,
        previewUrl: "",
        uploadedAt: "2026-10-26",
      },
      fase2RenderFile: "Render_Corporativo_Nogal_OT002.pdf",
      fase2PlanosCorteFile: "Planos_Taller_OT002.pdf",
      fase2ListadoInsumosFile: "Listado_Materiales_OT002.xlsx",
      fase4AvanceFabricacionPct: 65,
      fase5VisitaPreviaRectificacion: false,
      fase5AvanceInstalacionPct: 0,
      fase5CertificadoUrl: "/cert/OT-002-reserva-parque",
      fase5CertificadoFirmadoCliente: false,
      fase5CertificadoFirmadoPor: "",
      fase5CertificadoFirmadoCedula: "",
      fase5CertificadoFirmadoFecha: "",
      fase6PostventaSolicitada: false,
      fase6PostventaDetalle: "",
    },
    notifications: [
      {
        id: "NOTIF-201",
        timestamp: "2026-10-23 11:00",
        recipientEmail: "interventoria@reservadelparque.co",
        recipientName: "Constructora Reserva del Parque S.A.S.",
        fromStage: 0,
        toStage: 1,
        subject: "[Dr Project · OT-002] Inicio de Orden y Visita 0",
        summary: "Anticipo conciliado. Programada Visita 0 en obra.",
      },
      {
        id: "NOTIF-202",
        timestamp: "2026-11-10 17:05",
        recipientEmail: "interventoria@reservadelparque.co",
        recipientName: "Constructora Reserva del Parque S.A.S.",
        fromStage: 3,
        toStage: 4,
        subject: "[Dr Project · OT-002] Inicio de Fabricación en Planta",
        summary: "Insumos completos en taller. Avance actual de fabricación: 65%.",
      },
    ],
  };

  // 3. PROYECTO 3: Dra. Carolina Mendoza — $14.500.000 (Bloqueada en Fase 1 Visita 0 por falta de Plano Axonométrico)
  const carolinaSaleDate = "2026-11-09";
  const carolinaSchedule = calculateDeliveryPromise(
    carolinaSaleDate,
    stagesConfig
  );
  const carolinaValorBase = 14500000;
  const carolinaValuation = calculateContractValue(
    carolinaValorBase,
    "IVA_GENERAL",
    taxConfig
  );
  const carolinaContractors = buildContractorMilestones(2600000, 1300000);

  const ot003Carolina: WorkOrderRecord = {
    id: "WO-DANIEL-003",
    tenantId: "tenant-daniel",
    certificateToken: "OT-003-carolina-mendoza",
    code: "OT-003",
    sequenceNumber: 3,
    createdAt: "2026-11-09T15:10:00",
    clientName: "Dra. Carolina Mendoza",
    clientDocument: "52.918.403",
    clientAddress: "Av. 19 # 120-71 Consultorio 408, Bogotá",
    clientPhone: "315 709 3341",
    clientEmail: "dra.mendoza@clinicaestetica.co",
    saleDate: carolinaSaleDate,
    deliveryDate: carolinaSchedule.fechaEntrega,
    productPackage:
      "Mobiliario Clínico Asepsia, Recepción y Gabinetes de Consultorio",
    observations:
      "Superficies antibacterianas de alta resistencia y herrajes push-to-open.",
    taxRegime: "IVA_GENERAL",
    valorBase: carolinaValorBase,
    impuestoMonto: carolinaValuation.impuestoTotal,
    valorTotalContrato: carolinaValuation.valorTotalContrato,
    hasSecondAdvance: false,
    secondAdvanceStage: 2,
    paymentMilestones: [
      {
        id: "ANTICIPO_1",
        label: "Anticipo de Inicio (60%)",
        percentage: 60,
        amount: 8700000,
        triggerStage: 0,
        triggerDescription: "Al firmar contrato (Fase 0)",
        enabled: true,
        status: "COBRADO",
        invoiceNumber: "FE-2110",
        invoiceFile: "Factura_FE_2110_CarolinaMendoza.pdf",
        invoicedAt: "2026-11-09",
        paymentSupportFile: "Comprobante_Davivienda_8700000.pdf",
        paidAt: "2026-11-09",
      },
      {
        id: "ANTICIPO_2",
        label: "Segundo Anticipo de Avance (0%)",
        percentage: 0,
        amount: 0,
        triggerStage: 2,
        triggerDescription: "No aplica",
        enabled: false,
        status: "PENDIENTE",
        invoiceNumber: "",
        invoiceFile: "",
        invoicedAt: "",
        paymentSupportFile: "",
        paidAt: "",
      },
      {
        id: "PAGO_FINAL",
        label: "Pago Final Contra Entrega (40%)",
        percentage: 40,
        amount: 5800000,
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
    costosProyectados: {
      materiasPrimas: 5100000,
      fabricacionCarpintero: 2600000,
      instalacionInstalador: 1300000,
      transporte: 420000,
    },
    costosRealesBase: {
      materiasPrimas: 5100000,
      fabricacionCarpintero: 2600000,
      instalacionInstalador: 1300000,
      transporte: 420000,
    },
    supplierInvoices: [],
    assignedCarpenterId: "USR-04",
    assignedInstallerId: "USR-05",
    carpenterPayments: carolinaContractors.carpenterPayments,
    installerPayments: carolinaContractors.installerPayments,
    currentStage: 1,
    scheduleAlert: "RETRASADO",
    gates: {
      fase0ContratoFirmadoFile: "Contrato_OT003_Dra_Mendoza.pdf",
      fase0CopiaOtEnviadaCliente: true,
      fase1FotosVisitaFile: "1 fotografía cargada (1/3)",
      fase1FotosVisitaFiles: [
        {
          id: "IMG-CAR-1",
          name: "Consultorio_408_Medidas.jpg",
          mimeType: "image/jpeg",
          sizeBytes: 1520000,
          previewUrl: makeSeedPhotoDataUrl(
            "Visita 0 · Consultorio 408",
            "OT-003 · Dra. Carolina Mendoza"
          ),
          uploadedAt: "2026-11-11",
        },
      ],
      fase1VideoVisitaFile: "Video_Medidas_Consultorio_408.mp4",
      fase1VideoVisitaMedia: {
        id: "VID-CAR-1",
        name: "Video_Medidas_Consultorio_408.mp4",
        mimeType: "video/mp4",
        sizeBytes: 11200000,
        previewUrl: "",
        uploadedAt: "2026-11-11",
      },
      fase1PlanoAxonometricoFile: "", // Bloqueo activo: falta Plano Axonométrico PDF
      fase1PlanoAxonometricoMedia: null,
      fase1ActaObraTexto:
        "Toma de medidas completada. Pendiente validación de plano axonométrico.",
      fase1ActaObraMedia: null,
      fase2RenderFile: "",
      fase2PlanosCorteFile: "",
      fase2ListadoInsumosFile: "",
      fase4AvanceFabricacionPct: 0,
      fase5VisitaPreviaRectificacion: false,
      fase5AvanceInstalacionPct: 0,
      fase5CertificadoUrl: "/cert/OT-003-carolina-mendoza",
      fase5CertificadoFirmadoCliente: false,
      fase5CertificadoFirmadoPor: "",
      fase5CertificadoFirmadoCedula: "",
      fase5CertificadoFirmadoFecha: "",
      fase6PostventaSolicitada: false,
      fase6PostventaDetalle: "",
    },
    notifications: [
      {
        id: "NOTIF-301",
        timestamp: "2026-11-09 15:30",
        recipientEmail: "dra.mendoza@clinicaestetica.co",
        recipientName: "Dra. Carolina Mendoza",
        fromStage: 0,
        toStage: 1,
        subject: "[Dr Project · OT-003] Orden creada · En etapa Visita 0",
        summary:
          "Contrato firmado y anticipo del 60% recibido. Avanzamos a Visita 0.",
      },
    ],
  };

  // 4. TENANT 2 (tenant-demo — Mobiliario Norte S.A.S.): Proyecto propio OT-001 independiente
  const norteSaleDate = "2026-11-10";
  const norteSchedule = calculateDeliveryPromise(norteSaleDate, stagesConfig);
  const norteValorBase = 28500000;
  const norteValuation = calculateContractValue(
    norteValorBase,
    "IVA_GENERAL",
    taxConfig
  );
  const norteContractors = buildContractorMilestones(4900000, 2400000);

  const ot001Norte: WorkOrderRecord = {
    id: "WO-DEMO-001",
    tenantId: "tenant-demo",
    certificateToken: "OT-001-casa-del-mar",
    code: "OT-001",
    sequenceNumber: 1,
    createdAt: "2026-11-10T10:00:00",
    clientName: "Hotel Boutique Casa del Mar S.A.S.",
    clientDocument: "901.310.774-2",
    clientAddress: "Av. Santander # 44-18, Cartagena / Sede Norte",
    clientPhone: "314 889 2010",
    clientEmail: "proyectos@hotelcasadelmar.co",
    saleDate: norteSaleDate,
    deliveryDate: norteSchedule.fechaEntrega,
    productPackage:
      "Dotación Carpintería Suite Presidencial, Lobby Bar y Paneles Acústicos",
    observations:
      "Proyecto exclusivo de Mobiliario Norte S.A.S. Acabado teca hidrófuga.",
    taxRegime: "IVA_GENERAL",
    valorBase: norteValorBase,
    impuestoMonto: norteValuation.impuestoTotal,
    valorTotalContrato: norteValuation.valorTotalContrato,
    hasSecondAdvance: true,
    secondAdvanceStage: 3,
    paymentMilestones: [
      {
        id: "ANTICIPO_1",
        label: "Anticipo de Inicio (50%)",
        percentage: 50,
        amount: 14250000,
        triggerStage: 0,
        triggerDescription: "Al firmar contrato (Fase 0)",
        enabled: true,
        status: "COBRADO",
        invoiceNumber: "MN-101",
        invoiceFile: "Factura_MN_101_CasaDelMar.pdf",
        invoicedAt: "2026-11-10",
        paymentSupportFile: "Recibo_Bancolombia_Norte_14250000.pdf",
        paidAt: "2026-11-10",
      },
      {
        id: "ANTICIPO_2",
        label: "Segundo Anticipo de Avance (30%)",
        percentage: 30,
        amount: 8550000,
        triggerStage: 3,
        triggerDescription: "En Compras y Logística (Fase 3)",
        enabled: true,
        status: "PENDIENTE",
        invoiceNumber: "",
        invoiceFile: "",
        invoicedAt: "",
        paymentSupportFile: "",
        paidAt: "",
      },
      {
        id: "PAGO_FINAL",
        label: "Pago Final Contra Entrega (20%)",
        percentage: 20,
        amount: 5700000,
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
    costosProyectados: {
      materiasPrimas: 10200000,
      fabricacionCarpintero: 4900000,
      instalacionInstalador: 2400000,
      transporte: 850000,
    },
    costosRealesBase: {
      materiasPrimas: 10200000,
      fabricacionCarpintero: 4900000,
      instalacionInstalador: 2400000,
      transporte: 850000,
    },
    supplierInvoices: [],
    assignedCarpenterId: "USR-08",
    assignedInstallerId: "USR-09",
    carpenterPayments: norteContractors.carpenterPayments,
    installerPayments: norteContractors.installerPayments,
    currentStage: 2,
    scheduleAlert: "EN_TIEMPO",
    gates: {
      fase0ContratoFirmadoFile: "Contrato_MN_OT001_CasaDelMar.pdf",
      fase0CopiaOtEnviadaCliente: true,
      fase1FotosVisitaFile: "Fotos_Lobby_Suites_CasaDelMar.zip",
      fase1VideoVisitaFile: "Recorrido_Obra_CasaDelMar.mp4",
      fase1PlanoAxonometricoFile: "Axonometrico_Suites_Lobby_MN.pdf",
      fase1ActaObraTexto:
        "Medidas verificadas por Mobiliario Norte S.A.S. En etapa de Desarrollo.",
      fase2RenderFile: "Render_Suite_Presidencial_MN.pdf",
      fase2PlanosCorteFile: "Planos_Corte_Teca_MN.pdf",
      fase2ListadoInsumosFile: "",
      fase4AvanceFabricacionPct: 0,
      fase5VisitaPreviaRectificacion: false,
      fase5AvanceInstalacionPct: 0,
      fase5CertificadoUrl: "/cert/OT-001-casa-del-mar",
      fase5CertificadoFirmadoCliente: false,
      fase5CertificadoFirmadoPor: "",
      fase5CertificadoFirmadoCedula: "",
      fase5CertificadoFirmadoFecha: "",
      fase6PostventaSolicitada: false,
      fase6PostventaDetalle: "",
    },
    notifications: [
      {
        id: "NOTIF-MN-01",
        timestamp: "2026-11-10 10:15",
        recipientEmail: "proyectos@hotelcasadelmar.co",
        recipientName: "Hotel Boutique Casa del Mar S.A.S.",
        fromStage: 0,
        toStage: 1,
        subject: "[Mobiliario Norte · OT-001] Apertura de Orden y Visita 0",
        summary: "Anticipo del 50% conciliado. Iniciamos Visita 0.",
      },
      {
        id: "NOTIF-MN-02",
        timestamp: "2026-11-16 14:20",
        recipientEmail: "proyectos@hotelcasadelmar.co",
        recipientName: "Hotel Boutique Casa del Mar S.A.S.",
        fromStage: 1,
        toStage: 2,
        subject: "[Mobiliario Norte · OT-001] Avance a Estado 2: Desarrollo",
        summary: "Levantamiento completado. En elaboración de listado de insumos.",
      },
    ],
  };

  // Tenant 1 (Daniel Carpintería) inicia limpio en 0 órdenes para pruebas reales (primera orden será OT-001).
  void ot001Edwin;
  void ot002Reserva;
  void ot003Carolina;
  return [ot001Norte];
}

export interface DashboardMetricsSummary {
  totalContratadoBase: number;
  totalContratadoConImpuestos: number;
  totalFacturado: number;
  totalCobrado: number;
  carteraPendienteTotal: number;
  facturadoPendienteCobro: number;
  utilidadProyectadaTotal: number;
  utilidadRealTotal: number;
  margenRealPromedioPct: number;
  countByStage: Record<StageId, number>;
  redAlertsCount: number;
}

/**
 * Calcula los KPIs consolidados del Dashboard Principal a partir de todas las O.T.
 */
export function calculateDashboardMetrics(
  orders: readonly WorkOrderRecord[]
): DashboardMetricsSummary {
  let totalContratadoBase = 0;
  let totalContratadoConImpuestos = 0;
  let totalFacturado = 0;
  let totalCobrado = 0;
  let facturadoPendienteCobro = 0;
  let utilidadProyectadaTotal = 0;
  let utilidadRealTotal = 0;
  let redAlertsCount = 0;

  const countByStage: Record<StageId, number> = {
    0: 0,
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
    6: 0,
  };

  for (const order of orders) {
    totalContratadoBase += order.valorBase;
    totalContratadoConImpuestos += order.valorTotalContrato;
    countByStage[order.currentStage] =
      (countByStage[order.currentStage] ?? 0) + 1;

    for (const m of order.paymentMilestones) {
      if (!m.enabled) continue;
      if (m.status === "FACTURADO") {
        totalFacturado += m.amount;
        facturadoPendienteCobro += m.amount;
      } else if (m.status === "COBRADO") {
        totalFacturado += m.amount;
        totalCobrado += m.amount;
      }
    }

    const effectiveReal = getEffectiveRealCosts(order);
    const pyg = calculatePyGComparison(
      order.valorBase,
      order.costosProyectados,
      effectiveReal
    );

    utilidadProyectadaTotal += pyg.proyectado.utilidadPesos;
    utilidadRealTotal += pyg.real.utilidadPesos;

    const gateValidation = validateStageAdvancement(order);
    if (
      order.scheduleAlert === "RETRASADO" ||
      (!gateValidation.canAdvance && order.currentStage < 6)
    ) {
      redAlertsCount += 1;
    }
  }

  const carteraPendienteTotal = Math.max(0, totalContratadoBase - totalCobrado);
  const margenRealPromedioPct =
    totalContratadoBase > 0
      ? (utilidadRealTotal / totalContratadoBase) * 100
      : 0;

  return {
    totalContratadoBase,
    totalContratadoConImpuestos,
    totalFacturado,
    totalCobrado,
    carteraPendienteTotal,
    facturadoPendienteCobro,
    utilidadProyectadaTotal,
    utilidadRealTotal,
    margenRealPromedioPct,
    countByStage,
    redAlertsCount,
  };
}

export function formatOrderCode(sequenceNumber: number): string {
  return `OT-${String(sequenceNumber).padStart(3, "0")}`;
}

export function getNextOrderCode(orders: readonly WorkOrderRecord[]): {
  nextSequence: number;
  nextCode: string;
} {
  const maxSeq = orders.reduce(
    (max, o) => (o.sequenceNumber > max ? o.sequenceNumber : max),
    0
  );
  const nextSequence = maxSeq + 1;
  return {
    nextSequence,
    nextCode: formatOrderCode(nextSequence),
  };
}

export function loadWorkOrders(): WorkOrderRecord[] {
  if (typeof window === "undefined") {
    return createSeedWorkOrders();
  }
  try {
    const raw = window.localStorage.getItem(WORK_ORDERS_STORAGE_KEY);
    if (!raw) {
      return createSeedWorkOrders();
    }
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      return createSeedWorkOrders();
    }
    return parsed as WorkOrderRecord[];
  } catch {
    return createSeedWorkOrders();
  }
}

let pendingOrdersToSave: readonly WorkOrderRecord[] | null = null;
let saveOrdersTimer: ReturnType<typeof setTimeout> | null = null;
let unloadFlushRegistered = false;

function flushPendingWorkOrders(): void {
  if (typeof window === "undefined" || !pendingOrdersToSave) return;
  try {
    window.localStorage.setItem(
      WORK_ORDERS_STORAGE_KEY,
      JSON.stringify(pendingOrdersToSave)
    );
  } catch {
    // Ignorar cuota excedida en modo local
  }
  pendingOrdersToSave = null;
  if (saveOrdersTimer) {
    clearTimeout(saveOrdersTimer);
    saveOrdersTimer = null;
  }
}

export function saveWorkOrders(orders: readonly WorkOrderRecord[]): void {
  if (typeof window === "undefined") return;
  pendingOrdersToSave = orders;
  if (!unloadFlushRegistered) {
    unloadFlushRegistered = true;
    window.addEventListener("beforeunload", flushPendingWorkOrders);
  }
  if (saveOrdersTimer) {
    clearTimeout(saveOrdersTimer);
  }
  saveOrdersTimer = setTimeout(flushPendingWorkOrders, 300);
}

export function formatStageShortLabel(stage: StageId): string {
  const labels: Record<StageId, string> = {
    0: "0 · Creación O.T.",
    1: "1 · Visita 0",
    2: "2 · Desarrollo",
    3: "3 · Compras",
    4: "4 · Fabricación",
    5: "5 · Instalación",
    6: "6 · Terminado",
  };
  return labels[stage];
}

export { formatCOP };
