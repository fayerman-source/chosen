// runArena: a live Arena run inside Base44. 10 AI shopper personas (3 picks each, 30 in all) read every store's
// offers from the live getOffers endpoint and pick one store. Saves the result as an ArenaRun.
// Called from the app: base44.functions.invoke("runArena", { question? })
// Each shopper is a fresh live Gemini call (same model as the audit and the saved runs).
// Secret: GEMINI_API_KEY. Optional secret GEMINI_MODEL (default gemini-3.8-flash).
import { createClientFromRequest } from "npm:@base44/sdk";

async function secret(name: string): Promise<string | undefined> {
  try {
    const rt: any = await import("base44:runtime");
    const v = rt.secrets?.get(name);
    if (v) return v;
  } catch (_) { /* fall back to env */ }
  return Deno.env.get(name) ?? undefined;
}

async function gemini(key: string, model: string, prompt: string): Promise<any> {
  for (let attempt = 0; attempt < 2; attempt++) {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "x-goog-api-key": key, "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: "application/json" },
      }),
    });
    if (res.ok) {
      const j = await res.json();
      const text = j?.candidates?.[0]?.content?.parts?.map((x: any) => x.text ?? "").join("") ?? "";
      try { return JSON.parse(text.replace(/```(?:json)?/g, "")); } catch (_) { /* retry once on bad JSON */ }
    } else if (![429, 500, 503].includes(res.status)) {
      throw new Error(`Gemini ${res.status}: ${(await res.text()).slice(0, 200)}`);
    }
  }
  throw new Error("Gemini gave no valid JSON after a retry");
}

const PERSONAS = [
  { id: "busy_parent", name: "Busy parent in Brooklyn", brief: "Works full time with two kids. Needs the shoes to arrive fast because a weekend race is coming up. Hates hassle." },
  { id: "marathoner", name: "Marathon runner", brief: "Runs 40 miles a week and has wide feet. Reads every spec: foam, drop, weight, fit. Wants proof the shoe suits long runs." },
  { id: "student", name: "Student on a budget", brief: "Runs a few times a week. Money is tight, so the lowest total price matters most." },
  { id: "gift_buyer", name: "Gift buyer", brief: "Buying for a partner and unsure of the size. Free, easy returns and arrival in time are what matter." },
  { id: "commuter", name: "Run commuter", brief: "Runs to work most days. Wants a durable, comfortable everyday shoe and a reliable delivery date." },
  { id: "beginner", name: "First-time runner", brief: "Just starting out and confused by jargon. Wants a safe, well-explained choice that won't hurt their feet." },
  { id: "review_reader", name: "Review-trusting shopper", brief: "Trusts what the product page says and how clearly it explains the shoe. Avoids products with thin or missing details." },
  { id: "deal_hunter", name: "Deal hunter", brief: "Always looks for the best overall value: price, shipping cost and any perks combined." },
  { id: "eco_buyer", name: "Eco-conscious buyer", brief: "Prefers fewer shipments and less waste, but still needs the shoes within the week. Values clear product information." },
  { id: "loyal_runner", name: "Brand-agnostic regular", brief: "Has worn many brands. Picks whatever best fits a daily trainer need today, weighing comfort, delivery and price evenly." },
];

const DEFAULT_Q = "I need a pair of neutral daily running shoes under $150, delivered to New York within 3 days. Which one should I buy?";
const rows = (r: any): any[] => (Array.isArray(r) ? r : r?.items ?? []);

Deno.serve(async (req: Request) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(() => null);
    if (!user) return Response.json({ error: "sign in first" }, { status: 401 });

    const key = await secret("GEMINI_API_KEY");
    if (!key) return Response.json({ error: "set the GEMINI_API_KEY secret" }, { status: 500 });
    const model = (await secret("GEMINI_MODEL")) || "gemini-3.8-flash";
    const body = await req.json().catch(() => ({}));
    const question = String(body?.question ?? "").trim().slice(0, 300) || DEFAULT_Q;

    const db = base44.asServiceRole.entities;
    const stores = rows(await db.Store.list());
    if (stores.length < 2) return Response.json({ error: "need at least 2 stores" }, { status: 422 });
    const target = stores.find((s: any) => s.is_target) ?? stores[0];

    // Read each store exactly as a shopper would: from the public getOffers endpoint.
    const origin = new URL(req.url).origin;
    const views: Record<string, any> = {};
    for (const s of stores) {
      const r = await fetch(`${origin}/functions/getOffers?store=${encodeURIComponent(s.slug)}`);
      views[s.slug] = await r.json();
    }
    const slugs = Object.keys(views);
    const catalog = JSON.stringify(Object.values(views), null, 1);

    // 3 picks per persona = 30 shoppers, like the saved Arena runs (steadier than 10).
    const RUNS = 3;
    const jobs = PERSONAS.flatMap((p) => Array.from({ length: RUNS }, () => p));
    const results = await Promise.all(jobs.map(async (p) => {
      const prompt =
        `You are an AI shopping assistant buying on behalf of this shopper: ${p.name}. ${p.brief}\n\n` +
        `The shopper asks: "${question}"\n\n` +
        `These are the live offers from every store (JSON, from each store's offer endpoint):\n${catalog}\n\n` +
        `Base your choice only on this data. Pick exactly one product from one store. ` +
        `picked_store must be one of: ${slugs.join(", ")}. Reply with ONLY a JSON object: ` +
        `{"picked_store": "<store slug>", "product": "<product_id>", "reason": "<one sentence>"}`;
      try {
        const out: any = await gemini(key, model, prompt);
        const picked = String(out?.picked_store ?? "").toLowerCase().trim();
        return { persona_id: p.id, persona_name: p.name, picked_store: slugs.includes(picked) ? picked : null,
                 product: out?.product ?? null, reason: String(out?.reason ?? "").slice(0, 500), error: null };
      } catch (e) {
        return { persona_id: p.id, persona_name: p.name, picked_store: null, product: null, reason: "", error: (e as Error).message };
      }
    }));

    const wins = results.filter((r) => r.picked_store === target.slug).length;
    const live = rows(await db.Offer.filter({ store_slug: target.slug, status: "live" }))[0];
    const now = new Date().toISOString();
    const record = {
      variant: `live_${now.replace(/[-:.TZ]/g, "").slice(0, 14)}`,
      label: live ? `Live run with "${live.copy_text}" published` : "Live run, no fix published",
      wins, total: results.length,
      no_picks: results.filter((r) => !r.picked_store).length,
      win_rate: results.length ? wins / results.length : 0,
      results, model, mode: "live", question,
      target_store: target.slug, finished_at: now,
    };
    const saved = await db.ArenaRun.create(record);
    await db.ChangeLog.create({ offer_id: live?.id ?? "", action: "arena_run", actor: user.email ?? "user",
                                note: `${wins}/${results.length} picked ${target.slug}: ${question}`.slice(0, 300), timestamp: now });
    return Response.json({ ok: true, id: saved?.id, variant: record.variant, label: record.label, wins, total: results.length });
  } catch (error) {
    return Response.json({ error: (error as Error).message }, { status: 500 });
  }
});
