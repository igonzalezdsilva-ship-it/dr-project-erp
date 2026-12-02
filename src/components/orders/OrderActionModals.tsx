"use client";

import React, { useMemo, useState } from "react";
import { AlertTriangle, Trash2, X } from "lucide-react";
import { useAppStore } from "@/context/AppStoreContext";
import { calculateDeliveryPromise } from "@/lib/business-days";
import {
  TaxRegime,
  calculateContractValue,
  formatCOP,
} from "@/lib/finance-calculator";
import {
  SecondAdvanceTriggerStage,
  WorkOrderRecord,
} from "@/lib/work-orders";

export function EditOrderModal({
  order,
  onClose,
}: {
  order: WorkOrderRecord;
  onClose: () => void;
}) {
  const { stagesConfig, taxConfig, editWorkOrder } = useAppStore();

  const ant1 = order.paymentMilestones.find((m) => m.id === "ANTICIPO_1");
  const ant2 = order.paymentMilestones.find((m) => m.id === "ANTICIPO_2");
  const fin = order.paymentMilestones.find((m) => m.id === "PAGO_FINAL");

  const [clientName, setClientName] = useState(order.clientName);
  const [clientDocument, setClientDocument] = useState(order.clientDocument);
  const [clientAddress, setClientAddress] = useState(order.clientAddress);
  const [clientPhone, setClientPhone] = useState(order.clientPhone);
  const [clientEmail, setClientEmail] = useState(order.clientEmail);
  const [saleDate, setSaleDate] = useState(order.saleDate);
  const [productPackage, setProductPackage] = useState(order.productPackage);
  const [observations, setObservations] = useState(order.observations);
  const [taxRegime, setTaxRegime] = useState<TaxRegime>(order.taxRegime);
  const [valorBase, setValorBase] = useState<number>(order.valorBase);
  const [anticipo1Pct, setAnticipo1Pct] = useState<number>(
    ant1?.percentage ?? 50
  );
  const [hasSecondAdvance, setHasSecondAdvance] = useState<boolean>(
    order.hasSecondAdvance
  );
  const [anticipo2Pct, setAnticipo2Pct] = useState<number>(
    ant2?.percentage ?? 30
  );
  const [anticipo2Stage, setAnticipo2Stage] =
    useState<SecondAdvanceTriggerStage>(order.secondAdvanceStage ?? 3);
  const [pagoFinalPct, setPagoFinalPct] = useState<number>(
    fin?.percentage ?? 20
  );
  const [costMaterias, setCostMaterias] = useState<number>(
    order.costosProyectados.materiasPrimas
  );
  const [costCarpintero, setCostCarpintero] = useState<number>(
    order.costosProyectados.fabricacionCarpintero
  );
  const [costInstalador, setCostInstalador] = useState<number>(
    order.costosProyectados.instalacionInstalador
  );
  const [costTransporte, setCostTransporte] = useState<number>(
    order.costosProyectados.transporte
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const deliverySchedule = useMemo(
    () => calculateDeliveryPromise(saleDate, stagesConfig),
    [saleDate, stagesConfig]
  );

  const valuation = useMemo(
    () => calculateContractValue(valorBase, taxRegime, taxConfig),
    [valorBase, taxRegime, taxConfig]
  );

  const paymentSum =
    anticipo1Pct + (hasSecondAdvance ? anticipo2Pct : 0) + pagoFinalPct;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    const res = editWorkOrder(order.code, {
      clientName,
      clientDocument,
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
    });
    if (!res.ok) {
      setErrorMsg(res.error ?? "No se pudo actualizar la orden.");
      return;
    }
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#1D1D1F]/35 p-4">
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#E5E5EA] bg-[#FFFFFF]">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E5E5EA] bg-[#F5F5F7] px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-[#1D1D1F] tabular-nums">
              Editar Orden de Trabajo ({order.code})
            </h2>
            <p className="text-xs text-[#6E6E73] tabular-nums">
              Entrega proyectada: <strong>{deliverySchedule.fechaEntrega}</strong>{" "}
              · Total contrato:{" "}
              <strong>{formatCOP(valuation.valorTotalContrato)}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] text-[#6E6E73] hover:text-[#1D1D1F]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6 text-xs">
          {errorMsg && (
            <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-2.5 font-medium text-[#DC2626]">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div>
              <label className="mb-1 block font-medium text-[#1D1D1F]">
                Cliente / Razón Social *
              </label>
              <input
                type="text"
                required
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                className="w-full rounded-lg border border-[#E5E5EA] px-3 py-2 text-xs text-[#1D1D1F]"
              />
            </div>
            <div>
              <label className="mb-1 block font-medium text-[#1D1D1F]">
                Cédula / NIT *
              </label>
              <input
                type="text"
                required
                value={clientDocument}
                onChange={(e) => setClientDocument(e.target.value)}
                className="w-full rounded-lg border border-[#E5E5EA] px-3 py-2 text-xs text-[#1D1D1F] tabular-nums"
              />
            </div>
            <div>
              <label className="mb-1 block font-medium text-[#1D1D1F]">
                Correo Electrónico *
              </label>
              <input
                type="email"
                required
                value={clientEmail}
                onChange={(e) => setClientEmail(e.target.value)}
                className="w-full rounded-lg border border-[#E5E5EA] px-3 py-2 text-xs text-[#1D1D1F]"
              />
            </div>
            <div>
              <label className="mb-1 block font-medium text-[#1D1D1F]">
                Dirección de Obra
              </label>
              <input
                type="text"
                value={clientAddress}
                onChange={(e) => setClientAddress(e.target.value)}
                className="w-full rounded-lg border border-[#E5E5EA] px-3 py-2 text-xs text-[#1D1D1F]"
              />
            </div>
            <div>
              <label className="mb-1 block font-medium text-[#1D1D1F]">
                Teléfono
              </label>
              <input
                type="text"
                value={clientPhone}
                onChange={(e) => setClientPhone(e.target.value)}
                className="w-full rounded-lg border border-[#E5E5EA] px-3 py-2 text-xs text-[#1D1D1F] tabular-nums"
              />
            </div>
            <div>
              <label className="mb-1 block font-medium text-[#1D1D1F]">
                Fecha de Venta
              </label>
              <input
                type="date"
                value={saleDate}
                onChange={(e) => setSaleDate(e.target.value)}
                className="w-full rounded-lg border border-[#E5E5EA] px-3 py-2 text-xs text-[#1D1D1F] tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <label className="mb-1 block font-medium text-[#1D1D1F]">
                Paquete / Alcance del Producto *
              </label>
              <input
                type="text"
                required
                value={productPackage}
                onChange={(e) => setProductPackage(e.target.value)}
                className="w-full rounded-lg border border-[#E5E5EA] px-3 py-2 text-xs text-[#1D1D1F]"
              />
            </div>
            <div>
              <label className="mb-1 block font-medium text-[#1D1D1F]">
                Observaciones
              </label>
              <input
                type="text"
                value={observations}
                onChange={(e) => setObservations(e.target.value)}
                className="w-full rounded-lg border border-[#E5E5EA] px-3 py-2 text-xs text-[#1D1D1F]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#E5E5EA] bg-[#F5F5F7]/60 p-4 md:grid-cols-3">
            <div>
              <label className="mb-1 block font-medium text-[#1D1D1F]">
                Valor Base Neto (COP) *
              </label>
              <input
                type="number"
                min={0}
                step={100000}
                value={valorBase}
                onChange={(e) => setValorBase(Number(e.target.value) || 0)}
                className="w-full rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-3 py-2 text-xs font-semibold tabular-nums"
              />
            </div>
            <div>
              <label className="mb-1 block font-medium text-[#1D1D1F]">
                Régimen Tributario
              </label>
              <select
                value={taxRegime}
                onChange={(e) => setTaxRegime(e.target.value as TaxRegime)}
                className="w-full rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-3 py-2 text-xs"
              >
                <option value="IVA_GENERAL">IVA General (19%)</option>
                <option value="AIU">Esquema AIU</option>
              </select>
            </div>
            <div className="flex flex-col justify-center">
              <span className="text-[11px] text-[#6E6E73]">
                Total con Impuesto
              </span>
              <span className="text-sm font-semibold text-[#1D1D1F] tabular-nums">
                {formatCOP(valuation.valorTotalContrato)}
              </span>
            </div>
          </div>

          <div className="space-y-2 rounded-xl border border-[#E5E5EA] bg-[#F5F5F7]/60 p-4">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[#1D1D1F]">
                Forma de Pago del Cliente (Suma: {paymentSum}%)
              </span>
              <label className="inline-flex items-center gap-1.5 text-[11px] text-[#6E6E73]">
                <input
                  type="checkbox"
                  checked={hasSecondAdvance}
                  onChange={(e) => setHasSecondAdvance(e.target.checked)}
                />
                Incluir 2do Anticipo
              </label>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <div>
                <label className="mb-1 block text-[11px] text-[#6E6E73]">
                  Anticipo 1 (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={anticipo1Pct}
                  onChange={(e) => setAnticipo1Pct(Number(e.target.value) || 0)}
                  className="w-full rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-2.5 py-1.5 tabular-nums"
                />
              </div>
              {hasSecondAdvance && (
                <>
                  <div>
                    <label className="mb-1 block text-[11px] text-[#6E6E73]">
                      Anticipo 2 (%)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={anticipo2Pct}
                      onChange={(e) =>
                        setAnticipo2Pct(Number(e.target.value) || 0)
                      }
                      className="w-full rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-2.5 py-1.5 tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-[#6E6E73]">
                      Fase 2do Anticipo
                    </label>
                    <select
                      value={anticipo2Stage}
                      onChange={(e) =>
                        setAnticipo2Stage(
                          Number(e.target.value) as SecondAdvanceTriggerStage
                        )
                      }
                      className="w-full rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-2.5 py-1.5"
                    >
                      <option value={1}>Fase 1 · Visita 0</option>
                      <option value={2}>Fase 2 · Desarrollo</option>
                      <option value={3}>Fase 3 · Compras</option>
                      <option value={4}>Fase 4 · Fabricación</option>
                    </select>
                  </div>
                </>
              )}
              <div>
                <label className="mb-1 block text-[11px] text-[#6E6E73]">
                  Pago Final (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={pagoFinalPct}
                  onChange={(e) => setPagoFinalPct(Number(e.target.value) || 0)}
                  className="w-full rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-2.5 py-1.5 tabular-nums"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#E5E5EA] bg-[#F5F5F7]/60 p-4 md:grid-cols-4">
            <div>
              <label className="mb-1 block text-[11px] text-[#6E6E73]">
                Materias Primas ($)
              </label>
              <input
                type="number"
                min={0}
                value={costMaterias}
                onChange={(e) => setCostMaterias(Number(e.target.value) || 0)}
                className="w-full rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-2.5 py-1.5 tabular-nums"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-[#6E6E73]">
                Carpintero ($)
              </label>
              <input
                type="number"
                min={0}
                value={costCarpintero}
                onChange={(e) => setCostCarpintero(Number(e.target.value) || 0)}
                className="w-full rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-2.5 py-1.5 tabular-nums"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-[#6E6E73]">
                Instalador ($)
              </label>
              <input
                type="number"
                min={0}
                value={costInstalador}
                onChange={(e) => setCostInstalador(Number(e.target.value) || 0)}
                className="w-full rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-2.5 py-1.5 tabular-nums"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-[#6E6E73]">
                Transporte ($)
              </label>
              <input
                type="number"
                min={0}
                value={costTransporte}
                onChange={(e) => setCostTransporte(Number(e.target.value) || 0)}
                className="w-full rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-2.5 py-1.5 tabular-nums"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-[#E5E5EA] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-4 py-2 font-medium text-[#6E6E73] hover:bg-[#F5F5F7]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#1D1D1F] px-5 py-2 font-medium text-[#FFFFFF] hover:bg-[#333336]"
            >
              Guardar Cambios
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function DeleteOrderModal({
  order,
  onClose,
  onDeleted,
}: {
  order: WorkOrderRecord;
  onClose: () => void;
  onDeleted?: () => void;
}) {
  const { deleteWorkOrder } = useAppStore();
  const [confirmText, setConfirmText] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isConfirmed =
    confirmText.trim().toUpperCase() === order.code.toUpperCase();

  function handleConfirmDelete() {
    setErrorMsg(null);
    const res = deleteWorkOrder(order.code);
    if (!res.ok) {
      setErrorMsg(res.error ?? "No se pudo eliminar la orden.");
      return;
    }
    onClose();
    onDeleted?.();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1D1D1F]/35 p-4">
      <div className="w-full max-w-md rounded-2xl border border-[#E5E5EA] bg-[#FFFFFF] p-6 text-xs">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#DC2626]">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>Eliminar Orden de Trabajo ({order.code})</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-[#6E6E73] hover:bg-[#F5F5F7]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 leading-relaxed text-[#6E6E73]">
          Esta acción eliminará permanentemente la orden{" "}
          <strong className="text-[#1D1D1F]">{order.code}</strong> de{" "}
          <strong className="text-[#1D1D1F]">{order.clientName}</strong>, sus
          anexos en almacenamiento y sus cuentas de cobro asociadas.
        </p>

        {errorMsg && (
          <div className="mt-3 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-[#DC2626]">
            {errorMsg}
          </div>
        )}

        <div className="mt-4">
          <label className="mb-1.5 block font-medium text-[#1D1D1F]">
            Escribe <strong className="tabular-nums">{order.code}</strong> para
            confirmar:
          </label>
          <input
            type="text"
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            placeholder={order.code}
            className="w-full rounded-lg border border-[#E5E5EA] px-3 py-2 text-xs text-[#1D1D1F] tabular-nums focus:border-[#DC2626] focus:outline-none"
          />
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-4 py-2 font-medium text-[#1D1D1F] hover:bg-[#F5F5F7]"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={!isConfirmed}
            onClick={handleConfirmDelete}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#DC2626] px-4 py-2 font-medium text-[#FFFFFF] hover:bg-[#B91C1C] disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Eliminar definitivamente
          </button>
        </div>
      </div>
    </div>
  );
}
