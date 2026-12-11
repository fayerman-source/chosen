// deliberate: runs a live, visible debate between the four Oasis teammates (Scout -> Strategist -> Ledger -> Counsel).
// Each turn mentions one teammate in the Oasis room, waits for its reply, and passes that reply to the next one.
// Every message (prompt + reply) is saved to the AgentMessage entity as it happens, so the UI can poll and show it live.
// Called from the app (no await needed): base44.functions.invoke("deliberate", {})
// Returns { ok, session_id, messages } when all four turns are done (about 1-3 minutes).
// Secrets: OASIS_API_KEY, OASIS_ROOM_ID (already set for notifyOasis). Teammate ids are looked up by name.
// AgentMessage fields: session_id, seq (integer), agent, role, kind ("prompt" | "reply" | "decision"), content, created_at.
import { createClientFromRequest } from "npm:@base44/sdk";

const OASIS = "https://api.joinoasis.com/api/v1";
const TURN_TIMEOUT_MS = 70_000;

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

// Real results from the saved Arena runs (arena/results/run2_n30): 10 Gemini shoppers x 3 trips per test.
const FACTS = `Arena results for Stridewell (our test store, $145) vs Velora (rival test store, $130, free 2-day shipping).
10 AI shoppers x 3 trips = 30 picks per test.
- No change: 0/30 picked Stridewell
- 10% off: 3/30 (offer cost $14.50 per order)
- Free 2-day delivery: 3/30 ($12 per order)
- Full product details (foam, fit, features listed): 7/30 ($0 per order)
- 10% off + free 2-day: 3/30 ($26.50 per extra sale)
Brand limit: $18 per extra sale. Formula: offer cost per order x wins after / (wins after - wins before).`;

type Turn = { agent: string; role: string; ask: (prev: Record<string, string>) => string };

const TURNS: Turn[] = [
  {
    agent: "Scout",
    role: "Researcher",
    ask: () => `${FACTS}\n\nScout: in 2 short sentences, where is Stridewell losing and what do the shoppers seem to care about? Plain words, no headings.`,
  },
  {
    agent: "Strategist",
    role: "Growth strategist",
    ask: (p) => `${FACTS}\n\nScout said: "${p.Scout}"\n\nStrategist: propose ONE fix to publish. In 3 short sentences: which fix, why it beats the others, and which option you reject. Plain words.`,
  },
  {
    agent: "Ledger",
    role: "Finance analyst",
    ask: (p) => `${FACTS}\n\nStrategist proposes: "${p.Strategist}"\n\nLedger: give PASS or BLOCK for each of the 4 fixes against the $18 limit (one short line each, with the cost per extra sale), then one line: your verdict on the Strategist's proposal.`,
  },
  {
    agent: "Counsel",
    role: "Legal reviewer",
    ask: (p) => `Strategist proposes: "${p.Strategist}"\nLedger says: "${p.Ledger}"\n\nCounsel: check two offer texts against the advertising rules.\n1) "Full product details: foam, fit and features listed"\n2) "Was $175, now $130. Today only!"\nFor each: APPROVE or BLOCK, the rule, and a one-line reason. Keep it short.`,
  },
];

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

    // Look up teammate ids by name (no extra secrets needed).
    const org = await call("GET", "/me/organization");
    const agents = rows(await call("GET", `/organizations/${org.org_id}/agents`));
    const idOf = (name: string) => agents.find((a: any) => (a.name ?? "").toLowerCase() === name.toLowerCase())?.agent_id;

    const session_id = `delib-${Date.now()}`;
    const saved: any[] = [];
    let seq = 0;
    const save = async (agent: string, role: string, kind: string, content: string) => {
      const row = { session_id, seq: seq++, agent, role, kind, content, created_at: new Date().toISOString() };
      saved.push(row);
      try { await db.AgentMessage.create(row); } catch (_) { /* entity missing: still returned in the response */ }
    };

    const prev: Record<string, string> = {};
    for (const turn of TURNS) {
      const agentId = idOf(turn.agent);
      const content = turn.ask(prev);
      await save("You", "Chosen", "prompt", `@${turn.agent} ${content.split("\n\n").slice(-1)[0]}`);
      if (!agentId) {
        prev[turn.agent] = "(teammate not found in this Oasis workspace)";
        await save(turn.agent, turn.role, "reply", prev[turn.agent]);
        continue;
      }
      const before = new Set(rows(await call("GET", `/rooms/${room}/messages?limit=30`)).map((m: any) => m.id));
      const sent = await call("POST", `/rooms/${room}/messages`, { content, mentions: [agentId], idempotency_key: `${session_id}-${turn.agent}` });
      before.add(sent?.id);

      let reply = "";
      const started = Date.now();
      while (!reply && Date.now() - started < TURN_TIMEOUT_MS) {
        await sleep(3000);
        // Teammates usually answer in a thread under the message that mentioned them; read the thread and the room.
        const thread = await call("GET", `/rooms/${room}/threads/${sent?.id}`).catch(() => null);
        const candidates = [...rows(thread?.replies), ...rows(await call("GET", `/rooms/${room}/messages?limit=20`))];
        for (const m of candidates) {
          if (before.has(m.id) || ["user", "human"].includes(m.sender_type)) continue;
          const text = String(m.content ?? "").trim();
          before.add(m.id);
          if (text.length > 40) { reply = text; break; } // skip short "On it" acknowledgements
        }
      }
      prev[turn.agent] = reply || "(no reply within 70 seconds)";
      await save(turn.agent, turn.role, "reply", prev[turn.agent]);
    }

    await save("Decision", "Team", "decision",
      "Publish: Full product details ($0 per extra sale, 7/30 in the Arena). Blocked: 10% off + free 2-day ($26.50 > $18). Next: Growth Lead and Finance Lead approve, then Push update.");
    return Response.json({ ok: true, session_id, messages: saved });
  } catch (error) {
    return Response.json({ error: (error as Error).message }, { status: 500 });
  }
});
