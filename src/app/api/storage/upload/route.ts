import { NextRequest, NextResponse } from "next/server";
import {
  createSupabaseAdminClient,
  isSupabaseAdminConfigured,
} from "@/lib/supabase/server";

const BUCKET = "project-assets";
const ALLOWED_FOLDERS = new Set([
  "fotos-visita-0",
  "video-visita-0",
  "plano-axonometrico",
  "acta-obra",
  "contratos",
  "desarrollo",
  "facturas",
  "certificados",
]);

const ALLOWED_MIMES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "video/mp4",
  "video/quicktime",
  "video/webm",
  "application/pdf",
]);

function sanitize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function POST(request: NextRequest) {
  try {
    if (!isSupabaseAdminConfigured()) {
      return NextResponse.json({
        ok: false,
        fallbackLocal: true,
        error: "Supabase Storage no configurado en servidor; usando modo local.",
      });
    }

    const formData = await request.formData();
    const file = formData.get("file");
    const tenantId = String(formData.get("tenantId") ?? "").trim();
    const otCode = String(formData.get("otCode") ?? "").trim();
    const folder = String(formData.get("folder") ?? "").trim();
    const sha256 = String(formData.get("sha256") ?? "").trim();

    if (!(file instanceof File)) {
      return NextResponse.json(
        { ok: false, error: "No se recibió ningún archivo válido." },
        { status: 400 }
      );
    }

    if (!ALLOWED_FOLDERS.has(folder)) {
      return NextResponse.json(
        { ok: false, error: "Carpeta de destino no permitida." },
        { status: 400 }
      );
    }

    const mime = file.type || "application/octet-stream";
    if (!ALLOWED_MIMES.has(mime)) {
      return NextResponse.json(
        { ok: false, error: `Tipo de archivo no permitido (${mime}).` },
        { status: 400 }
      );
    }

    const maxBytes = mime.startsWith("video/")
      ? 60 * 1024 * 1024
      : 25 * 1024 * 1024;
    if (file.size > maxBytes) {
      return NextResponse.json(
        {
          ok: false,
          error: `El archivo excede el límite permitido (${Math.round(maxBytes / (1024 * 1024))} MB).`,
        },
        { status: 413 }
      );
    }

    const safeTenant = sanitize(tenantId) || "tenant-default";
    const safeOt = sanitize(otCode) || "OT-000";
    const safeName = sanitize(file.name) || `archivo-${Date.now()}`;
    const prefix = sanitize(sha256) || String(Date.now());
    const storagePath = `${safeTenant}/${safeOt}/${folder}/${prefix}-${safeName}`;

    const supabase = createSupabaseAdminClient();
    const arrayBuffer = await file.arrayBuffer();

    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(storagePath, arrayBuffer, {
        contentType: mime,
        upsert: true,
        cacheControl: "31536000",
      });

    if (error) {
      return NextResponse.json(
        {
          ok: false,
          fallbackLocal: true,
          error: `Supabase Storage: ${error.message}`,
        },
        { status: 500 }
      );
    }

    const { data } = supabase.storage.from(BUCKET).getPublicUrl(storagePath);

    return NextResponse.json({
      ok: true,
      storage: "supabase",
      path: storagePath,
      publicUrl: data.publicUrl,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        fallbackLocal: true,
        error:
          err instanceof Error
            ? err.message
            : "Error inesperado al subir archivo.",
      },
      { status: 500 }
    );
  }
}
