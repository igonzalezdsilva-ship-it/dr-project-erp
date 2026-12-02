import { NextRequest, NextResponse } from "next/server";
import {
  createSupabaseAdminClient,
  isSupabaseAdminConfigured,
} from "@/lib/supabase/server";

const ALLOWED_KEYS = new Set([
  "tenants",
  "users",
  "work_orders",
  "contractor_invoices",
  "tasks",
  "dispatches",
  "elearning",
]);

/**
 * GET /project/api/store
 * Lee todo el estado persistido en Supabase PostgreSQL (tabla platform_store)
 * usando SUPABASE_SERVICE_ROLE_KEY en servidor (sin errores 401 de RLS en cliente).
 */
export async function GET() {
  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json({
      ok: true,
      mode: "local",
      connected: false,
      data: {},
    });
  }

  try {
    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase
      .from("platform_store")
      .select("store_key, payload, updated_at");

    if (error) {
      return NextResponse.json(
        {
          ok: false,
          mode: "supabase",
          connected: false,
          needsSql:
            error.message.includes("platform_store") ||
            error.code === "42P01" ||
            error.code === "42501" ||
            error.code === "PGRST205",
          error: error.message,
        },
        { status: 200 }
      );
    }

    const map: Record<string, unknown> = {};
    let lastUpdatedAt: string | null = null;
    for (const row of data ?? []) {
      map[String(row.store_key)] = row.payload;
      if (
        row.updated_at &&
        (!lastUpdatedAt || String(row.updated_at) > lastUpdatedAt)
      ) {
        lastUpdatedAt = String(row.updated_at);
      }
    }

    return NextResponse.json({
      ok: true,
      mode: "supabase",
      connected: true,
      lastUpdatedAt,
      data: map,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        mode: "supabase",
        connected: false,
        error: err instanceof Error ? err.message : "Error conectando con Supabase.",
      },
      { status: 500 }
    );
  }
}

/**
 * POST /project/api/store
 * Persiste una o varias colecciones en Supabase PostgreSQL (platform_store)
 * y guarda copia de respaldo en platform_store_backups cuando cambia work_orders o tenants.
 */
export async function POST(request: NextRequest) {
  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json({
      ok: true,
      mode: "local",
      saved: false,
    });
  }

  try {
    const body = (await request.json()) as {
      key?: string;
      payload?: unknown;
    };

    const key = String(body.key ?? "").trim();
    if (!ALLOWED_KEYS.has(key) || body.payload === undefined) {
      return NextResponse.json(
        { ok: false, error: "Clave de almacenamiento inválida." },
        { status: 400 }
      );
    }

    const supabase = createSupabaseAdminClient();
    const now = new Date().toISOString();

    const { error } = await supabase.from("platform_store").upsert(
      {
        store_key: key,
        payload: body.payload,
        updated_at: now,
      },
      { onConflict: "store_key" }
    );

    if (error) {
      return NextResponse.json(
        {
          ok: false,
          needsSql:
            error.message.includes("platform_store") ||
            error.code === "42P01" ||
            error.code === "42501" ||
            error.code === "PGRST205",
          error: error.message,
        },
        { status: 500 }
      );
    }

    // Guardar respaldo automático en historial para entidades críticas
    if (key === "work_orders" || key === "tenants" || key === "contractor_invoices") {
      void supabase.from("platform_store_backups").insert({
        store_key: key,
        payload: body.payload,
        saved_at: now,
      });
    }

    return NextResponse.json({
      ok: true,
      mode: "supabase",
      saved: true,
      updatedAt: now,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "Error guardando en Supabase.",
      },
      { status: 500 }
    );
  }
}
