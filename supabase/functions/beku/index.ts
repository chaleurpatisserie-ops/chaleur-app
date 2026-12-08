// BEKU packing: Supabase Edge Function "beku" (step 2a + 2b reads, 8 Dec 2026).
// fn 'push': the app page forwards the signed change packet that Apps Script puts in each reply.
// The HMAC key lives in table config (k = 'hmac'), written by Apps Script; nobody types it.
// Deployed with "Verify JWT" off: the packet signature (and, for reads later, the app sign-in) is the check.
import postgres from "npm:postgres@3.4.5";

const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false, max: 3 });
const ORIGINS = ["https://chaleurpatisserie-ops.github.io"];
const TABS: Record<string, string> = { batches: "batch", cartons: "carton", deliveries: "id", transfers: "id", checks: "id", prints: "sheet_row", log: "sheet_row", speed: "sheet_row", sessions: "h", config: "k" };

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
    if (t.t === "config" && t.r.some((x: { k?: string }) => x.k !== "orders")) throw new Error("bad table");
    const r = await sql`select sb_push(${t.t}, ${t.k}, ${sql.json(t.r)}::jsonb, ${v}::bigint) as n`;
    out[t.t] = r[0].n;
  }
  return out;
}

/* ---------- step 2b reads (8 Dec 2026): same answers as the Apps Script functions of the same name ---------- */
type Row = Record<string, any>;
const TZ = "Asia/Kuala_Lumpur";
const todayIso = () => new Date().toLocaleDateString("en-CA", { timeZone: TZ });
function addMonths(iso: string, m: number) {
  const [y, mo, d] = iso.split("-").map(Number);
  const t = new Date(Date.UTC(y, mo - 1 + m, 1));
  const last = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate();
  t.setUTCDate(Math.min(d, last));
  return t.toISOString().slice(0, 10);
}
const dmy = (iso: string) => { const [y, m, d] = iso.split("-"); return d + "/" + m + "/" + y; };
function isoOf(v: unknown) {
  const s = String(v ?? "").trim(); let m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(s);
  if (m) return m[3] + "-" + ("0" + m[1]).slice(-2) + "-" + ("0" + m[2]).slice(-2);
  m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s); return m ? m[0] : "";
}
const locName = (l: unknown) => String(l || "") || "HQ Freezer";
const isWh = (l: unknown) => /warehouse/i.test(String(l || ""));
const isMgr = (u: { role?: string }) => /owner|manager|office|admin|director/.test(String(u.role || ""));
function needOf(d: Row) { try { return JSON.parse(d.need || "[]").filter((i: Row) => !i.sample); } catch { return []; } }
const NUMS: Record<string, string[]> = { batches: ["pcs", "cartons"], cartons: ["n", "of"], deliveries: ["cartons"], prints: ["count"] };
const tabs: Record<string, string> = { Batches: "batches", Cartons: "cartons", Deliveries: "deliveries", Prints: "prints" };
async function rows(tab: string): Promise<Row[]> {
  const t = tabs[tab];
  const r = await sql.unsafe(`select * from ${t} order by sheet_row nulls last`);  // sheet order, as Apps Script reads it
  const num = NUMS[t] || [];   // number columns come back as text from Postgres; the sheet gives numbers (empty cell = '')
  return (r as unknown as Row[]).map((x) => { num.forEach((c) => { x[c] = x[c] === null || x[c] === undefined ? "" : Number(x[c]); }); return x; });
}
async function cfg(k: string) { const r = await sql`select v from config where k = ${k}`; return r.length ? JSON.parse(r[0].v) : null; }
async function sesKey(tok: string) {
  const b = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(tok)));
  return "ses_" + btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
async function user(tok: unknown) {
  const t = String(tok ?? "").trim();
  if (!/^b1\.[a-f0-9]{64}$/.test(t)) throw new Error("Please sign in again.");
  const r = await sql`select name, role, exp from sessions where h = ${await sesKey(t)}`;
  if (!r.length || !r[0].name || !(Date.now() < Number(r[0].exp))) throw new Error("Please sign in again.");
  return { name: r[0].name as string, role: (r[0].role || "") as string };
}
async function stock(tok: unknown) {
  const mgrU = isMgr(await user(tok));
  const [B, C, D, CAT, ORD0] = await Promise.all([rows("Batches"), rows("Cartons"), rows("Deliveries"), cfg("catalog"), cfg("orders")]);
  const CATALOG: Row[] = CAT || [], ORD: Row[] = ORD0 || [];
  const bs: Record<string, Row> = {}; B.forEach((b) => { bs[b.batch] = b; });
  const today = todayIso(), soon = addMonths(today, 2);
  const out: Record<string, Row> = {}, LOC: Record<string, number> = {}, TR: Record<string, number> = {};
  C.forEach((c) => {
    if (c.status !== "packed" && c.status !== "picked" && c.status !== "transit") return;
    const b = bs[c.batch]; if (!b || b.status === "cancelled") return;
    if (c.status === "transit") { TR[b.sku] = (TR[b.sku] || 0) + 1; return; }
    const ln = locName(c.location); LOC[ln] = (LOC[ln] || 0) + 1;
    const p = CATALOG.find((x) => x.sku === b.sku) || { name: b.name, fam: "" };
    const k = b.sku;
    if (!out[k]) out[k] = { sku: b.sku, code: b.code, name: p.name, fam: p.fam, inStock: 0, picked: 0, lots: {} };
    const o = out[k], lk = b.batch + "|" + b.ctype + "|" + ln;
    if (!o.lots[lk]) o.lots[lk] = { loc: ln, batch: b.batch, ctype: b.ctype, bestBefore: String(b.bestBefore), bbDmy: dmy(String(b.bestBefore)), inStock: 0, picked: 0, expired: String(b.bestBefore) < today, soon: String(b.bestBefore) < soon };
    if (c.status === "packed") { o.inStock++; o.lots[lk].inStock++; } else { o.picked++; o.lots[lk].picked++; }
  });
  const PEND: Record<string, number> = {};
  D.filter((d) => d.status === "open" && d.releasedAt && d.need).forEach((d) => needOf(d).forEach((i: Row) => { if (i.sku) PEND[i.sku] = (PEND[i.sku] || 0) + (+i.n || 0); }));
  const list: Row[] = Object.keys(out).map((k) => {
    const o = out[k]; o.transit = TR[k] || 0; o.lots = Object.keys(o.lots).map((x) => o.lots[x]).sort((a: Row, b: Row) => a.bestBefore.localeCompare(b.bestBefore));
    let rem = PEND[k] || 0; o.pending = 0;
    o.lots.forEach((l: Row) => { l.pending = 0; if (rem > 0 && isWh(l.loc)) { l.pending = Math.min(rem, l.inStock); rem -= l.pending; o.pending += l.pending; } l.avail = l.inStock - l.pending; });
    o.avail = o.inStock - o.pending; return o;
  }).sort((a, b) => a.code.localeCompare(b.code));
  const DEM: Record<string, Row[]> = {};
  D.filter((d) => d.status === "open" && d.confirmedAt && d.need && !d.releasedAt && !d.bulk).forEach((d) => {
    const o = ORD.find((x) => x.invoice === String(d.invoice || d.ref)), pay = o ? (/^paid/i.test(String(o.paid || "")) ? "paid" : "unpaid") : "";
    needOf(d).forEach((i: Row) => { if (i.sku) (DEM[i.sku] = DEM[i.sku] || []).push({ inv: String(d.invoice || d.ref || ""), cust: d.customer, date: d.deliveryDate ? dmy(isoOf(d.deliveryDate)) : "", n: +i.n || 0, pay: mgrU ? pay : "" }); });
  });
  const OPEN: Record<string, number> = {}; D.forEach((d) => { if (d.status !== "cancelled") OPEN[String(d.invoice || d.ref || "")] = 1; });
  ORD.filter((o) => o.draft && !OPEN[o.invoice]).forEach((o) => o.items.filter((i: Row) => !i.sample && i.sku).forEach((i: Row) => { (DEM[i.sku] = DEM[i.sku] || []).push({ inv: o.invoice, cust: o.customer, date: o.deliveryDate ? dmy(o.deliveryDate) : "", n: +i.n || 0, pay: "", draft: true }); }));
  Object.keys(DEM).forEach((k) => {
    let o = list.find((x) => x.sku === k);
    if (!o) { const p = CATALOG.find((x) => x.sku === k); if (!p) return; o = { sku: k, code: p.code, name: p.name, fam: p.fam, inStock: 0, picked: 0, transit: 0, lots: [], pending: 0, avail: 0 }; list.push(o); }
    o.orders = DEM[k]; o.onOrder = DEM[k].reduce((a, x) => a + x.n, 0); o.short = Math.max(0, o.onOrder - o.avail); o.resv = DEM[k].filter((x) => !x.draft).reduce((a, x) => a + x.n, 0); o.draftN = DEM[k].filter((x) => x.draft).reduce((a, x) => a + x.n, 0);
  });
  list.forEach((o) => { if (!o.orders) { o.orders = []; o.onOrder = 0; o.short = 0; o.resv = 0; o.draftN = 0; } o.reserved = (o.pending || 0) + o.resv; o.remaining = Math.max(0, o.inStock - o.reserved); });
  list.sort((a, b) => String(a.code).localeCompare(String(b.code)));
  return list;
}

const SITE = "https://chaleurpatisserie-ops.github.io/chaleur-app/";
const cartonUrl = (id: string) => SITE + "b.html?c=" + encodeURIComponent(id);
const clean = (s: unknown, n?: number) => String(s ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n || 200);
const norm = (s: unknown) => String(s || "").toUpperCase().replace(/[–—-]/g, " ").replace(/[^A-Z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
const baseName = (n: unknown) => norm(n).replace(/\s*(INDIVIDUAL|RETAIL)\s*/g, " ").replace(/\s+/g, " ").trim();
function product(CATALOG: Row[], sku: string) { const p = CATALOG.find((x) => x.sku === sku); if (!p) throw new Error("Unknown product."); return p; }
function batchInfo(CATALOG: Row[], b: Row) {
  const p = product(CATALOG, b.sku), ct = p.ct.find((c: Row) => c.t === b.ctype) || p.ct[0];
  return { batch: b.batch, sku: b.sku, code: b.code, name: b.name, fam: p.fam, ctype: b.ctype, pcs: b.pcs, cartons: +b.cartons, made: String(b.made), bestBefore: String(b.bestBefore),
    madeDmy: dmy(String(b.made)), bbDmy: dmy(String(b.bestBefore)), pack: ct.pack, net: ct.net, status: b.status, createdBy: b.createdBy, createdAt: b.createdAt, closedBy: b.closedBy, closedAt: b.closedAt, madeChanged: b.madeChanged === "yes" };
}
async function batches(tok: unknown) {
  await user(tok);
  const [B, cs, CAT] = await Promise.all([rows("Batches"), rows("Cartons"), cfg("catalog")]);
  const cut = addMonths(todayIso(), -1).slice(0, 10);
  return B.filter((b) => b.status === "open" || (b.status === "closed" && String(b.closedAt).slice(0, 10) >= cut))
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).slice(0, 30)
    .map((b) => { const mine = cs.filter((c) => c.batch === b.batch); return Object.assign(batchInfo(CAT, b), { done: mine.filter((c) => ["packed", "picked", "sent", "transit"].indexOf(c.status) >= 0).length, voidN: mine.filter((c) => c.status === "void").length }); });
}
async function batchGet(tok: unknown, id: unknown) {
  await user(tok);
  const [B, C, P, CAT] = await Promise.all([rows("Batches"), rows("Cartons"), rows("Prints"), cfg("catalog")]);
  const b = B.find((x) => x.batch === id); if (!b) throw new Error("Batch not found.");
  const cs = C.filter((c) => c.batch === id).sort((a, c) => a.n - c.n).map((c) => ({ carton: c.carton, n: c.n, of: c.of, status: c.status, p1: !!c.photo1, p2: !!c.photo2, by: c.photoBy, at: c.photoAt, url: cartonUrl(c.carton) }));
  const pr = P.filter((p) => p.batch === id).map((p) => ({ at: p.at, who: p.who, kind: p.kind, count: +p.count, cartons: p.cartons })).reverse();
  return Object.assign(batchInfo(CAT, b), { list: cs, prints: pr });
}
async function carton(idIn: unknown, tok: unknown) {
  const id = clean(idIn, 40).toUpperCase();
  const [B, C, CATALOG] = await Promise.all([rows("Batches"), rows("Cartons"), cfg("catalog")]);
  const c = C.find((x) => x.carton === id); if (!c) throw new Error("Carton not found.");
  const b = B.find((x) => x.batch === c.batch)!, info = batchInfo(CATALOG, b), p = product(CATALOG, b.sku);
  const pub: Row = { carton: c.carton, n: c.n, of: c.of, batch: b.batch, sku: p.sku, name: p.name, fam: p.fam, pack: info.pack, net: info.net, made: info.madeDmy, bestBefore: info.bbDmy,
    ing: p.ing, contains: p.contains, may: p.may, handles: p.handles || "", serve: p.serve, ambient: !!p.ambient, void: c.status === "void" };
  if (tok) {
    try {
      const u = await user(tok);
      pub.staff = { status: c.status, p1: !!c.photo1, p2: !!c.photo2, by: c.photoBy, at: c.photoAt, batchStatus: b.status, location: c.location, delivery: c.delivery || "", user: u.name };
      if (isMgr(u) && c.status === "packed" && !c.delivery) {
        const same = C.filter((x) => x.batch === b.batch && x.status === "packed" && !x.delivery && (x.location || "") === (c.location || ""));
        const opts: Row[] = [];
        CATALOG.forEach((p2: Row) => {
          if (p2.private && p2.sku !== p.sku) return;
          if (baseName(p2.name) !== baseName(p.name)) return;
          p2.ct.forEach((t: Row) => { if (p2.sku === p.sku && t.t === b.ctype) return; opts.push({ sku: p2.sku, ctype: t.t, pcs: t.pcs, name: p2.name, pack: t.pack }); });
        });
        pub.staff.repack = { avail: same.map((x) => x.carton), pcs: +b.pcs || 0, ctype: b.ctype, opts: opts };
      }
      if (isMgr(u) && ((c.status === "packed" && !c.delivery) || c.status === "transit")) pub.staff.unpack = true;
    } catch (e) { pub.staffError = (e as Error).message; }
  }
  return pub;
}
const READS: Record<string, (...a: any[]) => Promise<unknown>> = { stock, batches, batchGet, carton };
/* shadow mode: the page sends whether the Supabase answer matched the Apps Script one */
async function shadow(b: Row) {
  const u = await user(b.tok);
  await sql`insert into shadow_log (fn, who, same, ms_gas, ms_sb, diff) values (${String(b.f).slice(0, 40)}, ${u.name}, ${!!b.same}, ${Math.round(+b.msGas || 0)}, ${Math.round(+b.msSb || 0)}, ${String(b.diff || "").slice(0, 20000)})`;
  return true;
}
Deno.serve(async (req) => {
  const h = cors(req);
  if (req.method === "OPTIONS") return new Response("ok", { headers: h });
  let res;
  try {
    const b = await req.json();
    if (b.fn === "push") res = { ok: true, result: await push(b) };
    else if (b.fn === "ping") res = { ok: true, result: "pong" };
    else if (b.fn === "shadow") res = { ok: true, result: await shadow(b) };
    else if (READS[b.fn]) res = { ok: true, result: await READS[b.fn](...(Array.isArray(b.args) ? b.args : [])) };
    else throw new Error("Unknown action.");
  } catch (e) {
    res = { ok: false, error: String((e as Error)?.message || e) };
  }
  return new Response(JSON.stringify(res), { headers: { ...h, "Content-Type": "application/json" } });
});
