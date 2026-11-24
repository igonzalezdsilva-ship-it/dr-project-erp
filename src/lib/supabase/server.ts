import { createClient, SupabaseClient } from "@supabase/supabase-js";

/**
 * Verifica si las variables de servidor (incluyendo SERVICE_ROLE_KEY) están disponibles.
 * Usar exclusivamente en Route Handlers, Server Actions o Server Components.
 */
export function isSupabaseAdminConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  );
}

/**
 * Crea un cliente administrativo de Supabase con SUPABASE_SERVICE_ROLE_KEY
 * para operaciones privilegiadas del SuperAdmin (creación de tenants y administradores).
 * Nunca importar este archivo desde componentes "use client".
 */
export function createSupabaseAdminClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!url || !serviceRoleKey) {
    throw new Error(
      "Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en el entorno del servidor."
    );
  }

  return createClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
