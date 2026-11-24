-- =============================================================================
-- DR PROJECT — ESQUEMA DE BASE DE DATOS MULTI-TENANT, RLS Y STORAGE (SUPABASE)
-- Producción Vercel: https://doctorpyme.co/project
-- Ejecutar completo en Supabase SQL Editor.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- =============================================================================
-- 1. TABLAS RELACIONALES MULTI-TENANT
-- =============================================================================

-- 1.1 Empresas / Organizaciones (Tenants)
CREATE TABLE IF NOT EXISTS public.tenants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  nombre_comercial TEXT NOT NULL,
  nit TEXT NOT NULL,
  plan TEXT NOT NULL DEFAULT 'MVP Pro'
    CHECK (plan IN ('MVP Pro', 'Empresarial', 'ENTERPRISE', 'PRO', 'STARTER')),
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  consecutivo_ot INTEGER NOT NULL DEFAULT 1 CHECK (consecutivo_ot >= 1),
  config_tiempos JSONB NOT NULL DEFAULT '[]'::jsonb,
  config_impuestos JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1.2 Usuarios de la plataforma (tenant_id NULL permitido únicamente para SuperAdmin)
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE,
  nombre TEXT NOT NULL,
  login_usuario TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  rol TEXT NOT NULL
    CHECK (rol IN ('SuperAdmin', 'Administrador', 'Asistente', 'Carpintero', 'Instalador')),
  telefono TEXT NOT NULL DEFAULT '',
  especialidad TEXT NOT NULL DEFAULT '',
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT users_tenant_required_for_non_superadmin
    CHECK (rol = 'SuperAdmin' OR tenant_id IS NOT NULL)
);

-- 1.3 Órdenes de Trabajo (OT-N+1 por Tenant)
CREATE TABLE IF NOT EXISTS public.work_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  codigo_ot TEXT NOT NULL,
  cliente_nombre TEXT NOT NULL,
  cliente_cedula TEXT NOT NULL DEFAULT '',
  cliente_direccion TEXT NOT NULL DEFAULT '',
  cliente_telefono TEXT NOT NULL DEFAULT '',
  cliente_correo TEXT NOT NULL DEFAULT '',
  producto TEXT NOT NULL,
  fecha_venta DATE NOT NULL,
  fecha_entrega DATE NOT NULL,
  estado_actual SMALLINT NOT NULL DEFAULT 0 CHECK (estado_actual BETWEEN 0 AND 6),
  modalidad_tributaria TEXT NOT NULL DEFAULT 'IVA'
    CHECK (modalidad_tributaria IN ('IVA', 'AIU')),
  valor_base NUMERIC(15, 2) NOT NULL DEFAULT 0,
  valor_impuestos NUMERIC(15, 2) NOT NULL DEFAULT 0,
  valor_total NUMERIC(15, 2) NOT NULL DEFAULT 0,
  forma_pago JSONB NOT NULL DEFAULT '{}'::jsonb,
  presupuesto_costos JSONB NOT NULL DEFAULT '{}'::jsonb,
  visita_0 JSONB NOT NULL DEFAULT '{}'::jsonb,
  desarrollo JSONB NOT NULL DEFAULT '{}'::jsonb,
  carpintero_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  instalador_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  pagos_contratistas JSONB NOT NULL DEFAULT '{}'::jsonb,
  certificado_token TEXT NOT NULL UNIQUE,
  certificado_firmado_at TIMESTAMPTZ,
  observaciones TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT work_orders_unique_code_per_tenant UNIQUE (tenant_id, codigo_ot)
);

-- 1.4 Facturas de Compra de Proveedores (Costos Reales)
CREATE TABLE IF NOT EXISTS public.purchase_invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  work_order_id UUID NOT NULL REFERENCES public.work_orders(id) ON DELETE CASCADE,
  proveedor TEXT NOT NULL,
  numero_factura TEXT NOT NULL,
  valor NUMERIC(15, 2) NOT NULL CHECK (valor >= 0),
  archivo_url TEXT NOT NULL DEFAULT '',
  fecha_carga TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1.5 Hitos de Cobro y Cartera del Cliente
CREATE TABLE IF NOT EXISTS public.payment_milestones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  work_order_id UUID NOT NULL REFERENCES public.work_orders(id) ON DELETE CASCADE,
  tipo TEXT NOT NULL
    CHECK (tipo IN ('ANTICIPO_INICIO', 'SEGUNDO_ANTICIPO', 'PAGO_FINAL')),
  porcentaje NUMERIC(5, 2) NOT NULL CHECK (porcentaje >= 0 AND porcentaje <= 100),
  monto NUMERIC(15, 2) NOT NULL DEFAULT 0,
  estado TEXT NOT NULL DEFAULT 'PENDIENTE'
    CHECK (estado IN ('PENDIENTE', 'FACTURADO', 'COBRADO')),
  numero_factura TEXT NOT NULL DEFAULT '',
  factura_url TEXT NOT NULL DEFAULT '',
  soporte_pago_url TEXT NOT NULL DEFAULT '',
  fecha_cobro TIMESTAMPTZ
);

-- 1.6 Historial de Notificaciones Automáticas al Cliente
CREATE TABLE IF NOT EXISTS public.order_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  work_order_id UUID NOT NULL REFERENCES public.work_orders(id) ON DELETE CASCADE,
  estado_nuevo SMALLINT NOT NULL CHECK (estado_nuevo BETWEEN 0 AND 6),
  destinatario TEXT NOT NULL,
  mensaje TEXT NOT NULL,
  enviado_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1.7 Progreso E-Learning por Usuario y Tenant
CREATE TABLE IF NOT EXISTS public.elearning_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  modulo_id TEXT NOT NULL,
  completado BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT elearning_unique_user_module UNIQUE (tenant_id, user_id, modulo_id)
);

-- Índices para consultas rápidas multi-tenant
CREATE INDEX IF NOT EXISTS idx_users_tenant_id ON public.users(tenant_id);
CREATE INDEX IF NOT EXISTS idx_work_orders_tenant_id ON public.work_orders(tenant_id);
CREATE INDEX IF NOT EXISTS idx_work_orders_carpintero ON public.work_orders(carpintero_id);
CREATE INDEX IF NOT EXISTS idx_work_orders_instalador ON public.work_orders(instalador_id);
CREATE INDEX IF NOT EXISTS idx_purchase_invoices_tenant_wo ON public.purchase_invoices(tenant_id, work_order_id);
CREATE INDEX IF NOT EXISTS idx_payment_milestones_tenant_wo ON public.payment_milestones(tenant_id, work_order_id);
CREATE INDEX IF NOT EXISTS idx_order_notifications_tenant_wo ON public.order_notifications(tenant_id, work_order_id);
CREATE INDEX IF NOT EXISTS idx_elearning_progress_tenant_user ON public.elearning_progress(tenant_id, user_id);

-- =============================================================================
-- 2. ROW LEVEL SECURITY (RLS) MULTI-TENANT
-- =============================================================================

-- Funciones auxiliares que leen los claims JWT (app_metadata / user_metadata)
CREATE OR REPLACE FUNCTION public.current_app_role()
RETURNS TEXT
LANGUAGE SQL
STABLE
AS $$
  SELECT COALESCE(
    auth.jwt() -> 'app_metadata' ->> 'rol',
    auth.jwt() ->> 'rol',
    ''
  );
$$;

CREATE OR REPLACE FUNCTION public.current_app_tenant_id()
RETURNS UUID
LANGUAGE SQL
STABLE
AS $$
  SELECT NULLIF(
    COALESCE(
      auth.jwt() -> 'app_metadata' ->> 'tenant_id',
      auth.jwt() ->> 'tenant_id',
      ''
    ),
    ''
  )::UUID;
$$;

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
AS $$
  SELECT auth.role() = 'service_role' OR public.current_app_role() = 'SuperAdmin';
$$;

-- Habilitar RLS en todas las tablas
ALTER TABLE public.tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.work_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.elearning_progress ENABLE ROW LEVEL SECURITY;

-- Políticas: tenants
DROP POLICY IF EXISTS "tenants_superadmin_all" ON public.tenants;
CREATE POLICY "tenants_superadmin_all" ON public.tenants
  FOR ALL USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS "tenants_own_read" ON public.tenants;
CREATE POLICY "tenants_own_read" ON public.tenants
  FOR SELECT USING (id = public.current_app_tenant_id());

DROP POLICY IF EXISTS "tenants_admin_update_own" ON public.tenants;
CREATE POLICY "tenants_admin_update_own" ON public.tenants
  FOR UPDATE
  USING (id = public.current_app_tenant_id() AND public.current_app_role() = 'Administrador')
  WITH CHECK (id = public.current_app_tenant_id() AND public.current_app_role() = 'Administrador');

-- Políticas: users
DROP POLICY IF EXISTS "users_superadmin_all" ON public.users;
CREATE POLICY "users_superadmin_all" ON public.users
  FOR ALL USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS "users_tenant_isolation" ON public.users;
CREATE POLICY "users_tenant_isolation" ON public.users
  FOR SELECT USING (tenant_id = public.current_app_tenant_id());

DROP POLICY IF EXISTS "users_admin_manage_operational" ON public.users;
CREATE POLICY "users_admin_manage_operational" ON public.users
  FOR ALL
  USING (
    tenant_id = public.current_app_tenant_id()
    AND public.current_app_role() = 'Administrador'
  )
  WITH CHECK (
    tenant_id = public.current_app_tenant_id()
    AND public.current_app_role() = 'Administrador'
    AND rol IN ('Asistente', 'Carpintero', 'Instalador')
  );

-- Políticas: work_orders
DROP POLICY IF EXISTS "work_orders_superadmin_all" ON public.work_orders;
CREATE POLICY "work_orders_superadmin_all" ON public.work_orders
  FOR ALL USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS "work_orders_tenant_isolation" ON public.work_orders;
CREATE POLICY "work_orders_tenant_isolation" ON public.work_orders
  FOR ALL
  USING (tenant_id = public.current_app_tenant_id())
  WITH CHECK (tenant_id = public.current_app_tenant_id());

-- Políticas: purchase_invoices
DROP POLICY IF EXISTS "purchase_invoices_superadmin_all" ON public.purchase_invoices;
CREATE POLICY "purchase_invoices_superadmin_all" ON public.purchase_invoices
  FOR ALL USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS "purchase_invoices_tenant_isolation" ON public.purchase_invoices;
CREATE POLICY "purchase_invoices_tenant_isolation" ON public.purchase_invoices
  FOR ALL
  USING (tenant_id = public.current_app_tenant_id())
  WITH CHECK (tenant_id = public.current_app_tenant_id());

-- Políticas: payment_milestones
DROP POLICY IF EXISTS "payment_milestones_superadmin_all" ON public.payment_milestones;
CREATE POLICY "payment_milestones_superadmin_all" ON public.payment_milestones
  FOR ALL USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS "payment_milestones_tenant_isolation" ON public.payment_milestones;
CREATE POLICY "payment_milestones_tenant_isolation" ON public.payment_milestones
  FOR ALL
  USING (tenant_id = public.current_app_tenant_id())
  WITH CHECK (tenant_id = public.current_app_tenant_id());

-- Políticas: order_notifications
DROP POLICY IF EXISTS "order_notifications_superadmin_all" ON public.order_notifications;
CREATE POLICY "order_notifications_superadmin_all" ON public.order_notifications
  FOR ALL USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS "order_notifications_tenant_isolation" ON public.order_notifications;
CREATE POLICY "order_notifications_tenant_isolation" ON public.order_notifications
  FOR ALL
  USING (tenant_id = public.current_app_tenant_id())
  WITH CHECK (tenant_id = public.current_app_tenant_id());

-- Políticas: elearning_progress
DROP POLICY IF EXISTS "elearning_progress_superadmin_all" ON public.elearning_progress;
CREATE POLICY "elearning_progress_superadmin_all" ON public.elearning_progress
  FOR ALL USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS "elearning_progress_tenant_isolation" ON public.elearning_progress;
CREATE POLICY "elearning_progress_tenant_isolation" ON public.elearning_progress
  FOR ALL
  USING (tenant_id = public.current_app_tenant_id())
  WITH CHECK (tenant_id = public.current_app_tenant_id());

-- =============================================================================
-- 3. SUPABASE STORAGE: BUCKET project-assets
-- Estructura de rutas: {tenant_id}/{ot_codigo}/{folder}/{filename}
-- Carpetas lógicas: fotos-visita-0, video-visita-0, plano-axonometrico,
--                   acta-obra, contratos, desarrollo, facturas, certificados
-- =============================================================================

INSERT INTO storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
VALUES (
  'project-assets',
  'project-assets',
  TRUE,
  104857600, -- 100 MB máximo por archivo (videos de Visita 0, PDFs, imágenes)
  ARRAY[
    'image/jpeg',
    'image/png',
    'image/webp',
    'video/mp4',
    'video/quicktime',
    'video/webm',
    'application/pdf'
  ]
)
ON CONFLICT (id) DO NOTHING;

-- Políticas de Storage por carpeta raíz {tenant_id}/...
DROP POLICY IF EXISTS "project_assets_public_read" ON storage.objects;
CREATE POLICY "project_assets_public_read" ON storage.objects
  FOR SELECT
  USING (bucket_id = 'project-assets');

DROP POLICY IF EXISTS "project_assets_tenant_insert" ON storage.objects;
CREATE POLICY "project_assets_tenant_insert" ON storage.objects
  FOR INSERT
  WITH CHECK (
    bucket_id = 'project-assets'
    AND (
      public.is_super_admin()
      OR (storage.foldername(name))[1] = public.current_app_tenant_id()::TEXT
    )
  );

DROP POLICY IF EXISTS "project_assets_tenant_update" ON storage.objects;
CREATE POLICY "project_assets_tenant_update" ON storage.objects
  FOR UPDATE
  USING (
    bucket_id = 'project-assets'
    AND (
      public.is_super_admin()
      OR (storage.foldername(name))[1] = public.current_app_tenant_id()::TEXT
    )
  );

DROP POLICY IF EXISTS "project_assets_tenant_delete" ON storage.objects;
CREATE POLICY "project_assets_tenant_delete" ON storage.objects
  FOR DELETE
  USING (
    bucket_id = 'project-assets'
    AND (
      public.is_super_admin()
      OR (storage.foldername(name))[1] = public.current_app_tenant_id()::TEXT
    )
  );
