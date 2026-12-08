// BEKU packing: Supabase Edge Function "beku" (step 2a, 8 Dec 2026).
// fn 'push': the app page forwards the signed change packet that Apps Script puts in each reply.
// The HMAC key lives in table config (k = 'hmac'), written by Apps Script; nobody types it.
// Deployed with "Verify JWT" off: the packet signature (and, for reads later, the app sign-in) is the check.
import postgres from "npm:postgres@3.4.5";

const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false, max: 3 });
const ORIGINS = ["https://chaleurpatisserie-ops.github.io"];
const TABS: Record<string, string> = { batches: "batch", cartons: "carton", deliveries: "id", transfers: "id", checks: "id", prints: "sheet_row", log: "sheet_row", speed: "sheet_row", sessions: "h" };

function cors(req: Request) {
  const o = req.headers.get("origin") || "";
  return { "Access-Control-Allow-Origin": ORIGINS.includes(o) ? o : ORIGINS[0], "Access-Control-Allow-Headers": "content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", "Vary": "Origin" };
}
let KEY: CryptoKey | null = null, KEYAT = 0;
async function hkey(fresh = false) {
  if (KEY && !fresh && Date.now() - KEYAT < 600000) return KEY;
  const r = await sql`select v from config where k = 'hmac'`;
  if (!r.length) throw new Error("no key");
  KEY = await crypto.subtle.importKey("raw", new TextEncoder().encode(r[0].v), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  KEYAT = Date.now();
  return KEY;
}
async function hmacHex(s: string, fresh = false) {
  const b = new Uint8Array(await crypto.subtle.sign("HMAC", await hkey(fresh), new TextEncoder().encode(s)));
  return [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
}
async function push(b: { p?: unknown; s?: unknown }) {
  if (typeof b.p !== "string" || typeof b.s !== "string" || b.p.length > 2e6) throw new Error("bad packet");
  if ((await hmacHex(b.p)) !== b.s && (await hmacHex(b.p, true)) !== b.s) throw new Error("bad signature");
  const p = JSON.parse(b.p), v = +p.v;
  if (!(v > 0) || Math.abs(Date.now() - v) > 15 * 60e3) throw new Error("old packet");
  const out: Record<string, number> = {};
  for (const t of p.t || []) {
    if (TABS[t.t] !== t.k || !Array.isArray(t.r)) throw new Error("bad table");
    const r = await sql`select sb_push(${t.t}, ${t.k}, ${sql.json(t.r)}::jsonb, ${v}::bigint) as n`;
    out[t.t] = r[0].n;
  }
  return out;
}
Deno.serve(async (req) => {
  const h = cors(req);
  if (req.method === "OPTIONS") return new Response("ok", { headers: h });
  let res;
  try {
    const b = await req.json();
    if (b.fn === "push") res = { ok: true, result: await push(b) };
    else if (b.fn === "ping") res = { ok: true, result: "pong" };
    else throw new Error("Unknown action.");
  } catch (e) {
    res = { ok: false, error: String((e as Error)?.message || e) };
  }
  return new Response(JSON.stringify(res), { headers: { ...h, "Content-Type": "application/json" } });
});
