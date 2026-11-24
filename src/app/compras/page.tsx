"use client";

import React, { useState } from "react";
import { Receipt, Truck } from "lucide-react";
import { useAppStore } from "@/context/AppStoreContext";
import { formatCOP } from "@/lib/finance-calculator";
import { getEffectiveRealCosts } from "@/lib/work-orders";

export default function ComprasYLogisticaPage() {
  const {
    orders,
    suppliers,
    dispatches,
    addSupplierInvoice,
    addLogisticsDispatch,
    cycleDispatchStatus,
  } = useAppStore();

  const [selectedOrderCode, setSelectedOrderCode] = useState("OT-001");
  const [selectedSupplierId, setSelectedSupplierId] = useState("PROV-01");
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [invoiceDesc, setInvoiceDesc] = useState("");
  const [invoiceDate, setInvoiceDate] = useState("2026-11-23");
  const [invoiceAmount, setInvoiceAmount] = useState("");

  // Nuevo despacho Punto A -> Punto B
  const [dispatchOrderCode, setDispatchOrderCode] = useState("OT-001");
  const [originA, setOriginA] = useState("Planta Taller Dr Project");
  const [destB, setDestB] = useState("Calle 114 # 15-28 Apto 502, Bogotá");
  const [driverName, setDriverName] = useState("Hernán Castañeda");
  const [vehiclePlate, setVehiclePlate] = useState("WLU-482");
  const [transportCost, setTransportCost] = useState("250000");

  const totalRealPurchasesAllOrders = orders.reduce(
    (acc, o) => acc + getEffectiveRealCosts(o).materiasPrimas,
    0
  );

  function handleAddInvoice(e: React.FormEvent) {
    e.preventDefault();
    const numeric = Math.round(Number(invoiceAmount) || 0);
    if (numeric <= 0 || !invoiceNumber.trim()) return;

    addSupplierInvoice(selectedOrderCode, {
      supplierId: selectedSupplierId,
      invoiceNumber,
      description: invoiceDesc,
      date: invoiceDate,
      amount: numeric,
    });
    setInvoiceNumber("");
    setInvoiceDesc("");
    setInvoiceAmount("");
  }

  function handleCreateDispatch(e: React.FormEvent) {
    e.preventDefault();
    const targetOrder =
      orders.find((o) => o.code === dispatchOrderCode) ?? orders[0];
    if (!targetOrder) return;

    addLogisticsDispatch({
      orderCode: targetOrder.code,
      clientName: targetOrder.clientName,
      originPointA: originA,
      destinationPointB: destB || targetOrder.clientAddress,
      driverName,
      vehiclePlate,
      scheduledDate: "2026-11-24",
      transportCost: Math.max(0, Math.round(Number(transportCost) || 0)),
      status: "PROGRAMADO",
    });
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-6 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#1D1D1F]">
            Compras, Proveedores y Logística (Fase 3)
          </h1>
          <p className="mt-0.5 text-sm text-[#6E6E73]">
            Cada factura cargada actualiza automáticamente el Costo Real de
            Materias Primas de la O.T. y recalcula el P&G Real.
          </p>
        </div>

        <div className="rounded-xl border border-[#E5E5EA] bg-[#FFFFFF] px-4 py-2.5 text-xs tabular-nums">
          <span className="text-[#6E6E73]">
            Costo Real Acumulado de Compras:{" "}
          </span>
          <strong className="text-sm font-semibold text-[#1D1D1F]">
            {formatCOP(totalRealPurchasesAllOrders)}
          </strong>
        </div>
      </div>

      {/* 1. Carga de Facturas de Proveedores + Directorio */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="overflow-hidden rounded-xl border border-[#E5E5EA] bg-[#FFFFFF] lg:col-span-7">
          <div className="flex items-center justify-between border-b border-[#E5E5EA] px-6 py-4">
            <h2 className="text-sm font-semibold text-[#1D1D1F]">
              Registrar Factura de Proveedor (Impacta P&G Real)
            </h2>
            <Receipt className="h-4 w-4 text-[#6E6E73]" />
          </div>

          <div className="space-y-4 p-6 text-xs tabular-nums">
            <form
              onSubmit={handleAddInvoice}
              className="grid grid-cols-1 gap-3 rounded-lg border border-[#E5E5EA] bg-[#F5F5F7]/60 p-4 sm:grid-cols-12"
            >
              <div className="sm:col-span-4">
                <label className="mb-1 block text-[11px] font-medium text-[#6E6E73]">
                  Orden de Trabajo
                </label>
                <select
                  value={selectedOrderCode}
                  onChange={(e) => setSelectedOrderCode(e.target.value)}
                  className="w-full rounded border border-[#E5E5EA] bg-[#FFFFFF] px-2.5 py-1.5 text-xs font-semibold"
                >
                  {orders.map((o) => (
                    <option key={o.code} value={o.code}>
                      {o.code} · {o.clientName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-5">
                <label className="mb-1 block text-[11px] font-medium text-[#6E6E73]">
                  Proveedor
                </label>
                <select
                  value={selectedSupplierId}
                  onChange={(e) => setSelectedSupplierId(e.target.value)}
                  className="w-full rounded border border-[#E5E5EA] bg-[#FFFFFF] px-2.5 py-1.5 text-xs"
                >
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.category})
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-3">
                <label className="mb-1 block text-[11px] font-medium text-[#6E6E73]">
                  N° Factura
                </label>
                <input
                  type="text"
                  required
                  placeholder="MC-9104"
                  value={invoiceNumber}
                  onChange={(e) => setInvoiceNumber(e.target.value)}
                  className="w-full rounded border border-[#E5E5EA] bg-[#FFFFFF] px-2.5 py-1.5"
                />
              </div>

              <div className="sm:col-span-5">
                <label className="mb-1 block text-[11px] font-medium text-[#6E6E73]">
                  Detalle Insumos
                </label>
                <input
                  type="text"
                  placeholder="Tableros, herrajes, cuarzo..."
                  value={invoiceDesc}
                  onChange={(e) => setInvoiceDesc(e.target.value)}
                  className="w-full rounded border border-[#E5E5EA] bg-[#FFFFFF] px-2.5 py-1.5"
                />
              </div>

              <div className="sm:col-span-3">
                <label className="mb-1 block text-[11px] font-medium text-[#6E6E73]">
                  Fecha
                </label>
                <input
                  type="date"
                  value={invoiceDate}
                  onChange={(e) => setInvoiceDate(e.target.value)}
                  className="w-full rounded border border-[#E5E5EA] bg-[#FFFFFF] px-2 py-1.5"
                />
              </div>

              <div className="sm:col-span-4">
                <label className="mb-1 block text-[11px] font-medium text-[#6E6E73]">
                  Valor en $ (COP)
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  placeholder="1450000"
                  value={invoiceAmount}
                  onChange={(e) => setInvoiceAmount(e.target.value)}
                  className="w-full rounded border border-[#E5E5EA] bg-[#FFFFFF] px-2.5 py-1.5 text-right font-semibold"
                />
              </div>

              <div className="sm:col-span-12">
                <button
                  type="submit"
                  className="w-full rounded-lg bg-[#1D1D1F] py-2 font-medium text-[#FFFFFF] hover:bg-[#333336]"
                >
                  + Registrar Factura y Sumar al Costo Real
                </button>
              </div>
            </form>

            {/* Libro consolidado de facturas cargadas */}
            <div className="overflow-hidden rounded-lg border border-[#E5E5EA]">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E5E5EA] bg-[#F5F5F7] text-[#6E6E73]">
                    <th className="px-3.5 py-2.5 font-medium">O.T.</th>
                    <th className="px-3.5 py-2.5 font-medium">Factura</th>
                    <th className="px-3.5 py-2.5 font-medium">
                      Proveedor / Insumo
                    </th>
                    <th className="px-3.5 py-2.5 text-right font-medium">
                      Valor ($)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E5EA]">
                  {orders.flatMap((o) =>
                    o.supplierInvoices.map((inv) => (
                      <tr key={inv.id}>
                        <td className="px-3.5 py-2.5 font-semibold text-[#1D1D1F]">
                          {o.code}
                        </td>
                        <td className="px-3.5 py-2.5 font-medium">
                          {inv.invoiceNumber}
                          <div className="text-[10px] text-[#86868B]">
                            {inv.date}
                          </div>
                        </td>
                        <td className="px-3.5 py-2.5">
                          <div className="font-medium text-[#1D1D1F]">
                            {inv.supplierName}
                          </div>
                          <div className="text-[11px] text-[#6E6E73]">
                            {inv.description}
                          </div>
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-semibold text-[#1D1D1F]">
                          {formatCOP(inv.amount)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Directorio de Proveedores Homologados */}
        <section className="overflow-hidden rounded-xl border border-[#E5E5EA] bg-[#FFFFFF] lg:col-span-5">
          <div className="border-b border-[#E5E5EA] px-6 py-4">
            <h2 className="text-sm font-semibold text-[#1D1D1F]">
              Directorio de Proveedores Homologados
            </h2>
          </div>

          <div className="divide-y divide-[#E5E5EA] text-xs tabular-nums">
            {suppliers.map((sup) => (
              <div
                key={sup.id}
                className="flex items-center justify-between px-6 py-3.5"
              >
                <div>
                  <div className="font-semibold text-[#1D1D1F]">{sup.name}</div>
                  <div className="text-[11px] text-[#6E6E73]">
                    NIT: {sup.nit} · Tel: {sup.phone}
                  </div>
                </div>
                <span className="rounded-md border border-[#E5E5EA] bg-[#F5F5F7] px-2.5 py-1 text-[11px] font-medium text-[#1D1D1F]">
                  {sup.category}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* 2. Despachos Logísticos Punto A -> Punto B */}
      <section className="overflow-hidden rounded-xl border border-[#E5E5EA] bg-[#FFFFFF] text-xs tabular-nums">
        <div className="flex items-center justify-between border-b border-[#E5E5EA] px-6 py-4">
          <div>
            <h2 className="text-sm font-semibold text-[#1D1D1F]">
              Despachos y Transporte Logístico (Punto A → Punto B)
            </h2>
            <p className="text-xs text-[#6E6E73]">
              Trazabilidad de fletes entre proveedores, taller de fabricación y
              obra del cliente.
            </p>
          </div>
          <Truck className="h-4 w-4 text-[#6E6E73]" />
        </div>

        <div className="space-y-4 p-6">
          <form
            onSubmit={handleCreateDispatch}
            className="grid grid-cols-1 gap-3 rounded-lg border border-[#E5E5EA] bg-[#F5F5F7]/60 p-4 sm:grid-cols-6"
          >
            <div>
              <label className="mb-1 block text-[11px] text-[#6E6E73]">
                O.T.
              </label>
              <select
                value={dispatchOrderCode}
                onChange={(e) => setDispatchOrderCode(e.target.value)}
                className="w-full rounded border border-[#E5E5EA] bg-[#FFFFFF] px-2 py-1.5 font-semibold"
              >
                {orders.map((o) => (
                  <option key={o.code} value={o.code}>
                    {o.code}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-[#6E6E73]">
                Origen (Punto A)
              </label>
              <input
                type="text"
                value={originA}
                onChange={(e) => setOriginA(e.target.value)}
                className="w-full rounded border border-[#E5E5EA] bg-[#FFFFFF] px-2.5 py-1.5"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-[#6E6E73]">
                Destino (Punto B)
              </label>
              <input
                type="text"
                value={destB}
                onChange={(e) => setDestB(e.target.value)}
                className="w-full rounded border border-[#E5E5EA] bg-[#FFFFFF] px-2.5 py-1.5"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-[#6E6E73]">
                Conductor / Placa
              </label>
              <input
                type="text"
                value={`${driverName} (${vehiclePlate})`}
                onChange={(e) => setDriverName(e.target.value)}
                className="w-full rounded border border-[#E5E5EA] bg-[#FFFFFF] px-2.5 py-1.5"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-[#6E6E73]">
                Costo Flete ($)
              </label>
              <input
                type="number"
                value={transportCost}
                onChange={(e) => setTransportCost(e.target.value)}
                className="w-full rounded border border-[#E5E5EA] bg-[#FFFFFF] px-2.5 py-1.5 text-right font-semibold"
              />
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                className="w-full rounded bg-[#1D1D1F] py-1.5 font-medium text-[#FFFFFF]"
              >
                + Programar Despacho
              </button>
            </div>
          </form>

          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#E5E5EA] bg-[#F5F5F7] text-[#6E6E73]">
                <th className="px-4 py-2.5 font-medium">O.T. / Cliente</th>
                <th className="px-4 py-2.5 font-medium">
                  Ruta (Punto A → Punto B)
                </th>
                <th className="px-4 py-2.5 font-medium">Conductor / Fecha</th>
                <th className="px-4 py-2.5 text-right font-medium">
                  Costo Transporte
                </th>
                <th className="px-4 py-2.5 text-right font-medium">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E5EA]">
              {dispatches.map((dsp) => (
                <tr key={dsp.id}>
                  <td className="px-4 py-3">
                    <span className="font-semibold text-[#1D1D1F]">
                      {dsp.orderCode}
                    </span>{" "}
                    · {dsp.clientName}
                  </td>
                  <td className="px-4 py-3 text-[#6E6E73]">
                    {dsp.originPointA} →{" "}
                    <strong className="text-[#1D1D1F]">
                      {dsp.destinationPointB}
                    </strong>
                  </td>
                  <td className="px-4 py-3 text-[#6E6E73]">
                    {dsp.driverName} ({dsp.vehiclePlate}) · {dsp.scheduledDate}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-[#1D1D1F]">
                    {formatCOP(dsp.transportCost)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => cycleDispatchStatus(dsp.id)}
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                        dsp.status === "ENTREGADO"
                          ? "border-[#BBF7D0] bg-[#F0FDF4] text-[#16A34A]"
                          : dsp.status === "EN_RUTA"
                            ? "border-[#FDE68A] bg-[#FFFBEB] text-[#D97706]"
                            : "border-[#E5E5EA] bg-[#F5F5F7] text-[#1D1D1F]"
                      }`}
                    >
                      {dsp.status}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
