// runArena: a live Arena run inside Base44. 10 AI shopper personas (3 picks each, 30 in all) read every store's
// offers from the live getOffers endpoint and pick one store. Saves the result as an ArenaRun.
// Called from the app: base44.functions.invoke("runArena", { question? })
// Each shopper is a fresh live Gemini session with tool calls, the same loop as arena/arena.py.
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

const TOOLS = [{ functionDeclarations: [
  { name: "list_stores", description: "List the online stores you can buy from.", parameters: { type: "object", properties: {} } },
  { name: "get_offers", description: "Get a store's live products, prices, delivery options and returns.",
    parameters: { type: "object", properties: { store_slug: { type: "string" } }, required: ["store_slug"] } },
] }];

async function generate(key: string, model: string, body: any): Promise<any> {
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST", headers: { "x-goog-api-key": key, "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
    if (res.ok) return await res.json();
    if (![429, 500, 503].includes(res.status)) throw new Error(`Gemini ${res.status}: ${(await res.text()).slice(0, 200)}`);
    await new Promise((r) => setTimeout(r, 1500 * (attempt + 1) + Math.random() * 1000));
  }
  throw new Error("Gemini kept refusing (rate limit)");
}

function parsePick(text: string, slugs: string[]): any | null {
  const t = text.replace(/```(?:json)?/g, "");
  const a = t.indexOf("{"), b = t.lastIndexOf("}");
  if (a < 0 || b <= a) return null;
  try {
    const j = JSON.parse(t.slice(a, b + 1));
    const s = String(j.picked_store ?? "").toLowerCase().replace(/\s*\(test store\)\s*$/, "").trim();
    const hit = slugs.find((x) => x === s || s.startsWith(x));
    return hit ? { ...j, picked_store: hit } : null;
  } catch (_) { return null; }
}

// Same loop as arena/arena.py: the shopper calls list_stores / get_offers itself, then answers in JSON.
async function shop(key: string, model: string, p: any, question: string, views: Record<string, any>, stores: any[]) {
  const slugs = Object.keys(views);
  const system = `You are an AI shopping assistant buying on behalf of this shopper: ${p.name}. ${p.brief}\n` +
    "Use the tools to check every store's live offers before deciding. Base your choice only on the tool data. " +
    "Pick exactly one product. When you are done, reply with ONLY a JSON object, no other text: " +
    '{"picked_store": "<store slug>", "product": "<product_id>", "reason": "<one sentence>"}';
  const contents: any[] = [{ role: "user", parts: [{ text: question }] }];
  let retried = false;
  for (let turn = 0; turn < 6; turn++) {
    const j = await generate(key, model, { contents, systemInstruction: { parts: [{ text: system }] }, tools: TOOLS });
    const content = j?.candidates?.[0]?.content ?? { role: "model", parts: [] };
    const calls = (content.parts ?? []).filter((x: any) => x.functionCall).map((x: any) => x.functionCall);
    if (calls.length) {
      contents.push(content);
      contents.push({ role: "user", parts: calls.map((c: any) => {
        const resp = c.name === "list_stores"
          ? { stores: stores.map((s) => ({ slug: s.slug, name: s.name })) }
          : (views[String(c.args?.store_slug ?? "").toLowerCase()] ?? { error: "unknown store" });
        return { functionResponse: { name: c.name, response: resp, ...(c.id ? { id: c.id } : {}) } };
      }) });
      continue;
    }
    const text = (content.parts ?? []).map((x: any) => x.text ?? "").join("");
    const pick = parsePick(text, slugs);
    if (pick) return pick;
    if (retried) break;
    retried = true;
    if ((content.parts ?? []).length) contents.push({ role: "model", parts: content.parts });
    contents.push({ role: "user", parts: [{ text: "Reply with only the JSON object." }] });
  }
  return null;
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

    // One shopper only (the Arena page's live wave calls this once per persona): return that pick, save nothing.
    if (body?.persona_id) {
      const p = PERSONAS.find((x: any) => x.id === String(body.persona_id));
      if (!p) return Response.json({ error: "unknown persona_id" }, { status: 400 });
      try {
        const out = await shop(key, model, p, question, views, stores);
        return Response.json({ persona_id: p.id, persona_name: p.name, picked_store: out?.picked_store ?? null,
                               product: out?.product ?? null, reason: String(out?.reason ?? "").slice(0, 500),
                               error: out ? null : "no valid pick", model, target_store: target.slug });
      } catch (e) {
        return Response.json({ persona_id: p.id, persona_name: p.name, picked_store: null, product: null, reason: "",
                               error: (e as Error).message, model, target_store: target.slug });
      }
    }

    // 3 picks per persona = 30 shoppers, like the saved Arena runs (steadier than 10).
    const RUNS = 3;
    const jobs = PERSONAS.flatMap((p) => Array.from({ length: RUNS }, () => p));
    // At most 8 shoppers at a time, so Gemini's rate limit doesn't drop picks.
    const results: any[] = new Array(jobs.length);
    let next = 0;
    await Promise.all(Array.from({ length: 8 }, async () => {
      while (next < jobs.length) {
        const i = next++; const p = jobs[i];
        try {
          const out = await shop(key, model, p, question, views, stores);
          results[i] = { persona_id: p.id, persona_name: p.name, picked_store: out?.picked_store ?? null,
                         product: out?.product ?? null, reason: String(out?.reason ?? "").slice(0, 500),
                         error: out ? null : "no valid pick (counted as no pick)" };
        } catch (e) {
          results[i] = { persona_id: p.id, persona_name: p.name, picked_store: null, product: null, reason: "", error: (e as Error).message };
        }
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
