// syncOasis: reads the last 20 room messages, finds Counsel's JSON reply for an offer, stores a ComplianceCheck.
// Called from the app: base44.functions.invoke("syncOasis", { offer_id })
// Secrets: OASIS_API_KEY, OASIS_ROOM_ID, COUNSEL_AGENT_ID.
// Oasis API: GET https://api.joinoasis.com/api/v1/rooms/{room_id}/messages?limit=20 -> {messages:[...], has_more, ...}
// The docs list only some message fields (id, content, sender_type, sent_at, ...); the sender-id field name is
// not documented, so we accept any non-human message whose content parses to Counsel's JSON shape.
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

// Pull the first {...} JSON object out of a message (handles ```json fences and text around it).
function parseCounsel(content: unknown): any | null {
  if (typeof content !== "string") return null;
  const s = content.replace(/```(?:json)?/gi, "");
  const start = s.indexOf("{");
  const end = s.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    const j = JSON.parse(s.slice(start, end + 1));
    return j && typeof j.verdict === "string" && ["approve", "block", "needs_info"].includes(j.verdict) ? j : null;
  } catch (_) {
    return null;
  }
}

const senderIdOf = (m: any) => m.sender_id ?? m.agent_id ?? m.sender?.id ?? m.author_id ?? null;

Deno.serve(async (req: Request) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(() => null);
    if (!user) return Response.json({ error: "sign in first" }, { status: 401 });

    const [key, room, counsel] = await Promise.all([secret("OASIS_API_KEY"), secret("OASIS_ROOM_ID"), secret("COUNSEL_AGENT_ID")]);
    if (!key || !room) return Response.json({ error: "set OASIS_API_KEY and OASIS_ROOM_ID secrets" }, { status: 500 });

    const { offer_id } = await req.json().catch(() => ({}));
    if (!offer_id) return Response.json({ error: "send offer_id" }, { status: 400 });
    const db = base44.asServiceRole.entities;
    const offer = await db.Offer.get(offer_id).catch(() => null);
    if (!offer) return Response.json({ error: "offer not found" }, { status: 404 });

    const res = await fetch(`${OASIS}/rooms/${encodeURIComponent(room)}/messages?limit=20`, { headers: { "X-API-Key": key } });
    const text = await res.text();
    if (!res.ok) return Response.json({ error: `Oasis ${res.status}`, detail: text.slice(0, 500) }, { status: 502 });
    const messages: any[] = JSON.parse(text)?.messages ?? [];
    // Teammates answer in a thread under the message that mentioned them, and the room
    // listing leaves thread replies out. Read that thread too.
    if (offer.oasis_message_id) {
      const tr = await fetch(`${OASIS}/rooms/${encodeURIComponent(room)}/threads/${encodeURIComponent(offer.oasis_message_id)}`, { headers: { "X-API-Key": key } });
      if (tr.ok) {
        const t = await tr.json().catch(() => null);
        messages.push(...(t?.replies?.messages ?? []));
      }
    }

    const sentAt = offer.oasis_sent_at ? Date.parse(offer.oasis_sent_at) : 0;
    const candidates = messages
      .filter((m) => m.id !== offer.oasis_message_id)
      .filter((m) => !/^(human|user|member)$/i.test(String(m.sender_type ?? "")))
      .filter((m) => { const sid = senderIdOf(m); return !counsel || !sid || sid === counsel; })
      .map((m) => ({ m, j: parseCounsel(m.content) }))
      .filter((x) => x.j)
      .sort((a, b) => Date.parse(b.m.sent_at ?? 0) - Date.parse(a.m.sent_at ?? 0));

    // Prefer a reply that names this offer; otherwise the newest Counsel JSON posted after we asked.
    const hit = candidates.find((x) => x.j.ref === offer.id || x.j.offer_id === offer.id)
      ?? candidates.find((x) => !x.j.offer_id && Date.parse(x.m.sent_at ?? 0) >= sentAt);
    if (!hit) return Response.json({ ok: true, found: false, note: "No Counsel reply yet. Try again in a few seconds." });

    const already = await db.ComplianceCheck.filter({ offer_id: offer.id, oasis_message_id: hit.m.id });
    if ((Array.isArray(already) ? already : already?.items ?? []).length) {
      return Response.json({ ok: true, found: true, duplicate: true, verdict: hit.j.verdict });
    }

    const flags: any[] = Array.isArray(hit.j.flags) ? hit.j.flags : [];
    const check = await db.ComplianceCheck.create({
      offer_id: offer.id,
      verdict: hit.j.verdict,
      rule_ids: flags.map((f) => String(f.rule_id ?? "")).filter(Boolean),
      reasons: flags.map((f) => `${f.rule_id ?? ""}: ${f.why ?? ""}${f.quote ? ` ("${f.quote}")` : ""}`),
      missing_facts: Array.isArray(hit.j.missing_facts) ? hit.j.missing_facts.map(String) : [],
      compliant_rewrite: hit.j.compliant_rewrite ?? "",
      oasis_message_id: hit.m.id,
      checked_at: hit.m.sent_at ?? new Date().toISOString(),
    });
    await db.Offer.update(offer.id, { status: hit.j.verdict === "approve" ? "cleared" : "blocked" });
    await db.ChangeLog.create({ offer_id: offer.id, action: `counsel_${hit.j.verdict}`, actor: "Counsel (Oasis)", note: check.rule_ids?.join(", ") || "no flags", timestamp: new Date().toISOString() });

    return Response.json({ ok: true, found: true, verdict: hit.j.verdict, check_id: check.id });
  } catch (error) {
    return Response.json({ error: (error as Error).message }, { status: 500 });
  }
});
