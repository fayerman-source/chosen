// publishOffer: makes an offer live, only if Counsel's latest ComplianceCheck says "approve"
// and Ledger's cost check did not fail. Writes ChangeLog. getOffers then serves the new offer.
// Called from the app: base44.functions.invoke("publishOffer", { offer_id })
import { createClientFromRequest } from "npm:@base44/sdk";

const rows = (r: any): any[] => (Array.isArray(r) ? r : r?.items ?? []);

Deno.serve(async (req: Request) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(() => null);
    if (!user) return Response.json({ error: "sign in first" }, { status: 401 });
    const actor = user.email ?? user.full_name ?? "user";

    const { offer_id } = await req.json().catch(() => ({}));
    if (!offer_id) return Response.json({ error: "send offer_id" }, { status: 400 });
    const db = base44.asServiceRole.entities;
    const offer = await db.Offer.get(offer_id).catch(() => null);
    if (!offer) return Response.json({ error: "offer not found" }, { status: 404 });
    if (offer.status === "live") return Response.json({ ok: true, already_live: true });

    const latest = rows(await db.ComplianceCheck.filter({ offer_id }, "-checked_at", 1))[0];
    if (!latest || latest.verdict !== "approve") {
      const why = latest ? `Counsel verdict is "${latest.verdict}" (${(latest.rule_ids ?? []).join(", ") || "no rule ids"})` : "Counsel has not reviewed this offer yet";
      await db.ChangeLog.create({ offer_id, action: "publish_refused", actor, note: why, timestamp: new Date().toISOString() });
      return Response.json({ ok: false, error: why }, { status: 409 });
    }
    if (offer.ledger_result === "fail") {
      const why = `Ledger blocked it: ${offer.ledger_reason ?? "cost check failed"}`;
      await db.ChangeLog.create({ offer_id, action: "publish_refused", actor, note: why, timestamp: new Date().toISOString() });
      return Response.json({ ok: false, error: why }, { status: 409 });
    }

    // One live offer per store: retire the current one first.
    const now = new Date().toISOString();
    const current = rows(await db.Offer.filter({ store_slug: offer.store_slug, status: "live" }));
    for (const o of current) {
      await db.Offer.update(o.id, { status: "rolled_back" });
      await db.ChangeLog.create({ offer_id: o.id, action: "replaced", actor, note: `Replaced by offer ${offer.id}`, timestamp: now });
    }

    const approvedBy = Array.isArray(offer.approved_by) ? offer.approved_by : [];
    await db.Offer.update(offer.id, { status: "live", published_at: now, approved_by: [...new Set([...approvedBy, actor])] });
    await db.ChangeLog.create({ offer_id, action: "publish", actor, note: `Live: ${offer.copy_text ?? ""}`.slice(0, 300), timestamp: now });

    return Response.json({ ok: true, status: "live", published_at: now });
  } catch (error) {
    return Response.json({ error: (error as Error).message }, { status: 500 });
  }
});
