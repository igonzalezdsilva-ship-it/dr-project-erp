export type TaxRegime = "IVA_GENERAL" | "AIU";

export interface AIUConfig {
  administracionPct: number; // A%
  imprevistosPct: number; // I%
  utilidadPct: number; // U%
  ivaSobreUtilidadPct: number; // 19% por defecto sobre U
}

export interface TaxParametersConfig {
  defaultRegime: TaxRegime;
  ivaGeneralPct: number; // 19% por defecto
  aiu: AIUConfig;
}

export interface ContractValuationResult {
  regime: TaxRegime;
  valorBase: number; // Ingreso Neto antes de impuestos
  ivaGeneralPct: number;
  ivaGeneralMonto: number;
  administracionPct: number;
  administracionMonto: number;
  imprevistosPct: number;
  imprevistosMonto: number;
  utilidadPct: number;
  utilidadMonto: number;
  totalAiuPct: number;
  totalAiuMonto: number;
  ivaSobreUtilidadPct: number;
  ivaSobreUtilidadMonto: number;
  impuestoTotal: number;
  tasaImpuestoEfectivaPct: number;
  valorTotalContrato: number;
}

export interface ProjectCostsBreakdown {
  materiasPrimas: number;
  fabricacionCarpintero: number;
  instalacionInstalador: number;
  transporte: number;
}

export interface PyGStatement {
  ingresoNeto: number; // Valor Base antes de impuestos
  costos: ProjectCostsBreakdown;
  costosTotales: number;
  utilidadPesos: number; // $
  margenPct: number; // %
}

export interface CostCategoryVariance {
  key: keyof ProjectCostsBreakdown;
  label: string;
  proyectado: number;
  real: number;
  diferenciaPesos: number;
  diferenciaPct: number;
}

export interface PyGComparisonResult {
  ingresoNeto: number;
  proyectado: PyGStatement;
  real: PyGStatement;
  variacionCostosPesos: number;
  variacionUtilidadPesos: number;
  variacionMargenPuntos: number;
  rubros: CostCategoryVariance[];
}

export const TAX_PARAMETERS_STORAGE_KEY = "dr_project_tax_parameters_v1";

export const DEFAULT_TAX_PARAMETERS: TaxParametersConfig = {
  defaultRegime: "IVA_GENERAL",
  ivaGeneralPct: 19,
  aiu: {
    administracionPct: 10,
    imprevistosPct: 5,
    utilidadPct: 10,
    ivaSobreUtilidadPct: 19,
  },
};

function sanitizeNonNegative(value: number): number {
  if (!Number.isFinite(value) || value < 0) {
    return 0;
  }
  return value;
}

/**
 * Calcula el Valor Total del Contrato y el desglose tributario según el régimen elegido:
 * - IVA_GENERAL: Impuesto = Valor Base * (ivaGeneralPct / 100)
 * - AIU: A = Base * A%, I = Base * I%, U = Base * U%, IVA = U * (ivaSobreUtilidadPct / 100)
 */
export function calculateContractValue(
  valorBaseInput: number,
  regime: TaxRegime,
  config: TaxParametersConfig = DEFAULT_TAX_PARAMETERS
): ContractValuationResult {
  const valorBase = sanitizeNonNegative(valorBaseInput);
  const ivaGeneralPct = sanitizeNonNegative(config.ivaGeneralPct);
  const administracionPct = sanitizeNonNegative(config.aiu.administracionPct);
  const imprevistosPct = sanitizeNonNegative(config.aiu.imprevistosPct);
  const utilidadPct = sanitizeNonNegative(config.aiu.utilidadPct);
  const ivaSobreUtilidadPct = sanitizeNonNegative(
    config.aiu.ivaSobreUtilidadPct
  );

  const ivaGeneralMonto = Math.round(valorBase * (ivaGeneralPct / 100));
  const administracionMonto = Math.round(valorBase * (administracionPct / 100));
  const imprevistosMonto = Math.round(valorBase * (imprevistosPct / 100));
  const utilidadMonto = Math.round(valorBase * (utilidadPct / 100));

  const totalAiuPct = administracionPct + imprevistosPct + utilidadPct;
  const totalAiuMonto =
    administracionMonto + imprevistosMonto + utilidadMonto;

  const ivaSobreUtilidadMonto = Math.round(
    utilidadMonto * (ivaSobreUtilidadPct / 100)
  );

  if (regime === "IVA_GENERAL") {
    const impuestoTotal = ivaGeneralMonto;
    const valorTotalContrato = valorBase + impuestoTotal;

    return {
      regime,
      valorBase,
      ivaGeneralPct,
      ivaGeneralMonto,
      administracionPct,
      administracionMonto,
      imprevistosPct,
      imprevistosMonto,
      utilidadPct,
      utilidadMonto,
      totalAiuPct,
      totalAiuMonto,
      ivaSobreUtilidadPct,
      ivaSobreUtilidadMonto,
      impuestoTotal,
      tasaImpuestoEfectivaPct: ivaGeneralPct,
      valorTotalContrato,
    };
  }

  // Régimen AIU: El IVA se liquida sobre el rubro de Utilidad (U)
  const impuestoTotal = ivaSobreUtilidadMonto;
  const tasaImpuestoEfectivaPct = (utilidadPct * ivaSobreUtilidadPct) / 100;
  const valorTotalContrato = valorBase + impuestoTotal;

  return {
    regime,
    valorBase,
    ivaGeneralPct,
    ivaGeneralMonto,
    administracionPct,
    administracionMonto,
    imprevistosPct,
    imprevistosMonto,
    utilidadPct,
    utilidadMonto,
    totalAiuPct,
    totalAiuMonto,
    ivaSobreUtilidadPct,
    ivaSobreUtilidadMonto,
    impuestoTotal,
    tasaImpuestoEfectivaPct,
    valorTotalContrato,
  };
}

/**
 * Calcula un estado de P&G individual (Proyectado o Real):
 * Ingreso Neto (Valor Base antes de impuestos) menos Costos
 * (Materias Primas + Fabricación Carpintero + Instalación Instalador + Transporte).
 */
export function calculatePyGStatement(
  ingresoNetoInput: number,
  costosInput: ProjectCostsBreakdown
): PyGStatement {
  const ingresoNeto = sanitizeNonNegative(ingresoNetoInput);
  const costos: ProjectCostsBreakdown = {
    materiasPrimas: sanitizeNonNegative(costosInput.materiasPrimas),
    fabricacionCarpintero: sanitizeNonNegative(
      costosInput.fabricacionCarpintero
    ),
    instalacionInstalador: sanitizeNonNegative(
      costosInput.instalacionInstalador
    ),
    transporte: sanitizeNonNegative(costosInput.transporte),
  };

  const costosTotales =
    costos.materiasPrimas +
    costos.fabricacionCarpintero +
    costos.instalacionInstalador +
    costos.transporte;

  const utilidadPesos = ingresoNeto - costosTotales;
  const margenPct =
    ingresoNeto > 0 ? (utilidadPesos / ingresoNeto) * 100 : 0;

  return {
    ingresoNeto,
    costos,
    costosTotales,
    utilidadPesos,
    margenPct,
  };
}

/**
 * Calcula el comparativo P&G Proyectado vs. Real sobre el Ingreso Neto (Valor Base antes de impuestos).
 */
export function calculatePyGComparison(
  ingresoNetoInput: number,
  costosProyectados: ProjectCostsBreakdown,
  costosReales: ProjectCostsBreakdown
): PyGComparisonResult {
  const proyectado = calculatePyGStatement(ingresoNetoInput, costosProyectados);
  const real = calculatePyGStatement(ingresoNetoInput, costosReales);

  const variacionCostosPesos = real.costosTotales - proyectado.costosTotales;
  const variacionUtilidadPesos = real.utilidadPesos - proyectado.utilidadPesos;
  const variacionMargenPuntos = real.margenPct - proyectado.margenPct;

  const labels: Array<{
    key: keyof ProjectCostsBreakdown;
    label: string;
  }> = [
    { key: "materiasPrimas", label: "Materias Primas" },
    { key: "fabricacionCarpintero", label: "Fabricación Carpintero" },
    { key: "instalacionInstalador", label: "Instalación Instalador" },
    { key: "transporte", label: "Transporte" },
  ];

  const rubros: CostCategoryVariance[] = labels.map(({ key, label }) => {
    const valProy = proyectado.costos[key];
    const valReal = real.costos[key];
    const diferenciaPesos = valReal - valProy;
    const diferenciaPct =
      valProy > 0 ? (diferenciaPesos / valProy) * 100 : 0;

    return {
      key,
      label,
      proyectado: valProy,
      real: valReal,
      diferenciaPesos,
      diferenciaPct,
    };
  });

  return {
    ingresoNeto: proyectado.ingresoNeto,
    proyectado,
    real,
    variacionCostosPesos,
    variacionUtilidadPesos,
    variacionMargenPuntos,
    rubros,
  };
}

/**
 * Formatea montos en pesos colombianos ($ COP) con precisión numérica.
 */
export function formatCOP(amount: number): string {
  const rounded = Math.round(Number.isFinite(amount) ? amount : 0);
  const sign = rounded < 0 ? "-" : "";
  const abs = Math.abs(rounded);
  return `${sign}$${abs.toLocaleString("es-CO")}`;
}

/**
 * Formatea porcentajes con decimales controlados.
 */
export function formatPercentage(value: number, decimals = 1): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `${safe.toFixed(decimals)}%`;
}

/**
 * Carga la configuración tributaria desde localStorage (o devuelve la configuración por defecto).
 */
export function loadTaxParametersConfig(): TaxParametersConfig {
  if (typeof window === "undefined") {
    return {
      ...DEFAULT_TAX_PARAMETERS,
      aiu: { ...DEFAULT_TAX_PARAMETERS.aiu },
    };
  }

  try {
    const raw = window.localStorage.getItem(TAX_PARAMETERS_STORAGE_KEY);
    if (!raw) {
      return {
        ...DEFAULT_TAX_PARAMETERS,
        aiu: { ...DEFAULT_TAX_PARAMETERS.aiu },
      };
    }

    const parsed = JSON.parse(raw) as Partial<TaxParametersConfig>;
    return {
      defaultRegime:
        parsed.defaultRegime === "AIU" ? "AIU" : "IVA_GENERAL",
      ivaGeneralPct:
        typeof parsed.ivaGeneralPct === "number" &&
        Number.isFinite(parsed.ivaGeneralPct)
          ? sanitizeNonNegative(parsed.ivaGeneralPct)
          : DEFAULT_TAX_PARAMETERS.ivaGeneralPct,
      aiu: {
        administracionPct:
          typeof parsed.aiu?.administracionPct === "number" &&
          Number.isFinite(parsed.aiu.administracionPct)
            ? sanitizeNonNegative(parsed.aiu.administracionPct)
            : DEFAULT_TAX_PARAMETERS.aiu.administracionPct,
        imprevistosPct:
          typeof parsed.aiu?.imprevistosPct === "number" &&
          Number.isFinite(parsed.aiu.imprevistosPct)
            ? sanitizeNonNegative(parsed.aiu.imprevistosPct)
            : DEFAULT_TAX_PARAMETERS.aiu.imprevistosPct,
        utilidadPct:
          typeof parsed.aiu?.utilidadPct === "number" &&
          Number.isFinite(parsed.aiu.utilidadPct)
            ? sanitizeNonNegative(parsed.aiu.utilidadPct)
            : DEFAULT_TAX_PARAMETERS.aiu.utilidadPct,
        ivaSobreUtilidadPct:
          typeof parsed.aiu?.ivaSobreUtilidadPct === "number" &&
          Number.isFinite(parsed.aiu.ivaSobreUtilidadPct)
            ? sanitizeNonNegative(parsed.aiu.ivaSobreUtilidadPct)
            : DEFAULT_TAX_PARAMETERS.aiu.ivaSobreUtilidadPct,
      },
    };
  } catch {
    return {
      ...DEFAULT_TAX_PARAMETERS,
      aiu: { ...DEFAULT_TAX_PARAMETERS.aiu },
    };
  }
}

/**
 * Guarda la configuración tributaria en localStorage.
 */
export function saveTaxParametersConfig(config: TaxParametersConfig): void {
  if (typeof window === "undefined") {
    return;
  }
  window.localStorage.setItem(
    TAX_PARAMETERS_STORAGE_KEY,
    JSON.stringify(config)
  );
}
