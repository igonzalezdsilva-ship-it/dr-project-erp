"use client";

import React, { useRef, useState } from "react";
import { useParams } from "next/navigation";
import {
  Building2,
  CheckCircle2,
  Eraser,
  Printer,
  QrCode,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { useAppStore } from "@/context/AppStoreContext";
import { buildPublicCertificateUrl } from "@/lib/app-url";
import { DrProjectIcon } from "@/components/brand/DrProjectIcon";

export default function PublicCertificateSignPage() {
  const params = useParams<{ token: string }>();
  const token = decodeURIComponent(params?.token ?? "OT-001-edwin-gutierrez");

  const { findOrderByPublicToken, signPublicCertificateByToken } =
    useAppStore();

  const [signerName, setSignerName] = useState("");
  const [signerDoc, setSignerDoc] = useState("");
  const [justSigned, setJustSigned] = useState(false);
  const [hasDrawn, setHasDrawn] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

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
  const publicUrl = buildPublicCertificateUrl(
    order.certificateToken || order.gates.fase5CertificadoUrl
  );

  function getPoint(
    e:
      | React.MouseEvent<HTMLCanvasElement>
      | React.TouchEvent<HTMLCanvasElement>
  ): { x: number; y: number } {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    if ("touches" in e && e.touches.length > 0) {
      return {
        x: (e.touches[0]!.clientX - rect.left) * scaleX,
        y: (e.touches[0]!.clientY - rect.top) * scaleY,
      };
    }
    const mouseEvent = e as React.MouseEvent<HTMLCanvasElement>;
    return {
      x: (mouseEvent.clientX - rect.left) * scaleX,
      y: (mouseEvent.clientY - rect.top) * scaleY,
    };
  }

  function handlePointerDown(
    e:
      | React.MouseEvent<HTMLCanvasElement>
      | React.TouchEvent<HTMLCanvasElement>
  ) {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!ctx) return;
    const pt = getPoint(e);
    ctx.strokeStyle = "#1D1D1F";
    ctx.lineWidth = 2.2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    setIsDrawing(true);
    setHasDrawn(true);
  }

  function handlePointerMove(
    e:
      | React.MouseEvent<HTMLCanvasElement>
      | React.TouchEvent<HTMLCanvasElement>
  ) {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!ctx) return;
    const pt = getPoint(e);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  }

  function handlePointerUp() {
    setIsDrawing(false);
  }

  function handleClearCanvas() {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawn(false);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const signatureDataUrl =
      hasDrawn && canvasRef.current
        ? canvasRef.current.toDataURL("image/png")
        : undefined;
    signPublicCertificateByToken(
      token,
      signerName.trim() || order.clientName,
      signerDoc.trim() || order.clientDocument,
      signatureDataUrl
    );
    setJustSigned(true);
  }

  const isSigned = order.gates.fase5CertificadoFirmadoCliente || justSigned;

  return (
    <div className="min-h-screen bg-[#F5F5F7] px-4 py-8 text-[#1D1D1F] print:bg-white print:p-0">
      <div className="mx-auto max-w-2xl space-y-4">
        {/* Barra superior de acciones (oculta al imprimir) */}
        <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
          <div className="flex items-center gap-2 text-xs text-[#6E6E73]">
            <DrProjectIcon className="h-6 w-6 shrink-0" />
            <span>
              Dr. Project · Constancia Digital Oficial ·{" "}
              <strong className="text-[#1D1D1F]">{order.code}</strong>
            </span>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1D1D1F] px-4 py-2 text-xs font-medium text-[#FFFFFF] hover:bg-[#333336]"
          >
            <Printer className="h-3.5 w-3.5" />
            Descargar / Imprimir Certificado PDF
          </button>
        </div>

        {/* Documento Oficial de Entrega y Garantía */}
        <article className="overflow-hidden rounded-2xl border border-[#E5E5EA] bg-[#FFFFFF] p-8 tabular-nums print:rounded-none print:border-0 print:p-6">
          {/* Membrete */}
          <div className="flex items-start justify-between gap-4 border-b border-[#E5E5EA] pb-5">
            <div>
              <div className="flex items-center gap-2 text-xs font-medium text-[#6E6E73]">
                <Building2 className="h-3.5 w-3.5" />
                <span>
                  {tenant.nombreComercial} · NIT {tenant.nit}
                </span>
              </div>
              <h1 className="mt-1.5 text-xl font-semibold tracking-tight text-[#1D1D1F]">
                Certificado Digital de Entrega a Satisfacción y Garantía
              </h1>
              <p className="mt-0.5 text-xs text-[#6E6E73]">
                Orden de Trabajo <strong>{order.code}</strong> · Fecha de venta:{" "}
                {order.saleDate} · Fecha prometida: {order.deliveryDate}
              </p>
            </div>
            <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-xl border border-[#E5E5EA] bg-[#F5F5F7] p-1.5">
              <QrCode className="h-11 w-11 text-[#1D1D1F]" />
            </div>
          </div>

          {/* Datos del Cliente y Proyecto */}
          <div className="mt-5 grid grid-cols-1 gap-3 rounded-xl border border-[#E5E5EA] bg-[#F5F5F7]/60 p-4 text-xs sm:grid-cols-2">
            <div>
              <span className="block text-[11px] text-[#6E6E73]">
                Cliente titular
              </span>
              <strong className="text-[#1D1D1F]">{order.clientName}</strong>
            </div>
            <div>
              <span className="block text-[11px] text-[#6E6E73]">
                Cédula / NIT
              </span>
              <strong className="text-[#1D1D1F]">{order.clientDocument}</strong>
            </div>
            <div>
              <span className="block text-[11px] text-[#6E6E73]">
                Dirección de obra / entrega
              </span>
              <strong className="text-[#1D1D1F]">{order.clientAddress}</strong>
            </div>
            <div>
              <span className="block text-[11px] text-[#6E6E73]">
                Teléfono / Correo
              </span>
              <strong className="text-[#1D1D1F]">
                {order.clientPhone} · {order.clientEmail}
              </strong>
            </div>
            <div className="border-t border-[#E5E5EA] pt-2.5 sm:col-span-2">
              <span className="block text-[11px] text-[#6E6E73]">
                Alcance / Mobiliario entregado e instalado
              </span>
              <strong className="text-[#1D1D1F]">{order.productPackage}</strong>
            </div>
          </div>

          {/* Condiciones de Satisfacción y Garantía */}
          <div className="mt-5 space-y-2 rounded-xl border border-[#E5E5EA] bg-[#FFFFFF] p-4 text-xs leading-relaxed text-[#6E6E73]">
            <h2 className="text-xs font-semibold text-[#1D1D1F]">
              Constancia de Recibo a Satisfacción y Cobertura de Garantía
            </h2>
            <p>
              El cliente declara haber recibido e inspeccionado el mobiliario e
              instalación correspondientes a la orden{" "}
              <strong className="text-[#1D1D1F]">{order.code}</strong> en
              óptimas condiciones estéticas, estructurales y de funcionamiento
              (puertas, cajones, nivelación, herrajes y acabados).
            </p>
            <ul className="list-disc space-y-1 pl-4 text-[11px]">
              <li>
                <strong>Garantía estructural y de instalación:</strong> 12 meses
                a partir de la fecha de firma de esta constancia por defectos de
                fabricación o montaje.
              </li>
              <li>
                <strong>Herrajes y accesorios:</strong> según garantía del
                fabricante y correcto uso doméstico/comercial.
              </li>
              <li>
                <strong>Exclusiones:</strong> daños por humedad excesiva, golpes
                directos, sobrecarga o intervención de terceros no autorizados
                por {tenant.nombreComercial}.
              </li>
            </ul>
          </div>

          {/* Bloque de Firma Digital */}
          <div className="mt-6">
            {isSigned ? (
              <div className="space-y-3 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-5 text-xs text-[#16A34A]">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <UserCheck className="h-5 w-5" />
                  <span>Constancia Firmada Digitalmente a Satisfacción</span>
                </div>

                {order.gates.fase5CertificadoFirmaImagen && (
                  <div className="inline-block rounded-lg border border-[#BBF7D0] bg-white p-2">
                    <img
                      src={order.gates.fase5CertificadoFirmaImagen}
                      alt="Firma digital del cliente"
                      className="h-20 w-56 object-contain"
                    />
                  </div>
                )}

                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  <div>
                    Firmado por:{" "}
                    <strong>
                      {order.gates.fase5CertificadoFirmadoPor ||
                        order.clientName}
                    </strong>
                  </div>
                  <div>
                    Documento:{" "}
                    <strong>
                      {order.gates.fase5CertificadoFirmadoCedula ||
                        order.clientDocument}
                    </strong>
                  </div>
                  <div className="sm:col-span-2">
                    Fecha y hora de validación:{" "}
                    <strong>{order.gates.fase5CertificadoFirmadoFecha}</strong>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 border-t border-[#BBF7D0] pt-2 text-[11px]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>
                    Garantía activada en el expediente {order.code} ·
                    Verificación: {publicUrl}
                  </span>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                className="space-y-4 text-xs print:hidden"
              >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-medium text-[#1D1D1F]">
                      Nombre completo de quien recibe *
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
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label className="font-medium text-[#1D1D1F]">
                      Firma manuscrita digital (dibuja con dedo o mouse)
                    </label>
                    <button
                      type="button"
                      onClick={handleClearCanvas}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#6E6E73] hover:text-[#1D1D1F]"
                    >
                      <Eraser className="h-3 w-3" />
                      Limpiar firma
                    </button>
                  </div>
                  <canvas
                    ref={canvasRef}
                    width={520}
                    height={140}
                    onMouseDown={handlePointerDown}
                    onMouseMove={handlePointerMove}
                    onMouseUp={handlePointerUp}
                    onMouseLeave={handlePointerUp}
                    onTouchStart={handlePointerDown}
                    onTouchMove={handlePointerMove}
                    onTouchEnd={handlePointerUp}
                    className="h-32 w-full cursor-crosshair touch-none rounded-xl border border-dashed border-[#D1D1D6] bg-[#F5F5F7]/50"
                  />
                </div>

                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1D1D1F] px-4 py-3 font-semibold text-[#FFFFFF] hover:bg-[#333336]"
                >
                  <ShieldCheck className="h-4 w-4" />
                  <span>Firmar Constancia de Entrega y Activar Garantía</span>
                </button>
              </form>
            )}
          </div>
        </article>
      </div>
    </div>
  );
}
