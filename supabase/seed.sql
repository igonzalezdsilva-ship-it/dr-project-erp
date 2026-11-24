-- =============================================================================
-- DR PROJECT — SEED INICIAL DE PRODUCCIÓN / DEMO MULTI-TENANT (SUPABASE)
-- Ejecutar después de supabase/schema.sql en el SQL Editor de Supabase.
-- =============================================================================

-- 1. SUPER ADMINISTRADOR ÚNICO (David González — Global SaaS)
INSERT INTO public.users (
  id,
  tenant_id,
  nombre,
  login_usuario,
  email,
  password_hash,
  rol,
  telefono,
  especialidad,
  activo
)
VALUES (
  '00000000-0000-0000-0000-000000000001',
  NULL,
  'David González',
  'david.gonzalez',
  'i.gonzalez.dsilva@gmail.com',
  crypt('SuperAdmin2026*', gen_salt('bf')),
  'SuperAdmin',
  '310 000 2026',
  'Dirección Comercial SaaS, Aprovisionamiento de Tenants y Soporte',
  TRUE
)
ON CONFLICT (login_usuario) DO NOTHING;

-- 2. TENANTS INICIALES (Tenant 1: Daniel Carpintería | Tenant 2: Mobiliario Norte)
INSERT INTO public.tenants (
  id,
  slug,
  nombre_comercial,
  nit,
  plan,
  activo,
  consecutivo_ot,
  config_tiempos,
  config_impuestos
)
VALUES
(
  '11111111-1111-1111-1111-111111111111',
  'daniel-carpinteria',
  'Daniel Carpintería Arquitectónica S.A.S.',
  '901.482.110-4',
  'Empresarial',
  TRUE,
  4,
  '[
    {"stage": 0, "name": "Creación de Orden", "businessDays": 2, "isTerminal": false},
    {"stage": 1, "name": "Visita 0 y Planos", "businessDays": 5, "isTerminal": false},
    {"stage": 2, "name": "Desarrollo del Proyecto", "businessDays": 8, "isTerminal": false},
    {"stage": 3, "name": "Compras y Logística", "businessDays": 7, "isTerminal": false},
    {"stage": 4, "name": "Fabricación / Carpintero", "businessDays": 13, "isTerminal": false},
    {"stage": 5, "name": "Instalación y Entrega", "businessDays": 10, "isTerminal": false},
    {"stage": 6, "name": "Terminado", "businessDays": 0, "isTerminal": true}
  ]'::jsonb,
  '{
    "defaultRegime": "IVA_GENERAL",
    "ivaGeneralPct": 19,
    "aiu": {
      "administracionPct": 10,
      "imprevistosPct": 5,
      "utilidadPct": 5,
      "ivaSobreUtilidadPct": 19
    }
  }'::jsonb
),
(
  '22222222-2222-2222-2222-222222222222',
  'estudio-norte',
  'Mobiliario Norte S.A.S.',
  '900.819.305-2',
  'MVP Pro',
  TRUE,
  2,
  '[
    {"stage": 0, "name": "Creación de Orden", "businessDays": 2, "isTerminal": false},
    {"stage": 1, "name": "Visita 0 y Planos", "businessDays": 5, "isTerminal": false},
    {"stage": 2, "name": "Desarrollo del Proyecto", "businessDays": 8, "isTerminal": false},
    {"stage": 3, "name": "Compras y Logística", "businessDays": 7, "isTerminal": false},
    {"stage": 4, "name": "Fabricación / Carpintero", "businessDays": 13, "isTerminal": false},
    {"stage": 5, "name": "Instalación y Entrega", "businessDays": 10, "isTerminal": false},
    {"stage": 6, "name": "Terminado", "businessDays": 0, "isTerminal": true}
  ]'::jsonb,
  '{
    "defaultRegime": "IVA_GENERAL",
    "ivaGeneralPct": 19,
    "aiu": {
      "administracionPct": 10,
      "imprevistosPct": 5,
      "utilidadPct": 5,
      "ivaSobreUtilidadPct": 19
    }
  }'::jsonb
)
ON CONFLICT (slug) DO NOTHING;

-- 3. USUARIOS TENANT 1 (Daniel Carpintería Arquitectónica S.A.S.)
INSERT INTO public.users (
  id, tenant_id, nombre, login_usuario, email, password_hash, rol, telefono, especialidad, activo
)
VALUES
  (
    '11111111-0000-0000-0000-000000000001',
    '11111111-1111-1111-1111-111111111111',
    'Daniel González',
    'daniel',
    'daniel.gonzalez@drproject.co',
    crypt('Admin2026*', gen_salt('bf')),
    'Administrador',
    '310 801 4410',
    'Dirección Técnica, Visita 0, Desarrollo y Aprobación de Pagos',
    TRUE
  ),
  (
    '11111111-0000-0000-0000-000000000002',
    '11111111-1111-1111-1111-111111111111',
    'Melissa',
    'melissa',
    'melissa.pmo@drproject.co',
    crypt('Asistente2026*', gen_salt('bf')),
    'Asistente',
    '312 490 8821',
    'Control Operativo PMO, Facturación, Compras y Cartera',
    TRUE
  ),
  (
    '11111111-0000-0000-0000-000000000003',
    '11111111-1111-1111-1111-111111111111',
    'Maestro Ramiro Ospina',
    'ramiro',
    'ramiro.taller@drproject.co',
    crypt('Taller2026*', gen_salt('bf')),
    'Carpintero',
    '315 622 1904',
    'Cocinas arquitectónicas, islas y enchapes en nogal/roble',
    TRUE
  ),
  (
    '11111111-0000-0000-0000-000000000004',
    '11111111-1111-1111-1111-111111111111',
    'Maestro Hernando Pardo',
    'hernando',
    'hernando.carpinteria@drproject.co',
    crypt('Taller2026*', gen_salt('bf')),
    'Carpintero',
    '316 741 5520',
    'Clósets, vestiers, mobiliario clínico y puertas',
    TRUE
  ),
  (
    '11111111-0000-0000-0000-000000000005',
    '11111111-1111-1111-1111-111111111111',
    'Julián Arango',
    'julian',
    'julian.obra@drproject.co',
    crypt('Obra2026*', gen_salt('bf')),
    'Instalador',
    '318 904 7123',
    'Instalación en obra, nivelación láser y cierre QR',
    TRUE
  ),
  (
    '11111111-0000-0000-0000-000000000006',
    '11111111-1111-1111-1111-111111111111',
    'Andrés Felipe Ríos',
    'andres',
    'andres.instalaciones@drproject.co',
    crypt('Obra2026*', gen_salt('bf')),
    'Instalador',
    '311 539 2088',
    'Montaje de carpintería corporativa y herrajes Blum',
    TRUE
  )
ON CONFLICT (login_usuario) DO NOTHING;

-- 4. USUARIOS TENANT 2 (Mobiliario Norte S.A.S.)
INSERT INTO public.users (
  id, tenant_id, nombre, login_usuario, email, password_hash, rol, telefono, especialidad, activo
)
VALUES
  (
    '22222222-0000-0000-0000-000000000001',
    '22222222-2222-2222-2222-222222222222',
    'Arq. Camilo Valderrama',
    'admin.norte',
    'gerencia@mobiliarionorte.co',
    crypt('Norte2026*', gen_salt('bf')),
    'Administrador',
    '314 700 1120',
    'Gerencia General y Aprobación Financiera — Mobiliario Norte',
    TRUE
  ),
  (
    '22222222-0000-0000-0000-000000000002',
    '22222222-2222-2222-2222-222222222222',
    'Laura Gómez',
    'pmo.norte',
    'pmo@mobiliarionorte.co',
    crypt('Norte2026*', gen_salt('bf')),
    'Asistente',
    '314 700 2230',
    'Coordinación Operativa PMO y Cartera — Mobiliario Norte',
    TRUE
  ),
  (
    '22222222-0000-0000-0000-000000000003',
    '22222222-2222-2222-2222-222222222222',
    'Maestro Jairo Quintero',
    'taller.norte',
    'taller@mobiliarionorte.co',
    crypt('Norte2026*', gen_salt('bf')),
    'Carpintero',
    '314 700 3340',
    'Carpintería hotelera en teca y paneles acústicos',
    TRUE
  ),
  (
    '22222222-0000-0000-0000-000000000004',
    '22222222-2222-2222-2222-222222222222',
    'Esteban Morales',
    'obra.norte',
    'obra@mobiliarionorte.co',
    crypt('Norte2026*', gen_salt('bf')),
    'Instalador',
    '314 700 4450',
    'Instalación arquitectónica en proyectos hoteleros',
    TRUE
  )
ON CONFLICT (login_usuario) DO NOTHING;

-- 5. ÓRDENES DE TRABAJO SEMILLA
-- OT-001 (Tenant 1): Edwin Gutiérrez — $18.000.000 base
INSERT INTO public.work_orders (
  id,
  tenant_id,
  codigo_ot,
  cliente_nombre,
  cliente_cedula,
  cliente_direccion,
  cliente_telefono,
  cliente_correo,
  producto,
  fecha_venta,
  fecha_entrega,
  estado_actual,
  modalidad_tributaria,
  valor_base,
  valor_impuestos,
  valor_total,
  forma_pago,
  presupuesto_costos,
  visita_0,
  desarrollo,
  carpintero_id,
  instalador_id,
  pagos_contratistas,
  certificado_token,
  observaciones
)
VALUES
(
  '33333333-0000-0000-0000-000000000001',
  '11111111-1111-1111-1111-111111111111',
  'OT-001',
  'Edwin Gutiérrez',
  'CC 80.145.902',
  'Calle 114 # 15-28 Apto 502, Bogotá',
  '311 450 8890',
  'edwin.gutierrez@cliente.co',
  'Cocina Integral + Isla en Nogal y Mesón Sinterizado',
  '2026-10-01',
  '2026-11-23',
  5,
  'IVA',
  18000000,
  3420000,
  21420000,
  '{"anticipo1Pct": 50, "hasSecondAdvance": false, "anticipo2Pct": 0, "pagoFinalPct": 50}'::jsonb,
  '{
    "proyectado": {
      "materiasPrimas": 6800000,
      "fabricacionCarpintero": 2800000,
      "instalacionInstalador": 1400000,
      "transporte": 580000,
      "desarrollo": 450000,
      "otrosGastos": 370000
    }
  }'::jsonb,
  '{
    "fotosCount": 3,
    "videoFile": "Recorrido_Visita0_OT001.mp4",
    "planoAxonometricoFile": "Plano_Axonometrico_OT001.pdf",
    "actaObraTexto": "Plomos de muros verificados, puntos hidráulicos y eléctricos a 220V listos para isla."
  }'::jsonb,
  '{
    "renderFile": "Render_Final_Cocina_OT001.pdf",
    "planosCorteFile": "Planos_Corte_Despiece_OT001.pdf",
    "listadoInsumosFile": "Explosion_Insumos_OT001.xlsx"
  }'::jsonb,
  '11111111-0000-0000-0000-000000000003',
  '11111111-0000-0000-0000-000000000005',
  '{"carpintero": [{"porcentaje": 50, "estado": "PAGADO"}, {"porcentaje": 50, "estado": "PAGADO"}], "instalador": [{"porcentaje": 30, "estado": "PAGADO"}, {"porcentaje": 40, "estado": "PAGADO"}, {"porcentaje": 30, "estado": "PENDIENTE"}]}'::jsonb,
  'OT-001-edwin-gutierrez',
  'Proyecto de referencia Edwin Gutiérrez ($18.000.000 base) en fase de instalación y entrega.'
),
(
  '33333333-0000-0000-0000-000000000002',
  '22222222-2222-2222-2222-222222222222',
  'OT-001',
  'Hotel Boutique Casa del Mar S.A.S.',
  'NIT 901.330.120-7',
  'Av. Santander # 44-18, Cartagena',
  '314 820 5500',
  'proyectos@hotelcasadelmar.co',
  'Mobiliario Suite Presidencial en Teca y Paneles Acústicos',
  '2026-10-15',
  '2026-12-07',
  3,
  'AIU',
  32000000,
  304000,
  32304000,
  '{"anticipo1Pct": 50, "hasSecondAdvance": true, "anticipo2Pct": 30, "pagoFinalPct": 20}'::jsonb,
  '{
    "proyectado": {
      "materiasPrimas": 12400000,
      "fabricacionCarpintero": 5200000,
      "instalacionInstalador": 2600000,
      "transporte": 850000,
      "desarrollo": 900000,
      "otrosGastos": 650000
    }
  }'::jsonb,
  '{
    "fotosCount": 2,
    "videoFile": "Visita0_Suite_Cartagena.mp4",
    "planoAxonometricoFile": "Axonometrico_Suite_CasaDelMar.pdf",
    "actaObraTexto": "Verificación de humedad relativa y anclajes de paneles acústicos."
  }'::jsonb,
  '{
    "renderFile": "Render_Suite_Presidencial.pdf",
    "planosCorteFile": "Despiece_Teca_OT001.pdf",
    "listadoInsumosFile": "Insumos_Marinos_OT001.xlsx"
  }'::jsonb,
  '22222222-0000-0000-0000-000000000003',
  '22222222-0000-0000-0000-000000000004',
  '{"carpintero": [{"porcentaje": 50, "estado": "PENDIENTE"}, {"porcentaje": 50, "estado": "PENDIENTE"}], "instalador": [{"porcentaje": 30, "estado": "PENDIENTE"}, {"porcentaje": 40, "estado": "PENDIENTE"}, {"porcentaje": 30, "estado": "PENDIENTE"}]}'::jsonb,
  'OT-001-casa-del-mar',
  'Carpintería hotelera en ambiente marino para Tenant 2.'
)
ON CONFLICT (certificado_token) DO NOTHING;

-- 6. HITOS DE PAGO (Edwin Gutiérrez OT-001)
INSERT INTO public.payment_milestones (
  id, tenant_id, work_order_id, tipo, porcentaje, monto, estado, numero_factura
)
VALUES
  (
    '44444444-0000-0000-0000-000000000001',
    '11111111-1111-1111-1111-111111111111',
    '33333333-0000-0000-0000-000000000001',
    'ANTICIPO_INICIO',
    50,
    9000000,
    'COBRADO',
    'FE-2151'
  ),
  (
    '44444444-0000-0000-0000-000000000002',
    '11111111-1111-1111-1111-111111111111',
    '33333333-0000-0000-0000-000000000001',
    'PAGO_FINAL',
    50,
    9000000,
    'PENDIENTE',
    ''
  )
ON CONFLICT (id) DO NOTHING;

-- 7. FACTURA DE COMPRA DE PROVEEDOR (Edwin Gutiérrez OT-001)
INSERT INTO public.purchase_invoices (
  id, tenant_id, work_order_id, proveedor, numero_factura, valor, archivo_url
)
VALUES (
  '55555555-0000-0000-0000-000000000001',
  '11111111-1111-1111-1111-111111111111',
  '33333333-0000-0000-0000-000000000001',
  'Madecentro Colombia S.A.S.',
  'MC-88412',
  4350000,
  ''
)
ON CONFLICT (id) DO NOTHING;

-- 8. NOTIFICACIÓN INICIAL (Edwin Gutiérrez OT-001)
INSERT INTO public.order_notifications (
  id, tenant_id, work_order_id, estado_nuevo, destinatario, mensaje
)
VALUES (
  '66666666-0000-0000-0000-000000000001',
  '11111111-1111-1111-1111-111111111111',
  '33333333-0000-0000-0000-000000000001',
  5,
  'edwin.gutierrez@cliente.co',
  'La orden OT-001 avanzó a Estado 5: Instalación y Entrega.'
)
ON CONFLICT (id) DO NOTHING;
