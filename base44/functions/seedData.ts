// seedData: loads seed.json into Store, Product and Offer. Safe to run twice (matches on natural keys).
// POST https://<app-domain>/functions/seedData
// Header: Authorization: Bearer <ARENA_INGEST_TOKEN>
// Body: the contents of research/base44-kit/seed.json  ({"Store":[...], "Product":[...], "Offer":[...]})
import { createClientFromRequest } from "npm:@base44/sdk";

async function secret(name: string): Promise<string | undefined> {
  try {
    const rt: any = await import("base44:runtime");
    const v = rt.secrets?.get(name);
    if (v) return v;
  } catch (_) { /* fall back to env */ }
  return Deno.env.get(name) ?? undefined;
}

const rows = (r: any): any[] => (Array.isArray(r) ? r : r?.items ?? []);

async function upsertBy(entity: any, records: any[], keys: string[]) {
  let created = 0, updated = 0;
  for (const rec of records) {
    const q: Record<string, unknown> = {};
    for (const k of keys) q[k] = rec[k];
    const existing = rows(await entity.filter(q))[0];
    if (existing) { await entity.update(existing.id, rec); updated++; } else { await entity.create(rec); created++; }
  }
  return { created, updated };
}

Deno.serve(async (req: Request) => {
  try {
    if (req.method !== "POST") return Response.json({ error: "POST only" }, { status: 405 });
    const expected = await secret("ARENA_INGEST_TOKEN");
    const auth = req.headers.get("authorization") ?? "";
    if (!expected || auth !== `Bearer ${expected}`) return Response.json({ error: "unauthorized" }, { status: 401 });

    const seed = await req.json().catch(() => null);
    if (!seed?.Store || !seed?.Product) return Response.json({ error: "body must be seed.json" }, { status: 422 });

    const db = createClientFromRequest(req).asServiceRole.entities;
    const out: Record<string, unknown> = {};
    out.Store = await upsertBy(db.Store, seed.Store, ["slug"]);
    out.Product = await upsertBy(db.Product, seed.Product, ["store_slug", "product_id"]);
    if (Array.isArray(seed.Offer)) out.Offer = await upsertBy(db.Offer, seed.Offer, ["store_slug", "copy_text"]);
    return Response.json({ ok: true, ...out });
  } catch (error) {
    return Response.json({ error: (error as Error).message }, { status: 500 });
  }
});
