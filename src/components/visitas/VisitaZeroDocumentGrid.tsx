"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Camera,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  Eye,
  FileText,
  FileUp,
  Play,
  Plus,
  RefreshCw,
  Trash2,
  Video,
  X,
} from "lucide-react";
import { formatISODate } from "@/lib/business-days";
import { UploadedMediaFile, WorkOrderRecord } from "@/lib/work-orders";
import {
  deleteProjectFile,
  uploadProjectFile,
} from "@/lib/supabase/storage";

const MAX_PHOTOS = 3;
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const ALLOWED_VIDEO_TYPES = ["video/mp4", "video/quicktime", "video/webm"];

function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0.0 MB";
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(0)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function VisitaZeroDocumentGrid({
  order,
  onUpdateGates,
}: {
  order: WorkOrderRecord;
  onUpdateGates: (
    updater: (gates: WorkOrderRecord["gates"]) => WorkOrderRecord["gates"]
  ) => void;
}) {
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const pdfInputRef = useRef<HTMLInputElement | null>(null);
  const actaInputRef = useRef<HTMLInputElement | null>(null);

  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadingLabel, setUploadingLabel] = useState<string | null>(null);
  const [compressionBanner, setCompressionBanner] = useState<string | null>(
    null
  );
  const [lightboxPhoto, setLightboxPhoto] = useState<UploadedMediaFile | null>(
    null
  );
  const [videoModalOpen, setVideoModalOpen] = useState<boolean>(false);
  const [pdfPreviewModal, setPdfPreviewModal] = useState<{
    title: string;
    file: UploadedMediaFile;
  } | null>(null);
  const [actaDraft, setActaDraft] = useState(order.gates.fase1ActaObraTexto);
  const actaDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setActaDraft(order.gates.fase1ActaObraTexto);
  }, [order.code, order.gates.fase1ActaObraTexto]);

  useEffect(() => {
    return () => {
      if (actaDebounceRef.current) clearTimeout(actaDebounceRef.current);
    };
  }, []);

  function commitActaText(nextText: string) {
    if (actaDebounceRef.current) {
      clearTimeout(actaDebounceRef.current);
      actaDebounceRef.current = null;
    }
    if (nextText === order.gates.fase1ActaObraTexto) return;
    onUpdateGates((gates) => ({
      ...gates,
      fase1ActaObraTexto: nextText,
    }));
  }

  function handleActaTextChange(nextText: string) {
    setActaDraft(nextText);
    if (actaDebounceRef.current) clearTimeout(actaDebounceRef.current);
    actaDebounceRef.current = setTimeout(() => {
      onUpdateGates((gates) => ({
        ...gates,
        fase1ActaObraTexto: nextText,
      }));
      actaDebounceRef.current = null;
    }, 250);
  }

  const photos = order.gates.fase1FotosVisitaFiles ?? [];
  const videoMedia = order.gates.fase1VideoVisitaMedia ?? null;
  const pdfMedia = order.gates.fase1PlanoAxonometricoMedia ?? null;
  const actaMedia = order.gates.fase1ActaObraMedia ?? null;

  const todayISO = formatISODate(new Date());

  // 1. Subir Fotos de Visita 0 (incremental o en lote, máximo estricto 3)
  async function handlePhotosSelected(e: React.ChangeEvent<HTMLInputElement>) {
    setUploadError(null);
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    const remainingSlots = MAX_PHOTOS - photos.length;
    if (remainingSlots <= 0) {
      setUploadError("Ya alcanzaste el máximo estricto de 3 fotografías.");
      e.target.value = "";
      return;
    }

    const incomingFiles = Array.from(fileList);
    const validImages: UploadedMediaFile[] = [];
    setUploadingLabel("Optimizando y subiendo fotografías...");
    setCompressionBanner(null);

    try {
      for (const file of incomingFiles) {
        const lower = file.name.toLowerCase();
        const isValidType =
          ALLOWED_IMAGE_TYPES.includes(file.type) ||
          lower.endsWith(".jpg") ||
          lower.endsWith(".jpeg") ||
          lower.endsWith(".png") ||
          lower.endsWith(".webp");

        if (!isValidType) {
          setUploadError(
            `Formato no permitido (${file.name}). Solo se admiten imágenes JPG, PNG o WEBP.`
          );
          continue;
        }

        if (validImages.length >= remainingSlots) {
          setUploadError(
            `Se alcanzó el límite máximo de ${MAX_PHOTOS} fotografías por Visita 0.`
          );
          break;
        }

        const uploaded = await uploadProjectFile(
          file,
          order.tenantId,
          order.code,
          "fotos-visita-0"
        );
        if (!uploaded.ok || !uploaded.publicUrl) {
          setUploadError(uploaded.error ?? "Error al subir la fotografía.");
          continue;
        }

        validImages.push({
          id: `IMG-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: uploaded.fileName ?? file.name,
          mimeType: uploaded.mimeType ?? (file.type || "image/webp"),
          sizeBytes: uploaded.optimizedBytes ?? file.size,
          originalSizeBytes: uploaded.originalBytes ?? file.size,
          savedPct: uploaded.savedPct ?? 0,
          previewUrl: uploaded.publicUrl,
          storagePath: uploaded.path,
          uploadedAt: todayISO,
        });
      }

      if (validImages.length > 0) {
        const totalOrig = validImages.reduce(
          (s, p) => s + (p.originalSizeBytes ?? p.sizeBytes),
          0
        );
        const totalOpt = validImages.reduce((s, p) => s + p.sizeBytes, 0);
        if (totalOrig > totalOpt) {
          const pct = Math.round(((totalOrig - totalOpt) / totalOrig) * 100);
          setCompressionBanner(
            `Optimización aplicada: ${formatFileSize(totalOrig)} → ${formatFileSize(totalOpt)} (-${pct}% de espacio).`
          );
        }

        onUpdateGates((gates) => {
          const nextPhotos = [
            ...(gates.fase1FotosVisitaFiles ?? []),
            ...validImages,
          ].slice(0, MAX_PHOTOS);
          return {
            ...gates,
            fase1FotosVisitaFiles: nextPhotos,
            fase1FotosVisitaFile:
              nextPhotos.length > 0
                ? `${nextPhotos.length} fotografía(s) cargada(s) (${nextPhotos.length}/3)`
                : "",
          };
        });
      }
    } finally {
      setUploadingLabel(null);
      e.target.value = "";
    }
  }

  function handleRemovePhoto(photoId: string) {
    setUploadError(null);
    const target = photos.find((p) => p.id === photoId);
    if (target?.storagePath) {
      void deleteProjectFile(target.storagePath);
    }
    onUpdateGates((gates) => {
      const nextPhotos = (gates.fase1FotosVisitaFiles ?? []).filter(
        (p) => p.id !== photoId
      );
      return {
        ...gates,
        fase1FotosVisitaFiles: nextPhotos,
        fase1FotosVisitaFile:
          nextPhotos.length > 0
            ? `${nextPhotos.length} fotografía(s) cargada(s) (${nextPhotos.length}/3)`
            : "",
      };
    });
  }

  // 2. Subir / Reemplazar Video de Visita 0
  async function handleVideoSelected(e: React.ChangeEvent<HTMLInputElement>) {
    setUploadError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const lower = file.name.toLowerCase();
    const isValid =
      ALLOWED_VIDEO_TYPES.includes(file.type) ||
      lower.endsWith(".mp4") ||
      lower.endsWith(".mov") ||
      lower.endsWith(".webm");

    if (!isValid) {
      setUploadError(
        `Formato de video inválido (${file.name}). Solo se admiten MP4, MOV o WEBM.`
      );
      e.target.value = "";
      return;
    }

    const uploaded = await uploadProjectFile(
      file,
      order.tenantId,
      order.code,
      "video-visita-0"
    );
    if (!uploaded.ok || !uploaded.publicUrl) {
      setUploadError(uploaded.error ?? "Error al subir el video.");
      e.target.value = "";
      return;
    }

    if (videoMedia?.storagePath) {
      void deleteProjectFile(videoMedia.storagePath);
    }

    const media: UploadedMediaFile = {
      id: `VID-${Date.now()}`,
      name: file.name,
      mimeType: file.type || "video/mp4",
      sizeBytes: file.size,
      previewUrl: uploaded.publicUrl,
      storagePath: uploaded.path,
      uploadedAt: todayISO,
    };

    onUpdateGates((gates) => ({
      ...gates,
      fase1VideoVisitaMedia: media,
      fase1VideoVisitaFile: media.name,
    }));

    e.target.value = "";
  }

  function handleRemoveVideo() {
    setUploadError(null);
    if (videoMedia?.storagePath) {
      void deleteProjectFile(videoMedia.storagePath);
    }
    onUpdateGates((gates) => ({
      ...gates,
      fase1VideoVisitaMedia: null,
      fase1VideoVisitaFile: "",
    }));
  }

  // 3. Subir / Reemplazar Plano Axonométrico (Exclusivamente PDF)
  async function handlePdfSelected(e: React.ChangeEvent<HTMLInputElement>) {
    setUploadError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");

    if (!isPdf) {
      setUploadError(
        `Archivo rechazado (${file.name}). El Plano Axonométrico debe ser exclusivamente formato .PDF.`
      );
      e.target.value = "";
      return;
    }

    const uploaded = await uploadProjectFile(
      file,
      order.tenantId,
      order.code,
      "plano-axonometrico"
    );
    if (!uploaded.ok || !uploaded.publicUrl) {
      setUploadError(uploaded.error ?? "Error al subir el plano PDF.");
      e.target.value = "";
      return;
    }

    if (pdfMedia?.storagePath) {
      void deleteProjectFile(pdfMedia.storagePath);
    }

    const media: UploadedMediaFile = {
      id: `PDF-${Date.now()}`,
      name: file.name,
      mimeType: "application/pdf",
      sizeBytes: file.size,
      previewUrl: uploaded.publicUrl,
      storagePath: uploaded.path,
      uploadedAt: todayISO,
    };

    onUpdateGates((gates) => ({
      ...gates,
      fase1PlanoAxonometricoMedia: media,
      fase1PlanoAxonometricoFile: media.name,
    }));

    e.target.value = "";
  }

  function handleRemovePdf() {
    setUploadError(null);
    if (pdfMedia?.storagePath) {
      void deleteProjectFile(pdfMedia.storagePath);
    }
    onUpdateGates((gates) => ({
      ...gates,
      fase1PlanoAxonometricoMedia: null,
      fase1PlanoAxonometricoFile: "",
    }));
  }

  // 4. Subir / Reemplazar Acta de Obra (PDF o Imagen)
  async function handleActaFileSelected(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    setUploadError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const lower = file.name.toLowerCase();
    const isValid =
      file.type === "application/pdf" ||
      ALLOWED_IMAGE_TYPES.includes(file.type) ||
      lower.endsWith(".pdf") ||
      lower.endsWith(".jpg") ||
      lower.endsWith(".jpeg") ||
      lower.endsWith(".png") ||
      lower.endsWith(".webp");

    if (!isValid) {
      setUploadError(
        `Archivo rechazado (${file.name}). El Acta de Obra admite PDF o imagen (JPG/PNG/WEBP).`
      );
      e.target.value = "";
      return;
    }

    const uploaded = await uploadProjectFile(
      file,
      order.tenantId,
      order.code,
      "acta-obra"
    );
    if (!uploaded.ok || !uploaded.publicUrl) {
      setUploadError(uploaded.error ?? "Error al subir el soporte del acta.");
      e.target.value = "";
      return;
    }

    if (actaMedia?.storagePath) {
      void deleteProjectFile(actaMedia.storagePath);
    }

    const media: UploadedMediaFile = {
      id: `ACT-${Date.now()}`,
      name: file.name,
      mimeType: file.type || "application/pdf",
      sizeBytes: file.size,
      previewUrl: uploaded.publicUrl,
      storagePath: uploaded.path,
      uploadedAt: todayISO,
    };

    onUpdateGates((gates) => ({
      ...gates,
      fase1ActaObraMedia: media,
      fase1ActaObraTexto:
        gates.fase1ActaObraTexto || `Acta cargada: ${media.name}`,
    }));

    e.target.value = "";
  }

  function handleRemoveActaFile() {
    setUploadError(null);
    if (actaMedia?.storagePath) {
      void deleteProjectFile(actaMedia.storagePath);
    }
    onUpdateGates((gates) => ({
      ...gates,
      fase1ActaObraMedia: null,
    }));
  }

  return (
    <div className="space-y-3">
      {uploadingLabel && (
        <div className="flex items-center gap-2 rounded-lg border border-[#E5E5EA] bg-[#F5F5F7] px-3.5 py-2 text-xs font-medium text-[#1D1D1F]">
          <RefreshCw className="h-3.5 w-3.5 animate-spin text-[#1D1D1F]" />
          <span>{uploadingLabel}</span>
        </div>
      )}

      {compressionBanner && (
        <div className="flex items-center justify-between rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-3.5 py-2 text-xs font-medium text-[#16A34A] tabular-nums">
          <span>{compressionBanner}</span>
          <button
            type="button"
            onClick={() => setCompressionBanner(null)}
            className="ml-3 text-xs font-semibold underline"
          >
            Ocultar
          </button>
        </div>
      )}

      {uploadError && (
        <div
          role="alert"
          className="flex items-center justify-between rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-medium text-[#DC2626]"
        >
          <span>{uploadError}</span>
          <button
            type="button"
            onClick={() => setUploadError(null)}
            className="ml-3 text-xs font-semibold underline"
          >
            Cerrar
          </button>
        </div>
      )}

      {/* Inputs reales ocultos */}
      <input
        ref={photoInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        onChange={handlePhotosSelected}
        className="hidden"
      />
      <input
        ref={videoInputRef}
        type="file"
        accept="video/mp4,video/quicktime,video/webm"
        onChange={handleVideoSelected}
        className="hidden"
      />
      <input
        ref={pdfInputRef}
        type="file"
        accept="application/pdf"
        onChange={handlePdfSelected}
        className="hidden"
      />
      <input
        ref={actaInputRef}
        type="file"
        accept="application/pdf,image/jpeg,image/png,image/webp"
        onChange={handleActaFileSelected}
        className="hidden"
      />

      {/* GRID LIMPIO DE 4 MÓDULOS DOCUMENTALES */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {/* ================================================================
            MÓDULO 1: FOTOS DE VISITA 0 (MÁXIMO 3 FOTOGRAFÍAS)
           ================================================================ */}
        <div className="flex flex-col justify-between rounded-xl border border-[#E5E5EA] bg-[#F5F5F7]/60 p-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-semibold text-[#1D1D1F]">
                <Camera className="h-3.5 w-3.5 text-[#1D1D1F]" />
                <span>1. Fotos de Visita 0</span>
              </div>
              <span
                className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold tabular-nums ${
                  photos.length === MAX_PHOTOS
                    ? "border-[#BBF7D0] bg-[#F0FDF4] text-[#16A34A]"
                    : photos.length > 0
                      ? "border-[#E5E5EA] bg-[#FFFFFF] text-[#1D1D1F]"
                      : "border-[#FECACA] bg-[#FEF2F2] text-[#DC2626]"
                }`}
              >
                {photos.length}/{MAX_PHOTOS}
              </span>
            </div>

            {photos.length === 0 ? (
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                className="flex w-full flex-col items-center justify-center rounded-lg border border-dashed border-[#D1D1D6] bg-[#FFFFFF] px-3 py-6 text-center transition-colors hover:border-[#1D1D1F] hover:bg-[#F5F5F7]/40"
              >
                <Plus className="h-5 w-5 text-[#1D1D1F]" />
                <span className="mt-1.5 text-xs font-semibold text-[#1D1D1F]">
                  Subir fotografías
                </span>
                <span className="mt-0.5 text-[10px] text-[#86868B]">
                  JPG, PNG, WEBP · Máx. 3 fotos
                </span>
              </button>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {photos.map((photo) => (
                  <div
                    key={photo.id}
                    className="group relative aspect-square overflow-hidden rounded-lg border border-zinc-200 bg-[#FFFFFF]"
                  >
                    {photo.previewUrl ? (
                      <img
                        src={photo.previewUrl}
                        alt={photo.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[10px] text-[#86868B]">
                        IMG
                      </div>
                    )}

                    {/* Acciones sobre la miniatura: Ver (ampliar) y Eliminar (×) */}
                    <div className="absolute inset-0 flex items-center justify-center gap-1 bg-[#1D1D1F]/45 opacity-0 transition-opacity group-hover:opacity-100">
                      <button
                        type="button"
                        onClick={() => setLightboxPhoto(photo)}
                        title="Ampliar fotografía"
                        className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#FFFFFF] text-[#1D1D1F] hover:bg-[#F5F5F7]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemovePhoto(photo.id)}
                        title="Eliminar fotografía"
                        className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#FEF2F2] text-[#DC2626] hover:bg-[#FECACA]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}

                {/* Botón + (Agregar foto) visible solo mientras sea menor a 3 */}
                {photos.length < MAX_PHOTOS && (
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    title="Agregar foto"
                    className="flex aspect-square flex-col items-center justify-center rounded-lg border border-dashed border-[#D1D1D6] bg-[#FFFFFF] text-[#1D1D1F] transition-colors hover:border-[#1D1D1F] hover:bg-[#F5F5F7]"
                  >
                    <Plus className="h-4 w-4" />
                    <span className="mt-0.5 text-[10px] font-medium">
                      Agregar
                    </span>
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-[#E5E5EA] pt-2.5 text-[11px]">
            {photos.length === MAX_PHOTOS ? (
              <span className="inline-flex items-center gap-1 font-medium text-[#16A34A]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Lote completo (3/3)
              </span>
            ) : (
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                className="inline-flex items-center gap-1 font-semibold text-[#1D1D1F] hover:underline"
              >
                <Plus className="h-3 w-3" />
                Agregar foto ({photos.length}/3)
              </button>
            )}
            <span className="text-[10px] text-[#86868B]">JPG / PNG / WEBP</span>
          </div>
        </div>

        {/* ================================================================
            MÓDULO 2: VIDEO DE VISITA 0 (CARGA DE VIDEO)
           ================================================================ */}
        <div className="flex flex-col justify-between rounded-xl border border-[#E5E5EA] bg-[#F5F5F7]/60 p-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-semibold text-[#1D1D1F]">
                <Video className="h-3.5 w-3.5 text-[#1D1D1F]" />
                <span>2. Video de Visita 0</span>
              </div>
              {videoMedia ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#BBF7D0] bg-[#F0FDF4] px-2 py-0.5 text-[10px] font-semibold text-[#16A34A]">
                  Cargado
                </span>
              ) : (
                <span className="rounded-full border border-[#FECACA] bg-[#FEF2F2] px-2 py-0.5 text-[10px] font-semibold text-[#DC2626]">
                  Requerido
                </span>
              )}
            </div>

            {!videoMedia ? (
              <button
                type="button"
                onClick={() => videoInputRef.current?.click()}
                className="flex w-full flex-col items-center justify-center rounded-lg border border-dashed border-[#D1D1D6] bg-[#FFFFFF] px-3 py-6 text-center transition-colors hover:border-[#1D1D1F] hover:bg-[#F5F5F7]/40"
              >
                <Video className="h-5 w-5 text-[#1D1D1F]" />
                <span className="mt-1.5 text-xs font-semibold text-[#1D1D1F]">
                  Subir video
                </span>
                <span className="mt-0.5 text-[10px] text-[#86868B]">
                  MP4, MOV o WEBM (Recorrido de obra)
                </span>
              </button>
            ) : (
              <div className="rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] p-3">
                <div className="flex items-start gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E5E5EA] bg-[#F5F5F7]">
                    <Video className="h-4 w-4 text-[#1D1D1F]" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold text-[#1D1D1F]">
                      {videoMedia.name}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#6E6E73] tabular-nums">
                      {formatFileSize(videoMedia.sizeBytes)} ·{" "}
                      {videoMedia.uploadedAt}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-1.5 border-t border-[#E5E5EA] pt-2.5 text-[11px]">
            {!videoMedia ? (
              <button
                type="button"
                onClick={() => videoInputRef.current?.click()}
                className="inline-flex items-center gap-1 rounded-md bg-[#1D1D1F] px-2.5 py-1 font-medium text-[#FFFFFF] hover:bg-[#333336]"
              >
                <Video className="h-3 w-3" />
                Subir video
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setVideoModalOpen(true)}
                  className="inline-flex items-center gap-1 rounded-md bg-[#1D1D1F] px-2.5 py-1 font-medium text-[#FFFFFF] hover:bg-[#333336]"
                >
                  <Play className="h-3 w-3" />
                  Reproducir
                </button>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => videoInputRef.current?.click()}
                    className="inline-flex items-center gap-1 rounded-md border border-[#E5E5EA] bg-[#FFFFFF] px-2 py-1 font-medium text-[#1D1D1F] hover:bg-[#F5F5F7]"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Reemplazar
                  </button>
                  <button
                    type="button"
                    onClick={handleRemoveVideo}
                    title="Eliminar video"
                    className="inline-flex items-center justify-center rounded-md border border-[#FECACA] bg-[#FEF2F2] p-1 text-[#DC2626] hover:bg-[#FECACA]/50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        {/* ================================================================
            MÓDULO 3: PLANO AXONOMÉTRICO (EXCLUSIVAMENTE PDF)
           ================================================================ */}
        <div className="flex flex-col justify-between rounded-xl border border-[#E5E5EA] bg-[#F5F5F7]/60 p-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-semibold text-[#1D1D1F]">
                <FileText className="h-3.5 w-3.5 text-[#1D1D1F]" />
                <span>3. Plano Axonométrico</span>
              </div>
              {pdfMedia ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#BBF7D0] bg-[#F0FDF4] px-2 py-0.5 text-[10px] font-semibold text-[#16A34A]">
                  PDF Listo
                </span>
              ) : (
                <span className="rounded-full border border-[#FECACA] bg-[#FEF2F2] px-2 py-0.5 text-[10px] font-semibold text-[#DC2626]">
                  Bloqueante
                </span>
              )}
            </div>

            {!pdfMedia ? (
              <button
                type="button"
                onClick={() => pdfInputRef.current?.click()}
                className="flex w-full flex-col items-center justify-center rounded-lg border border-dashed border-[#D1D1D6] bg-[#FFFFFF] px-3 py-6 text-center transition-colors hover:border-[#1D1D1F] hover:bg-[#F5F5F7]/40"
              >
                <FileUp className="h-5 w-5 text-[#1D1D1F]" />
                <span className="mt-1.5 text-xs font-semibold text-[#1D1D1F]">
                  Subir PDF
                </span>
                <span className="mt-0.5 text-[10px] text-[#86868B]">
                  Exclusivamente formato .PDF
                </span>
              </button>
            ) : (
              <div className="rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] p-3">
                <div className="flex items-start gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E5E5EA] bg-[#F5F5F7] text-[10px] font-bold text-[#1D1D1F]">
                    PDF
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold text-[#1D1D1F]">
                      {pdfMedia.name}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#6E6E73] tabular-nums">
                      {formatFileSize(pdfMedia.sizeBytes)} ·{" "}
                      {pdfMedia.uploadedAt}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-1.5 border-t border-[#E5E5EA] pt-2.5 text-[11px]">
            {!pdfMedia ? (
              <button
                type="button"
                onClick={() => pdfInputRef.current?.click()}
                className="inline-flex items-center gap-1 rounded-md bg-[#1D1D1F] px-2.5 py-1 font-medium text-[#FFFFFF] hover:bg-[#333336]"
              >
                <FileUp className="h-3 w-3" />
                Subir PDF
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setPdfPreviewModal({
                      title: `Plano Axonométrico · ${order.code}`,
                      file: pdfMedia,
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-md bg-[#1D1D1F] px-2.5 py-1 font-medium text-[#FFFFFF] hover:bg-[#333336]"
                >
                  <Eye className="h-3 w-3" />
                  Ver PDF
                </button>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => pdfInputRef.current?.click()}
                    className="inline-flex items-center gap-1 rounded-md border border-[#E5E5EA] bg-[#FFFFFF] px-2 py-1 font-medium text-[#1D1D1F] hover:bg-[#F5F5F7]"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Reemplazar
                  </button>
                  <button
                    type="button"
                    onClick={handleRemovePdf}
                    title="Eliminar PDF"
                    className="inline-flex items-center justify-center rounded-md border border-[#FECACA] bg-[#FEF2F2] p-1 text-[#DC2626] hover:bg-[#FECACA]/50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        {/* ================================================================
            MÓDULO 4: ACTA DE OBRA REGISTRADA (SOPORTE + OBSERVACIONES)
           ================================================================ */}
        <div className="flex flex-col justify-between rounded-xl border border-[#E5E5EA] bg-[#F5F5F7]/60 p-4">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-semibold text-[#1D1D1F]">
                <ClipboardCheck className="h-3.5 w-3.5 text-[#1D1D1F]" />
                <span>4. Acta de Obra</span>
              </div>
              {order.gates.fase1ActaObraTexto.trim() || actaMedia ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#BBF7D0] bg-[#F0FDF4] px-2 py-0.5 text-[10px] font-semibold text-[#16A34A]">
                  Registrada
                </span>
              ) : (
                <span className="rounded-full border border-[#FECACA] bg-[#FEF2F2] px-2 py-0.5 text-[10px] font-semibold text-[#DC2626]">
                  Pendiente
                </span>
              )}
            </div>

            {actaMedia && (
              <div className="flex items-center justify-between rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-2.5 py-2">
                <div className="min-w-0 pr-2">
                  <div className="truncate font-semibold text-[#1D1D1F]">
                    {actaMedia.name}
                  </div>
                  <div className="text-[10px] text-[#6E6E73] tabular-nums">
                    {formatFileSize(actaMedia.sizeBytes)}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      setPdfPreviewModal({
                        title: `Acta de Obra · ${order.code}`,
                        file: actaMedia,
                      })
                    }
                    title="Ver soporte del acta"
                    className="rounded border border-[#E5E5EA] bg-[#F5F5F7] p-1 text-[#1D1D1F]"
                  >
                    <Eye className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={handleRemoveActaFile}
                    title="Eliminar archivo del acta"
                    className="rounded border border-[#FECACA] bg-[#FEF2F2] p-1 text-[#DC2626]"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            )}

            <textarea
              rows={actaMedia ? 2 : 3}
              value={actaDraft}
              onChange={(e) => handleActaTextChange(e.target.value)}
              onBlur={() => commitActaText(actaDraft)}
              placeholder="Registra observaciones técnicas del acta de obra (plomos, puntos eléctricos, accesos)..."
              className="w-full rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] p-2 text-xs text-[#1D1D1F] placeholder-[#86868B] focus:border-[#1D1D1F] focus:outline-none"
            />
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-[#E5E5EA] pt-2.5 text-[11px]">
            <button
              type="button"
              onClick={() => actaInputRef.current?.click()}
              className="inline-flex items-center gap-1 rounded-md border border-[#E5E5EA] bg-[#FFFFFF] px-2.5 py-1 font-medium text-[#1D1D1F] hover:bg-[#F5F5F7]"
            >
              <FileUp className="h-3 w-3" />
              {actaMedia ? "Reemplazar Acta" : "Subir Acta (PDF/IMG)"}
            </button>
            <span className="text-[10px] text-[#86868B]">Sincronizado</span>
          </div>
        </div>
      </div>

      {/* ====================================================================
          MODAL 1: LIGHTBOX PARA FOTOGRAFÍAS DE VISITA 0
         ==================================================================== */}
      {lightboxPhoto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1D1D1F]/55 p-4">
          <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-[#E5E5EA] bg-[#FFFFFF]">
            <div className="flex items-center justify-between border-b border-[#E5E5EA] bg-[#F5F5F7] px-5 py-3.5 text-xs tabular-nums">
              <div>
                <div className="font-semibold text-[#1D1D1F]">
                  {lightboxPhoto.name}
                </div>
                <div className="text-[11px] text-[#6E6E73]">
                  {formatFileSize(lightboxPhoto.sizeBytes)} · Cargada{" "}
                  {lightboxPhoto.uploadedAt}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLightboxPhoto(null)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] text-[#1D1D1F]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex max-h-[70vh] items-center justify-center bg-[#F5F5F7] p-4">
              <img
                src={lightboxPhoto.previewUrl}
                alt={lightboxPhoto.name}
                className="max-h-[64vh] rounded-lg border border-[#E5E5EA] object-contain"
              />
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL 2: REPRODUCTOR HTML5 <video controls>
         ==================================================================== */}
      {videoModalOpen && videoMedia && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1D1D1F]/55 p-4">
          <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-[#E5E5EA] bg-[#FFFFFF]">
            <div className="flex items-center justify-between border-b border-[#E5E5EA] bg-[#F5F5F7] px-5 py-3.5 text-xs tabular-nums">
              <div>
                <div className="font-semibold text-[#1D1D1F]">
                  Reproductor de Video · {videoMedia.name}
                </div>
                <div className="text-[11px] text-[#6E6E73]">
                  {formatFileSize(videoMedia.sizeBytes)} · {order.code}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setVideoModalOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] text-[#1D1D1F]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-5">
              {videoMedia.previewUrl ? (
                <video
                  src={videoMedia.previewUrl}
                  controls
                  autoPlay
                  className="max-h-[60vh] w-full rounded-xl border border-[#E5E5EA] bg-[#1D1D1F]"
                />
              ) : (
                <div className="flex flex-col items-center justify-center rounded-xl border border-[#E5E5EA] bg-[#F5F5F7] px-6 py-12 text-center text-xs">
                  <Video className="h-8 w-8 text-[#1D1D1F]" />
                  <p className="mt-2 font-semibold text-[#1D1D1F]">
                    Archivo semilla de ejemplo ({videoMedia.name})
                  </p>
                  <p className="mt-1 max-w-sm text-[#6E6E73]">
                    Sube un archivo real `.mp4`, `.mov` o `.webm` usando el
                    botón Reemplazar para reproducirlo directamente aquí con el
                    reproductor HTML5.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setVideoModalOpen(false);
                      videoInputRef.current?.click();
                    }}
                    className="mt-4 rounded-lg bg-[#1D1D1F] px-4 py-2 font-medium text-[#FFFFFF] hover:bg-[#333336]"
                  >
                    Cargar video real ahora
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL 3: VISOR PDF (PLANO AXONOMÉTRICO / ACTA DE OBRA)
         ==================================================================== */}
      {pdfPreviewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1D1D1F]/55 p-4">
          <div className="w-full max-w-3xl overflow-hidden rounded-2xl border border-[#E5E5EA] bg-[#FFFFFF]">
            <div className="flex items-center justify-between border-b border-[#E5E5EA] bg-[#F5F5F7] px-5 py-3.5 text-xs tabular-nums">
              <div>
                <div className="font-semibold text-[#1D1D1F]">
                  {pdfPreviewModal.title} — {pdfPreviewModal.file.name}
                </div>
                <div className="text-[11px] text-[#6E6E73]">
                  {formatFileSize(pdfPreviewModal.file.sizeBytes)} ·{" "}
                  {pdfPreviewModal.file.uploadedAt}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {pdfPreviewModal.file.previewUrl && (
                  <a
                    href={pdfPreviewModal.file.previewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] px-3 py-1.5 font-medium text-[#1D1D1F] hover:bg-[#F5F5F7]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Abrir en nueva pestaña
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setPdfPreviewModal(null)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5E5EA] bg-[#FFFFFF] text-[#1D1D1F]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="p-4">
              {pdfPreviewModal.file.previewUrl ? (
                pdfPreviewModal.file.mimeType.startsWith("image/") ? (
                  <img
                    src={pdfPreviewModal.file.previewUrl}
                    alt={pdfPreviewModal.file.name}
                    className="mx-auto max-h-[68vh] rounded-lg border border-[#E5E5EA]"
                  />
                ) : (
                  <iframe
                    src={pdfPreviewModal.file.previewUrl}
                    title={pdfPreviewModal.file.name}
                    className="h-[68vh] w-full rounded-xl border border-[#E5E5EA]"
                  />
                )
              ) : (
                <div className="flex flex-col items-center justify-center rounded-xl border border-[#E5E5EA] bg-[#F5F5F7] px-6 py-12 text-center text-xs">
                  <FileText className="h-8 w-8 text-[#1D1D1F]" />
                  <p className="mt-2 font-semibold text-[#1D1D1F]">
                    Documento PDF precargado ({pdfPreviewModal.file.name})
                  </p>
                  <p className="mt-1 max-w-sm text-[#6E6E73]">
                    Usa el botón Reemplazar para cargar un archivo `.pdf` local
                    y previsualizarlo aquí o en una nueva pestaña del navegador.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
