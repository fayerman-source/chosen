// notifyOasis: posts a message into the Oasis room and @mentions Counsel (wakes it).
// Called from the app: base44.functions.invoke("notifyOasis", { offer_id })   -> sends the offer to Counsel
//                  or: base44.functions.invoke("notifyOasis", { content })    -> posts free text (still mentions Counsel)
// Secrets: OASIS_API_KEY, OASIS_ROOM_ID, COUNSEL_AGENT_ID.
// Oasis API (docs.joinoasis.com/api.md): POST https://api.joinoasis.com/api/v1/rooms/{room_id}/messages
//   header X-API-Key, body {content, mentions:[uuid], idempotency_key}
import { createClientFromRequest } from "npm:@base44/sdk";

const OASIS = "https://api.joinoasis.com/api/v1";

async function secret(name: string): Promise<string | undefined> {
  try {
    const rt: any = await import("base44:runtime");
    const v = rt.secrets?.get(name);
    if (v) return v;
  } catch (_) { /* fall back to env */ }
  return Deno.env.get(name) ?? undefined;
}

const rows = (r: any): any[] => (Array.isArray(r) ? r : r?.items ?? []);

Deno.serve(async (req: Request) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(() => null);
    if (!user) return Response.json({ error: "sign in first" }, { status: 401 });

    const [key, room, counsel] = await Promise.all([secret("OASIS_API_KEY"), secret("OASIS_ROOM_ID"), secret("COUNSEL_AGENT_ID")]);
    if (!key || !room || !counsel) return Response.json({ error: "set OASIS_API_KEY, OASIS_ROOM_ID, COUNSEL_AGENT_ID secrets" }, { status: 500 });

    const body = await req.json().catch(() => ({}));
    const db = base44.asServiceRole.entities;
    let content = String(body?.content ?? "").trim();
    let idem = `note-${crypto.randomUUID()}`;
    let offer: any = null;

    if (body?.offer_id) {
      offer = await db.Offer.get(body.offer_id).catch(() => null);
      if (!offer) return Response.json({ error: "offer not found" }, { status: 404 });
      const product = rows(await db.Product.filter({ store_slug: offer.store_slug, product_id: offer.product_id }))[0];
      const store = rows(await db.Store.filter({ slug: offer.store_slug }))[0];
      const input = {
        offer_id: offer.id,
        fix_text: offer.copy_text ?? "",
        store_facts: [
          offer.store_facts ?? "",
          store ? `Shipping: standard ${store.standard_days} business days $${store.standard_cost}; express ${store.express_days} business days $${store.express_cost}; free shipping minimum $${store.free_shipping_min}. Returns: ${store.returns}.` : "",
          product ? `Product: ${product.name}, list price $${product.price}, MAP $${product.map_price}, in stock: ${product.in_stock !== false}.` : "",
          `Proposed change: discount ${offer.discount_pct ?? 0}%, free express ${!!offer.free_express}, full details ${!!offer.full_details}.`,
        ].filter(Boolean).join(" "),
        category: product?.category ?? "running shoes",
      };
      content = `Counsel, please review this proposed fix. Reply with JSON only, in your usual output shape, and add the field "offer_id": "${offer.id}".\n\n\`\`\`json\n${JSON.stringify(input, null, 2)}\n\`\`\``;
      idem = `counsel-${offer.id}-${offer.updated_date ?? Date.now()}`;
    }
    if (!content) return Response.json({ error: "send offer_id or content" }, { status: 400 });

    const res = await fetch(`${OASIS}/rooms/${encodeURIComponent(room)}/messages`, {
      method: "POST",
      headers: { "X-API-Key": key, "Content-Type": "application/json" },
      body: JSON.stringify({ content, mentions: [counsel], idempotency_key: idem }),
    });
    const text = await res.text();
    if (!res.ok) return Response.json({ error: `Oasis ${res.status}`, detail: text.slice(0, 500) }, { status: 502 });
    const msg = JSON.parse(text);

    if (offer) {
      await db.Offer.update(offer.id, { status: "checking", oasis_message_id: msg.id, oasis_sent_at: msg.sent_at ?? new Date().toISOString() });
      await db.ChangeLog.create({ offer_id: offer.id, action: "sent_to_counsel", actor: user.email ?? user.full_name ?? "user", note: "Posted to Oasis room", timestamp: new Date().toISOString() });
    }
    return Response.json({ ok: true, message_id: msg.id, sent_at: msg.sent_at });
  } catch (error) {
    return Response.json({ error: (error as Error).message }, { status: 500 });
  }
});
