import { getSupabaseBrowserClient, isSupabaseConfigured } from "./client";

export const PROJECT_ASSETS_BUCKET = "project-assets";

export type ProjectAssetFolder =
  | "fotos-visita-0"
  | "video-visita-0"
  | "plano-axonometrico"
  | "acta-obra"
  | "contratos"
  | "desarrollo"
  | "facturas"
  | "certificados";

const IMAGE_MIMES = ["image/jpeg", "image/png", "image/webp"];
const VIDEO_MIMES = ["video/mp4", "video/quicktime", "video/webm"];
const PDF_MIMES = ["application/pdf"];

const FOLDER_RULES: Record<
  ProjectAssetFolder,
  { allowedMimes: string[]; maxBytes: number; label: string }
> = {
  "fotos-visita-0": {
    allowedMimes: IMAGE_MIMES,
    maxBytes: 15 * 1024 * 1024,
    label: "JPG, PNG o WEBP (máx. 15 MB)",
  },
  "video-visita-0": {
    allowedMimes: VIDEO_MIMES,
    maxBytes: 100 * 1024 * 1024,
    label: "MP4, MOV o WEBM (máx. 100 MB)",
  },
  "plano-axonometrico": {
    allowedMimes: PDF_MIMES,
    maxBytes: 25 * 1024 * 1024,
    label: "PDF exclusivo (máx. 25 MB)",
  },
  "acta-obra": {
    allowedMimes: [...PDF_MIMES, ...IMAGE_MIMES],
    maxBytes: 25 * 1024 * 1024,
    label: "PDF o imagen JPG/PNG/WEBP (máx. 25 MB)",
  },
  contratos: {
    allowedMimes: [...PDF_MIMES, ...IMAGE_MIMES],
    maxBytes: 25 * 1024 * 1024,
    label: "PDF o imagen (máx. 25 MB)",
  },
  desarrollo: {
    allowedMimes: [...PDF_MIMES, ...IMAGE_MIMES],
    maxBytes: 50 * 1024 * 1024,
    label: "PDF o imagen (máx. 50 MB)",
  },
  facturas: {
    allowedMimes: [...PDF_MIMES, ...IMAGE_MIMES],
    maxBytes: 20 * 1024 * 1024,
    label: "PDF o imagen (máx. 20 MB)",
  },
  certificados: {
    allowedMimes: PDF_MIMES,
    maxBytes: 20 * 1024 * 1024,
    label: "PDF (máx. 20 MB)",
  },
};

function sanitizePathSegment(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function inferMimeFromExtension(filename: string): string {
  const lower = filename.toLowerCase();
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".mp4")) return "video/mp4";
  if (lower.endsWith(".mov")) return "video/quicktime";
  if (lower.endsWith(".webm")) return "video/webm";
  if (lower.endsWith(".pdf")) return "application/pdf";
  return "";
}

export interface UploadProjectFileResult {
  ok: boolean;
  storage: "supabase" | "local";
  path?: string;
  publicUrl?: string;
  error?: string;
}

/**
 * Sube un archivo a Supabase Storage bajo {tenantId}/{otCode}/{folder}/{filename}.
 * Valida tipo MIME y tamaño antes de subir. Si Supabase no está configurado en local,
 * utiliza un ObjectURL local como fallback seguro sin romper el flujo.
 */
export async function uploadProjectFile(
  file: File,
  tenantId: string,
  otCode: string,
  folder: ProjectAssetFolder
): Promise<UploadProjectFileResult> {
  const rule = FOLDER_RULES[folder];
  const effectiveMime = file.type || inferMimeFromExtension(file.name);

  if (!rule.allowedMimes.includes(effectiveMime)) {
    return {
      ok: false,
      storage: isSupabaseConfigured() ? "supabase" : "local",
      error: `Formato no permitido para ${folder}. Se admite: ${rule.label}.`,
    };
  }

  if (file.size > rule.maxBytes) {
    const maxMb = Math.round(rule.maxBytes / (1024 * 1024));
    return {
      ok: false,
      storage: isSupabaseConfigured() ? "supabase" : "local",
      error: `El archivo "${file.name}" excede el límite máximo de ${maxMb} MB.`,
    };
  }

  const safeTenant = sanitizePathSegment(tenantId) || "tenant-default";
  const safeOt = sanitizePathSegment(otCode) || "OT-000";
  const safeName = sanitizePathSegment(file.name) || `archivo-${Date.now()}`;
  const storagePath = `${safeTenant}/${safeOt}/${folder}/${Date.now()}-${safeName}`;

  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    return {
      ok: true,
      storage: "local",
      path: storagePath,
      publicUrl: URL.createObjectURL(file),
    };
  }

  const { error } = await supabase.storage
    .from(PROJECT_ASSETS_BUCKET)
    .upload(storagePath, file, {
      contentType: effectiveMime,
      upsert: false,
    });

  if (error) {
    return {
      ok: false,
      storage: "supabase",
      error: `Error al subir a Supabase Storage: ${error.message}`,
    };
  }

  const { data } = supabase.storage
    .from(PROJECT_ASSETS_BUCKET)
    .getPublicUrl(storagePath);

  return {
    ok: true,
    storage: "supabase",
    path: storagePath,
    publicUrl: data.publicUrl,
  };
}

/**
 * Elimina un archivo del bucket project-assets en Supabase Storage.
 * Si no está configurado Supabase, retorna ok: true para el fallback local.
 */
export async function deleteProjectFile(
  path: string
): Promise<{ ok: boolean; error?: string }> {
  const cleanPath = path.trim();
  if (!cleanPath) return { ok: true };

  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    return { ok: true };
  }

  const { error } = await supabase.storage
    .from(PROJECT_ASSETS_BUCKET)
    .remove([cleanPath]);

  if (error) {
    return {
      ok: false,
      error: `No se pudo eliminar el archivo de Supabase Storage: ${error.message}`,
    };
  }

  return { ok: true };
}
