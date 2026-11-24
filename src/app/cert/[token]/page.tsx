"use client";

import React, { useState } from "react";
import { useParams } from "next/navigation";
import { Building2, CheckCircle2, QrCode, ShieldCheck, UserCheck } from "lucide-react";
import { useAppStore } from "@/context/AppStoreContext";

export default function PublicCertificateSignPage() {
  const params = useParams<{ token: string }>();
  const token = decodeURIComponent(params?.token ?? "OT-001-edwin-gutierrez");

  const { findOrderByPublicToken, signPublicCertificateByToken } =
    useAppStore();

  const [signerName, setSignerName] = useState("");
  const [signerDoc, setSignerDoc] = useState("");
  const [justSigned, setJustSigned] = useState(false);

  const match = findOrderByPublicToken(token);

  if (!match) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F5F7] p-6 text-[#1D1D1F]">
        <div className="max-w-md rounded-2xl border border-[#E5E5EA] bg-[#FFFFFF] p-8 text-center">
          <h1 className="text-base font-semibold text-[#1D1D1F]">
            Certificado no encontrado
          </h1>
          <p className="mt-1 text-xs text-[#6E6E73]">
            Verifica el código QR o enlace proporcionado por el instalador.
          </p>
        </div>
      </div>
    );
  }

  const { order, tenant } = match;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    signPublicCertificateByToken(
      token,
      signerName.trim() || order.clientName,
      signerDoc.trim() || order.clientDocument
    );
    setJustSigned(true);
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F5F5F7] px-4 py-10 text-[#1D1D1F]">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#E5E5EA] bg-[#FFFFFF] p-8 tabular-nums">
        <div className="flex items-start justify-between border-b border-[#E5E5EA] pb-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-[#6E6E73]">
              <Building2 className="h-3.5 w-3.5" />
              <span>
                {tenant.nombreComercial} · NIT {tenant.nit}
              </span>
            </div>
            <h1 className="mt-1 text-xl font-semibold tracking-tight text-[#1D1D1F]">
              Certificado Oficial de Entrega y Garantía
            </h1>
            <p className="mt-0.5 text-xs text-[#6E6E73]">
              Orden de Trabajo <strong>{order.code}</strong> · Acceso público de
              validación y firma digital del cliente
            </p>
          </div>
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-[#E5E5EA] bg-[#F5F5F7] p-1.5">
            <QrCode className="h-10 w-10 text-[#1D1D1F]" />
          </div>
        </div>

        <div className="mt-5 space-y-3 rounded-xl border border-[#E5E5EA] bg-[#F5F5F7]/60 p-4 text-xs">
          <div className="flex justify-between">
            <span className="text-[#6E6E73]">Cliente titular:</span>
            <strong className="text-[#1D1D1F]">{order.clientName}</strong>
          </div>
          <div className="flex justify-between">
            <span className="text-[#6E6E73]">Cédula / NIT:</span>
            <strong className="text-[#1D1D1F]">{order.clientDocument}</strong>
          </div>
          <div className="flex justify-between">
            <span className="text-[#6E6E73]">Dirección de obra:</span>
            <strong className="text-[#1D1D1F]">{order.clientAddress}</strong>
          </div>
          <div className="border-t border-[#E5E5EA] pt-2">
            <span className="block text-[#6E6E73]">Alcance entregado:</span>
            <strong className="text-[#1D1D1F]">{order.productPackage}</strong>
          </div>
        </div>

        <div className="mt-6">
          {order.gates.fase5CertificadoFirmadoCliente || justSigned ? (
            <div className="space-y-2 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-5 text-xs text-[#16A34A]">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <UserCheck className="h-5 w-5" />
                <span>Certificado Firmado Digitalmente a Satisfacción</span>
              </div>
              <div>
                Firmado por:{" "}
                <strong>
                  {order.gates.fase5CertificadoFirmadoPor || order.clientName}
                </strong>{" "}
                (ID:{" "}
                {order.gates.fase5CertificadoFirmadoCedula ||
                  order.clientDocument}
                )
              </div>
              <div>
                Fecha y hora de validación:{" "}
                <strong>{order.gates.fase5CertificadoFirmadoFecha}</strong>
              </div>
              <div className="flex items-center gap-1.5 pt-1 text-[11px]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Garantía activada en el expediente {order.code}.</span>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div>
                <label className="mb-1 block font-medium text-[#1D1D1F]">
                  Nombre completo de quien recibe a satisfacción *
                </label>
                <input
                  type="text"
                  required
                  placeholder={order.clientName}
                  value={signerName}
                  onChange={(e) => setSignerName(e.target.value)}
                  className="w-full rounded-xl border border-[#E5E5EA] bg-[#FFFFFF] px-3.5 py-2.5 text-xs text-[#1D1D1F]"
                />
              </div>

              <div>
                <label className="mb-1 block font-medium text-[#1D1D1F]">
                  Cédula / NIT del firmante *
                </label>
                <input
                  type="text"
                  required
                  placeholder={order.clientDocument}
                  value={signerDoc}
                  onChange={(e) => setSignerDoc(e.target.value)}
                  className="w-full rounded-xl border border-[#E5E5EA] bg-[#FFFFFF] px-3.5 py-2.5 text-xs text-[#1D1D1F]"
                />
              </div>

              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1D1D1F] px-4 py-3 font-semibold text-[#FFFFFF] hover:bg-[#333336]"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>Firmar Digitalmente y Activar Garantía</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
