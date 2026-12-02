-- =============================================================================
-- DR PROJECT — RESPALDO COMPLETO EN SUPABASE + INICIO EN 0 (SIN ÓRDENES DE PRUEBA)
-- Ejecutar en Supabase -> SQL Editor -> New snippet -> Run
-- =============================================================================

-- 1. Tabla de persistencia y respaldo integral en PostgreSQL (acceso seguro vía service_role)
CREATE TABLE IF NOT EXISTS public.platform_store (
  store_key TEXT PRIMARY KEY,
  payload JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Historial automático de respaldos por si necesitas restaurar una versión anterior
CREATE TABLE IF NOT EXISTS public.platform_store_backups (
  id BIGSERIAL PRIMARY KEY,
  store_key TEXT NOT NULL,
  payload JSONB NOT NULL,
  saved_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_platform_store_backups_key_time
  ON public.platform_store_backups(store_key, saved_at DESC);

ALTER TABLE public.platform_store ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_store_backups ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "platform_store_service_role_all" ON public.platform_store;
CREATE POLICY "platform_store_service_role_all" ON public.platform_store
  FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');

DROP POLICY IF EXISTS "platform_store_backups_service_role_all" ON public.platform_store_backups;
CREATE POLICY "platform_store_backups_service_role_all" ON public.platform_store_backups
  FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');

-- Permisos explícitos requeridos por Supabase para service_role (llave sb_secret_)
GRANT USAGE ON SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO service_role;

-- 2. Eliminar órdenes de prueba en tablas relacionales para Daniel Carpintería (iniciar en 0)
DELETE FROM public.work_orders
WHERE tenant_id IN (
  SELECT id FROM public.tenants WHERE slug = 'daniel-carpinteria'
);

-- Reiniciar consecutivo OT a 1 para que la primera orden real sea OT-001
UPDATE public.tenants
SET consecutivo_ot = 1
WHERE slug = 'daniel-carpinteria';

-- Limpiar snapshot previo de órdenes si existiera
DELETE FROM public.platform_store
WHERE store_key IN ('work_orders', 'contractor_invoices', 'dispatches', 'tasks');
