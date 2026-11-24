export const APP_BASE_PATH = "/project";
export const DEFAULT_PUBLIC_APP_URL = "https://doctorpyme.co/project";

/**
 * Devuelve la URL pública base de la aplicación sin slash final.
 * Prioriza NEXT_PUBLIC_APP_URL y usa https://doctorpyme.co/project por defecto.
 */
export function getPublicAppUrl(): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }
  return DEFAULT_PUBLIC_APP_URL;
}

/**
 * Construye la URL completa pública para el Certificado de Entrega y Garantía (QR/WhatsApp).
 */
export function buildPublicCertificateUrl(token: string): string {
  const cleanToken = token
    .trim()
    .replace(/^https?:\/\/[^/]+/i, "")
    .replace(/^\/project/i, "")
    .replace(/^\/cert\//i, "")
    .replace(/^\/+/, "");
  return `${getPublicAppUrl()}/cert/${cleanToken}`;
}

/**
 * Construye la URL pública de ingreso (/login) para compartir en credenciales de entrega.
 */
export function buildPublicLoginUrl(): string {
  return `${getPublicAppUrl()}/login`;
}
