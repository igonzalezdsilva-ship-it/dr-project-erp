"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { useAppStore } from "@/context/AppStoreContext";
import { calculateDeliveryPromise } from "@/lib/business-days";
import {
  ProjectCostsBreakdown,
  TaxRegime,
  calculateContractValue,
  calculatePyGComparison,
  formatCOP,
  formatPercentage,
} from "@/lib/finance-calculator";
import { SecondAdvanceTriggerStage } from "@/lib/work-orders";

export function NewOrderModal() {
  const router = useRouter();
  const {
    isNewOrderModalOpen,
    setIsNewOrderModalOpen,
    stagesConfig,
    taxConfig,
    nextOrderMeta,
    createWorkOrder,
  } = useAppStore();

  const [clientName, setClientName] = useState("");
  const [clientDoc, setClientDoc] = useState("");
  const [clientAddress, setClientAddress] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [saleDate, setSaleDate] = useState("2026-11-23");
  const [productPackage, setProductPackage] = useState(
    "Paquete Integral Cocina Arquitectónica y Mobiliario Fijo"
  );
  const [observations, setObservations] = useState("");
  const [taxRegime, setTaxRegime] = useState<TaxRegime>(
    taxConfig.defaultRegime
  );
  const [valorBase, setValorBase] = useState<number>(22000000);

  const [anticipo1Pct, setAnticipo1Pct] = useState<number>(50);
  const [hasSecondAdvance, setHasSecondAdvance] = useState<boolean>(true);
  const [anticipo2Pct, setAnticipo2Pct] = useState<number>(30);
  const [anticipo2Stage, setAnticipo2Stage] =
    useState<SecondAdvanceTriggerStage>(3);
  const [pagoFinalPct, setPagoFinalPct] = useState<number>(20);

  const [costMaterias, setCostMaterias] = useState<number>(8200000);
  const [costCarpintero, setCostCarpintero] = useState<number>(3800000);
  const [costInstalador, setCostInstalador] = useState<number>(1900000);
  const [costTransporte, setCostTransporte] = useState<number>(650000);

  const [contratoFile, setContratoFile] = useState("Contrato_Firmado_OT.pdf");
  const [copiaEnviada, setCopiaEnviada] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  const deliverySchedule = useMemo(
    () => calculateDeliveryPromise(saleDate, stagesConfig),
    [saleDate, stagesConfig]
  );

  const valuation = useMemo(
    () => calculateContractValue(valorBase, taxRegime, taxConfig),
    [valorBase, taxRegime, taxConfig]
  );

  const paymentSumPct = useMemo(
    () =>
      anticipo1Pct +
      (hasSecondAdvance ? anticipo2Pct : 0) +
      pagoFinalPct,
    [anticipo1Pct, hasSecondAdvance, anticipo2Pct, pagoFinalPct]
  );

  const projectedPyG = useMemo(() => {
    const costs: ProjectCostsBreakdown = {
      materiasPrimas: costMaterias,
      fabricacionCarpintero: costCarpintero,
      instalacionInstalador: costInstalador,
      transporte: costTransporte,
    };
    return calculatePyGComparison(valorBase, costs, costs);
  }, [
    valorBase,
    costMaterias,
    costCarpintero,
    costInstalador,
    costTransporte,
  ]);

  if (!isNewOrderModalOpen) return null;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (!clientName.trim() || !clientDoc.trim() || !clientEmail.trim()) {
      setFormError(
        "Completa Nombre, Cédula/NIT y Correo del cliente para crear la Orden de Trabajo."
      );
      return;
    }

    if (Math.round(paymentSumPct * 100) / 100 !== 100) {
      setFormError(
        `La forma de pago del cliente debe sumar exactamente 100% (actual: ${paymentSumPct}%).`
      );
      return;
    }

    const created = createWorkOrder({
      clientName,
      clientDocument: clientDoc,
      clientAddress,
      clientPhone,
      clientEmail,
      saleDate,
      productPackage,
      observations,
      taxRegime,
      valorBase,
      anticipo1Pct,
      hasSecondAdvance,
      anticipo2Pct,
      anticipo2Stage,
      pagoFinalPct,
      costosProyectados: {
        materiasPrimas: costMaterias,
        fabricacionCarpintero: costCarpintero,
        instalacionInstalador: costInstalador,
        transporte: costTransporte,
      },
      fase0ContratoFirmadoFile: contratoFile,
      fase0CopiaOtEnviadaCliente: copiaEnviada,
    });

    setIsNewOrderModalOpen(false);
    setClientName("");
    setClientDoc("");
    setClientAddress("");
    setClientPhone("");
    setClientEmail("");
    setObservations("");
    router.push(`/ordenes/${created.code}`);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#1D1D1F]/30 p-4 backdrop-blur-xs">
      <div className="relative max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-[#E5E5EA] bg-[#FFFFFF]">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E5E5EA] bg-[#F5F5F7] px-6 py-4">
          <div>
            <h2 className="text-base font-semibold tracking-tight text-[#1D1D1F] tabular-nums">
              Crear Nueva Orden de Trabajo ({nextOrderMeta.nextCode})
            </h2>
            <p className="text-xs text-[#6E6E73]">
              Promesa de entrega automática:{" "}
              <strong className="text-[#1D1D1F] tabular-nums">
                {deliverySchedule.fechaEntrega}
              </strong>{" "}
              ({deliverySchedule.promesaVentaDias} días hábiles lun–sáb)
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsNewOrderModalOpen(false)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] text-[#6E6E73] hover:text-[#1D1D1F]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 p-6 text-xs">
          {formError && (
            <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 font-medium text-[#DC2626]">
              {formError}
            </div>
          )}

          {/* Cliente y Venta */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label className="mb-1 block font-medium text-[#1D1D1F]">
                Nombre del Cliente / Razón Social *
              </label>
              <input
                type="text"
                required
                placeholder="Ej. Arq. Mateo Restrepo"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                className="w-full rounded-md border border-[#E5E5EA] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1D1D1F]"
              />
            </div>
            <div>
              <label className="mb-1 block font-medium text-[#1D1D1F]">
                Cédula / NIT *
              </label>
              <input
                type="text"
                required
                placeholder="Ej. 80.192.440"
                value={clientDoc}
                onChange={(e) => setClientDoc(e.target.value)}
                className="w-full rounded-md border border-[#E5E5EA] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1D1D1F] tabular-nums"
              />
            </div>
            <div>
              <label className="mb-1 block font-medium text-[#1D1D1F]">
                Correo Electrónico *
              </label>
              <input
                type="email"
                required
                placeholder="cliente@correo.com"
                value={clientEmail}
                onChange={(e) => setClientEmail(e.target.value)}
                className="w-full rounded-md border border-[#E5E5EA] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1D1D1F]"
              />
            </div>
            <div>
              <label className="mb-1 block font-medium text-[#1D1D1F]">
                Dirección de Obra / Entrega
              </label>
              <input
                type="text"
                placeholder="Cra 11 # 93-40 Apto 601"
                value={clientAddress}
                onChange={(e) => setClientAddress(e.target.value)}
                className="w-full rounded-md border border-[#E5E5EA] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1D1D1F]"
              />
            </div>
            <div>
              <label className="mb-1 block font-medium text-[#1D1D1F]">
                Teléfono
              </label>
              <input
                type="text"
                placeholder="310 555 0192"
                value={clientPhone}
                onChange={(e) => setClientPhone(e.target.value)}
                className="w-full rounded-md border border-[#E5E5EA] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1D1D1F] tabular-nums"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block font-medium text-[#1D1D1F]">
                  Fecha de Venta
                </label>
                <input
                  type="date"
                  value={saleDate}
                  onChange={(e) => setSaleDate(e.target.value)}
                  className="w-full rounded-md border border-[#E5E5EA] bg-[#FFFFFF] px-2.5 py-2 text-xs text-[#1D1D1F] tabular-nums"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-[#6E6E73]">
                  Fecha Entrega (Auto)
                </label>
                <input
                  type="text"
                  readOnly
                  value={deliverySchedule.fechaEntrega}
                  className="w-full rounded-md border border-[#E5E5EA] bg-[#F5F5F7] px-2.5 py-2 font-semibold text-[#1D1D1F] tabular-nums"
                />
              </div>
            </div>
            <div className="md:col-span-2">
              <label className="mb-1 block font-medium text-[#1D1D1F]">
                Producto (Paquete Integral)
              </label>
              <input
                type="text"
                value={productPackage}
                onChange={(e) => setProductPackage(e.target.value)}
                className="w-full rounded-md border border-[#E5E5EA] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1D1D1F]"
              />
            </div>
            <div>
              <label className="mb-1 block font-medium text-[#1D1D1F]">
                Observaciones
              </label>
              <input
                type="text"
                placeholder="Especificaciones especiales..."
                value={observations}
                onChange={(e) => setObservations(e.target.value)}
                className="w-full rounded-md border border-[#E5E5EA] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1D1D1F]"
              />
            </div>
          </div>

          {/* Modalidad Tributaria y Forma de Pago (100%) */}
          <div className="grid grid-cols-1 gap-5 border-t border-[#E5E5EA] pt-5 lg:grid-cols-2 tabular-nums">
            <div className="space-y-3 rounded-lg border border-[#E5E5EA] bg-[#F5F5F7]/60 p-4">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#1D1D1F]">
                  Modalidad Tributaria y Valor Base
                </span>
                <div className="inline-flex rounded-md border border-[#E5E5EA] bg-[#FFFFFF] p-0.5">
                  <button
                    type="button"
                    onClick={() => setTaxRegime("IVA_GENERAL")}
                    className={`rounded px-2.5 py-1 text-xs font-medium ${
                      taxRegime === "IVA_GENERAL"
                        ? "bg-[#1D1D1F] text-[#FFFFFF]"
                        : "text-[#6E6E73]"
                    }`}
                  >
                    IVA {taxConfig.ivaGeneralPct}%
                  </button>
                  <button
                    type="button"
                    onClick={() => setTaxRegime("AIU")}
                    className={`rounded px-2.5 py-1 text-xs font-medium ${
                      taxRegime === "AIU"
                        ? "bg-[#1D1D1F] text-[#FFFFFF]"
                        : "text-[#6E6E73]"
                    }`}
                  >
                    Esquema AIU
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-4">
                <label className="font-medium text-[#6E6E73]">
                  Valor Base (Ingreso Neto antes de impuestos $):
                </label>
                <input
                  type="number"
                  step={100000}
                  min={0}
                  value={valorBase}
                  onChange={(e) =>
                    setValorBase(Math.max(0, Number(e.target.value) || 0))
                  }
                  className="w-40 rounded-md border border-[#E5E5EA] bg-[#FFFFFF] px-3 py-1.5 text-right font-semibold text-[#1D1D1F]"
                />
              </div>

              <div className="flex items-center justify-between border-t border-[#E5E5EA] pt-2">
                <span className="text-[#6E6E73]">
                  Impuesto ({formatPercentage(valuation.tasaImpuestoEfectivaPct, 2)}
                  ):{" "}
                  <strong className="text-[#1D1D1F]">
                    {formatCOP(valuation.impuestoTotal)}
                  </strong>
                </span>
                <span className="font-semibold text-[#1D1D1F]">
                  Total Contrato: {formatCOP(valuation.valorTotalContrato)}
                </span>
              </div>
            </div>

            <div className="space-y-3 rounded-lg border border-[#E5E5EA] bg-[#F5F5F7]/60 p-4">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#1D1D1F]">
                  Forma de Pago del Cliente (Suma 100%)
                </span>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                    paymentSumPct === 100
                      ? "border-[#BBF7D0] bg-[#F0FDF4] text-[#16A34A]"
                      : "border-[#FECACA] bg-[#FEF2F2] text-[#DC2626]"
                  }`}
                >
                  Suma: {paymentSumPct}%
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="rounded border border-[#E5E5EA] bg-[#FFFFFF] p-2">
                  <label className="block text-[11px] text-[#6E6E73]">
                    1. Anticipo (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={anticipo1Pct}
                    onChange={(e) =>
                      setAnticipo1Pct(Number(e.target.value) || 0)
                    }
                    className="mt-1 w-full rounded border border-[#E5E5EA] bg-[#F5F5F7] px-2 py-1 text-right font-semibold"
                  />
                </div>

                <div className="rounded border border-[#E5E5EA] bg-[#FFFFFF] p-2">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] text-[#6E6E73]">
                      2. Avance (%)
                    </label>
                    <input
                      type="checkbox"
                      checked={hasSecondAdvance}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setHasSecondAdvance(checked);
                        if (!checked) setPagoFinalPct(100 - anticipo1Pct);
                      }}
                    />
                  </div>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    disabled={!hasSecondAdvance}
                    value={hasSecondAdvance ? anticipo2Pct : 0}
                    onChange={(e) =>
                      setAnticipo2Pct(Number(e.target.value) || 0)
                    }
                    className="mt-1 w-full rounded border border-[#E5E5EA] bg-[#F5F5F7] px-2 py-1 text-right font-semibold disabled:opacity-40"
                  />
                  {hasSecondAdvance && (
                    <select
                      value={anticipo2Stage}
                      onChange={(e) =>
                        setAnticipo2Stage(
                          Number(e.target.value) as SecondAdvanceTriggerStage
                        )
                      }
                      className="mt-1 w-full rounded border border-[#E5E5EA] bg-[#FFFFFF] px-1 py-0.5 text-[10px]"
                    >
                      <option value={1}>Hito: Visita 0</option>
                      <option value={2}>Hito: Desarrollo</option>
                      <option value={3}>Hito: Compras</option>
                      <option value={4}>Hito: Fabricación</option>
                    </select>
                  )}
                </div>

                <div className="rounded border border-[#E5E5EA] bg-[#FFFFFF] p-2">
                  <label className="block text-[11px] text-[#6E6E73]">
                    3. Final (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={pagoFinalPct}
                    onChange={(e) =>
                      setPagoFinalPct(Number(e.target.value) || 0)
                    }
                    className="mt-1 w-full rounded border border-[#E5E5EA] bg-[#F5F5F7] px-2 py-1 text-right font-semibold"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Presupuesto P&G y Soportes Fase 0 */}
          <div className="grid grid-cols-1 gap-5 border-t border-[#E5E5EA] pt-5 lg:grid-cols-2 tabular-nums">
            <div className="space-y-3 rounded-lg border border-[#E5E5EA] bg-[#F5F5F7]/60 p-4">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#1D1D1F]">
                  Presupuesto de Costos (P&G Proyectado)
                </span>
                <span className="font-semibold text-[#16A34A]">
                  Utilidad: {formatCOP(projectedPyG.proyectado.utilidadPesos)} (
                  {formatPercentage(projectedPyG.proyectado.margenPct)})
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] text-[#6E6E73]">
                    Materias Primas ($)
                  </label>
                  <input
                    type="number"
                    step={50000}
                    value={costMaterias}
                    onChange={(e) =>
                      setCostMaterias(Number(e.target.value) || 0)
                    }
                    className="mt-1 w-full rounded border border-[#E5E5EA] bg-[#FFFFFF] px-2.5 py-1 text-right font-medium"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#6E6E73]">
                    Fabricación Carpintero ($)
                  </label>
                  <input
                    type="number"
                    step={50000}
                    value={costCarpintero}
                    onChange={(e) =>
                      setCostCarpintero(Number(e.target.value) || 0)
                    }
                    className="mt-1 w-full rounded border border-[#E5E5EA] bg-[#FFFFFF] px-2.5 py-1 text-right font-medium"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#6E6E73]">
                    Instalación Instalador ($)
                  </label>
                  <input
                    type="number"
                    step={50000}
                    value={costInstalador}
                    onChange={(e) =>
                      setCostInstalador(Number(e.target.value) || 0)
                    }
                    className="mt-1 w-full rounded border border-[#E5E5EA] bg-[#FFFFFF] px-2.5 py-1 text-right font-medium"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#6E6E73]">
                    Transporte ($)
                  </label>
                  <input
                    type="number"
                    step={20000}
                    value={costTransporte}
                    onChange={(e) =>
                      setCostTransporte(Number(e.target.value) || 0)
                    }
                    className="mt-1 w-full rounded border border-[#E5E5EA] bg-[#FFFFFF] px-2.5 py-1 text-right font-medium"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-lg border border-[#E5E5EA] bg-[#F5F5F7]/60 p-4">
              <div className="space-y-2.5">
                <span className="block font-semibold text-[#1D1D1F]">
                  Bloqueo de Salida Fase 0 (Creación O.T.)
                </span>
                <div>
                  <label className="mb-1 block text-[11px] text-[#6E6E73]">
                    Archivo de Contrato Firmado (PDF)
                  </label>
                  <input
                    type="text"
                    value={contratoFile}
                    onChange={(e) => setContratoFile(e.target.value)}
                    className="w-full rounded border border-[#E5E5EA] bg-[#FFFFFF] px-3 py-1.5 text-xs"
                  />
                </div>
                <label className="flex items-center gap-2 text-xs text-[#1D1D1F]">
                  <input
                    type="checkbox"
                    checked={copiaEnviada}
                    onChange={(e) => setCopiaEnviada(e.target.checked)}
                  />
                  Confirmar envío de copia de O.T. al correo del cliente
                </label>
              </div>

              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsNewOrderModalOpen(false)}
                  className="rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-4 py-2 font-medium text-[#6E6E73] hover:bg-[#F5F5F7]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#1D1D1F] px-5 py-2 font-medium text-[#FFFFFF] hover:bg-[#333336]"
                >
                  Crear Orden {nextOrderMeta.nextCode}
                </button>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
