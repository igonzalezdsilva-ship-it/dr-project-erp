import type { ProjectAssetFolder } from "@/lib/supabase/storage";

export interface OptimizedFileResult {
  file: File;
  originalBytes: number;
  optimizedBytes: number;
  savedPct: number;
  sha256: string;
}

const IMAGE_MIMES = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function computeFileSha256(file: File): Promise<string> {
  try {
    if (
      typeof window !== "undefined" &&
      window.crypto &&
      window.crypto.subtle
    ) {
      const buffer = await file.arrayBuffer();
      const hashBuffer = await window.crypto.subtle.digest("SHA-256", buffer);
      const bytes = Array.from(new Uint8Array(hashBuffer));
      return bytes
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("")
        .slice(0, 16);
    }
  } catch {
    // fallback determinista simple
  }
  return `${file.size.toString(16)}-${file.lastModified.toString(16)}`.slice(
    0,
    16
  );
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("No se pudo decodificar la imagen."));
    img.src = src;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mime: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mime, quality);
  });
}

/**
 * Comprime y redimensiona imágenes en el navegador usando Canvas -> WebP
 * para reducir el peso en almacenamiento hasta un 75-95% sin perder nitidez técnica.
 */
export async function compressImageFile(
  file: File,
  options?: { maxDimension?: number; quality?: number }
): Promise<OptimizedFileResult> {
  const originalBytes = file.size;
  const maxDimension = options?.maxDimension ?? 1600;
  const initialQuality = options?.quality ?? 0.78;

  if (typeof window === "undefined" || typeof document === "undefined") {
    const sha256 = await computeFileSha256(file);
    return {
      file,
      originalBytes,
      optimizedBytes: originalBytes,
      savedPct: 0,
      sha256,
    };
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(objectUrl);
    let targetW = img.naturalWidth || img.width;
    let targetH = img.naturalHeight || img.height;

    if (targetW > maxDimension || targetH > maxDimension) {
      const ratio = Math.min(maxDimension / targetW, maxDimension / targetH);
      targetW = Math.max(1, Math.round(targetW * ratio));
      targetH = Math.max(1, Math.round(targetH * ratio));
    }

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      const sha256 = await computeFileSha256(file);
      return {
        file,
        originalBytes,
        optimizedBytes: originalBytes,
        savedPct: 0,
        sha256,
      };
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, targetW, targetH);

    let blob = await canvasToBlob(canvas, "image/webp", initialQuality);
    if (!blob || blob.type !== "image/webp") {
      blob = await canvasToBlob(canvas, "image/jpeg", initialQuality);
    }

    // Segunda pasada más agresiva si sigue por encima de 320 KB
    if (blob && blob.size > 320 * 1024) {
      const secondPass = await canvasToBlob(
        canvas,
        blob.type === "image/webp" ? "image/webp" : "image/jpeg",
        0.65
      );
      if (secondPass && secondPass.size < blob.size) {
        blob = secondPass;
      }
    }

    if (!blob || blob.size >= originalBytes) {
      const sha256 = await computeFileSha256(file);
      return {
        file,
        originalBytes,
        optimizedBytes: originalBytes,
        savedPct: 0,
        sha256,
      };
    }

    const ext = blob.type === "image/webp" ? ".webp" : ".jpg";
    const baseName = file.name.replace(/\.[^.]+$/, "");
    const optimizedFile = new File([blob], `${baseName}${ext}`, {
      type: blob.type,
      lastModified: Date.now(),
    });
    const sha256 = await computeFileSha256(optimizedFile);
    const savedPct = Math.max(
      0,
      Math.round(((originalBytes - optimizedFile.size) / originalBytes) * 100)
    );

    return {
      file: optimizedFile,
      originalBytes,
      optimizedBytes: optimizedFile.size,
      savedPct,
      sha256,
    };
  } catch {
    const sha256 = await computeFileSha256(file);
    return {
      file,
      originalBytes,
      optimizedBytes: originalBytes,
      savedPct: 0,
      sha256,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Optimiza cualquier archivo antes de subirlo a Storage o persistirlo en local.
 */
export async function optimizeProjectFile(
  file: File,
  _folder: ProjectAssetFolder
): Promise<OptimizedFileResult> {
  const lower = file.name.toLowerCase();
  const isImage =
    IMAGE_MIMES.has(file.type) ||
    lower.endsWith(".jpg") ||
    lower.endsWith(".jpeg") ||
    lower.endsWith(".png") ||
    lower.endsWith(".webp");

  if (isImage) {
    return compressImageFile(file);
  }

  const sha256 = await computeFileSha256(file);
  return {
    file,
    originalBytes: file.size,
    optimizedBytes: file.size,
    savedPct: 0,
    sha256,
  };
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(new Error("Error leyendo archivo local."));
    reader.readAsDataURL(file);
  });
}
