// deliberate: a live team-chat discussion between the four Oasis teammates, shown as people talking.
//   Maya (Research, Oasis "Scout"), Leo (Growth, "Strategist"), Priya (Finance, "Ledger"), Daniel (Legal, "Counsel").
// Each turn mentions one teammate in the Oasis room with the whole conversation so far, waits for its reply,
// and saves the reply to the AgentMessage entity the moment it arrives, so the UI shows the chat live.
// The conversation has a shape (an idea, a push-back, a pivot, a legal check, agreement) but every line is
// written by the Oasis teammate itself.
// Called from the app (do not await): base44.functions.invoke("deliberate", {})
// Secrets: OASIS_API_KEY, OASIS_ROOM_ID (already set). Teammate ids are looked up by name.
// AgentMessage fields: session_id, seq (integer), agent, role, kind ("reply" | "decision"), content, created_at.
import { createClientFromRequest } from "npm:@base44/sdk";

const OASIS = "https://api.joinoasis.com/api/v1";
const TURN_TIMEOUT_MS = 35_000; // 7 turns must fit in Base44's 5-minute function limit

async function secret(name: string): Promise<string | undefined> {
  try {
    const rt: any = await import("base44:runtime");
    const v = rt.secrets?.get(name);
    if (v) return v;
  } catch (_) { /* fall back to env */ }
  return Deno.env.get(name) ?? undefined;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const rows = (r: any): any[] => (Array.isArray(r) ? r : r?.items ?? r?.messages ?? []);

const PEOPLE: Record<string, { name: string; role: string }> = {
  Scout: { name: "Maya", role: "Research" },
  Strategist: { name: "Leo", role: "Growth" },
  Ledger: { name: "Priya", role: "Finance" },
  Counsel: { name: "Daniel", role: "Legal" },
};

// Real results from the saved Arena runs (arena/results/run2_n30): 10 Gemini shoppers x 3 trips per test.
const FACTS = `Facts (real Arena results). Our test store Stridewell sells a $145 shoe; rival Velora sells a similar one at $130 with free 2-day shipping.
10 AI shoppers x 3 trips = 30 picks per test:
- No change: 0/30 picked Stridewell
- 10% off: 3/30 ($14.50 per extra sale)
- Free 2-day delivery: 3/30 ($12 per extra sale)
- Full product details listed (foam, fit, features): 7/30 ($0 per extra sale)
- 10% off + free 2-day together: 3/30 ($26.50 per extra sale)
Finance limit: $18 per extra sale.`;

// Who speaks, and what the moment in the conversation is. The teammate writes the actual words.
const SCRIPT: { agent: string; cue: string }[] = [
  { agent: "Scout", cue: "Open the discussion: tell the team what the AI shoppers did and what surprised you." },
  { agent: "Strategist", cue: "React to Maya. Make the bold case for going big on the 10% off + free 2-day combo to beat Velora, and ask Priya if finance can live with it." },
  { agent: "Ledger", cue: "Push back on Leo with the numbers: say whether the combo fits the $18 limit and what each option really costs per extra sale." },
  { agent: "Strategist", cue: "Concede to Priya and pivot: argue for the option that wins the most shoppers for the least money, using the numbers." },
  { agent: "Counsel", cue: "Check the wording Leo would publish, 'Full product details: foam, fit and features listed', and warn the team about a line like 'Was $175, now $130. Today only!'. Say what you approve and what you block, and why." },
  { agent: "Ledger", cue: "Confirm the final option from the finance side in one or two sentences." },
  { agent: "Strategist", cue: "Close the discussion: state the decision in one sentence and ask the Growth Lead and Finance Lead to sign off." },
];

// Oasis writes @mentions as "@[Ledger](agent:<uuid>)"; show them as "@Priya".
function cleanMentions(text: string): string {
  return text.replace(/@\[([^\]]+)\]\(agent:[^)]+\)/g, (_, n) => `@${PEOPLE[n]?.name ?? n}`);
}

// Counsel's standing skill replies in JSON; turn that into one readable chat line.
function readable(raw: string): string {
  const text = cleanMentions(raw);
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) return text;
  try {
    const j = JSON.parse(m[0]);
    const verdict = String(j.verdict ?? j.decision ?? "").toUpperCase();
    const rules = Array.isArray(j.rule_ids) ? j.rule_ids.join(", ") : j.rule ?? "";
    const why = j.reason ?? j.explanation ?? j.summary ?? "";
    const fix = j.rewrite ?? j.compliant_rewrite ?? "";
    return [verdict && `${verdict}${rules ? ` (${rules})` : ""}.`, why, fix && `Safer wording: "${fix}"`].filter(Boolean).join(" ") || text;
  } catch (_) {
    return text;
  }
}

Deno.serve(async (req: Request) => {
  try {
    const base44 = createClientFromRequest(req);
    const db = base44.asServiceRole.entities;
    const [key, room] = await Promise.all([secret("OASIS_API_KEY"), secret("OASIS_ROOM_ID")]);
    if (!key || !room) return Response.json({ error: "set OASIS_API_KEY and OASIS_ROOM_ID secrets" }, { status: 500 });

    const call = async (method: string, path: string, body?: unknown) => {
      const res = await fetch(`${OASIS}${path}`, {
        method,
        headers: { "X-API-Key": key, "Content-Type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const text = await res.text();
      if (!res.ok) throw new Error(`Oasis ${method} ${path} ${res.status}: ${text.slice(0, 200)}`);
      return text ? JSON.parse(text) : null;
    };

    const org = await call("GET", "/me/organization");
    const agents = rows(await call("GET", `/organizations/${org.org_id}/agents`));
    const idOf = (name: string) => agents.find((a: any) => (a.name ?? "").toLowerCase() === name.toLowerCase())?.agent_id;

    const session_id = `chat-${Date.now()}`;
    const saved: any[] = [];
    let seq = 0;
    const save = async (agent: string, role: string, kind: string, content: string) => {
      const row = { session_id, seq: seq++, agent, role, kind, content, created_at: new Date().toISOString() };
      saved.push(row);
      try { await db.AgentMessage.create(row); } catch (_) { /* entity missing: still returned in the response */ }
    };

    const transcript: string[] = [];
    for (let i = 0; i < SCRIPT.length; i++) {
      const { agent, cue } = SCRIPT[i];
      const me = PEOPLE[agent];
      const agentId = idOf(agent);
      if (!agentId) continue;

      const content = [
        `You are ${me.name} (${me.role}) in a team chat with Maya (Research), Leo (Growth), Priya (Finance) and Daniel (Legal).`,
        FACTS,
        transcript.length ? `Conversation so far:\n${transcript.join("\n")}` : "The conversation is just starting.",
        `Your turn: ${cue}`,
        `Reply as ${me.name} would type in a team chat: 1 to 3 short sentences, natural and direct, address people by first name. No headings, no bullet lists, no JSON, no sign-off.`,
      ].join("\n\n");

      const before = new Set(rows(await call("GET", `/rooms/${room}/messages?limit=30`)).map((m: any) => m.id));
      const sent = await call("POST", `/rooms/${room}/messages`, { content, mentions: [agentId], idempotency_key: `${session_id}-${i}` });
      before.add(sent?.id);

      let reply = "";
      const started = Date.now();
      while (!reply && Date.now() - started < TURN_TIMEOUT_MS) {
        await sleep(2500);
        // Teammates usually answer in a thread under the message that mentioned them; read the thread and the room.
        const thread = await call("GET", `/rooms/${room}/threads/${sent?.id}`).catch(() => null);
        const candidates = [...rows(thread?.replies), ...rows(await call("GET", `/rooms/${room}/messages?limit=20`))];
        for (const m of candidates) {
          if (before.has(m.id) || ["user", "human"].includes(m.sender_type)) continue;
          before.add(m.id);
          const text = String(m.content ?? "").trim();
          if (text.length > 25) { reply = readable(text); break; } // skip short "On it" acknowledgements
        }
      }
      if (!reply) continue; // a slow teammate is skipped rather than shown as an error

      transcript.push(`${me.name}: ${reply}`);
      await save(me.name, me.role, "reply", reply);
    }

    await save("Decision", "Team", "decision",
      "Agreed: publish Full product details ($0 per extra sale, won 7 of 30 shoppers). Blocked: 10% off + free 2-day ($26.50, over the $18 limit). Waiting for sign-off from the Growth Lead and Finance Lead.");
    return Response.json({ ok: true, session_id, messages: saved });
  } catch (error) {
    return Response.json({ error: (error as Error).message }, { status: 500 });
  }
});
