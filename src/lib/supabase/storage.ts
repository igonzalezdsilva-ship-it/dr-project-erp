import { APP_BASE_PATH } from "@/lib/app-url";
import { fileToDataUrl, optimizeProjectFile } from "@/lib/media-optimizer";
import { isSupabaseConfigured } from "./client";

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
    maxBytes: 20 * 1024 * 1024,
    label: "JPG, PNG o WEBP (se comprime automáticamente a WebP)",
  },
  "video-visita-0": {
    allowedMimes: VIDEO_MIMES,
    maxBytes: 60 * 1024 * 1024,
    label: "MP4, MOV o WEBM (máx. 60 MB)",
  },
  "plano-axonometrico": {
    allowedMimes: PDF_MIMES,
    maxBytes: 20 * 1024 * 1024,
    label: "PDF exclusivo (máx. 20 MB)",
  },
  "acta-obra": {
    allowedMimes: [...PDF_MIMES, ...IMAGE_MIMES],
    maxBytes: 20 * 1024 * 1024,
    label: "PDF o imagen JPG/PNG/WEBP (máx. 20 MB)",
  },
  contratos: {
    allowedMimes: [...PDF_MIMES, ...IMAGE_MIMES],
    maxBytes: 20 * 1024 * 1024,
    label: "PDF o imagen (máx. 20 MB)",
  },
  desarrollo: {
    allowedMimes: [...PDF_MIMES, ...IMAGE_MIMES],
    maxBytes: 25 * 1024 * 1024,
    label: "PDF o imagen (máx. 25 MB)",
  },
  facturas: {
    allowedMimes: [...PDF_MIMES, ...IMAGE_MIMES],
    maxBytes: 15 * 1024 * 1024,
    label: "PDF o imagen (máx. 15 MB)",
  },
  certificados: {
    allowedMimes: PDF_MIMES,
    maxBytes: 15 * 1024 * 1024,
    label: "PDF (máx. 15 MB)",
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
  fileName?: string;
  mimeType?: string;
  originalBytes?: number;
  optimizedBytes?: number;
  savedPct?: number;
  sha256?: string;
  error?: string;
}

/**
 * 1. Valida MIME y peso.
 * 2. Comprime imágenes automáticamente a WebP optimizado + calcula SHA-256.
 * 3. Sube a través de /project/api/storage/upload (service_role seguro, sin bloqueos RLS).
 * 4. Si no hay Supabase en local, persiste DataURL (imágenes < 350 KB) u ObjectURL.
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
      error: `Formato no permitido (${file.name}). Se admite: ${rule.label}.`,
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

  const optimized = await optimizeProjectFile(file, folder);
  const uploadFile = optimized.file;
  const uploadMime =
    uploadFile.type || inferMimeFromExtension(uploadFile.name) || effectiveMime;

  const safeTenant = sanitizePathSegment(tenantId) || "tenant-default";
  const safeOt = sanitizePathSegment(otCode) || "OT-000";
  const safeName = sanitizePathSegment(uploadFile.name) || `archivo-${Date.now()}`;
  const fallbackPath = `${safeTenant}/${safeOt}/${folder}/${optimized.sha256}-${safeName}`;

  try {
    const formData = new FormData();
    formData.append("file", uploadFile);
    formData.append("tenantId", tenantId);
    formData.append("otCode", otCode);
    formData.append("folder", folder);
    formData.append("sha256", optimized.sha256);

    const response = await fetch(`${APP_BASE_PATH}/api/storage/upload`, {
      method: "POST",
      body: formData,
    });

    if (response.ok) {
      const json = (await response.json()) as {
        ok?: boolean;
        storage?: "supabase" | "local";
        path?: string;
        publicUrl?: string;
        fallbackLocal?: boolean;
      };
      if (json.ok && json.publicUrl) {
        return {
          ok: true,
          storage: "supabase",
          path: json.path ?? fallbackPath,
          publicUrl: json.publicUrl,
          fileName: uploadFile.name,
          mimeType: uploadMime,
          originalBytes: optimized.originalBytes,
          optimizedBytes: optimized.optimizedBytes,
          savedPct: optimized.savedPct,
          sha256: optimized.sha256,
        };
      }
    }
  } catch {
    // Caer al fallback local seguro sin perder el archivo del usuario
  }

  // Fallback local: imágenes comprimidas < 400 KB en DataURL para que sobrevivan recargas
  let localUrl = URL.createObjectURL(uploadFile);
  if (uploadMime.startsWith("image/") && uploadFile.size <= 400 * 1024) {
    try {
      localUrl = await fileToDataUrl(uploadFile);
    } catch {
      // mantener ObjectURL
    }
  }

  return {
    ok: true,
    storage: "local",
    path: fallbackPath,
    publicUrl: localUrl,
    fileName: uploadFile.name,
    mimeType: uploadMime,
    originalBytes: optimized.originalBytes,
    optimizedBytes: optimized.optimizedBytes,
    savedPct: optimized.savedPct,
    sha256: optimized.sha256,
  };
}

export async function deleteProjectFile(
  path: string
): Promise<{ ok: boolean; error?: string }> {
  const cleanPath = path.trim();
  if (!cleanPath) return { ok: true };

  try {
    const response = await fetch(`${APP_BASE_PATH}/api/storage/delete`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: cleanPath }),
    });
    if (!response.ok) {
      return { ok: false, error: "No se pudo eliminar el archivo en Storage." };
    }
    return { ok: true };
  } catch {
    return { ok: true };
  }
}

export async function deleteProjectFiles(paths: string[]): Promise<void> {
  const valid = paths.filter((p) => p && p.trim().length > 0);
  if (valid.length === 0) return;
  try {
    await fetch(`${APP_BASE_PATH}/api/storage/delete`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paths: valid }),
    });
  } catch {
    // no bloquear flujo UI
  }
}
