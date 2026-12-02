import { NextRequest, NextResponse } from "next/server";
import {
  createSupabaseAdminClient,
  isSupabaseAdminConfigured,
} from "@/lib/supabase/server";

const BUCKET = "project-assets";

export async function POST(request: NextRequest) {
  try {
    if (!isSupabaseAdminConfigured()) {
      return NextResponse.json({ ok: true, storage: "local" });
    }

    const body = (await request.json()) as { paths?: string[]; path?: string };
    const paths = Array.isArray(body.paths)
      ? body.paths.filter((p) => typeof p === "string" && p.trim().length > 0)
      : body.path && body.path.trim()
        ? [body.path.trim()]
        : [];

    if (paths.length === 0) {
      return NextResponse.json({ ok: true });
    }

    const supabase = createSupabaseAdminClient();
    const { error } = await supabase.storage.from(BUCKET).remove(paths);
    if (error) {
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, deleted: paths.length });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : "Error eliminando archivo en Storage.",
      },
      { status: 500 }
    );
  }
}
