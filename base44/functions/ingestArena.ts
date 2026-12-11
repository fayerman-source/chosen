// ingestArena: receives one Arena result (out/arena_<variant>.json) and upserts one ArenaRun row per variant.
// POST https://<app-domain>/functions/ingestArena
// Header: Authorization: Bearer <ARENA_INGEST_TOKEN>   (Secret ARENA_INGEST_TOKEN)
// Body: the Arena result JSON from arena-README.md.
import { createClientFromRequest } from "npm:@base44/sdk";

async function secret(name: string): Promise<string | undefined> {
  try {
    const rt: any = await import("base44:runtime");
    const v = rt.secrets?.get(name);
    if (v) return v;
  } catch (_) { /* runtime module not available: fall back to env */ }
  return Deno.env.get(name) ?? undefined;
}

function sameToken(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

const rows = (r: any): any[] => (Array.isArray(r) ? r : r?.items ?? []);

Deno.serve(async (req: Request) => {
  try {
    if (req.method !== "POST") return Response.json({ error: "POST only" }, { status: 405 });

    const expected = await secret("ARENA_INGEST_TOKEN");
    if (!expected) return Response.json({ error: "ARENA_INGEST_TOKEN secret not set" }, { status: 500 });
    const auth = req.headers.get("authorization") ?? "";
    const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
    if (!token || !sameToken(token, expected)) return Response.json({ error: "unauthorized" }, { status: 401 });

    const r = await req.json().catch(() => null);
    if (!r || typeof r !== "object") return Response.json({ error: "body must be JSON" }, { status: 400 });
    if (!r.variant || typeof r.wins !== "number" || typeof r.total !== "number" || !Array.isArray(r.results)) {
      return Response.json({ error: "need variant, wins, total, results[]" }, { status: 422 });
    }
    if (r.mode === "fake") return Response.json({ error: "fake runs are not stored (plumbing test only)" }, { status: 422 });

    const results = r.results.slice(0, 50).map((x: any) => ({
      persona_id: String(x.persona_id ?? ""),
      persona_name: String(x.persona_name ?? ""),
      picked_store: x.picked_store ?? null,
      product: x.product ?? null,
      reason: String(x.reason ?? "").slice(0, 500),
      error: x.error ?? null,
    }));

    const record = {
      variant: String(r.variant),
      label: String(r.variant_label ?? r.variant),
      wins: r.wins,
      total: r.total,
      no_picks: Number(r.no_picks ?? 0),
      win_rate: typeof r.win_rate === "number" ? r.win_rate : (r.total ? r.wins / r.total : 0),
      results,
      model: String(r.model ?? ""),
      mode: String(r.mode ?? "live"),
      question: String(r.question ?? ""),
      target_store: String(r.target_store ?? ""),
      finished_at: r.finished_at ?? new Date().toISOString(),
    };

    const ArenaRun = createClientFromRequest(req).asServiceRole.entities.ArenaRun;
    let saved: any;
    if (typeof ArenaRun.upsert === "function") {
      const res = await ArenaRun.upsert([record], { key: "variant" });
      saved = res?.records?.[0];
    } else {
      const existing = rows(await ArenaRun.filter({ variant: record.variant }))[0];
      saved = existing ? await ArenaRun.update(existing.id, record) : await ArenaRun.create(record);
    }
    return Response.json({ ok: true, id: saved?.id, variant: record.variant, wins: record.wins, total: record.total });
  } catch (error) {
    return Response.json({ error: (error as Error).message }, { status: 500 });
  }
});
