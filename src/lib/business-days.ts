export type StageId = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface WorkflowStageConfig {
  stage: StageId;
  code: string;
  name: string;
  businessDays: number;
  isTerminal: boolean;
  enablesPostventa: boolean;
  description: string;
}

export interface ComputedWorkflowStage extends WorkflowStageConfig {
  startDay: number;
  endDay: number | null;
  rangeLabel: string;
}

export interface ScheduledWorkflowStage extends ComputedWorkflowStage {
  startDate: string;
  endDate: string;
}

export interface DeliveryPromiseResult {
  fechaVenta: string;
  fechaEntrega: string;
  fechaEntregaDate: Date;
  promesaVentaDias: number;
  calendarDaysTotal: number;
  sundaysExcludedCount: number;
  postventaEnabledFromDate: string;
  stages: ScheduledWorkflowStage[];
}

export const WORKFLOW_STAGES_STORAGE_KEY = "dr_project_workflow_stages_v1";

export const DEFAULT_WORKFLOW_STAGES: readonly WorkflowStageConfig[] = [
  {
    stage: 0,
    code: "ESTADO_0",
    name: "Creación O.T.",
    businessDays: 2,
    isTerminal: false,
    enablesPostventa: false,
    description: "Apertura de orden, validación de anticipo y cargue inicial.",
  },
  {
    stage: 1,
    code: "ESTADO_1",
    name: "Visita 0",
    businessDays: 5,
    isTerminal: false,
    enablesPostventa: false,
    description: "Levantamiento técnico en obra y verificación de medidas.",
  },
  {
    stage: 2,
    code: "ESTADO_2",
    name: "Desarrollo del Proyecto",
    businessDays: 8,
    isTerminal: false,
    enablesPostventa: false,
    description: "Planos de taller, despiece técnico y aprobación de diseño.",
  },
  {
    stage: 3,
    code: "ESTADO_3",
    name: "Compras y Logística",
    businessDays: 7,
    isTerminal: false,
    enablesPostventa: false,
    description: "Adquisición de materias primas, herrajes y programación.",
  },
  {
    stage: 4,
    code: "ESTADO_4",
    name: "Fabricación / Carpintero",
    businessDays: 13,
    isTerminal: false,
    enablesPostventa: false,
    description: "Corte, enchape, ensamble en planta y control de calidad.",
  },
  {
    stage: 5,
    code: "ESTADO_5",
    name: "Instalación / Instalador",
    businessDays: 10,
    isTerminal: false,
    enablesPostventa: false,
    description: "Despacho a obra, montaje final y entrega de satisfacción.",
  },
  {
    stage: 6,
    code: "ESTADO_6",
    name: "Terminado",
    businessDays: 0,
    isTerminal: true,
    enablesPostventa: true,
    description: "Orden cerrada y conciliada. Habilita botón opcional de Postventa.",
  },
] as const;

/**
 * Convierte una fecha Date o string ISO (YYYY-MM-DD) a un objeto Date local a medianoche
 * para evitar desfases por zona horaria UTC.
 */
export function parseLocalDate(dateInput: Date | string): Date {
  if (dateInput instanceof Date) {
    return new Date(
      dateInput.getFullYear(),
      dateInput.getMonth(),
      dateInput.getDate()
    );
  }

  const trimmed = dateInput.trim();
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]) - 1;
    const day = Number(isoMatch[3]);
    return new Date(year, month, day);
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }

  return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
}

/**
 * Formatea un objeto Date a string ISO local YYYY-MM-DD.
 */
export function formatISODate(dateInput: Date | string): string {
  const date = parseLocalDate(dateInput);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Verifica si una fecha cae en domingo (getDay() === 0).
 * En Dr Project lunes a sábado son días hábiles; solo se excluyen los domingos.
 */
export function isSunday(dateInput: Date | string): boolean {
  return parseLocalDate(dateInput).getDay() === 0;
}

/**
 * Verifica si una fecha es día hábil (lunes a sábado = true, domingo = false).
 */
export function isBusinessDay(dateInput: Date | string): boolean {
  return !isSunday(dateInput);
}

/**
 * Suma días hábiles a una fecha inicial excluyendo exclusivamente los domingos.
 * Lunes (1) a sábado (6) cuentan como días hábiles.
 */
export function addBusinessDays(
  startDateInput: Date | string,
  businessDaysToAdd: number
): Date {
  const current = parseLocalDate(startDateInput);
  const targetDays = Math.max(0, Math.floor(businessDaysToAdd));

  if (targetDays === 0) {
    if (current.getDay() === 0) {
      current.setDate(current.getDate() + 1);
    }
    return current;
  }

  let added = 0;
  while (added < targetDays) {
    current.setDate(current.getDate() + 1);
    if (current.getDay() !== 0) {
      added += 1;
    }
  }

  return current;
}

/**
 * Cuenta cuántos días hábiles (lunes a sábado) han transcurrido entre dos fechas.
 */
export function countBusinessDaysBetween(
  startDateInput: Date | string,
  endDateInput: Date | string
): number {
  const start = parseLocalDate(startDateInput);
  const end = parseLocalDate(endDateInput);

  if (end <= start) {
    return 0;
  }

  const cursor = new Date(start.getTime());
  let count = 0;

  while (cursor < end) {
    cursor.setDate(cursor.getDate() + 1);
    if (cursor.getDay() !== 0) {
      count += 1;
    }
  }

  return count;
}

/**
 * Calcula la Promesa de Venta total (sumatoria automática de días hábiles de los estados 0 a 5).
 * Por defecto: 2 + 5 + 8 + 7 + 13 + 10 = 45 días hábiles.
 */
export function calculateSalesPromiseDays(
  stages: readonly WorkflowStageConfig[] = DEFAULT_WORKFLOW_STAGES
): number {
  return stages.reduce((acc, item) => {
    if (item.isTerminal) {
      return acc;
    }
    const validDays = Number.isFinite(item.businessDays)
      ? Math.max(0, Math.floor(item.businessDays))
      : 0;
    return acc + validDays;
  }, 0);
}

/**
 * Calcula los rangos acumulados de días hábiles por estado (ej. Días 0 a 2, Días 2 a 7, ..., Día 45+).
 */
export function computeWorkflowStageRanges(
  stages: readonly WorkflowStageConfig[] = DEFAULT_WORKFLOW_STAGES
): ComputedWorkflowStage[] {
  let cursorDay = 0;

  return stages.map((stage) => {
    if (stage.isTerminal) {
      return {
        ...stage,
        businessDays: 0,
        startDay: cursorDay,
        endDay: null,
        rangeLabel: `Día ${cursorDay}+`,
      };
    }

    const duration = Number.isFinite(stage.businessDays)
      ? Math.max(0, Math.floor(stage.businessDays))
      : 0;
    const startDay = cursorDay;
    const endDay = cursorDay + duration;
    cursorDay = endDay;

    return {
      ...stage,
      businessDays: duration,
      startDay,
      endDay,
      rangeLabel: `Días ${startDay} a ${endDay}`,
    };
  });
}

/**
 * Calcula la Fecha de Entrega y el cronograma completo por estado a partir de la Fecha de Venta,
 * excluyendo únicamente los domingos.
 */
export function calculateDeliveryPromise(
  saleDateInput: Date | string,
  stages: readonly WorkflowStageConfig[] = DEFAULT_WORKFLOW_STAGES
): DeliveryPromiseResult {
  const saleDate = parseLocalDate(saleDateInput);
  const computedRanges = computeWorkflowStageRanges(stages);
  const promesaVentaDias = calculateSalesPromiseDays(stages);
  const deliveryDate = addBusinessDays(saleDate, promesaVentaDias);

  const msPerDay = 1000 * 60 * 60 * 24;
  const calendarDaysTotal = Math.round(
    (deliveryDate.getTime() - saleDate.getTime()) / msPerDay
  );

  // Contar domingos excluidos en el rango (Fecha de Venta, Fecha de Entrega]
  let sundaysExcludedCount = 0;
  const cursor = new Date(saleDate.getTime());
  while (cursor < deliveryDate) {
    cursor.setDate(cursor.getDate() + 1);
    if (cursor.getDay() === 0) {
      sundaysExcludedCount += 1;
    }
  }

  const scheduledStages: ScheduledWorkflowStage[] = computedRanges.map(
    (stage) => {
      const stageStartDate =
        stage.startDay === 0
          ? saleDate
          : addBusinessDays(saleDate, stage.startDay);
      const stageEndDate =
        stage.endDay === null
          ? deliveryDate
          : addBusinessDays(saleDate, stage.endDay);

      return {
        ...stage,
        startDate: formatISODate(stageStartDate),
        endDate: formatISODate(stageEndDate),
      };
    }
  );

  const fechaEntregaISO = formatISODate(deliveryDate);

  return {
    fechaVenta: formatISODate(saleDate),
    fechaEntrega: fechaEntregaISO,
    fechaEntregaDate: deliveryDate,
    promesaVentaDias,
    calendarDaysTotal,
    sundaysExcludedCount,
    postventaEnabledFromDate: fechaEntregaISO,
    stages: scheduledStages,
  };
}

/**
 * Carga la parametrización de estados desde localStorage (o retorna los valores por defecto).
 */
export function loadWorkflowStagesConfig(): WorkflowStageConfig[] {
  if (typeof window === "undefined") {
    return DEFAULT_WORKFLOW_STAGES.map((s) => ({ ...s }));
  }

  try {
    const raw = window.localStorage.getItem(WORKFLOW_STAGES_STORAGE_KEY);
    if (!raw) {
      return DEFAULT_WORKFLOW_STAGES.map((s) => ({ ...s }));
    }
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      return DEFAULT_WORKFLOW_STAGES.map((s) => ({ ...s }));
    }

    return DEFAULT_WORKFLOW_STAGES.map((defaultStage) => {
      const match = parsed.find(
        (item: unknown) =>
          typeof item === "object" &&
          item !== null &&
          "stage" in item &&
          (item as { stage: unknown }).stage === defaultStage.stage
      ) as Partial<WorkflowStageConfig> | undefined;

      if (!match || defaultStage.isTerminal) {
        return { ...defaultStage };
      }

      const days =
        typeof match.businessDays === "number" &&
        Number.isFinite(match.businessDays) &&
        match.businessDays >= 0
          ? Math.floor(match.businessDays)
          : defaultStage.businessDays;

      return {
        ...defaultStage,
        businessDays: days,
      };
    });
  } catch {
    return DEFAULT_WORKFLOW_STAGES.map((s) => ({ ...s }));
  }
}

/**
 * Guarda la parametrización de tiempos por estado en localStorage.
 */
export function saveWorkflowStagesConfig(
  stages: readonly WorkflowStageConfig[]
): void {
  if (typeof window === "undefined") {
    return;
  }
  window.localStorage.setItem(
    WORKFLOW_STAGES_STORAGE_KEY,
    JSON.stringify(stages)
  );
}
