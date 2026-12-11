// rollbackOffer: one-click undo. Takes a live offer down (status rolled_back) and writes ChangeLog.
// getOffers then serves the store's baseline (no offer). It does not re-activate an older offer.
// Called from the app: base44.functions.invoke("rollbackOffer", { offer_id, note? })
import { createClientFromRequest } from "npm:@base44/sdk";

Deno.serve(async (req: Request) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(() => null);
    if (!user) return Response.json({ error: "sign in first" }, { status: 401 });
    const actor = user.email ?? user.full_name ?? "user";

    const { offer_id, note } = await req.json().catch(() => ({}));
    if (!offer_id) return Response.json({ error: "send offer_id" }, { status: 400 });
    const db = base44.asServiceRole.entities;
    const offer = await db.Offer.get(offer_id).catch(() => null);
    if (!offer) return Response.json({ error: "offer not found" }, { status: 404 });
    if (offer.status !== "live") return Response.json({ ok: false, error: `offer is "${offer.status}", not live` }, { status: 409 });

    const now = new Date().toISOString();
    await db.Offer.update(offer_id, { status: "rolled_back" });
    await db.ChangeLog.create({ offer_id, action: "rollback", actor, note: String(note ?? "Undo: back to baseline").slice(0, 300), timestamp: now });
    return Response.json({ ok: true, status: "rolled_back" });
  } catch (error) {
    return Response.json({ error: (error as Error).message }, { status: 500 });
  }
});
