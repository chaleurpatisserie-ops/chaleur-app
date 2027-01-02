// BEKU packing: Supabase Edge Function "beku" (step 2a + 2b reads, 8 Dec 2026; part 2: deliveries, toMake, transfers, transferGet, checkStatus; step 3: scanSave).
// fn 'push': the app page forwards the signed change packet that Apps Script puts in each reply.
// The HMAC key lives in table config (k = 'hmac'), written by Apps Script; nobody types it.
// Deployed with "Verify JWT" off: the packet signature (and, for reads later, the app sign-in) is the check.
import postgres from "npm:postgres@3.4.5";

const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false, max: 3 });
const ORIGINS = ["https://chaleurpatisserie-ops.github.io"];
const TABS: Record<string, string> = { batches: "batch", cartons: "carton", deliveries: "id", transfers: "id", checks: "id", checkscans: "sheet_row", prints: "sheet_row", log: "sheet_row", speed: "sheet_row", sessions: "h", config: "k" };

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
    if (t.t === "config" && t.r.some((x: { k?: string }) => x.k !== "orders" && x.k !== "rel")) throw new Error("bad table");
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
/* 11 Dec (Alfred): a 'checker' sign-in only sees the bot's draft invoices (no prices) and can mark them Ready. Every other call is refused. */
const isChecker = (u: { role?: string }) => /checker/.test(String(u.role || ""));
/* Alfred 11 Dec: bot drafts & payments page = manager roles or a customer-facing role (Team role with sales / customer / front / foh in it) */
/* Invoices & payments: managers, customer-facing roles, and people Alfred names (11 Dec 8:01 PM: Tong, Team role supervisor) */
const INV_PEOPLE = ["CHONG ZHENG TONG"];
const canInv = (u: { role?: string; name?: string }) => isMgr(u) || /sales|customer|front|foh/.test(String(u.role || "")) || INV_PEOPLE.includes(String(u.name || "").trim().toUpperCase());
const CHECKER_FNS: Record<string, 1> = { draftsToCheck: 1, orderReady: 1, me: 1, catalog: 1, draftEdit: 1, invoicePaid: 1, paidRetry: 1 };
const ROLE_C = new Map<string, { r: string; t: number }>();
async function checkerGate(fn: string, tok: unknown) {
  if (CHECKER_FNS[fn]) return;
  const t = String(tok ?? "").trim(); if (!/^b1\.[a-f0-9]{64}$/.test(t)) return;
  let c = ROLE_C.get(t);
  if (!c || Date.now() - c.t > 60000) {
    const r = await sql`select role from sessions where h = ${await sesKey(t)}`;
    c = { r: String((r[0] || {}).role || ""), t: Date.now() }; if (ROLE_C.size > 500) ROLE_C.clear(); ROLE_C.set(t, c);
  }
  if (/checker/.test(c.r)) throw new UserErr("Your sign-in can only check bot drafts.");
}
function needOf(d: Row) { try { return JSON.parse(d.need || "[]").filter((i: Row) => !i.sample); } catch { return []; } }
const NUMS: Record<string, string[]> = { batches: ["pcs", "cartons"], cartons: ["n", "of"], deliveries: ["cartons"], prints: ["count"] };
const tabs: Record<string, string> = { Batches: "batches", Cartons: "cartons", Deliveries: "deliveries", Prints: "prints", Transfers: "transfers", Checks: "checks", CheckScans: "checkscans" };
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
  CATALOG.forEach((p) => { if (parKind(p) && !list.some((x) => x.sku === p.sku)) list.push({ sku: p.sku, code: p.code, name: p.name, fam: p.fam, inStock: 0, picked: 0, transit: 0, lots: [], pending: 0, avail: 0 }); });   // 11 Dec (Alfred): every product, also at 0; 4 PM: not retail, cookies or bakes (shown only when they have stock)
  const PAR = await parGet(B, C, D, CATALOG);
  list.forEach((o) => { if (!o.orders) { o.orders = []; o.onOrder = 0; o.short = 0; o.resv = 0; o.draftN = 0; } o.reserved = (o.pending || 0) + o.resv; o.remaining = Math.max(0, o.inStock - o.reserved);
    const pr = PAR.rows.find((x: Row) => x.sku === o.sku); o.par = pr ? pr.par : 0; o.parMake = Math.max(0, o.par - o.remaining - (o.transit || 0)); o.private = !!(CATALOG.find((x) => x.sku === o.sku) || {}).private; o.hold = !!(pr && pr.hold);
    const cp = CATALOG.find((x) => x.sku === o.sku) || {}; o.base = tc(String(o.name || "").replace(/\s*\((INDIVIDUAL|RETAIL)\)\s*/gi, " ").trim()); const cts = ((cp.ct || []) as Row[]), inLots = new Set((o.lots || []).map((l: Row) => l.ctype)), shown = cts.filter((t) => inLots.has(t.t)); o.spec = (shown.length ? shown : cts.slice(0, 1)).map((t) => specName(t)).join(" + "); });   // the spec(s) actually in stock, else the main one
  list.sort((a, b) => String(a.code).localeCompare(String(b.code)));
  return list;
}

/* 11 Dec (Alfred): "To make" also keeps a stock level (par) for every cake, renewed every Monday.
   4 PM rule (Alfred): only cakes in carton of 12 and carton of 6 (individual); no retail, cookies or bakes. Stock = at least 2 months of sales
   (customers get at least 6 months of shelf life, so cartons may sit up to 3 months in the warehouse; 2-2.5 months of stock also spreads the kitchen's work).
   Carton of 6 keeps more (2.5 months, at least 2 cartons), carton of 12 less (2 months, at least 1). Never more than 3 months of sales.
   Sales = cartons sent over the last 90 days (shorter while history is short, at least 28 days), scaled to 30 days. config 'parhist'
   ({from, to, cartons: {sku: n}}, e.g. from Bukku invoices before the app) adds older sales so the history covers 2+ months. */
const PAR_MAX_MONTHS = 3, PAR_V = 7;   // runs per cake: see toMake   // PAR_V: a rule change makes the levels again at once
const isRetail = (p: Row | undefined) => !!p && (/RETAIL/i.test(String(p.name || "")) || /\dR$/i.test(String(p.code || "")));
function parKind(p: Row) {
  if (!p || p.private || isRetail(p) || /KIRIN/i.test(String(p.name || "")) || /^CZ/i.test(String(p.code || ""))) return "";   // Kirin cakes: one customer, not expected to reorder (Alfred 11 Dec)
  const ct = (p.ct || []) as Row[];
  if (ct.some((t) => /6\s*INDIV/i.test(String(t.t)))) return "6";
  if (ct.some((t) => String(t.t).toUpperCase() === "CTN" && +t.pcs === 12)) return "12";
  return "";
}
/* 11 Dec (Alfred): Stock page shows one item with a line per packing spec */
const specName = (t: Row) => { const k = String(t.t || "").toUpperCase(); return k === "CTN" ? "Carton of " + t.pcs : k === "B CTN" ? "Big carton of " + t.pcs : /6\s*INDIV/.test(k) ? "Carton of 6 (individual)" : /RETAIL/.test(k) ? "Carton of 6 (retail)" : String(t.t) + (t.pcs ? " · " + t.pcs : ""); };
/* 11 Dec 4:36 PM (Alfred): par is the MINIMUM to keep each week (a reorder point). When free stock drops below it, the kitchen makes one run
   of about 10 cartons, enough for months. Only what won't last this week goes on this week's list; the rest of the low ones wait for next week.
   Par: carton of 6 = 2 weeks of sales, at least 2; carton of 12 = 2 (customers are moving to carton of 6); not sold yet = 1.
   Run: 10 cartons, but never more than 3 months of sales in stock (customers get 6 months of shelf life), and always enough to get back to par. */
const PAR_RUN = 10, PAR_WEEK_RUNS = 3, PAR_RULE: Record<string, { weeks: number; min: number; max?: number }> = { "6": { weeks: 2, min: 2 }, "12": { weeks: 2, min: 2, max: 2 } };
function mondayOf(iso: string) { const d = new Date(iso + "T00:00:00Z"), w = (d.getUTCDay() + 6) % 7; d.setUTCDate(d.getUTCDate() - w); return d.toISOString().slice(0, 10); }
function parStock(B: Row[], C: Row[]) {
  const bs = bmapOf(B), today = todayIso(), transit: Record<string, number> = {};
  C.forEach((c) => { const b = bs[c.batch]; if (c.status === "transit" && b && b.status !== "cancelled" && String(b.bestBefore) >= today) transit[b.sku] = (transit[b.sku] || 0) + 1; });
  return { transit };
}
function parCalc(B: Row[], C: Row[], D: Row[], CAT: Row[], H: Row | null) {
  const bs = bmapOf(B), today = todayIso(), dmap: Record<string, Row> = {}; D.forEach((d) => { dmap[d.id] = d; });
  const sent = C.filter((c) => c.status === "sent" && c.delivery && dmap[c.delivery] && !/test/i.test(String(dmap[c.delivery].customer || "")) && bs[c.batch]);
  const day = (c: Row) => String(dmap[c.delivery].sentAt || "").slice(0, 10);
  const hFrom = H && H.from ? String(H.from) : "", hTo = H && H.to ? String(H.to) : "";
  const first = [hFrom].concat(sent.map(day)).filter(Boolean).sort()[0] || today;
  const span = Math.round((Date.parse(today) - Date.parse(first)) / 86400000), days = Math.max(28, Math.min(90, span));
  const from = new Date(Date.parse(today) - days * 86400000).toISOString().slice(0, 10), use: Record<string, number> = {};
  sent.forEach((c) => { const d = day(c); if (d >= from && (!hTo || d > hTo)) { const k = bs[c.batch].sku; use[k] = (use[k] || 0) + 1; } });
  if (H && H.cartons) Object.keys(H.cartons).forEach((k) => { use[k] = (use[k] || 0) + (+H.cartons[k] || 0); });
  // a product with no older (Bukku) sales is new: count it over the app's own weeks only, so a new line is not diluted by 90 days
  const appFirst = sent.map(day).filter(Boolean).sort()[0] || today, appDays = Math.max(28, Math.min(90, Math.round((Date.parse(today) - Date.parse(appFirst)) / 86400000)));
  const rows = CAT.map((p) => {
    const n = Math.round((use[p.sku] || 0) * 10) / 10, dd = H && H.cartons && H.cartons[p.sku] ? days : appDays, monthly = Math.round(n * 30 / dd * 10) / 10, kind = parKind(p);
    let par = 0;
    if (kind) { const R = PAR_RULE[kind], floor = n ? R.min : 1;
      par = Math.max(floor, Math.ceil(monthly * 12 / 52 * R.weeks - 1e-9)); if (R.max) par = Math.min(par, R.max); }
    return { sku: p.sku, code: p.code, name: p.name, fam: p.fam, sent: n, monthly: monthly, par: par, kind: kind, weekly: Math.round(monthly * 12 / 52 * 10) / 10, top: kind ? Math.max(par, Math.ceil(monthly * PAR_MAX_MONTHS - 1e-9)) : 0, private: !!p.private, hold: !kind };
  });
  return { v: PAR_V, week: mondayOf(today), at: stamp(), days: days, hist: hFrom ? { from: hFrom, to: hTo } : null, rows: rows };
}
async function parGet(B: Row[], C: Row[], D: Row[], CAT: Row[]) {
  const [cur, H] = await Promise.all([cfg("par"), cfg("parhist")]), wk = mondayOf(todayIso()), sig = H ? JSON.stringify(H).length + ":" + (H.to || "") : "";
  if (cur && cur.week === wk && cur.v === PAR_V && cur.hsig === sig && Array.isArray(cur.rows) && cur.rows.length >= CAT.length) return cur;
  const p: Row = parCalc(B, C, D, CAT, H); p.hsig = sig;   // first look of the week (or new rule / new sales history): new par levels, kept until next Monday
  await sql`insert into config (k, v) values ('par', ${JSON.stringify(p)}) on conflict (k) do update set v = excluded.v, synced_at = now()`;
  return p;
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
  const pr = P.filter((p) => p.batch === id).map((p) => ({ at: p.at, who: p.who, kind: p.kind, count: +p.count, cartons: /^\d+$/.test(String(p.cartons)) ? +p.cartons : p.cartons })).reverse();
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
/* ---------- step 2b part 2 (8 Dec 2026): Deliveries, Transfers, To make, Stock check status ---------- */
const bmapOf = (B: Row[]) => { const bs: Record<string, Row> = {}; B.forEach((b) => { bs[b.batch] = b; }); return bs; };
function deliveryInfo(d: Row, cs: Row[], bs: Record<string, Row>) {
  const mine = cs.filter((c) => c.delivery === d.id && (c.status === "picked" || c.status === "sent"));
  const lines: Record<string, Row> = {};
  mine.forEach((c) => { const b = bs[c.batch] || {}; const k = b.sku + "|" + b.ctype; if (!lines[k]) lines[k] = { sku: b.sku, name: b.name, ctype: b.ctype, n: 0, cartons: [] }; lines[k].n++; lines[k].cartons.push({ carton: c.carton, batch: c.batch, bestBefore: dmy(String(b.bestBefore || "")) }); });
  let need: Row[] = []; try { need = d.need ? JSON.parse(d.need) : []; } catch { need = []; }
  const samples = need.filter((i) => i.sample).map((i) => ({ name: i.name, detail: i.detail || "" })); need = need.filter((i) => !i.sample);
  need = need.map((i) => ({ name: i.name, sku: i.sku, n: +i.n || 0, got: mine.filter((c) => i.sku && (bs[c.batch] || {}).sku === i.sku).length }));
  const extra = mine.filter((c) => need.length && !need.some((i) => i.sku && (bs[c.batch] || {}).sku === i.sku)).map((c) => c.carton);
  const complete = need.length ? need.every((i) => i.got === i.n) && !extra.length : true;
  return { id: d.id, customer: d.customer, ref: d.ref, invoice: d.invoice || "", deliveryDate: d.deliveryDate ? isoOf(d.deliveryDate) : "", ddDmy: d.deliveryDate && isoOf(d.deliveryDate) ? dmy(isoOf(d.deliveryDate)) : "", address: d.address || "",
    status: d.status, createdBy: d.createdBy, createdAt: d.createdAt, sentBy: d.sentBy, sentAt: d.sentAt, note: d.note, count: mine.length, need: need, samples: samples, extra: extra, complete: complete, photo: !!d.photo, photoBy: d.photoBy || "", photoAt: d.photoAt ? String(d.photoAt) : "", confirmedBy: d.confirmedBy || "", confirmedAt: d.confirmedAt ? String(d.confirmedAt) : "", packedAt: d.packedAt ? String(d.packedAt) : "", deliveredBy: d.deliveredBy || "", deliveredAt: d.deliveredAt ? String(d.deliveredAt) : "", deliveredNote: d.deliveredNote || "", isOrder: !!d.need,
    lines: Object.keys(lines).map((k) => lines[k]).sort((a, b) => String(a.sku).localeCompare(String(b.sku))) };
}
async function deliveries(tok: unknown) {
  await user(tok);
  const [B, cs, ds] = await Promise.all([rows("Batches"), rows("Cartons"), rows("Deliveries")]);
  const bs = bmapOf(B), cut = addMonths(todayIso(), -1);
  const list = ds.filter((d) => d.status === "open" || String(d.createdAt).slice(0, 10) >= cut).reverse().slice(0, 40).map((d) => deliveryInfo(d, cs, bs));
  const cust: Record<string, number> = {}; ds.forEach((d) => { if (d.customer) cust[String(d.customer)] = 1; });
  return { list: list, customers: Object.keys(cust).sort() };
}
function planAll(ds: Row[], cs: Row[], bs: Record<string, Row>) {
  const today = todayIso(), supply: Record<string, number> = {};
  cs.forEach((c) => { const b = bs[c.batch]; if (c.status === "packed" && b && b.status !== "cancelled" && String(b.bestBefore) >= today) supply[b.sku] = (supply[b.sku] || 0) + 1; });
  const open = ds.filter((d) => d.status === "open" && d.confirmedAt && !d.bulk).sort((a, b) => (isoOf(a.deliveryDate) || "9").localeCompare(isoOf(b.deliveryDate) || "9") || String(a.confirmedAt).localeCompare(String(b.confirmedAt)));
  const per: Record<string, Row[]> = {}, make: Record<string, Row> = {};
  open.forEach((d) => {
    let need: Row[] = []; try { need = d.need ? JSON.parse(d.need) : []; } catch { /* */ }
    const got = (sku: string) => cs.filter((c) => c.delivery === d.id && c.status === "picked" && bs[c.batch] && bs[c.batch].sku === sku).length;
    per[d.id] = need.filter((i) => !i.sample).map((i) => {
      const left = Math.max(0, (+i.n || 0) - (i.sku ? got(i.sku) : 0));
      const fromStock = i.sku ? Math.min(left, supply[i.sku] || 0) : 0; if (i.sku) supply[i.sku] = (supply[i.sku] || 0) - fromStock;
      const toMake = left - fromStock;
      if (toMake > 0) { const k = i.sku || i.name; const m = make[k] || (make[k] = { sku: i.sku, name: i.name, n: 0, orders: [] }); m.n += toMake; m.orders.push({ id: d.id, customer: d.customer, key: d.invoice || d.ref, date: isoOf(d.deliveryDate), n: toMake }); }
      return { sku: i.sku, name: i.name, need: +i.n || 0, picked: (+i.n || 0) - left, fromStock: fromStock, toMake: toMake };
    });
  });
  const samples = open.map((d) => { let need: Row[] = []; try { need = d.need ? JSON.parse(d.need) : []; } catch { /* */ } return need.filter((i) => i.sample).map((i) => ({ id: d.id, customer: d.customer, key: d.invoice || d.ref, date: isoOf(d.deliveryDate), detail: i.detail || "" })); }).reduce((a, b) => a.concat(b), [] as Row[]);
  return { per: per, make: Object.keys(make).map((k) => make[k]).sort((a, b) => String(a.orders[0].date || "9").localeCompare(String(b.orders[0].date || "9"))), samples: samples, free: supply };
}
async function toMake(tok: unknown) {
  await user(tok);
  const [B, cs, ds, CAT] = await Promise.all([rows("Batches"), rows("Cartons"), rows("Deliveries"), cfg("catalog")]);
  const p = planAll(ds, cs, bmapOf(B)), PAR = await parGet(B, cs, ds, CAT || []);
  const st = parStock(B, cs), byMake: Record<string, number> = {}; p.make.forEach((m) => { if (m.sku) byMake[m.sku] = m.n; });
  const parRows = PAR.rows.map((r: Row) => { const have = Math.max(0, (p.free[r.sku] || 0)) + (st.transit[r.sku] || 0);   // free = good stock left after every confirmed order
    const urgent = !!r.par && r.sent > 0 && (have <= 0 || have < r.weekly);   // sells and won't last this week
    return Object.assign({}, r, { have: have, forOrders: byMake[r.sku] || 0, low: !!r.par && have < r.par, urgent: urgent, cover: r.weekly > 0 ? have / r.weekly : 999, when: "", make: 0 }); });
  /* 11 Dec 4:41 PM (Alfred): a production run is ONE CAKE, split over its packing specs: carton of 12 only up to 2 (customers are moving to
     carton of 6), the rest of the run in cartons of 6 (about 10, never over 3 months of sales). E.g. Oolong Pear: 2 x ctn 12 + 10 x ctn 6 = 84 cakes.
     4:38 PM: urgent cakes (won't last the week) always this week; other cakes up to 3 runs a week, lowest stock first, the rest in later weeks.
     A week with nothing low: suggest the lowest-stock cake, only if needed. */
  const groups: Record<string, Row> = {};
  parRows.filter((r: Row) => r.kind).forEach((r: Row) => { const k = baseName(r.name); const g = groups[k] = groups[k] || { base: tc(String(r.name).replace(/\s*\((INDIVIDUAL|RETAIL)\)\s*/gi, " ").trim()), fam: r.fam, parts: [] }; g.parts.push(r); });
  const plan = (g: Row, force: boolean) => {
    // 3-month cap on the whole cake (in pieces): demand is moving from carton of 12 to carton of 6, so the cake's total sales count
    const per = (r: Row) => r.kind === "12" ? 12 : 6, r12 = g.parts.find((r: Row) => r.kind === "12"), n12 = r12 ? Math.max(0, Math.min(2, r12.par - r12.have)) : 0;
    const capPcs = PAR_MAX_MONTHS * g.parts.reduce((a: number, r: Row) => a + r.monthly * per(r), 0), stockPcs = g.parts.reduce((a: number, r: Row) => a + r.have * per(r), 0) + n12 * 12;
    const parts = g.parts.map((r: Row) => { let n = 0;
      if (r.kind === "12") n = n12;
      else n = Math.max(0, r.par - r.have, Math.min(PAR_RUN, Math.floor((capPcs - stockPcs) / 6 + 1e-9)));
      return { sku: r.sku, code: r.code, kind: r.kind, n: n, have: r.have, par: r.par, monthly: r.monthly, urgent: r.urgent }; }).filter((x: Row) => x.n > 0 || force);
    return parts.filter((x: Row) => x.n > 0);
  };
  const runs: Row[] = Object.keys(groups).map((k) => groups[k]).filter((g) => g.parts.some((r: Row) => r.low)).map((g) => {
    const parts = plan(g, false);
    return { base: g.base, fam: g.fam, parts: parts, urgent: g.parts.some((r: Row) => r.urgent), sold: g.parts.some((r: Row) => r.sent > 0), cover: Math.min(...g.parts.filter((r: Row) => r.par).map((r: Row) => r.cover)), monthly: g.parts.reduce((a: number, r: Row) => a + r.monthly, 0),
      cartons: parts.reduce((a: number, x: Row) => a + x.n, 0), pcs: parts.reduce((a: number, x: Row) => a + x.n * (x.kind === "12" ? 12 : 6), 0) };
  }).filter((r) => r.cartons > 0).sort((a, b) => (b.urgent ? 1 : 0) - (a.urgent ? 1 : 0) || (b.sold ? 1 : 0) - (a.sold ? 1 : 0) || a.cover - b.cover || b.monthly - a.monthly);
  let wk = 0, used = 0;
  runs.forEach((r) => { if (r.urgent) { r.wk = 0; used++; return; } while (used >= PAR_WEEK_RUNS) { wk++; used = 0; } r.wk = wk; used++; });
  runs.forEach((r) => { r.when = r.wk === 0 ? "now" : r.wk === 1 ? "next" : "later"; r.weekOf = addDays(PAR.week, 7 * r.wk);
    r.parts.forEach((x: Row) => { const pr = parRows.find((y: Row) => y.sku === x.sku); if (pr) { pr.when = r.when; if (r.wk === 0) pr.make = x.n; } }); });
  if (!runs.length) { const g = Object.keys(groups).map((k) => groups[k]).filter((g) => g.parts.some((r: Row) => r.sent > 0)).sort((a, b) => Math.min(...a.parts.map((r: Row) => r.cover)) - Math.min(...b.parts.map((r: Row) => r.cover)))[0];
    if (g) { const parts = g.parts.map((r: Row) => ({ sku: r.sku, code: r.code, kind: r.kind, n: r.kind === "12" ? Math.max(0, Math.min(2, 2 - r.have)) : Math.max(0, Math.min(PAR_RUN, (r.top || r.par) - r.have)), have: r.have, par: r.par, monthly: r.monthly })).filter((x: Row) => x.n > 0);
      if (parts.length) runs.push({ base: g.base, fam: g.fam, parts: parts, when: "optional", cartons: parts.reduce((a: number, x: Row) => a + x.n, 0), pcs: parts.reduce((a: number, x: Row) => a + x.n * (x.kind === "12" ? 12 : 6), 0) }); } }
  return { par: { week: PAR.week, at: PAR.at, days: PAR.days, hist: PAR.hist || null, rows: parRows, runs: runs, run: PAR_RUN, cartons: runs.filter((r) => r.when === "now").reduce((a: number, r: Row) => a + r.cartons, 0), weekRuns: PAR_WEEK_RUNS }, make: p.make.map((m) => ({ sku: m.sku, name: m.name, n: m.n, first: m.orders[0].date || "", orders: m.orders.map((o: Row) => ({ customer: o.customer, key: o.key, id: o.id, date: o.date, dmy: o.date ? dmy(o.date) : "", n: o.n })) })),
    samples: p.samples.map((s) => ({ customer: s.customer, key: s.key, id: s.id, dmy: s.date ? dmy(s.date) : "", detail: s.detail })), cartons: p.make.reduce((a, m) => a + m.n, 0) };
}
/* ---------- 11 Dec 2026: Orders, order page and PowerPro page reads (same answers as Apps Script ordersToPack / ordersNew / deliveryGet / whOverview).
   Read-only here: the order sync, auto-confirm, release and proof jobs run in Apps Script (orderWatch every minute, warmUp every 5 minutes).
   Release rules and the "messages live" switch come from config 'rel' (sent by Apps Script with the order list). ---------- */
const WH = "PowerPro Warehouse", WH_ADDR = "11 Jalan Perniagaan Setia 6, Setia Business Park 2, Johor Bahru", OLD_DAYS = 30;
const RULE_NAMES: Record<string, string> = { paid: "Paid first", credit: "Credit terms", manual: "Manual only" };
const addDays = (iso: string, n: number) => { const d = new Date(iso + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const isOld = (b: Row | undefined) => { const m = b && isoOf(b.made); return !!m && addDays(m, OLD_DAYS) < todayIso(); };
const mytHour = () => new Date(Date.now() + 8 * 3600e3).getUTCHours();   // Malaysia has no daylight saving
type Rel = { rules: Record<string, string>; live: boolean };
async function relCfg(): Promise<Rel> { const r = await cfg("rel"); return { rules: (r && r.rules) || {}, live: !!(r && r.live) }; }
const custRule = (R: Rel, c: unknown) => { const r = R.rules[String(c || "").trim().toUpperCase()]; return RULE_NAMES[r] ? r : "paid"; };
function whPlan(D: Row[], C: Row[], bs: Record<string, Row>) {
  const today = todayIso(), sup: Record<string, Record<string, number>> = { wh: {}, hq: {} };
  C.forEach((c) => { const b = bs[c.batch]; if (c.status !== "packed" || !b || b.status === "cancelled" || String(b.bestBefore) < today) return; const k = isWh(locName(c.location)) ? "wh" : "hq"; sup[k][b.sku] = (sup[k][b.sku] || 0) + 1; });
  const open = D.filter((d) => d.status === "open" && d.confirmedAt && d.need && !d.bulk).sort((a, b) => (isoOf(a.deliveryDate) || "9").localeCompare(isoOf(b.deliveryDate) || "9") || String(a.confirmedAt).localeCompare(String(b.confirmedAt)));
  const per: Record<string, Row> = {};
  open.forEach((d) => {
    let need: Row[] = []; try { need = JSON.parse(d.need).filter((i: Row) => !i.sample); } catch { /* */ }
    const picked = need.some(() => C.some((c) => c.delivery === d.id && c.status === "picked"));
    const covers = (k: string) => need.length && need.every((i) => i.sku && (sup[k][i.sku] || 0) >= (+i.n || 0));
    const whCov = !!covers("wh"), hqCov = !!covers("hq") || picked;
    let src = String(d.source || ""); const auto = !src;
    if (d.releasedAt) src = "wh"; else if (!src) src = covers("wh") ? "wh" : (picked || covers("hq")) ? "hq" : "make";
    if (src === "wh" || src === "hq") need.forEach((i) => { if (i.sku) sup[src][i.sku] = Math.max(0, (sup[src][i.sku] || 0) - (+i.n || 0)); });
    per[d.id] = { source: src, auto: auto, whReady: whCov || !!d.releasedAt, hqReady: hqCov, released: !!d.releasedAt };
  });
  return { per: per, free: sup };
}
type Plan = ReturnType<typeof whPlan>;
/* why can this delivery not go to PowerPro yet ('' = it can). Read-only copy of Apps Script relTry_ (doIt false, not a manager's button press). */
/* 21 Dec (bot v82): a customer can put a group order on hold; the bot writes Orders "Bukku result" = "HELD by customer <time> – <text> (was: …)".
   Apps Script V137 copies it as custHold. A held order is never released to PowerPro (not even by the button) and never sent from HQ, until the bot takes the hold off. */
const HOLD_WHY = "On hold: the customer asked to wait. It does not go to PowerPro or out of HQ until the hold is taken off in the bot.";
const custHoldOf = (orders: Row[], pk: string) => { const o = (orders || []).find((x) => x.invoice === pk || (x.web && x.web === pk)); return !!(o && o.custHold); };
function relTry(R: Rel, d: Row, pl: Plan, force: boolean, all: Row[], orders: Row[]) {
  if (d.releasedAt) return "Already released to PowerPro.";
  if (!d.confirmedAt || !d.need) return "The order is not confirmed yet.";
  { const par0 = d.parent ? all.find((x) => x.id === d.parent) : null; if (custHoldOf(orders, String(par0 ? par0.invoice || "" : d.invoice || d.ref))) return HOLD_WHY; }
  const dd = isoOf(d.deliveryDate);
  if (!force) {
    /* 19 Dec (Apps Script V136, Alfred: "should be released to powerpro for delivery already"): no delivery date = released once paid, for the next working day */
    if (dd) {
      const eve = addDays(dd, -1), td = todayIso(), hr = mytHour();
      if (td < eve || (td === eve && hr < 18)) return "Goes to PowerPro automatically " + (td === eve ? "today" : dmy(eve)) + " at 6 PM.";
    }
  }
  const rule = custRule(R, d.customer);
  if (rule === "manual" && !force) return "Rule for this customer: manual only (use the Send from PowerPro button).";
  const p = pl.per[d.id]; if (!p || p.source !== "wh" || !p.whReady) return "PowerPro does not hold all of this delivery yet.";
  const par = d.parent ? all.find((x) => x.id === d.parent) : null;
  if (par && par.bulk === "split") {
    const sibs = all.filter((x) => x.parent === d.parent && x.status !== "cancelled");
    const ready = (x: Row) => { const q = pl.per[x.id]; return !!x.releasedAt || !!(q && ((q.source === "wh" && q.whReady) || (q.source === "hq" && q.hqReady))); };
    if (sibs.length < 2 || !sibs.every(ready)) return "Waiting: the other part of this split order is not ready yet (nothing leaves early).";
  }
  if (rule !== "credit") { const pk = String(par ? par.invoice || "" : d.invoice || d.ref); const o = orders.find((x) => x.invoice === pk || (x.web && x.web === pk)); if (!o || !/^(paid|bank credit seen)/i.test(String(o.paid || ""))) return "Not paid yet (this customer pays first)."; }
  return "";
}
function splitPlan(d: Row, pl: Plan) {
  if (d.releasedAt || d.status !== "open" || !d.confirmedAt || d.bulk || d.parent) return { ok: false, why: "" } as Row;
  let all: Row[] = []; try { all = JSON.parse(d.need || "[]"); } catch { /* */ }
  if (all.some((i) => i.sample)) return { ok: false, why: "Has sample lines, cannot split." } as Row;
  const need = all.filter((i) => i.sku && (+i.n || 0) > 0), p = pl.per[d.id] || {}, free: Record<string, Record<string, number>> = { wh: Object.assign({}, pl.free.wh), hq: Object.assign({}, pl.free.hq) };
  if (p.source === "wh" || p.source === "hq") need.forEach((i) => { free[p.source][i.sku] = (free[p.source][i.sku] || 0) + (+i.n || 0); });
  if (!need.length) return { ok: false, why: "" } as Row;
  const cov = (k: string) => need.every((i) => (free[k][i.sku] || 0) >= (+i.n || 0));
  if (cov("wh") || cov("hq")) return { ok: false, why: "" } as Row;
  const wh: Row[] = [], hq: Row[] = [];
  for (const i of need) { const n = +i.n || 0, w = Math.min(n, free.wh[i.sku] || 0), h = n - w; if (h > (free.hq[i.sku] || 0)) return { ok: false, why: "Not enough stock between PowerPro and HQ: part is still to make." } as Row; if (w) wh.push({ sku: i.sku, n: w, name: tc(i.name) }); if (h) hq.push({ sku: i.sku, n: h, name: tc(i.name) }); }
  if (!wh.length || !hq.length) return { ok: false, why: "" } as Row;
  return { ok: true, wh: wh, hq: hq } as Row;
}
const splitText = (sp: Row) => sp.ok ? "PowerPro: " + sp.wh.map((i: Row) => i.n + "× " + i.name).join(", ") + " · HQ: " + sp.hq.map((i: Row) => i.n + "× " + i.name).join(", ") : sp.why || "";
function bulkInfo(d: Row, all: Row[]) {
  const lots = all.filter((l) => l.parent === d.id && l.status !== "cancelled"), items = needOf(d);
  const used: Record<string, number> = {}; lots.forEach((l) => needOf(l).forEach((i: Row) => { used[i.sku] = (used[i.sku] || 0) + (+i.n || 0); }));
  return { id: d.id, invoice: d.invoice || d.ref, customer: d.customer,
    items: items.map((i: Row) => ({ sku: i.sku, name: tc(i.name), n: +i.n || 0, scheduled: used[i.sku] || 0, left: Math.max(0, (+i.n || 0) - (used[i.sku] || 0)) })),
    lots: lots.map((l) => ({ id: l.id, ref: l.ref, date: l.deliveryDate ? dmy(isoOf(l.deliveryDate)) : "", released: !!l.releasedAt, sent: l.status === "sent", items: needOf(l).map((i: Row) => ({ name: tc(i.name), n: +i.n || 0 })) })) };
}
/* Log rows by ref, in sheet order (rows made in Supabase first have a negative sheet_row and come last) */
async function logBy(refs: string[], actions: string[] | null): Promise<Row[]> {
  if (!refs.length) return [];
  return actions
    ? await sql`select at, action, ref from log where ref = any(${refs}) and action = any(${actions}) order by (sheet_row < 0), abs(sheet_row)` as unknown as Row[]
    : await sql`select at, action, ref from log where ref = any(${refs}) and (action like 'release to PowerPro%' or action like 'resend release%') order by (sheet_row < 0), abs(sheet_row)` as unknown as Row[];
}
const readyAtOf = (L: Row[], id: string) => { const l = L.filter((x) => String(x.ref) === id && x.action === "ready queued").pop(); return l ? String(l.at || "").slice(0, 16) : ""; };
const relDraftOf = (L: Row[], id: string) => { const last = L.filter((x) => String(x.ref) === id && /^(release to PowerPro|resend release)/.test(String(x.action))).pop(); return !!last && /\(draft\)/.test(String(last.action)); };
/* 19 Dec (Alfred: "the paid still delay on the update. please make it fast and accurate"): Mark paid in the app counts as paid on every order screen
   at once, not only after the bot has recorded it in Bukku and the next 5-minute copy of its order list. If the bot refuses that payment, it shows unpaid again. */
async function ordersOv(): Promise<Row[]> {
  const [O, L] = await Promise.all([cfg("orders"), sql`select ref, max(at) at from log where action = 'paid queued' and at >= ${addDays(todayIso(), -21)} group by ref`]);
  const PQ: Record<string, string> = {}; (L as unknown as Row[]).forEach((l) => { PQ[String(l.ref).toUpperCase()] = String(l.at).slice(0, 16); });
  return ((O || []) as Row[]).map((o) => {
    const at = PQ[String(o.invoice || "").toUpperCase()]; if (!at || payOf(o) !== "unpaid") return o;
    const bp = o.botPaid as Row | null; if (bp && /^FAILED/i.test(String(bp.res || "")) && String(bp.at || "") >= at) return o;
    return Object.assign({}, o, { paid: "Paid (marked in the app " + at.slice(11, 16) + ")" });
  });
}
const payOf = (o: Row) => /^paid/i.test(String(o.paid || "")) ? "paid" : /^(cancel|refund)/i.test(String(o.paid || "")) ? "void" : "unpaid";
/* 11 Dec (Alfred: "show too delivered . not paid, so we know what to do for each"): where an invoice's goods are, from the packing deliveries.
   k: none | new (order not confirmed) | packing | released (at PowerPro, released) | sent (on the way) | part (part delivered) | delivered */
function delState(inv: string, D: Row[]) {
  const live = (d: Row) => d.status !== "cancelled";
  const mine = D.filter((d) => live(d) && (String(d.invoice || "") === inv || String(d.ref || "") === inv));
  const ids = mine.map((d) => String(d.id)), leaf = mine.concat(D.filter((d) => live(d) && d.parent && ids.includes(String(d.parent)) && !ids.includes(String(d.id)))).filter((d) => !d.bulk);
  const day = (v: unknown) => { const x = String(v || "").slice(0, 10); return /^\d{4}-\d{2}-\d{2}$/.test(x) ? dmy(x) : ""; };
  if (!leaf.length) return mine.length ? { k: "packing", t: "Not delivered yet (lots not set)" } : { k: "none", t: "Not in packing yet" };
  const del = leaf.filter((d) => d.deliveredAt), sent = leaf.filter((d) => d.status === "sent");
  if (del.length === leaf.length) return { k: "delivered", t: "Delivered", at: day(del.map((d) => String(d.deliveredAt)).sort().pop()) };
  if (del.length || (sent.length && sent.length < leaf.length)) return { k: "part", t: "Part delivered (" + (del.length || sent.length) + " of " + leaf.length + ")" };
  if (sent.length) return { k: "sent", t: "Sent, on the way", at: day(sent.map((d) => String(d.sentAt)).sort().pop()) };
  if (leaf.some((d) => d.releasedAt)) return { k: "released", t: "At PowerPro, released for delivery" };
  if (leaf.some((d) => d.confirmedAt)) return { k: "packing", t: "Not delivered yet" };
  return { k: "new", t: "Not delivered yet (order not confirmed)" };
}
function toPack(mgr: boolean, R: Rel, D: Row[], C: Row[], B: Row[], ORD: Row[]) {
  const ds = D.filter((d) => d.status !== "cancelled"), cut = addDays(todayIso(), -3), cs = C, out: Row[] = [];
  let PL: Plan = { per: {}, free: { wh: {}, hq: {} } }; try { PL = whPlan(D, C, bmapOf(B)); } catch { /* */ }
  const OPEN: Record<string, number> = {}; ds.forEach((x) => { if (x.status === "open") OPEN[String(x.invoice || x.ref)] = 1; });
  const why = (d: Row | undefined) => { if (!d || !d.confirmedAt || d.status !== "open" || d.releasedAt || d.bulk) return ""; const p = PL.per[d.id] || {}; if (p.source !== "wh") return ""; try { return relTry(R, d, PL, false, ds, ORD); } catch { return ""; } };
  const mk = (o: Row, d: Row | undefined, over?: Row) => {
    const got = d ? cs.filter((c) => c.delivery === d.id && (c.status === "picked" || c.status === "sent")).length : 0, items: Row[] = over && over.items || o.items;
    return Object.assign({ invoice: o.invoice, web: o.web, isWeb: o.isWeb, customer: o.customer, deliveryDate: o.deliveryDate, ddDmy: o.deliveryDate ? dmy(o.deliveryDate) : "", items: items,
      need: items.filter((i) => !i.sample).reduce((a, i) => a + i.n, 0), samples: items.filter((i) => i.sample).length, loose: over ? [] : (o.loose || []), confirmed: !!(d && d.confirmedAt), packed: !!(d && d.packedAt), got: got, delivery: d ? d.id : "", status: d ? d.status : "new", pay: mgr ? payOf(o) : "",
      ship: d && d.confirmedAt && d.status === "open" ? (() => { const p = PL.per[d.id] || {}; return { src: p.source || "", whReady: !!p.whReady, hqReady: !!p.hqReady, released: !!d.releasedAt, at: d.releasedAt ? String(d.releasedAt).slice(0, 16) : "" }; })() : null,
      held: !!(o.custHold && (!d || d.status === "open")), why: o.custHold && (!d || (d.status === "open" && !d.releasedAt)) ? (/account blocked/i.test(String(o.res || "")) ? "⏸ Account blocked · older invoices are overdue" : "⏸ On hold · the customer asked to wait") : why(d) }, over && over.f || {});
  };
  ORD.filter((o) => (!o.looseOnly || OPEN[o.invoice]) && (!o.deliveryDate || o.deliveryDate >= cut || OPEN[o.invoice] || (o.web && OPEN[o.web]))).forEach((o) => {   // 26 Dec: a bill in pieces only (loose cake) is not packed
    const d = ds.find((x) => { if (x.parent) return false; const k = String(x.invoice || x.ref); return k === o.invoice || (o.web && k === o.web); });
    if (d && d.bulk) {
      ds.filter((l) => l.parent === d.id).forEach((l) => { const dd = isoOf(l.deliveryDate); out.push(mk(o, l, { items: needOf(l).map((i: Row) => ({ name: i.name, n: +i.n || 0, sku: i.sku })), f: { invoice: l.ref, web: "", deliveryDate: dd, ddDmy: dd ? dmy(dd) : "" } })); });
      return;
    }
    out.push(mk(o, d));
  });
  return out.filter((o) => o.status !== "sent").sort((a, b) => (a.deliveryDate || "9").localeCompare(b.deliveryDate || "9"));
}
async function ordersToPack(tok: unknown) {
  const mgr = isMgr(await user(tok));
  const [D, C, B, ORD, R] = await Promise.all([rows("Deliveries"), rows("Cartons"), rows("Batches"), ordersOv(), relCfg()]);
  return toPack(mgr, R, D, C, B, ORD || []);
}
async function ordersNew(tok: unknown) {
  const mgrN = isMgr(await user(tok));
  const [D, C, B, ORD0, R] = await Promise.all([rows("Deliveries"), rows("Cartons"), rows("Batches"), ordersOv(), relCfg()]);
  const ORD: Row[] = ORD0 || [], os = toPack(mgrN, R, D, C, B, ORD).filter((o) => !o.confirmed), DR: Record<string, number> = {}; ORD.forEach((o) => { if (o.draft) DR[o.invoice] = 1; });
  const L = await logBy(os.filter((o) => DR[o.invoice]).map((o) => String(o.invoice)), ["ready queued"]);
  const free: Record<string, number> = Object.assign({}, planAll(D, C, bmapOf(B)).free);
  return os.map((o) => {
    const lines = o.items.filter((i: Row) => !i.sample).map((i: Row) => { const n = +i.n || 0, fs = i.sku ? Math.max(0, Math.min(n, free[i.sku] || 0)) : 0; if (i.sku) free[i.sku] = (free[i.sku] || 0) - fs; return { name: i.name, sku: i.sku || "", n: n, fromStock: fs, toMake: n - fs }; });
    return { loose: o.loose || [], invoice: o.invoice, web: o.web, isWeb: o.isWeb, customer: o.customer, deliveryDate: o.deliveryDate, ddDmy: o.ddDmy, draft: !!DR[o.invoice], mgr: mgrN, readyAt: DR[o.invoice] ? readyAtOf(L, String(o.invoice)) : "", lines: lines, samples: o.items.filter((i: Row) => i.sample).map((i: Row) => i.detail || ""), toMake: lines.reduce((a: number, l: Row) => a + l.toMake, 0) };
  });
}
function proofIds(s: unknown) { const out: string[] = []; String(s || "").split(/\s+/).forEach((u) => { const m = /\/d\/([\w-]{10,})/.exec(u) || /[?&]id=([\w-]{10,})/.exec(u); if (m && out.indexOf(m[1]) < 0) out.push(m[1]); }); return out; }
async function deliveryGet(tok: unknown, id: unknown) {
  const uu = await user(tok), mgr = isMgr(uu);
  const [D, cs, B, ORD0, R, L] = await Promise.all([rows("Deliveries"), rows("Cartons"), rows("Batches"), ordersOv(), relCfg(), logBy([String(id)], null)]);
  const d = D.find((x) => x.id === id); if (!d) throw new Error("Delivery not found.");
  const ORD: Row[] = ORD0 || [], bs = bmapOf(B), info: Row = deliveryInfo(d, cs, bs);
  info.proof = proofIds(d.proof).length || (d.proof ? 1 : 0);
  if (d.status === "open") { const pk = String(d.parent ? ((D.find((p) => p.id === d.parent) || {}).invoice || "") : (d.invoice || d.ref || "")), ho = ORD.find((x) => x.invoice === pk || (x.web && x.web === pk)); if (ho && ho.custHold) info.custHold = noMoney(ho.res).slice(0, 220) || "On hold"; }
  if (mgr && d.status === "open" && d.need && d.confirmedAt && d.bulk !== "split") info.man = 1;
  if (mgr && d.status === "open" && d.need && d.confirmedAt && !d.parent && !d.releasedAt && /^INV-\d+/i.test(String(d.invoice || d.ref || ""))) {
    /* 19 Dec (Alfred, INV-2612032: "the confirm order button still there even when inv is sent"): once Bukku has the invoice as Ready / sent, no Confirm button */
    const po = ORD.find((x) => x.invoice === String(d.invoice || d.ref));
    info.ready = po && !po.draft && !po.check ? { done: true } : { at: readyAtOf(await logBy([String(id)], ["ready queued"]), String(id)) };
  }
  if (mgr && d.status === "open" && d.need && !d.parent && !d.releasedAt && d.bulk !== "split") info.bulkd = d.bulk ? bulkInfo(d, D) : { off: true };
  if (mgr) { const pk = String(d.parent ? ((D.find((p) => p.id === d.parent) || {}).invoice || "") : (d.invoice || d.ref || "")), po = ORD.find((x) => x.invoice === pk || (x.web && x.web === pk)); if (po) info.pay = payOf(po); }
  { const pk = String(d.parent ? ((D.find((p) => p.id === d.parent) || {}).invoice || "") : (d.invoice || d.ref || "")), po = ORD.find((x) => x.invoice === pk || (x.web && x.web === pk));   // 21 Dec: billing apart from delivery
    info.billing = po && po.billing ? String(po.billing) : "";
    if (d.status === "open" && canInv(uu)) { info.addrEdit = 1; info.places = placesOf(d, D, ORD); }
    const al = (await sql`select at, who, action from log where ref = ${String(id)} and action in ('address set', 'address changed after release') order by (sheet_row < 0), abs(sheet_row)`) as unknown as Row[]; const la = al[al.length - 1];
    if (la) info.addrLog = { at: String(la.at || "").slice(0, 16), who: String(la.who || ""), action: la.action }; }
  if (d.status === "open" && d.need) {
    if (d.confirmedAt) info.plan = planAll(D, cs, bs).per[String(id)] || [];
    else { const ds = D.map((x) => x.id === id ? Object.assign({}, x, { confirmedAt: "9999" }) : x); info.plan = planAll(ds, cs, bs).per[String(id)] || []; }
  }
  if (d.status === "open" && d.need && d.confirmedAt && !d.bulk && d.releasedAt) {
    info.wh = { released: true, src: "wh", at: String(d.releasedAt).slice(0, 16), draft: relDraftOf(L, String(id)), live: R.live, mgr: mgr };
  }
  if (d.status === "open" && d.need && d.confirmedAt && !d.bulk && !d.releasedAt) {
    try {
      const pl = whPlan(D, cs, bs), p = pl.per[d.id] || {}, sp = splitPlan(d, pl), par = d.parent ? D.find((x) => x.id === d.parent) : null;
      info.wh = { src: p.source || "", ready: !!p.whReady, why: relTry(R, d, pl, true, D, ORD), rule: custRule(R, d.customer), rules: RULE_NAMES, split: par && par.bulk === "split" ? par.id : "", hqPart: !!(par && par.bulk === "split" && p.source === "hq"), canSplit: !!sp.ok, splitText: splitText(sp) };
    } catch { /* */ }
  }
  return info;
}
async function whOverview(tok: unknown) {
  await user(tok);
  const [D, C, B, ORD0, R] = await Promise.all([rows("Deliveries"), rows("Cartons"), rows("Batches"), ordersOv(), relCfg()]);
  const ORD: Row[] = ORD0 || [], bs = bmapOf(B), lm: Record<string, Row> = {};
  C.forEach((c) => {
    if (c.status !== "packed" || locName(c.location).toUpperCase() !== WH.toUpperCase()) return;
    const b = bs[c.batch]; if (!b || b.status === "cancelled") return;
    const k = b.sku + "|" + b.ctype, l = lm[k] || (lm[k] = { sku: b.sku, name: b.name, ctype: b.ctype, n: 0, old: 0, stickered: 0 });
    l.n++; if (isOld(b)) l.old++; if (c.sticker) l.stickered++;
  });
  const st = Object.keys(lm).map((k) => lm[k]).sort((a, b) => String(a.sku).localeCompare(String(b.sku)));
  const pl = whPlan(D, C, bs), all = D, ds = all.filter((d) => d.status === "open" && d.confirmedAt && d.need && !d.bulk);
  return { address: WH_ADDR, loc: WH, live: R.live, stock: st.map((l) => ({ sku: l.sku, name: tc(l.name), ctype: l.ctype, n: l.n, old: l.old, stickered: l.stickered })), total: st.reduce((a, l) => a + l.n, 0),
    bulk: all.filter((d) => d.bulk === "yes" && d.status === "open").map((d) => bulkInfo(d, all)), rules: RULE_NAMES,
    orders: ds.map((d) => { const p = pl.per[d.id] || {}; const sp = splitPlan(d, pl), why = d.releasedAt ? "" : relTry(R, d, pl, true, all, ORD), par = d.parent ? all.find((x) => x.id === d.parent) : null; return { rule: custRule(R, d.customer), why: why, split: par && par.bulk === "split" ? par.id : "", canSplit: !!sp.ok, splitText: splitText(sp), bulkable: !d.parent && !d.releasedAt, lot: !!d.parent, id: d.id, invoice: d.invoice || d.ref, customer: d.customer, date: d.deliveryDate ? dmy(isoOf(d.deliveryDate)) : "", dateIso: isoOf(d.deliveryDate) || "", source: p.source || "", auto: !!p.auto, released: !!d.releasedAt, whReady: !!p.whReady, dateOk: !!d.dateOk, paid: (() => { const o = ORD.find((x) => x.invoice === String(d.invoice || d.ref)); return !!(o && /^paid/i.test(String(o.paid || ""))); })() }; }) };
}
/* Log rows a transfer needs ('transfer receive' and 'void' with ref = transfer id), in sheet order */
async function logFor(ids: string[]): Promise<Row[]> {
  if (!ids.length) return [];
  return await sql`select action, ref, detail from log where ref = any(${ids}) and action in ('transfer receive', 'void') order by (sheet_row < 0), abs(sheet_row)` as unknown as Row[];
}
function transferInfo(t: Row, cs: Row[], bs: Record<string, Row>) {
  const mine = cs.filter((c) => c.delivery === t.id), lines: Record<string, Row> = {};
  mine.forEach((c) => { const b = bs[c.batch] || {}; const k = b.sku + "|" + b.ctype; const l = lines[k] || (lines[k] = { name: b.name, ctype: b.ctype, n: 0, recv: 0, cartons: [] }); l.n++; if (c.status !== "transit" && locName(c.location) === t.to) l.recv++; l.cartons.push({ carton: c.carton, batch: c.batch, status: c.status, here: c.status !== "transit" && locName(c.location) === t.to }); });
  const missing = t.status === "received" ? String(t.missing || "").split(" ").filter(Boolean) : [];
  return { id: t.id, from: t.from, to: t.to, status: t.status, createdBy: t.createdBy, createdAt: String(t.createdAt), sentBy: t.sentBy, sentAt: String(t.sentAt || ""), receivedBy: t.receivedBy, receivedAt: String(t.receivedAt || ""), note: t.note || "",
    count: mine.length, pdf: t.pdf || "", photo: !!t.photo, photoBy: t.photoBy || "", photoAt: String(t.photoAt || ""), stockPhoto: !!t.stockPhoto, stockPhotoBy: t.stockPhotoBy || "", stockPhotoAt: String(t.stockPhotoAt || ""), received: mine.filter((c) => c.status !== "transit" && locName(c.location) === t.to).length, missing: missing, lines: Object.keys(lines).map((k) => lines[k]) as Row[] } as Row;
}
function transferInfo2(t: Row, cs: Row[], bs: Record<string, Row>, L: Row[]) {
  const got = L.filter((l) => l.action === "transfer receive" && l.ref === t.id).map((l) => String(l.detail));
  const info = transferInfo(t, cs, bs);
  got.forEach((cid) => { const c = cs.find((x) => x.carton === cid); if (!c) return; const b = bs[c.batch] || {}; let l = info.lines.find((x: Row) => x.name === b.name && x.ctype === b.ctype); if (!l) { l = { name: b.name, ctype: b.ctype, n: 0, recv: 0, cartons: [] }; info.lines.push(l); } l.n++; l.recv++; l.cartons.push({ carton: cid, batch: c.batch, status: c.status, here: true }); });
  info.count += got.length; info.received = got.length;
  const vd: Row[] = []; L.filter((l) => l.action === "void" && l.ref === t.id).forEach((l) => { const s = String(l.detail || ""), k = s.indexOf("|"), why = k >= 0 ? s.slice(k + 1).trim() : ""; (k >= 0 ? s.slice(0, k) : s).split(/\s+/).filter(Boolean).forEach((cid) => { const c = cs.find((x) => x.carton === cid), b = c ? bs[c.batch] || {} : {}; vd.push({ carton: cid, name: b.name || "", ctype: b.ctype || "", why: why }); }); });
  info.unpacked = vd; info.note = String(t.note || ""); return info;
}
async function transfers(tok: unknown) {
  await user(tok);
  const [T, cs, B] = await Promise.all([rows("Transfers"), rows("Cartons"), rows("Batches")]);
  const ts = T.filter((t) => t.status !== "cancelled"), locs: Record<string, number> = {}, bs = bmapOf(B);
  cs.forEach((c) => { if (c.status === "packed" || c.status === "picked") locs[locName(c.location)] = 1; });
  ts.forEach((t) => { locs[t.from] = 1; locs[t.to] = 1; });
  const top = ts.slice().reverse().slice(0, 40), L = await logFor(top.filter((t) => t.status !== "loading").map((t) => String(t.id)));
  return { list: top.map((t) => t.status === "loading" ? transferInfo(t, cs, bs) : transferInfo2(t, cs, bs, L)), locations: Object.keys(locs).filter(Boolean).sort() };
}
async function transferGet(tok: unknown, id: unknown) {
  await user(tok);
  const [T, cs, B] = await Promise.all([rows("Transfers"), rows("Cartons"), rows("Batches")]);
  const t = T.find((x) => x.id === id); if (!t) throw new Error("Transfer not found.");
  const bs = bmapOf(B), i = t.status === "loading" ? transferInfo(t, cs, bs) : transferInfo2(t, cs, bs, await logFor([String(t.id)]));
  if (t.status === "received") i.missing = String(t.missing || "").split(" ").filter(Boolean);
  return i;
}
const CHECK_DAY = 15, CHECK_FROM = "2026-12-15";
function the15th(iso: string, add?: number) { const y = +iso.slice(0, 4), m = +iso.slice(5, 7) - 1 + (add || 0); return new Date(Date.UTC(y, m, CHECK_DAY)).toISOString().slice(0, 10); }
async function checkStatus(tok: unknown, locIn: unknown) {
  await user(tok); const loc = locName(clean(locIn || "", 60));
  const ks = (await rows("Checks")).filter((k) => locName(k.location).toUpperCase() === loc.toUpperCase()), open = ks.find((k) => k.status === "open"), done = ks.filter((k) => k.status === "done").sort((a, b) => String(b.doneAt).localeCompare(String(a.doneAt)));
  const last = done[0];
  const today = todayIso(), cur = +today.slice(8, 10) >= CHECK_DAY ? the15th(today, 0) : the15th(today, -1);
  let due = false, dueOn;
  if (cur < CHECK_FROM) dueOn = CHECK_FROM;
  else { const doneThis = done.some((k) => String(k.doneAt).slice(0, 10) >= cur); due = !open && !doneThis; dueOn = doneThis ? the15th(cur, 1) : cur; }
  return { open: open ? open.id : "", last: last ? { id: last.id, at: String(last.doneAt).slice(0, 16), by: last.doneBy } : null, due: due, dueOn: dueOn, every: "month",
    loc: loc, recent: done.slice(0, 6).map((k) => ({ id: k.id, at: String(k.doneAt).slice(0, 16), by: k.doneBy, note: k.note || "" })) };
}
/* 9 Dec: stock check screen, same answer as Apps Script checkGet (scans copied from sheet tab CheckScans; 'removed' = taken back) */
async function checkGet(tok: unknown, id: unknown) {
  const u = await user(tok);
  const [K, C, B, CAT, S, D] = await Promise.all([rows("Checks"), rows("Cartons"), rows("Batches"), cfg("catalog"), sql`select "check", carton, "by", at, verdict from checkscans where "check" = ${String(id)} order by (sheet_row < 0), abs(sheet_row)`, rows("Deliveries")]);
  const k = K.find((x) => x.id === id); if (!k) throw new Error("Stock check not found.");
  return checkSum(k, C, bmapOf(B), CAT || [], S as unknown as Row[], isMgr(u), D);
}
function checkSum(k: Row, C: Row[], bs: Record<string, Row>, CAT: Row[], S: Row[], mgr: boolean, D?: Row[]) {
  const scans = S.filter((s) => s.verdict !== "removed");
  const nm = (sku: string) => ((CAT as Row[]).find((x) => x.sku === sku) || {}).name;
  const exp = String(k.expected || "").split(" ").filter(Boolean), seen: Row = {}, odd: Row[] = [];
  scans.forEach((s) => { seen[s.carton] = s; });
  const byId: Record<string, Row> = {}; C.forEach((c) => { byId[c.carton] = c; });
  const prod: Record<string, Row> = {}, P = (sku: string) => prod[sku] || (prod[sku] = { sku: sku, name: nm(sku) || sku, exp: 0, found: 0, ids: [] });
  const missing: Row[] = [];
  exp.forEach((cid) => { const c = byId[cid], b = c && bs[c.batch]; const p = P(b ? b.sku : "?"); p.exp++; p.ids.push({ c: cid, f: !!seen[cid] }); if (seen[cid]) p.found++; else missing.push({ carton: cid, name: p.name, status: c ? c.status : "?", bb: b ? dmy(String(b.bestBefore)) : "" }); });
  const today = todayIso();
  scans.forEach((s) => { if (exp.indexOf(s.carton) < 0) { const c = byId[s.carton], b = c && bs[c.batch]; odd.push({ carton: s.carton, name: b ? nm(b.sku) || b.name : "?", status: c ? c.status : "unknown", delivery: c ? c.delivery || "" : "", by: s.by }); } });
  const expired = scans.map((s) => byId[s.carton]).filter((c) => c && bs[c.batch] && String(bs[c.batch].bestBefore) < today).map((c) => c.carton);
  /* 18 Dec (SC261217-01: 12 "missing" at PowerPro were the cartons PowerPro had set aside for two orders released for 18 Dec). First a counted carton
     the system had as SENT takes the place of a missing carton of the same product (swap); then missing cartons of a product that a released,
     not yet delivered order needs are shown as set aside for that order (oldest made first), not as missing. */
  const skuC = (cid: string) => { const c = byId[cid], b = c && bs[c.batch]; return b ? String(b.sku) : ""; };
  const madeC = (cid: string) => { const c = byId[cid], b = c && bs[c.batch]; return b ? isoOf(b.made) : ""; };
  odd.forEach((o) => { const c = byId[o.carton]; if (!c || c.status !== "sent" || !c.delivery) return; const m = missing.find((x) => !x.swap && x.status !== "sent" && skuC(x.carton) === skuC(o.carton)); if (m) m.swap = o.carton; });
  const heldBy: Record<string, Row> = {};
  if (isWh(locName(k.location)) && D) {
    D.filter((d) => d.status === "open" && d.releasedAt && !d.deliveredAt && d.bulk !== "split")
      .sort((a, b) => String(isoOf(a.deliveryDate) || a.releasedAt).localeCompare(String(isoOf(b.deliveryDate) || b.releasedAt)))
      .forEach((d) => needOf(d).forEach((i: Row) => { if (!i.sku) return; let n = +i.n || 0;
        missing.filter((m) => !m.swap && !m.held && m.status === "packed" && skuC(m.carton) === String(i.sku)).sort((a, b) => madeC(a.carton).localeCompare(madeC(b.carton)) || String(a.carton).localeCompare(String(b.carton)))
          .forEach((m) => { if (n <= 0) return; n--; m.held = { id: d.id, ref: String(d.invoice || d.ref || d.id), cust: String(d.customer || ""), date: d.deliveryDate ? dmy(isoOf(d.deliveryDate)) : "" }; heldBy[m.carton] = m.held; });
      }));
  }
  /* 18 Dec (review): a carton of the count that has since left with an order (delivery photo, or the records were corrected) is not missing:
     it is shown with the invoice it went out on, and can't be marked lost. */
  const goneBy: Record<string, Row> = {};
  missing.forEach((m) => { const c = byId[m.carton]; if (m.swap || m.held || !c || c.status !== "sent" || !c.delivery) return; const d = (D || []).find((x) => x.id === c.delivery);
    m.gone = { id: String(c.delivery), ref: d ? String(d.invoice || d.ref || d.id) : String(c.delivery), cust: d ? String(d.customer || "") : "" }; goneBy[m.carton] = m.gone; });
  Object.keys(prod).forEach((x) => { const p = prod[x]; p.held = p.ids.filter((i: Row) => !i.f && heldBy[i.c]).length; p.gone = p.ids.filter((i: Row) => !i.f && goneBy[i.c]).length;
    p.ids.forEach((i: Row) => { if (!i.f && heldBy[i.c]) i.h = heldBy[i.c].ref; if (!i.f && goneBy[i.c]) i.g = goneBy[i.c].ref; }); });
  // 11 Dec (Alfred): card on top of the check: each carton, found or not, shelf life left and orange-sticker status (PowerPro only)
  const wh = isWh(locName(k.location)), SM = wh ? stickerMap(C, bs, CAT) : {};
  const cards = exp.map((cid) => { const c = byId[cid], b = c ? bs[c.batch] : undefined; const bb = b ? String(b.bestBefore) : "", m = b ? isoOf(b.made) : "";
    return { carton: cid, name: b ? nm(b.sku) || b.name : "?", ctype: b ? b.ctype : "", found: !!seen[cid], status: c ? c.status : "?", made: m ? dmy(m) : "", bb: bb ? dmy(bb) : "",
      left: bb ? daysTo(bb) : null, need: SM[cid] ? SM[cid].need : 0, why: SM[cid] ? SM[cid].why : "", have: c ? stickHave(c.sticker) : 0, held: heldBy[cid] ? heldBy[cid].ref : "", gone: goneBy[cid] ? goneBy[cid].ref : "" }; });
  return { id: k.id, status: k.status, startedBy: k.startedBy, startedAt: String(k.startedAt), doneBy: k.doneBy, doneAt: String(k.doneAt || ""), expected: exp.length, cards: cards, wh: wh,
    found: exp.length - missing.length, scanned: scans.length, products: Object.keys(prod).map((x) => prod[x]).sort((a, b) => String(a.sku).localeCompare(String(b.sku))),
    missing: missing, odd: odd, expired: expired, resolved: k.resolved ? JSON.parse(k.resolved) : {}, mgr: mgr, loc: locName(k.location), held: missing.filter((m) => m.held).length, gone: missing.filter((m) => m.gone).length, v2: true };
}
/* 8 Dec: instant check for a scanned carton (transfer load/receive, stock check). Same rules as Apps Script transferScan / checkScan;
   only for showing ✓ / ✗ at once. Apps Script still saves and has the last word. */
const tc = (s: unknown) => String(s || "").toLowerCase().replace(/(^|[\s–-])([a-z])/g, (_m, a, c) => a + c.toUpperCase());
/* 11 Dec (Alfred): every scan also shows a carton card: batch + carton no., product picture, SKU code, shelf life left, orange sticker to put on or not.
   The sticker answer is worked out for where the carton is going (transfer to PowerPro) or being counted (PowerPro stock check). */
async function scanCheck(tok: unknown, kind: unknown, id: unknown, cidIn: unknown) {
  const [r, card] = await Promise.all([scanCheck0(tok, kind, id, cidIn), scanCard(kind, id, cidIn).catch(() => null)]);
  return card ? Object.assign({}, r, { card }) : r;
}
async function scanCard(kind: unknown, id: unknown, cidIn: unknown) {
  const cid = clean(cidIn, 40).toUpperCase();
  const [C, B, CAT, T] = await Promise.all([rows("Cartons"), rows("Batches"), cfg("catalog"),
    kind === "transfer" ? sql`select "to" as loc from transfers where id = ${String(id)}` : sql`select location as loc from checks where id = ${String(id)}`]);
  const bs = bmapOf(B), c = C.find((x) => x.carton === cid), b = c && bs[c.batch]; if (!c || !b) return null;
  const P = ((CAT || []) as Row[]).find((x) => x.sku === b.sku) || b, bb = String(b.bestBefore), m = isoOf(b.made), wh = isWh(locName((T as unknown as Row[])[0] ? (T as unknown as Row[])[0].loc : ""));
  let need = 0, why = "";
  if (wh && !isRetail(P)) {
    const today = todayIso();
    if (m && addDays(m, OLD_DAYS) < today) { need = 2; why = "30+ days since made"; }
    else {   // the stock it joins at PowerPro (same product + carton type), with this carton in it
      const dates = new Set<string>([m]);
      C.forEach((x) => { const y = bs[x.batch]; if (x.status === "packed" && y && y.status !== "cancelled" && y.sku === b.sku && y.ctype === b.ctype && isWh(locName(x.location))) dates.add(isoOf(y.made)); });
      const ds = Array.from(dates).filter(Boolean).sort(); if (ds.length > 1 && m === ds[0]) { need = 1; why = "oldest date of " + ds.length; }
    }
  }
  return { carton: c.carton, batch: b.batch, n: c.n, of: c.of, sku: b.sku, code: b.code, name: tc(P.name || b.name), ctype: b.ctype, made: m ? dmy(m) : "", bb: dmy(bb), left: daysTo(bb), wh: wh, need: need, have: stickHave(c.sticker), why: why };
}
async function scanCheck0(tok: unknown, kind: unknown, id: unknown, cidIn: unknown) {
  await user(tok); const cid = clean(cidIn, 40).toUpperCase();
  const c = ((await sql`select * from cartons where carton = ${cid}`) as unknown as Row[])[0];
  const b = c ? ((await sql`select * from batches where batch = ${c.batch}`) as unknown as Row[])[0] : null;
  if (kind === "transfer") {
    const t = ((await sql`select * from transfers where id = ${String(id)}`) as unknown as Row[])[0]; if (!t) return { ok: false, msg: "Transfer not found." };
    if (!c) return { ok: false, msg: "Carton not found: " + cid };
    const name = b ? tc(b.name) : "";
    if (t.status === "loading") {
      if (c.delivery === t.id) return { ok: true, msg: "Already loaded", name };
      if (c.status !== "packed") return { ok: false, msg: cid + " is " + c.status + (c.delivery ? " (" + c.delivery + ")" : "") + ". Only packed cartons can move." };
      if (locName(c.location).toUpperCase() !== String(t.from).toUpperCase()) return { ok: false, msg: cid + " is at " + locName(c.location) + ", not at " + t.from + "." };
      if (b && String(b.bestBefore) < todayIso()) return { ok: false, msg: cid + " is past its best-before. Do not move it, take it out." };
      return { ok: true, msg: "Loaded", name };
    }
    if (t.status === "sent" || t.status === "received") {
      if (c.delivery !== t.id) return { ok: false, msg: cid + " is not in this transfer." };
      if (c.status !== "transit") return { ok: true, msg: "Already received", name };
      return { ok: true, msg: t.status === "sent" ? "Received" : "Received (it was reported missing)", name };
    }
    return { ok: false, msg: "This transfer is " + t.status + "." };
  }
  if (kind === "check") {
    const k = ((await sql`select * from checks where id = ${String(id)}`) as unknown as Row[])[0];
    if (!k) return { ok: false, msg: "Stock check not found." };
    if (k.status !== "open") return { ok: false, msg: "This stock check is finished." };
    const CAT: Row[] = (await cfg("catalog")) || [];
    const exp = String(k.expected || "").split(" ").indexOf(cid) >= 0, verdict = exp ? "found" : !c ? "unknown" : "odd";
    const name = b ? tc((CAT.find((x) => x.sku === b.sku) || {}).name || b.name) : "";
    const msg = verdict === "found" ? "Counted" : verdict === "unknown" ? "Not a BEKU carton in the system" : "In the system as " + (c!.status === "sent" ? "SENT" + (c!.delivery ? " (" + c!.delivery + ")" : "") : String(c!.status).toUpperCase()) + ", should not be here";
    return { ok: verdict === "found", verdict, msg, name, expired: !!(b && String(b.bestBefore) < todayIso()), bb: b ? dmy(String(b.bestBefore)) : "" };
  }
  throw new Error("Unknown scan.");
}
/* ---------- step 3 (8 Dec 2026): saves made here first; Apps Script copies them into the sheet from table outbox ---------- */
declare const EdgeRuntime: { waitUntil(p: Promise<unknown>): void } | undefined;
const GAS = "https://script.google.com/macros/s/AKfycbx1HIh75rIgnuVmEtHNTVqRkf67HiIr4C_tcDciTJcvQ2RNZhT4EVIlmDwIL7AvcHM/exec";
const COLS: Record<string, string[]> = {
  cartons: ["carton", "batch", "n", "of", "status", "photo1", "photo2", "photoBy", "photoAt", "location", "updatedAt", "delivery", "sticker"],
  batches: ["batch", "sku", "code", "name", "ctype", "pcs", "cartons", "made", "bestBefore", "run", "status", "createdBy", "createdAt", "closedBy", "closedAt", "packed", "voided", "madeChanged"],
  checks: ["id", "status", "location", "startedBy", "startedAt", "expected", "doneBy", "doneAt", "report", "note", "resolved"],
  transfers: ["id", "from", "to", "status", "createdBy", "createdAt", "sentBy", "sentAt", "receivedBy", "receivedAt", "missing", "note", "pdf", "photo", "photoBy", "photoAt", "stockPhoto", "stockPhotoBy", "stockPhotoAt"],
  deliveries: ["id", "customer", "ref", "status", "cartons", "createdBy", "createdAt", "sentBy", "sentAt", "note", "invoice", "deliveryDate", "address", "group", "need", "photo", "photoBy", "photoAt", "confirmedBy", "confirmedAt", "plan", "packedAt", "deliveredBy", "deliveredAt", "deliveredNote", "source", "releasedAt", "proof", "dateOk", "bulk", "parent"],
};
const stamp = () => new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 19).replace("T", " ");   // MYT, as Apps Script stamp_()
function plain(tab: string, r: Row) { const o: Row = {}, num = NUMS[tab] || []; COLS[tab].forEach((c) => { const v = r[c]; o[c] = v === null || v === undefined ? "" : num.includes(c) ? (v === "" ? "" : Number(v)) : String(v); }); return o; }
// deno-lint-ignore no-explicit-any
async function setRow(tx: any, tab: "cartons" | "transfers" | "batches" | "checks" | "deliveries", key: string, ch: Row, v: number) {
  const kc = tab === "cartons" ? "carton" : tab === "batches" ? "batch" : "id";
  const r = (await tx`update ${tx(tab)} set ${tx(ch)}, src_v = ${v}, synced_at = now() where ${tx(kc)} = ${key} returning *`)[0];
  if (!r) throw new Error("Row not found: " + key);
  const p = plain(tab, r), o: Row = { [kc]: p[kc] }; Object.keys(ch).forEach((k) => { if (k in p) o[k] = p[k]; });   // 11 Dec: only the changed columns, so a later sheet change (e.g. a Drive photo link) is never overwritten
  await tx`insert into outbox (tab, key, row) values (${tab}, ${key}, ${tx.json(o)})`;
}
// deno-lint-ignore no-explicit-any
async function logRow(tx: any, who: string, action: string, ref: string, detail: string, v: number) {
  const r = { at: stamp(), who, action, ref, detail };
  const x = (await tx`insert into log (sheet_row, at, who, action, ref, detail, src_v) values (-nextval('log_tmp_seq'), ${r.at}, ${who}, ${action}, ${ref}, ${detail}, ${v}) returning sheet_row`)[0];
  await tx`insert into outbox (tab, key, row) values ('log', ${String(x.sheet_row)}, ${tx.json(r)})`;
}
/* one carton into / out of a transfer: the same rules and messages as Apps Script transferScan */
async function transferScanOne(u: { name: string }, id: string, cid: string) {
  return await sql.begin(async (tx) => {
    const v = Date.now();
    const t = ((await tx`select * from transfers where id = ${id} for update`) as unknown as Row[])[0]; if (!t) throw new Error("Transfer not found.");
    const c = ((await tx`select * from cartons where carton = ${cid} for update`) as unknown as Row[])[0]; if (!c) throw new Error("Carton not found: " + cid);
    const b = ((await tx`select name, "bestBefore" from batches where batch = ${c.batch}`) as unknown as Row[])[0], name = b ? tc(b.name) : "";
    if (t.status === "loading") {
      if (c.delivery === id) return { msg: "Already loaded", name };
      if (c.status !== "packed") throw new Error(cid + " is " + c.status + (c.delivery ? " (" + c.delivery + ")" : "") + ". Only packed cartons can move.");
      if (locName(c.location).toUpperCase() !== String(t.from).toUpperCase()) throw new Error(cid + " is at " + locName(c.location) + ", not at " + t.from + ".");
      if (b && String(b.bestBefore) < todayIso()) throw new Error(cid + " is past its best-before. Do not move it, take it out.");
      await setRow(tx, "cartons", cid, { status: "transit", delivery: id, updatedAt: stamp() }, v);
      return { msg: "Loaded", name };
    }
    if (t.status === "sent" || t.status === "received") {
      if (c.delivery !== id) throw new Error(cid + " is not in this transfer.");
      if (c.status !== "transit") return { msg: "Already received", name };
      await setRow(tx, "cartons", cid, { status: "packed", location: t.to, delivery: "", updatedAt: stamp() }, v);
      await logRow(tx, u.name, "transfer receive", id, cid, v);
      if (t.status === "sent") return { msg: "Received", name };
      await logRow(tx, u.name, "transfer late", id, cid, v);
      await setRow(tx, "transfers", id, { missing: String(t.missing || "").split(/\s+/).filter((x) => x && x !== cid).join(" ") }, v);
      return { msg: "Received (it was reported missing)", name };
    }
    throw new Error("This transfer is " + t.status + ".");
  });
}
/* 11 Dec: one stock check scan, same rules and answer as Apps Script checkScan. The scan row gets a temporary negative sheet_row;
   Apps Script V94 appends it to tab CheckScans and sends the real row back ('cs:<tmp>' in sb_pulled). */
async function checkScanOne(u: { name: string }, id: string, cid: string) {
  const CAT: Row[] = (await cfg("catalog")) || [];
  return await sql.begin(async (tx) => {
    const v = Date.now();
    const k = ((await tx`select * from checks where id = ${id} for update`) as unknown as Row[])[0]; if (!k) throw new Error("Stock check not found.");
    if (k.status !== "open") throw new Error("This stock check is finished.");
    const c = ((await tx`select * from cartons where carton = ${cid}`) as unknown as Row[])[0];
    const b = c ? ((await tx`select sku, name, "bestBefore" from batches where batch = ${c.batch}`) as unknown as Row[])[0] : null;
    const exp = String(k.expected || "").split(" ").indexOf(cid) >= 0;
    const name = b ? tc((CAT.find((x) => x.sku === b.sku) || {}).name || b.name) : "";
    const already = ((await tx`select 1 from checkscans where "check" = ${id} and carton = ${cid} and verdict is distinct from 'removed' limit 1`) as unknown as Row[]).length > 0;
    const verdict = exp ? "found" : !c ? "unknown" : "odd";
    if (!already) {
      const r = { check: id, carton: cid, by: u.name, at: stamp(), verdict };
      const x = (await tx`insert into checkscans (sheet_row, "check", carton, "by", at, verdict, src_v) values (-nextval('log_tmp_seq'), ${id}, ${cid}, ${u.name}, ${r.at}, ${verdict}, ${v}) returning sheet_row`)[0];
      await tx`insert into outbox (tab, key, row) values ('checkscans', ${String(x.sheet_row)}, ${tx.json(r)})`;
    }
    const msg = already ? "Already counted" : verdict === "found" ? "Counted" : verdict === "unknown" ? "Not a BEKU carton in the system" : "In the system as " + (c!.status === "sent" ? "SENT" + (c!.delivery ? " (" + c!.delivery + ")" : "") : String(c!.status).toUpperCase()) + ", should not be here";
    return { msg, name, verdict: already ? "dup" : verdict, expired: !!(b && String(b.bestBefore) < todayIso()), bb: b ? dmy(String(b.bestBefore)) : "" };
  });
}
/* same answer as Apps Script scanMany(tok, kind, id, cids). kind 'transfer' = loading only (older pages); 'receive' = loading or receiving; 'check' = stock check */
async function scanSave(tok: unknown, kind: unknown, idIn: unknown, cids: unknown) {
  const u = await user(tok); if (kind !== "transfer" && kind !== "receive" && kind !== "check") throw new Error("Unknown scan.");
  if (!Array.isArray(cids) || !cids.length) throw new Error("Nothing to save.");
  const id = String(idIn), out: Row[] = [];
  if (kind === "check") {
    for (const c0 of cids.slice(0, 40)) {
      const cid = clean(c0, 40).toUpperCase();
      try { const r = await checkScanOne(u, id, cid); out.push({ id: String(c0), ok: true, msg: r.msg, name: r.name, verdict: r.verdict, expired: r.expired, bb: r.bb }); }
      catch (e) { out.push({ id: String(c0), ok: false, err: String((e as Error)?.message || e) }); }
    }
    pullSoon();
    return { results: out, info: await checkGet(tok, id) };
  }
  const t0 = ((await sql`select status from transfers where id = ${id}`) as unknown as Row[])[0];
  if (kind === "transfer" && t0 && t0.status !== "loading") throw new Error("GAS");   // an older page: receiving through Apps Script
  for (const c0 of cids.slice(0, 40)) {
    const cid = clean(c0, 40).toUpperCase();
    try { const r = await transferScanOne(u, id, cid); out.push({ id: String(c0), ok: true, msg: r.msg, name: r.name, verdict: "", expired: false, bb: "" }); }
    catch (e) { out.push({ id: String(c0), ok: false, err: String((e as Error)?.message || e) }); }
  }
  const ping = fetch(GAS, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ fn: "pull", args: [] }) }).then((r) => r.text()).catch(() => "");
  try { EdgeRuntime?.waitUntil(ping); } catch { /* copy to the sheet still happens within 5 minutes */ }
  return { results: out, info: await transferGet(tok, id) };
}
/* ping Apps Script to copy the outbox into the sheet now (it also runs every 5 minutes) */
function pullSoon() {
  const ping = fetch(GAS, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ fn: "pull", args: [] }) }).then((r) => r.text()).catch(() => "");
  try { EdgeRuntime?.waitUntil(ping); } catch { /* the 5-minute copy catches up */ }
}
/* 9 Dec: same rules and answers as Apps Script. Anything that sends a WhatsApp message (Lost / Damaged write-off) throws "GAS" so the page uses Apps Script. */
async function checkResolve(tok: unknown, idIn: unknown, cidIn: unknown, kindIn: unknown) {
  const u = await user(tok); if (!isMgr(u)) throw new Error("Only a manager can write off a carton.");
  if (kindIn !== "found") throw new Error("GAS");
  const id = String(idIn), cid = String(cidIn);
  await sql.begin(async (tx) => {
    const v = Date.now();
    const k = ((await tx`select * from checks where id = ${id} for update`) as unknown as Row[])[0]; if (!k || k.status !== "done") throw new Error("Finish the stock check first.");
    const c = ((await tx`select carton from cartons where carton = ${cid}`) as unknown as Row[])[0]; if (!c) throw new Error("Carton not found.");
    const r = k.resolved ? JSON.parse(k.resolved) : {}; r[cid] = { kind: "found", by: u.name, at: stamp() };
    await setRow(tx, "checks", id, { resolved: JSON.stringify(r) }, v);
    await logRow(tx, u.name, "stock check found", id, cid, v);
  });
  pullSoon();
  return await checkGet(tok, id);
}
async function voidCartons(tok: unknown, batchIn: unknown, ids: unknown) {
  const u = await user(tok), batch = String(batchIn);
  const set = (Array.isArray(ids) ? ids : []).map((x) => clean(x, 40).toUpperCase());
  await sql.begin(async (tx) => {
    const v = Date.now();
    const b = ((await tx`select status from batches where batch = ${batch} for update`) as unknown as Row[])[0]; if (!b || b.status !== "open") throw new Error("This batch is not open.");
    const cs = (await tx`select carton from cartons where batch = ${batch} and carton = any(${set}) and status not in ('packed', 'picked', 'sent', 'transit', 'void') order by sheet_row for update`) as unknown as Row[];
    for (const c of cs) await setRow(tx, "cartons", c.carton, { status: "void", updatedAt: stamp() }, v);
    await logRow(tx, u.name, "void", batch, cs.map((c) => c.carton).join(" "), v);
  });
  pullSoon();
  return await batchGet(tok, batch);
}
async function cancelBatch(tok: unknown, idIn: unknown, reason: unknown) {
  const u = await user(tok), id = String(idIn);
  await sql.begin(async (tx) => {
    const v = Date.now();
    const b = ((await tx`select status from batches where batch = ${id} for update`) as unknown as Row[])[0]; if (!b) throw new Error("Batch not found.");
    if (b.status !== "open") throw new Error("This batch is already " + b.status + ".");
    const cs = (await tx`select carton, status from cartons where batch = ${id} order by sheet_row for update`) as unknown as Row[];
    if (cs.some((c) => c.status === "packed" || c.status === "photo")) throw new Error("Some cartons already have photos. Void the wrong cartons one by one, or close the batch.");
    for (const c of cs) await setRow(tx, "cartons", c.carton, { status: "void", updatedAt: stamp() }, v);
    const at = stamp();
    await setRow(tx, "batches", id, { status: "cancelled", closedBy: u.name, closedAt: at, packed: "0", voided: "all" }, v);
    await logRow(tx, u.name, "cancel batch", id, clean(reason, 200), v);
  });
  pullSoon();
  return { cancelled: true };
}
/* 11 Dec (Alfred: "move and on"): pick / unpick saved here first, same rules and messages as Apps Script pick / unpick.
   A pick that completes an order throws GASPULL: the page copies the outbox into the sheet and lets Apps Script save that last carton,
   because Apps Script sends the ORDER PACKED message to the WhatsApp group. Rule errors come back with user: true (no fallback). */
class UserErr extends Error {}
async function pick(tok: unknown, idIn: unknown, cidIn: unknown, force: unknown) {
  const u = await user(tok), id = String(idIn), cid = clean(cidIn, 40).toUpperCase(), today = todayIso();
  const r = await sql.begin(async (tx) => {
    const v = Date.now();
    const d = ((await tx`select * from deliveries where id = ${id} for update`) as unknown as Row[])[0]; if (!d) throw new UserErr("Delivery not found.");
    if (d.status !== "open") throw new UserErr("This delivery is already " + d.status + ".");
    if (d.need && !d.confirmedAt) throw new UserErr("Confirm the order first.");
    const c = ((await tx`select * from cartons where carton = ${cid} for update`) as unknown as Row[])[0]; if (!c) throw new UserErr("Carton not found: " + cid);
    const b = ((await tx`select * from batches where batch = ${c.batch}`) as unknown as Row[])[0] || {};
    if (c.status === "void") throw new UserErr(cid + " is void. Do not send it.");
    if (c.delivery === id && c.status === "picked") return { already: true } as Row;
    if (c.status === "picked") throw new UserErr(cid + " is already in delivery " + c.delivery + ".");
    if (c.status === "sent") throw new UserErr(cid + " was already sent (" + c.delivery + ").");
    if (c.status !== "packed") throw new UserErr(cid + " has no packing photos yet. Finish packing first.");
    if (String(b.bestBefore) < today) throw new UserErr(cid + " is past its best-before date (" + dmy(String(b.bestBefore)) + "). Do not send.");
    const mine = (await tx`select c.carton, c.batch, c.status, c.delivery from cartons c where c.delivery = ${id} and c.status in ('picked', 'sent') order by c.sheet_row nulls last`) as unknown as Row[];
    const bids = [...new Set(mine.map((x) => x.batch).concat([c.batch]))];
    const bs = bmapOf((await tx`select * from batches where batch = any(${bids})`) as unknown as Row[]);
    if (!force && d.need) {
      let need: Row[] = []; try { need = JSON.parse(d.need); } catch { /* */ }
      const it = need.find((i) => i.sku === b.sku);
      if (need.length && !it) return { warn: tc(b.name) + " is NOT in order " + (d.invoice || d.ref) + ". Add it anyway?", carton: cid } as Row;
      if (it) { const got = mine.filter((x) => x.status === "picked" && bs[x.batch] && bs[x.batch].sku === b.sku).length; if (got >= +it.n) return { warn: "Order " + (d.invoice || d.ref) + " needs only " + it.n + " carton(s) of " + tc(b.name) + " and you already have " + got + ". Add one more anyway?", carton: cid } as Row; }
    }
    if (!force) {
      const older = (await tx`select x.carton, x.batch from cartons x join batches y on y.batch = x.batch where x.status = 'packed' and x.carton <> ${cid} and y.sku = ${b.sku} and y.ctype = ${b.ctype} and y."bestBefore" < ${String(b.bestBefore)} and y."bestBefore" >= ${today} order by x.sheet_row nulls last`) as unknown as Row[];
      if (older.length) {
        const ob = ((await tx`select batch, "bestBefore" from batches where batch = ${older[0].batch}`) as unknown as Row[])[0];
        return { warn: "Older stock first: " + older.length + " carton(s) of " + tc(b.name) + " have an earlier best-before (" + dmy(String(ob.bestBefore)) + ", batch " + ob.batch + "). Send those first?", carton: cid } as Row;
      }
    }
    if (d.need && !d.packedAt) {   // would this carton complete the order? Then Apps Script saves it (ORDER PACKED message)
      const info = deliveryInfo(d, mine.concat([{ carton: cid, batch: c.batch, status: "picked", delivery: id }]), bs);
      if (info.need.length && info.complete) throw new Error("GASPULL");
    }
    await setRow(tx, "cartons", cid, { status: "picked", delivery: id, updatedAt: stamp() }, v);
    await logRow(tx, u.name, "pick", id, cid + (force ? " (newer first, confirmed)" : ""), v);
    return { picked: cid, name: tc(b.name) } as Row;
  });
  if (r.warn) return r;
  if (r.already) {
    const [D, C, B] = await Promise.all([rows("Deliveries"), rows("Cartons"), rows("Batches")]);
    return { already: true, info: deliveryInfo(D.find((x) => x.id === id)!, C, bmapOf(B)) };
  }
  pullSoon();
  return { picked: r.picked, name: r.name, info: await deliveryGet(tok, id) };
}
async function unpick(tok: unknown, idIn: unknown, cidIn: unknown) {
  const u = await user(tok), id = String(idIn), cid = clean(cidIn, 40).toUpperCase();
  await sql.begin(async (tx) => {
    const v = Date.now();
    const d = ((await tx`select status from deliveries where id = ${id} for update`) as unknown as Row[])[0]; if (!d || d.status !== "open") throw new UserErr("This delivery cannot be changed.");
    const c = ((await tx`select carton from cartons where carton = ${cid} and delivery = ${id} and status = 'picked' for update`) as unknown as Row[])[0]; if (!c) throw new UserErr("Carton not in this delivery.");
    await setRow(tx, "cartons", cid, { status: "packed", delivery: "", updatedAt: stamp() }, v);
    await logRow(tx, u.name, "unpick", id, cid, v);
  });
  pullSoon();
  return await deliveryGet(tok, id);
}
/* 11 Dec (Alfred 9 Dec: monthly report with unpacked/void + reasons, stock check results + corrections, transfers, stock by location,
   deliveries with invoice no.). Same packed / sent / customers / loss / stock / expired counts as Apps Script monthReport, plus those sections. */
/* 21 Dec (Alfred: "include the cost too everytime when powerpro sent in invoice" / "add in the cost, anything off need to flag"):
   PowerPro's transport invoices, one line per row in the data sheet tab 'PowerPro charges' (filled by the bot from the PowerPro group, Apps Script V139
   copies it to config 'ppcost'). Each line is matched to our invoice; cost per our carton (cartons PowerPro delivered for that invoice) and % of the sale.
   Flags: billed more cartons than we sent, billed twice, odd rate, qty x rate not the amount, a line with no order, a delivered order not billed after 21 days. */
const PP_RATE_DEFAULT = 16;
/* Control Sheet Rules "Delivery cost (ours)" (Alfred 26 Nov): per 2 of our cartons, rounded up: JB RM20, Melaka RM30, KL RM40 per lot. Zone from the address; unknown = no budget. */
function ppLotRate(addr: unknown) {
  const a = String(addr || "").toUpperCase();
  if (/SINGAPORE/.test(a)) return 0;
  if (/KUALA LUMPUR|\bKL\b|SELANGOR|PUTRAJAYA|NEGERI SEMBILAN|SEREMBAN|PETALING|SHAH ALAM|SUBANG|CYBERJAYA/.test(a)) return 40;
  if (/MELAKA|MALACCA|MUAR|TANGKAK|SEGAMAT|BATU PAHAT/.test(a)) return 30;
  if (/JOHOR|\bJB\b|SKUDAI|ISKANDAR|PASIR GUDANG|KULAI|\b(79|8[0-6])\d{3}\b/.test(a)) return 20;
  return 0;
}
function ppKeyOf(d: Row, D: Row[]) { const par = d.parent ? D.find((x) => x.id === d.parent) : null; return String(par ? par.invoice || par.ref || "" : d.invoice || d.ref || "").toUpperCase(); }
function ppDateIso(v: unknown) { const s = String(v || "").trim(), m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(s); return m ? m[3] + "-" + m[2].padStart(2, "0") + "-" + m[1].padStart(2, "0") : /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : ""; }
function ppCost(D: Row[], C: Row[], charges: Row[], orders: Row[]) {
  const L = (charges || []).filter((c) => !/^ignore/i.test(String(c.status || ""))).map((c) => {
    const qty = +c.qty || 0, rate = +c.rate || 0, amt = +c.amt || 0, unit = String(c.unit || "").toUpperCase(), m = /(\d+)\s*CTNS?\b/i.exec(String(c.line || ""));
    return Object.assign({}, c, { qty, rate, amt, unit, inv: String(c.inv || "").toUpperCase().trim(), ctns: /^CTN/.test(unit) ? qty : m ? +m[1] : 0, dateIso: ppDateIso(c.date) || String(c.at || "").slice(0, 10) });
  });
  const rates: Record<string, number> = {}; L.forEach((l) => { if (/^CTN/.test(l.unit) && l.rate) rates[l.rate] = (rates[l.rate] || 0) + 1; });
  const usual = +(Object.keys(rates).sort((a, b) => rates[b] - rates[a])[0] || PP_RATE_DEFAULT);
  const byInv: Record<string, Row> = {};
  D.filter((d) => d.status === "sent" && (d.source === "wh" || /powerpro/i.test(String(d.sentBy || "")) || /powerpro/i.test(String(d.deliveredBy || "")))).forEach((d) => {
    const k = ppKeyOf(d, D); if (!k) return;
    const n = C.filter((c) => c.delivery === d.id && c.status === "sent").length, e = byInv[k] = byInv[k] || { inv: k, customer: d.customer, date: "", ours: 0, ids: [], addr: d.address || "" };
    e.ours += n; e.ids.push(d.id); const dt = String(d.deliveredAt || d.sentAt || "").slice(0, 10); if (dt > e.date) e.date = dt;
  });
  const rows: Row[] = Object.keys(byInv).map((k) => {
    const e = byInv[k], ls = L.filter((l) => l.inv === k), o = (orders || []).find((x) => String(x.invoice || "").toUpperCase() === k) || {};
    const cost = Math.round(ls.reduce((a, l) => a + l.amt, 0) * 100) / 100, pp = ls.reduce((a, l) => a + l.ctns, 0), cur = String(o.cur || "MYR") || "MYR", sale = +o.amt || 0;
    const flags: string[] = [], ppInv = ls.map((l) => String(l.pp || "")).filter((x, i, a) => x && a.indexOf(x) === i);
    if (ls.length && pp > e.ours) flags.push("PowerPro billed " + pp + " ctn, we sent " + e.ours);
    if (ppInv.length > 1) flags.push("Billed on " + ppInv.length + " PowerPro invoices (" + ppInv.join(", ") + ")");
    ls.forEach((l) => { if (/^CTN/.test(l.unit) && l.rate && l.rate !== usual) flags.push("Rate RM" + l.rate + " per ctn (usual RM" + usual + ")");
      if (l.qty && l.rate && Math.abs(l.qty * l.rate - l.amt) > 0.01) flags.push(l.qty + " x RM" + l.rate + " is not RM" + l.amt + " (" + (l.pp || "") + ")"); });
    const lr0 = cur === "MYR" ? ppLotRate(e.addr || o.address) : 0, assumed = cur === "MYR" && !lr0 && !/SINGAPORE/i.test(String(e.addr || o.address || "")), lr = lr0 || (assumed ? 20 : 0);   // no address on the order: JB rate (PowerPro's local deliveries are JB)
    const budget = lr && e.ours ? Math.ceil(e.ours / 2) * lr : null, over = !!(ls.length && budget != null && cost > budget + 0.01);
    if (over) flags.push("Above our delivery budget: RM" + cost + " vs RM" + budget + " (" + Math.ceil(e.ours / 2) + " lot x RM" + lr + ")");
    if (!ls.length && e.date && e.date < new Date(Date.now() + 8 * 3600e3 - 21 * 864e5).toISOString().slice(0, 10)) flags.push("Delivered " + dmy(e.date) + ", not on any PowerPro invoice yet");
    return { inv: k, customer: e.customer, date: e.date, ours: e.ours, pp: ls.length ? pp : null, cost: ls.length ? cost : null, perCtn: ls.length && e.ours ? Math.round(cost / e.ours * 100) / 100 : null,
      cur, sale, budget, over, assumed, budgetPerCtn: budget != null && e.ours ? Math.round(budget / e.ours * 100) / 100 : null, pct: ls.length && sale && cur === "MYR" ? Math.round(cost / sale * 1000) / 10 : null, ppInv, flags, billed: !!ls.length };
  });
  const known: Record<string, number> = {}; rows.forEach((r) => { known[r.inv] = 1; });
  const extras: Row[] = L.filter((l) => !l.inv || !known[l.inv]).map((l) => ({ pp: l.pp || "", date: l.dateIso, line: String(l.line || "").slice(0, 200), inv: l.inv, qty: l.qty, unit: l.unit, rate: l.rate, amt: l.amt, file: l.file || "",
    gst: !l.inv && /\bGST\b/i.test(String(l.line || "")), storage: !l.inv && /\bSTORAGE\b/i.test(String(l.line || "")),
    flag: !l.inv ? (/\bGST\b/i.test(String(l.line || "")) ? "Singapore GST (check against the rule: 14% of the value over the first 500 per box)" : /\bSTORAGE\b/i.test(String(l.line || "")) ? "Monthly storage rental (fixed), kept apart from delivery cost" : "Extra charge, not for one order") : "No PowerPro delivery in the app for " + l.inv }));   // 31 Dec (Alfred: "220 is monthly rental of storage")
  return { rows, extras, usual };
}
/* 21 Dec (Alfred: "a number in the app showing me the current stock value. cost. ... how much i can get from my current stock. profit cost value delivery
   and etc. if i sell all of them my est profit is how much"). Managers only. Prices and loaded costs come ONLY from the master sheet 'BEKU Prices'
   (Malaysia rows, copied read-only by Apps Script V140 to config 'prices'). App products match the sheet by name, and the carton by its pieces:
   12 = spec A, 6 individual = B, others by the sheet's pieces per carton. Anything that does not match, or has no price or cost, is listed as not counted.
   Cost per piece = cake_RM_pc (ingredients + 15% misc + 5% handling) + packaging_RM_pc. Delivery = our rule (JB RM20 per 2 cartons = RM10 a carton)
   or PowerPro's real average per carton from their invoices. The page picks the tier and the delivery basis and adds up. */
const TIER_NAMES: Record<string, string> = { dist: "Distributor", food: "F&B", event: "Wholesale & events" };
const pvKey = (n: unknown) => String(n || "").toLowerCase().replace(/gingerbread\s*man/g, "gingerbreadman").replace(/\((individual|fruit series|retail)\)/g, " ").replace(/\bfruit series\b/g, " ").replace(/\bcake\b/g, " ")
  .replace(/[^a-z]+/g, " ").trim().split(/\s+/).filter(Boolean).sort().join(" ");
async function stockValue(tok: unknown) {
  const u = await user(tok); if (!isMgr(u)) throw new UserErr("Managers only.");
  const [B, C, D, CAT, PR, PC, OR] = await Promise.all([rows("Batches"), rows("Cartons"), rows("Deliveries"), cfg("catalog"), cfg("prices"), cfg("ppcost"), cfg("orders")]);
  const bs = bmapOf(B), today = todayIso(), P: Row[] = PR || [], catalog: Row[] = CAT || [];
  const pl = planAll(D, C, bs), res: Record<string, number> = {};
  Object.keys(pl.per).forEach((id) => (pl.per[id] || []).forEach((l: Row) => { if (l.sku) res[l.sku] = (res[l.sku] || 0) + (+l.fromStock || 0); }));
  const st: Record<string, Row> = {};
  C.forEach((c) => {
    const b = bs[c.batch]; if (!b || b.status === "cancelled" || !b.sku) return;
    if (c.status !== "packed" && c.status !== "picked" && c.status !== "transit") return;
    const e = st[b.sku] = st[b.sku] || { sku: b.sku, bname: b.name || "", ctype: b.ctype || "", packed: 0, picked: 0, transit: 0, expired: 0, hq: 0, wh: 0 };
    if (c.status === "picked") { e.picked++; return; }
    if (c.status === "transit") { e.transit++; return; }
    if (String(b.bestBefore) < today) { e.expired++; return; }
    e.packed++; if (isWh(locName(c.location))) e.wh++; else e.hq++;
  });
  const out = Object.keys(st).map((sku) => {
    const e = st[sku], ci = catalog.find((x) => x.sku === sku) || {}, name = String(ci.name || e.bname || sku), ct = (ci.ct || []).find((x: Row) => x.t === e.ctype) || (ci.ct || [])[0] || {}, pcs = +ct.pcs || 0;
    const reserved = Math.min(e.packed, res[sku] || 0) + e.picked, free = e.packed - Math.min(e.packed, res[sku] || 0) + e.transit;
    const r: Row = { sku, name, pcs, free, reserved, expired: e.expired, hq: e.hq, wh: e.wh, transit: e.transit, picked: e.picked, pid: "", spec: "", cost: null, price: {}, why: "" };
    if (/^CA-/i.test(sku)) { r.why = "Chaleur retail item, not in the BEKU price sheet"; return r; }
    if (/-RT$/i.test(sku)) { r.why = "Retail pack: no retail price in the BEKU price sheet"; return r; }
    const k = pvKey(name), mine = P.filter((x) => pvKey(x.name) === k);
    if (!mine.length) { r.why = "Not in the BEKU price sheet (no product named like this)"; return r; }
    r.pid = mine[0].id;
    const spec = pcs === 12 ? "A" : pcs === 6 ? "B" : "", rowsS = mine.filter((x) => spec ? x.spec === spec : +x.pcs === pcs);
    if (!rowsS.length) { r.why = "No price for a carton of " + (pcs || "?") + " in the sheet"; return r; }
    r.spec = rowsS[0].spec;
    const c0 = rowsS[0]; if (rowsS.some((x) => x.inc)) { r.why = "Cost marked incomplete in the sheet"; return r; }
    if (c0.cake == null || c0.pkg == null) { r.why = "No cost in the sheet"; return r; }
    const sp = +c0.pcs || pcs; if (sp !== pcs) { r.why = "The sheet has " + sp + " pcs per carton, the app " + pcs; return r; }
    r.cost = Math.round(((+c0.cake || 0) + (+c0.pkg || 0)) * pcs * 100) / 100;
    rowsS.forEach((x) => { if (TIER_NAMES[x.tier] && x.ppc) r.price[x.tier] = Math.round(+x.ppc * pcs * 100) / 100; });
    if (!Object.keys(r.price).length) { r.why = "No price in the sheet"; r.cost = null; }
    r.at = c0.at || "";
    return r;
  }).sort((a, b) => (a.why ? 1 : 0) - (b.why ? 1 : 0) || String(a.name).localeCompare(String(b.name)));
  let actual: Row | null = null;
  try { if (PC && PC.length) { const r = ppCost(D, C, PC, OR || []), my = r.rows.filter((x: Row) => x.billed && x.cur === "MYR" && x.ours), c = my.reduce((a: number, x: Row) => a + (+x.cost || 0), 0), n = my.reduce((a: number, x: Row) => a + x.ours, 0);
    if (n) actual = { perCtn: Math.round(c / n * 100) / 100, orders: my.length, ctns: n }; } } catch { actual = null; }
  return { rows: out, tiers: TIER_NAMES, defTier: "event", rule: { perCtn: 10, text: "our rule: JB RM20 per 2 cartons" }, actual, prices: P.length, pricesAt: P.reduce((a: string, x: Row) => String(x.at || "") > a ? String(x.at) : a, "") };
}
async function monthReport(tok: unknown, ymIn: unknown) {
  const uM = await user(tok);
  const ym = /^\d{4}-\d{2}$/.test(String(ymIn || "")) ? String(ymIn) : todayIso().slice(0, 7), today = todayIso();
  const [B, cs, ds, T, K, CAT, L] = await Promise.all([rows("Batches"), rows("Cartons"), rows("Deliveries"), rows("Transfers"), rows("Checks"), cfg("catalog"),
    sql`select at, who, action, ref, detail from log where left(at, 7) = ${ym} order by (sheet_row < 0), abs(sheet_row)` as unknown as Promise<Row[]>]);
  const bs = bmapOf(B), inM = (v: unknown) => String(v || "").slice(0, 7) === ym;
  const nm = (sku: string) => tc(((CAT as Row[]).find((x) => x.sku === sku) || {}).name || sku);
  const packed: Record<string, number> = {}, sent: Record<string, number> = {}, cust: Record<string, number> = {}, loss: string[] = [];
  cs.forEach((c) => { const b = bs[c.batch]; if (!b) return;
    if (c.status !== "void" && c.photoAt && inM(c.photoAt) && c.photo1) packed[b.sku] = (packed[b.sku] || 0) + 1;
    if ((c.status === "lost" || c.status === "damaged") && inM(c.updatedAt)) loss.push(c.carton + " · " + nm(b.sku) + " · " + c.status);
  });
  const sentDs = ds.filter((d) => d.status === "sent" && inM(d.sentAt));
  const dl = sentDs.map((d) => { const mine = cs.filter((c) => c.delivery === d.id && c.status === "sent"); mine.forEach((c) => { const b = bs[c.batch]; if (!b) return; sent[b.sku] = (sent[b.sku] || 0) + 1; cust[d.customer] = (cust[d.customer] || 0) + 1; });
    return { id: d.id, customer: d.customer, invoice: d.invoice || d.ref || "", date: String(d.sentAt).slice(0, 10), by: d.sentBy || "", n: mine.length, delivered: d.deliveredAt ? String(d.deliveredAt).slice(0, 10) : "" }; })
    .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
  const st: Record<string, number> = {}, exp: string[] = [], loc: Record<string, Record<string, number>> = {};
  cs.forEach((c) => { const b = bs[c.batch]; if (!b || c.status !== "packed" || b.status === "cancelled") return; st[b.sku] = (st[b.sku] || 0) + 1; if (String(b.bestBefore) < today && exp.indexOf(b.batch) < 0) exp.push(b.batch);
    const l = locName(c.location); (loc[l] = loc[l] || {})[b.sku] = (loc[l][b.sku] || 0) + 1; });
  const arr = (o: Record<string, number>) => Object.keys(o).sort().map((k) => ({ name: nm(k), n: o[k] }));
  const label = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][+ym.slice(5, 7) - 1] + " " + ym.slice(0, 4);
  /* unpacked / void: 'unpack' (carton taken out of stock, with reason), 'void' with a transfer ref and "| reason", packing voids per batch, cancelled batches */
  const cname = (cid: string) => { const c = cs.find((x) => x.carton === cid), b = c && bs[c.batch]; return b ? nm(b.sku) : ""; };
  const unpacked: Row[] = [], voids: Row[] = [];
  L.forEach((l) => {
    const at = String(l.at).slice(0, 16), s = String(l.detail || "");
    if (l.action === "unpack") unpacked.push({ at, by: l.who, carton: l.ref, name: cname(String(l.ref)), why: s.replace(/^unpacked:\s*/, "") });
    else if (l.action === "void" && s.indexOf("|") >= 0) { const k = s.indexOf("|"), why = s.slice(k + 1).replace(/^\s*unpacked:\s*/, "").trim(); s.slice(0, k).split(/\s+/).filter(Boolean).forEach((cid) => unpacked.push({ at, by: l.who, carton: cid, name: cname(cid), why: why + " · " + l.ref })); }
    else if (l.action === "void") { const ids = s.split(/\s+/).filter(Boolean); if (ids.length) voids.push({ at, by: l.who, batch: l.ref, n: ids.length, why: "label not used (packing)" }); }
    else if (l.action === "cancel batch") voids.push({ at, by: l.who, batch: l.ref, n: cs.filter((c) => c.batch === l.ref).length, why: "batch cancelled" + (s ? ": " + s : "") });
  });
  /* stock checks finished this month + every correction made on them */
  const checks = K.filter((k) => k.status === "done" && inM(k.doneAt)).sort((a, b) => String(a.doneAt).localeCompare(String(b.doneAt))).map((k) => {
    const done = L.filter((l) => l.ref === k.id && l.action === "stock check done").pop(), m = /^(\d+)\/(\d+)/.exec(String(done ? done.detail : "")) || [];
    const fix = L.filter((l) => l.ref === k.id && /^stock check (swap|found|lost|damaged)/.test(String(l.action))).map((l) => ({ at: String(l.at).slice(0, 16), by: l.who, what: String(l.action).replace(/^stock check /, ""), detail: String(l.detail || "") }));
    return { id: k.id, loc: locName(k.location), at: String(k.doneAt).slice(0, 16), by: k.doneBy, found: m[1] ? +m[1] : null, expected: m[2] ? +m[2] : String(k.expected || "").split(" ").filter(Boolean).length, fixes: fix };
  });
  /* transfers made this month */
  const recv: Record<string, number> = {}; L.forEach((l) => { if (l.action === "transfer receive") recv[l.ref] = (recv[l.ref] || 0) + 1; });
  const trs = T.filter((t) => t.status !== "cancelled" && inM(t.createdAt)).map((t) => {
    const transit = cs.filter((c) => c.delivery === t.id && c.status === "transit").length, miss = String(t.missing || "").split(" ").filter(Boolean).length;
    return { id: t.id, from: t.from, to: t.to, status: t.status, at: String(t.sentAt || t.createdAt).slice(0, 10), n: (recv[t.id] || 0) + transit, received: recv[t.id] || 0, missing: miss };
  });
  /* 21 Dec: PowerPro transport cost (managers only: money) */
  let pp: Row | null = null;
  if (isMgr(uM)) try {
    const [PC, OR] = await Promise.all([cfg("ppcost"), cfg("orders")]), r = ppCost(ds, cs, PC || [], OR || []);
    const rows = r.rows.filter((x: Row) => String(x.date).slice(0, 7) === ym).sort((a: Row, b: Row) => (b.over ? 1 : 0) - (a.over ? 1 : 0) || String(a.date).localeCompare(String(b.date)));   // over budget first (Alfred: "when it went over we need to know which order")
    const my = rows.filter((x: Row) => x.billed && x.cur === "MYR"), sum = (a: Row[], k: string) => Math.round(a.reduce((t, x) => t + (+x[k] || 0), 0) * 100) / 100;
    const tc0 = sum(my, "cost"), to = sum(my, "ours"), ts = sum(my.filter((x: Row) => x.sale), "sale");
    const ex = r.extras.filter((x: Row) => String(x.date).slice(0, 7) === ym);
    pp = { rows, extras: ex, usual: r.usual, total: { cost: tc0, ours: to, budget: sum(my, "budget"), budgetPerCtn: to ? Math.round(sum(my, "budget") / to * 100) / 100 : null, over: rows.filter((x: Row) => x.over).length, perCtn: to ? Math.round(tc0 / to * 100) / 100 : null, sale: ts, pct: ts ? Math.round(sum(my.filter((x: Row) => x.sale), "cost") / ts * 1000) / 10 : null, extra: sum(ex, "amt"),
      other: sum(rows.filter((x: Row) => x.billed && x.cur !== "MYR"), "cost") } };
  } catch { pp = null; }
  return { ym: ym, label: label, pp: pp, packed: arr(packed), sent: arr(sent), customers: Object.keys(cust).sort((a, b) => cust[b] - cust[a]).map((k) => ({ name: k, n: cust[k] })), loss: loss, stock: arr(st), expired: exp, deliveries: sentDs.length,
    deliveryList: dl, unpacked: unpacked, voids: voids, checks: checks, transfers: trs,
    byLoc: Object.keys(loc).sort().map((l) => ({ loc: l, n: Object.keys(loc[l]).reduce((a, k) => a + loc[l][k], 0), items: arr(loc[l]) })) };
}
const WRITES: Record<string, (...a: any[]) => Promise<unknown>> = { scanSave, checkResolve, voidCartons, cancelBatch, pick, unpick, newBatch, cartonUnpack, closeBatch, transferNew, transferCancel, transferUnscan, transferSend, transferClose,
  deliverySend, deliveryConfirm, orderConfirm, dateSet, addressSet, dateConfirm, readyQueue, orderReady, deliveryDelivered, releaseUndo, orderSource,
  checkStart, checkMove, checkFinish, checkCancel, deliveryEdit, deliveryCancel, stickerDone, photo, deliveryPhoto, transferPhoto, draftEdit, invoicePaid, paidRetry };
/* 11 Dec (Alfred: "move all to supabase ... everything within 0.2 s"): new batch and unpack saved here first, same rules and messages as Apps Script. */
// deno-lint-ignore no-explicit-any
async function insRows(tx: any, tab: "cartons" | "batches" | "transfers" | "checks", list: Row[], v: number) {
  const now = new Date(), key = tab === "cartons" ? "carton" : tab === "batches" ? "batch" : "id";
  const got = (await tx`insert into ${tx(tab)} ${tx(list.map((r) => ({ ...r, src_v: v, synced_at: now })))} returning *`) as unknown as Row[];
  for (const r of got) await tx`insert into outbox (tab, key, row) values (${tab}, ${String(r[key])}, ${tx.json(plain(tab, r))})`;
}
async function newBatch(tok: unknown, skuIn: unknown, ctypeIn: unknown, countIn: unknown, madeIn: unknown) {
  const u = await user(tok), CAT: Row[] = (await cfg("catalog")) || [];
  const p = CAT.find((x) => x.sku === skuIn); if (!p) throw new UserErr("Unknown product.");
  const ct = (p.ct || []).find((c: Row) => c.t === ctypeIn); if (!ct) throw new UserErr("Pick a carton type.");
  const count = Math.floor(+(countIn as number));
  if (!(count >= 1 && count <= 200)) throw new UserErr("Number of cartons must be 1 to 200.");
  const today = todayIso(), made = /^\d{4}-\d{2}-\d{2}$/.test(String(madeIn || "")) ? String(madeIn) : today;
  if (made > today) throw new UserErr("Production date cannot be in the future.");
  if (made < addMonths(today, -1)) throw new UserErr("Production date is more than a month ago. Please check.");
  const batch = await sql.begin(async (tx) => {
    const v = Date.now();
    await tx`select pg_advisory_xact_lock(424201)`;   // one new batch at a time (run letter)
    const used = ((await tx`select run from batches where code = ${p.code} and made = ${made}`) as unknown as Row[]).map((r) => String(r.run));
    let run = "A"; while (used.indexOf(run) >= 0) run = String.fromCharCode(run.charCodeAt(0) + 1);
    const id = p.code + "-" + made.slice(2).replace(/-/g, "") + "-" + run, at = stamp();
    await insRows(tx, "batches", [{ batch: id, sku: p.sku, code: p.code, name: p.name, ctype: ct.t, pcs: ct.pcs, cartons: count, made, bestBefore: addMonths(made, 9), run, status: "open",
      createdBy: u.name, createdAt: at, closedBy: "", closedAt: "", packed: "0", voided: "", madeChanged: made !== today ? "yes" : "" }], v);
    const w = Math.max(2, String(count).length), cr: Row[] = [];
    for (let i = 1; i <= count; i++) cr.push({ carton: id + "-" + ("000" + i).slice(-w), batch: id, n: i, of: count, status: "printed", photo1: "", photo2: "", photoBy: "", photoAt: "", location: "HQ Freezer", updatedAt: at, delivery: "", sticker: "" });
    await insRows(tx, "cartons", cr, v);
    await logRow(tx, u.name, "new batch", id, JSON.stringify({ sku: skuIn, ctype: ct.t, count, made }), v);
    return id;
  });
  pullSoon();
  try { return await batchGet(tok, batch); } catch { return { batch }; }   // saved already: never let the page retry on Apps Script
}
async function cartonUnpack(tok: unknown, idIn: unknown, reasonIn: unknown, refIn: unknown) {
  const u = await user(tok); if (!isMgr(u)) throw new UserErr("Managers only.");
  const id = clean(idIn, 40).toUpperCase(), reason = clean(reasonIn, 60) || "other", ref = clean(refIn, 60), why = "unpacked: " + reason + (ref ? " · " + ref : "");
  const r = await sql.begin(async (tx) => {
    const v = Date.now();
    const c = ((await tx`select * from cartons where carton = ${id} for update`) as unknown as Row[])[0]; if (!c) throw new UserErr("Carton not found.");
    if (c.status === "transit") {
      const t = ((await tx`select * from transfers where id = ${String(c.delivery)} for update`) as unknown as Row[])[0];
      if (!t || t.status !== "sent") throw new UserErr("Only a carton on a transfer that is being received can be unpacked here.");
      await setRow(tx, "cartons", id, { status: "void", location: t.to, delivery: "", updatedAt: stamp() }, v);
      await logRow(tx, u.name, "void", String(t.id), id + " | " + why, v);
      return { transfer: String(t.id) };
    }
    if (c.status !== "packed" || c.delivery) throw new UserErr(id + " is " + c.status + (c.delivery ? " (" + c.delivery + ")" : "") + ". Only a packed carton on a shelf can be unpacked.");
    await setRow(tx, "cartons", id, { status: "void", updatedAt: stamp() }, v);
    await logRow(tx, u.name, "unpack", id, why + " · at " + locName(c.location), v);
    return { transfer: "" };
  });
  pullSoon();
  if (!r.transfer) return { ok: true, carton: id };
  try { return { ok: true, carton: id, transfer: r.transfer, info: await transferGet(tok, r.transfer) }; } catch { return { ok: true, carton: id, transfer: r.transfer }; }
}
/* 11 Dec: close batch and transfers saved here first. The WhatsApp report / transfer PDF are made by Apps Script from an outbox 'job' row,
   which it runs right after copying the rows into the sheet (seconds later, in the background). */
// deno-lint-ignore no-explicit-any
async function jobRow(tx: any, job: Row) { await tx`insert into outbox (tab, key, row) values ('job', ${String(job.job)}, ${tx.json(job)})`; }
const isPk = (c: Row) => c.status === "packed" || c.status === "picked" || c.status === "sent" || c.status === "transit";
async function closeBatch(tok: unknown, idIn: unknown, voidRest: unknown) {
  const u = await user(tok), id = String(idIn);
  const r = await sql.begin(async (tx) => {
    const v = Date.now();
    const b = ((await tx`select * from batches where batch = ${id} for update`) as unknown as Row[])[0]; if (!b) throw new UserErr("Batch not found.");
    let cs = (await tx`select * from cartons where batch = ${id} order by sheet_row nulls last, n for update`) as unknown as Row[];
    const open = cs.filter((c) => !isPk(c) && c.status !== "void");
    if (open.length && !voidRest) return { needConfirm: true, missing: open.map((c) => ({ carton: c.carton, n: Number(c.n), status: c.status })) };
    for (const c of open) await setRow(tx, "cartons", c.carton, { status: "void", updatedAt: stamp() }, v);
    cs = (await tx`select * from cartons where batch = ${id} order by sheet_row nulls last, n`) as unknown as Row[];
    const packed = cs.filter(isPk).length;
    if (!packed) throw new UserErr("No carton has a photo yet.");
    const voided = cs.filter((c) => c.status === "void").map((c) => String(Number(c.n))).join(" ");
    await setRow(tx, "batches", id, { status: "closed", closedBy: u.name, closedAt: stamp(), packed: String(packed), voided }, v);
    await logRow(tx, u.name, "close batch", id, JSON.stringify({ packed, voided }), v);
    await jobRow(tx, { job: "batchClosed", batch: id, by: u.name });
    return { b, cs, packed };
  });
  if ((r as Row).needConfirm) return r;
  pullSoon();
  const { b, cs, packed } = r as Row;
  const pk = (cs as Row[]).filter(isPk), vd = (cs as Row[]).filter((c) => c.status === "void"), people: Row = {};
  pk.forEach((c) => { if (c.photoBy) people[c.photoBy] = 1; });
  const times = pk.map((c) => String(c.photoAt || "")).filter(Boolean).sort(), hm = (x: string) => x ? x.slice(11, 16) : "";
  const text = ["🧊 *BEKU PACKING DONE* ✅", "*" + tc(b.name) + "* · batch " + b.batch,
    packed + " " + b.ctype + " packed" + (vd.length ? " (" + vd.map((c) => String(Number(c.n))).join(", ") + " void)" : "") + " · " + packed + "/" + packed + " photos",
    "Made " + dmy(String(b.made)) + " · Best before " + dmy(String(b.bestBefore)),
    "By " + (Object.keys(people).map(tc).join(", ") || tc(u.name)) + (times.length ? " · " + hm(times[0]) + "–" + hm(times[times.length - 1]) : ""),
    "Closed by " + tc(u.name), "Photos: link in the group post"].join("\n");
  return { closed: true, packed, report: text, queued: true, wa: "https://wa.me/?text=" + encodeURIComponent(text) };
}
async function transferNew(tok: unknown, fromIn: unknown, toIn: unknown) {
  const u = await user(tok), from = locName(clean(fromIn, 60)), to = locName(clean(toIn, 60));
  if (from.toUpperCase() === to.toUpperCase()) throw new UserErr("From and To are the same place.");
  const id = await sql.begin(async (tx) => {
    const v = Date.now();
    await tx`select pg_advisory_xact_lock(424202)`;   // one new transfer at a time (number)
    const pre = "T" + todayIso().slice(2).replace(/-/g, "") + "-";
    const n = Number(((await tx`select coalesce(max(nullif(regexp_replace(substr(id, ${pre.length + 1}), '[^0-9]', '', 'g'), '')::int), 0) as n from transfers where id like ${pre + "%"}`) as unknown as Row[])[0].n) + 1, tid = pre + ("0" + n).slice(-2);   // 18 Dec: highest number + 1 (a count repeats a number after a row is removed)
    await insRows(tx, "transfers", [{ id: tid, from, to, status: "loading", createdBy: u.name, createdAt: stamp(), sentBy: "", sentAt: "", receivedBy: "", receivedAt: "", missing: "", note: "" }], v);
    await logRow(tx, u.name, "transfer new", tid, from + " → " + to, v);
    return tid;
  });
  pullSoon();
  try { return await transferGet(tok, id); } catch { return { id }; }
}
async function transferCancel(tok: unknown, idIn: unknown) {
  const u = await user(tok), id = String(idIn);
  const n = await sql.begin(async (tx) => {
    const v = Date.now();
    const t = ((await tx`select * from transfers where id = ${id} for update`) as unknown as Row[])[0]; if (!t) throw new UserErr("Transfer not found.");
    if (t.status !== "loading") throw new UserErr("Only a transfer that is still loading can be cancelled.");
    const cs = (await tx`select carton from cartons where delivery = ${id} and status = 'transit' order by sheet_row nulls last for update`) as unknown as Row[];
    for (const c of cs) await setRow(tx, "cartons", c.carton, { status: "packed", delivery: "", updatedAt: stamp() }, v);
    await setRow(tx, "transfers", id, { status: "cancelled", note: "cancelled by " + u.name + " " + stamp().slice(0, 16) }, v);
    await logRow(tx, u.name, "transfer cancel", id, cs.length + " carton(s) back on shelf", v);
    return cs.length;
  });
  pullSoon();
  return { cancelled: true, back: n };
}
async function transferUnscan(tok: unknown, idIn: unknown, cidIn: unknown) {
  const u = await user(tok), id = String(idIn), cid = String(cidIn);
  await sql.begin(async (tx) => {
    const v = Date.now();
    const t = ((await tx`select * from transfers where id = ${id} for update`) as unknown as Row[])[0]; if (!t || t.status !== "loading") throw new UserErr("This transfer cannot be changed.");
    const c = ((await tx`select carton from cartons where carton = ${cid} and delivery = ${id} and status = 'transit' for update`) as unknown as Row[])[0]; if (!c) throw new UserErr("Carton not in this transfer.");
    await setRow(tx, "cartons", cid, { status: "packed", delivery: "", updatedAt: stamp() }, v);
    await logRow(tx, u.name, "transfer unload", id, cid, v);
  });
  pullSoon();
  try { return await transferGet(tok, id); } catch { return { id }; }
}
async function transferSend(tok: unknown, idIn: unknown) {
  const u = await user(tok), id = String(idIn);
  await sql.begin(async (tx) => {
    const v = Date.now();
    const t = ((await tx`select * from transfers where id = ${id} for update`) as unknown as Row[])[0]; if (!t || t.status !== "loading") throw new UserErr("This transfer is already sent.");
    const n = Number(((await tx`select count(*)::int as n from cartons where delivery = ${id}`) as unknown as Row[])[0].n); if (!n) throw new UserErr("No cartons loaded yet.");
    await setRow(tx, "transfers", id, { status: "sent", sentBy: u.name, sentAt: stamp() }, v);
    await logRow(tx, u.name, "transfer send", id, n + " cartons", v);
    await jobRow(tx, { job: "transferSent", id, by: u.name });
  });
  pullSoon();
  try { return await transferGet(tok, id); } catch { return { id }; }
}
async function transferClose(tok: unknown, idIn: unknown, noteIn: unknown) {
  const u = await user(tok), id = String(idIn);
  await sql.begin(async (tx) => {
    const v = Date.now();
    const t = ((await tx`select * from transfers where id = ${id} for update`) as unknown as Row[])[0];
    if (t && t.status === "received") return;   // 18 Dec: already closed (the app closes a fully received transfer by itself)
    if (!t || t.status !== "sent") throw new UserErr("Only a sent transfer can be closed.");
    const miss = ((await tx`select carton from cartons where delivery = ${id} and status = 'transit' order by sheet_row nulls last`) as unknown as Row[]).map((c) => String(c.carton));
    await setRow(tx, "transfers", id, { status: "received", receivedBy: u.name, receivedAt: stamp(), missing: miss.join(" "), note: clean(noteIn || "", 300) }, v);
    await logRow(tx, u.name, "transfer close", id, miss.length + " missing", v);
    await jobRow(tx, { job: "transferClosed", id, by: u.name });
  });
  pullSoon();
  try { return await transferGet(tok, id); } catch { return { id, status: "received" }; }
}
/* 11 Dec: the last read screens, same answers as Apps Script */
async function catalog() { return ((await cfg("catalog")) || []).map((p: Row) => ({ sku: p.sku, code: p.code, name: p.name, fam: p.fam, ct: p.ct, cust: p.private || "" })); }
async function prints(tok: unknown) {
  await user(tok);
  return (await rows("Prints")).slice(-150).reverse().map((p) => ({ at: p.at, who: p.who, batch: p.batch, name: p.name, kind: p.kind, count: +p.count, cartons: /^\d+$/.test(String(p.cartons)) ? +p.cartons : p.cartons }));
}
async function deliveryHistory(tok: unknown, fromIn: unknown, toIn: unknown, custIn: unknown, qIn: unknown) {
  await user(tok);
  const [B, cs, ds] = await Promise.all([rows("Batches"), rows("Cartons"), rows("Deliveries")]), bs = bmapOf(B);
  const to = isoOf(toIn) || todayIso(), from = isoOf(fromIn) || addDays(to, -30);
  const customer = String(custIn || "").trim().toUpperCase(), q = String(qIn || "").trim().toUpperCase();
  const list = ds.filter((d) => d.status === "sent").filter((d) => { const day = String(d.sentAt).slice(0, 10); return day >= from && day <= to; })
    .filter((d) => !customer || String(d.customer).toUpperCase() === customer)
    .map((d) => deliveryInfo(d, cs, bs))
    .filter((i: Row) => !q || [i.customer, i.invoice, i.ref, i.id].concat(...i.lines.map((l: Row) => l.cartons.map((c: Row) => c.carton + " " + c.batch))).join(" ").toUpperCase().indexOf(q) >= 0)
    .sort((a: Row, b: Row) => String(b.sentAt).localeCompare(String(a.sentAt)));
  const cust: Record<string, number> = {}; ds.forEach((d) => { if (d.status === "sent" && d.customer) cust[String(d.customer)] = 1; });
  return { from, to, list: list.slice(0, 300), more: list.length > 300, deliveries: list.length, cartons: list.reduce((a: number, i: Row) => a + i.count, 0), customers: Object.keys(cust).sort() };
}
/* 11 Dec (Alfred): orange stickers at PowerPro. Same product (and carton type) with more than one made date: the cartons of the
   OLDEST date get 1 orange sticker (take first). 30+ days after production: 2 orange stickers. Retail products: on hold, no rule yet.
   Carton.sticker = '<n> <stamp>' (n stickers put on); an older plain stamp counts as 1. */
const stickHave = (s: unknown) => { const v = String(s || "").trim(); return !v ? 0 : /^2 /.test(v) ? 2 : 1; };
function stickerMap(C: Row[], bs: Record<string, Row>, CAT: Row[]) {
  const today = todayIso(), groups: Record<string, Row[]> = {}, out: Record<string, { need: number; why: string }> = {};
  const pc = (sku: string) => CAT.find((x) => x.sku === sku);
  C.forEach((c) => { const b = bs[c.batch]; if (c.status !== "packed" || !b || b.status === "cancelled" || !isWh(locName(c.location)) || isRetail(pc(b.sku) || b)) return;
    const k = b.sku + "|" + b.ctype; (groups[k] = groups[k] || []).push(c); });
  Object.keys(groups).forEach((k) => {
    const g = groups[k], dates = Array.from(new Set(g.map((c) => isoOf(bs[c.batch].made)).filter(Boolean))).sort();
    g.forEach((c) => { const m = isoOf(bs[c.batch].made);
      if (m && addDays(m, OLD_DAYS) < today) out[c.carton] = { need: 2, why: "30+ days since made" };
      else if (dates.length > 1 && m === dates[0]) out[c.carton] = { need: 1, why: "oldest date of " + dates.length };
    });
  });
  return out;
}
const daysTo = (iso: string) => Math.round((Date.parse(iso) - Date.parse(todayIso())) / 86400000);
async function stickerList(tok: unknown) {
  await user(tok);
  const [B, C, CAT] = await Promise.all([rows("Batches"), rows("Cartons"), cfg("catalog")]), bs = bmapOf(B), M = stickerMap(C, bs, CAT || []);
  const list = C.filter((c) => M[c.carton] && M[c.carton].need > stickHave(c.sticker)).map((c) => { const b = bs[c.batch];
      return { carton: c.carton, name: tc(b.name), ctype: b.ctype, made: dmy(isoOf(b.made)), bb: dmy(String(b.bestBefore)), left: daysTo(String(b.bestBefore)), need: M[c.carton].need, have: stickHave(c.sticker), why: M[c.carton].why }; })
    .sort((a, b) => b.need - a.need || a.name.localeCompare(b.name) || a.carton.localeCompare(b.carton));
  return { list, rule: "1 orange = oldest date when a product has more than one date · 2 orange = 30+ days since made" };
}
/* 18 Dec (Alfred: "run a full audit ... prevent issue from happening"): one list of things that have gone wrong or got stuck, for the managers'
   home page. Problems are found here so nobody has to notice them by chance (the Deliveries copy failed for 16 hours on 17-18 Dec unseen). */
async function health(tok: unknown) {
  const u = await user(tok); if (!isMgr(u)) return { items: [] };
  const out: Row[] = [], add = (level: string, text: string, link = "") => out.push({ level, text, link });
  const H = (await cfg("health")) || {};
  if (H.sync && H.sync.ok === false) add("red", "Copy between the sheet and the app is failing since " + String(H.sync.since || H.sync.at).slice(0, 16) + ": " + String(H.sync.detail || "").slice(0, 200) + ". Screens may show old data. Tell Claude.");
  /* the sheet job says "still running" once an hour (Apps Script V134). Nothing for 100 minutes = the job itself has stopped (script blocked, Google account, quota) */
  if (H.sync && H.sync.ok !== false && H.sync.sent) { const t = Date.parse(String(H.sync.sent).replace(" ", "T") + "Z"); if (t && Date.now() + 8 * 3600e3 - t > 100 * 60000) add("red", "The job that copies between the sheet and the app has not run since " + String(H.sync.sent).slice(0, 16) + ". Orders from the bot, PowerPro photos and WhatsApp reports are not moving. Tell Claude."); }
  if (H.check && H.check.ok === false && String(H.check.at || "") >= stamp().slice(0, 10)) add("orange", "Last night's sheet vs app check found differences (" + String(H.check.detail || "").slice(0, 200) + "). They were re-sent; tell Claude if this shows again tomorrow.");
  const [D, T, K, ob, pk] = await Promise.all([rows("Deliveries"), rows("Transfers"), rows("Checks"),
    sql`select count(*)::int n, min(at) a from outbox where not done and at < now() - interval '15 minutes'`,
    sql`select c.carton, c.status, d.id, d.status ds from cartons c join deliveries d on d.id = c.delivery where (c.status = 'picked' and d.status <> 'open') or (c.status = 'sent' and d.status = 'open')`]);
  const o = (ob as unknown as Row[])[0]; if (o && o.n) add("red", o.n + " save(s) made in the app have not reached the sheet for over 15 minutes. Tell Claude.");
  const today = todayIso(), ago = (n: number) => new Date(Date.now() + 8 * 3600e3 - n * 864e5).toISOString().slice(0, 10);
  const seen: Record<string, string> = {};
  D.forEach((d) => {
    if (d.status === "cancelled" || d.parent || !String(d.invoice || "")) return; const k = String(d.invoice).toUpperCase();
    if (seen[k]) add("red", k + " has two orders in the app (" + seen[k] + " and " + d.id + "). One is a duplicate: cancel it.", "#send/" + encodeURIComponent(d.id)); else seen[k] = d.id;
  });
  D.filter((d) => d.status === "sent" && !d.deliveredAt && String(d.sentAt || "").slice(0, 10) <= ago(3)).forEach((d) =>
    add("orange", (d.invoice || d.ref || d.id) + " · " + tc(d.customer) + ": sent " + dmy(String(d.sentAt).slice(0, 10)) + " but never marked delivered.", "#send/" + encodeURIComponent(d.id)));
  D.filter((d) => d.status === "open" && d.releasedAt && !d.deliveredAt && d.deliveryDate && isoOf(d.deliveryDate) && isoOf(d.deliveryDate) < ago(1)).forEach((d) =>
    add("orange", (d.invoice || d.ref || d.id) + " · " + tc(d.customer) + ": released to PowerPro for " + dmy(isoOf(d.deliveryDate)) + ", no delivery photo yet.", "#send/" + encodeURIComponent(d.id)));
  T.filter((t) => t.status === "sent" && String(t.sentAt || "").slice(0, 10) <= ago(1)).forEach((t) => add("orange", t.id + " (" + t.from + " → " + t.to + ") still on the way since " + dmy(String(t.sentAt).slice(0, 10)) + ". Scan the cartons in, then close it.", "#move/" + encodeURIComponent(t.id)));
  K.filter((k) => k.status === "open" && String(k.startedAt || "").slice(0, 10) < today).forEach((k) => add("orange", "Stock check " + k.id + " (" + locName(k.location) + ") is still open since " + dmy(String(k.startedAt).slice(0, 10)) + ". Finish or cancel it.", "#check/" + encodeURIComponent(k.id)));
  (pk as unknown as Row[]).forEach((c) => add("orange", c.carton + " is " + c.status + " on " + c.id + ", which is " + c.ds + ". Tell Claude.", "#carton/" + encodeURIComponent(c.carton)));
  /* 18 Dec (Fascination L1): a PowerPro photo for a lot due later is held by Apps Script (V135), not closed. Show it until the lot is sent or cancelled. */
  const held = (await sql`select ref, max(detail) detail from log where action = 'delivery photo held' group by ref`) as unknown as Row[];
  held.forEach((l) => { const d = D.find((x) => x.id === l.ref); if (d && d.status === "open") add("orange", (d.ref || d.id) + " · " + tc(d.customer) + ": PowerPro sent a delivery photo naming this lot, but it is due " + (d.deliveryDate ? dmy(isoOf(d.deliveryDate)) : "later") + ". Nothing was taken. If it really went early, mark it delivered by hand.", "#send/" + encodeURIComponent(d.id)); });
  /* 21 Dec: the delivery address changed after the order went to PowerPro: PowerPro has the old one in the release message */
  const adr = (await sql`select ref, max(at) at from log where action in ('address set', 'address changed after release') group by ref`) as unknown as Row[];
  adr.forEach((l) => { const d = D.find((x) => x.id === l.ref); if (d && d.status === "open" && d.releasedAt && String(l.at) > String(d.releasedAt)) add("orange", (d.ref || d.id) + " · " + tc(d.customer) + ": the delivery address changed after the release to PowerPro. Tell PowerPro the new address: " + String(d.address || "").slice(0, 120), "#send/" + encodeURIComponent(d.id)); });
  try { const [PC, OR, C2] = await Promise.all([cfg("ppcost"), cfg("orders"), rows("Cartons")]); if (PC && PC.length) { const r = ppCost(D, C2, PC, OR || []), from = ago(45);
    r.rows.filter((x: Row) => x.flags.length && String(x.date) >= from).forEach((x: Row) => add("orange", "PowerPro transport " + x.inv + " · " + tc(x.customer) + ": " + x.flags.join("; ") + ".", "#report/" + String(x.date).slice(0, 7)));
    r.extras.filter((x: Row) => String(x.date) >= from && !x.gst && !x.storage).forEach((x: Row) => add("orange", "PowerPro " + x.pp + ": " + x.flag + " (" + x.line.slice(0, 60) + ", RM" + x.amt + ").", "#report/" + String(x.date).slice(0, 7))); } } catch { /* */ }
  return { items: out.slice(0, 30) };
}
/* 19 Dec (Alfred: "let me see who did what action too in the app. if claude do it, then claude, if log in do it, then log in person name"):
   the Log rows (plus sticker prints) for one order / batch / carton / transfer / stock check, for anyone signed in; with no ref, the latest rows
   for everything (managers only, page Menu > Activity). The page turns the name into "Claude" for the bot, the sheet jobs and Claude's own fixes. */
const ACT_HIDE = ["sign in", "sign in (from CA app)", "key set", "bot key queued", "paid queued"];
async function activity(tok: unknown, refIn: unknown, beforeIn: unknown) {
  const u = await user(tok), mgr = isMgr(u), ref = String(refIn ?? "").trim().toUpperCase().replace(/[^A-Z0-9 .\-]/g, "").slice(0, 40);
  const hide = mgr ? ["sign in", "sign in (from CA app)"] : ACT_HIDE;
  let L: Row[] = [];
  if (ref) {
    if (ref.length < 4) return { rows: [] };
    const refs = [ref];
    if (/^D\d{6}-\d+$/.test(ref)) {
      const d = ((await sql`select invoice, ref from deliveries where id = ${ref}`) as unknown as Row[])[0];
      if (d) [d.invoice, d.ref].forEach((x) => { const k = String(x || "").trim().toUpperCase(); if (k.length >= 4 && !refs.includes(k)) refs.push(k); });
    }
    const cm = /^([A-Z0-9]+-\d{6}-[A-Z])-(\d+)$/.exec(ref), bat = cm ? cm[1] : /^[A-Z0-9]+-\d{6}-[A-Z]$/.test(ref) ? ref : "";
    const likes = refs.map((r) => "%" + r + "%");
    L = (await sql`select at, who, action, ref, detail from log where (upper(ref) = any(${refs}) or upper(ref) like ${ref + "-%"} or upper(detail) like any(${likes})
      or (${cm ? bat : "-"} <> '-' and upper(ref) = ${cm ? bat : "-"} and action in ('new batch', 'close batch', 'cancel batch', 'batch retake', 'batch fix', 'repack')))
      and not (action = any(${hide})) order by at desc limit 400`) as unknown as Row[];
    if (bat) {
      const P = (await sql`select at, who, kind, count, cartons from prints where upper(batch) = ${bat} order by at desc limit 50`) as unknown as Row[];
      P.filter((p) => !cm || /^all/i.test(String(p.cartons)) || +p.cartons === +cm[2]).forEach((p) => L.push({ at: p.at, who: p.who, action: p.kind === "reprint" ? "reprint" : "printed", ref: bat, detail: /^all/i.test(String(p.cartons)) ? "all cartons" : "carton " + p.cartons }));
      L.sort((a, b) => String(b.at).localeCompare(String(a.at)));
    }
  } else {
    if (!mgr) return { rows: [], mgr: false };
    const before = /^\d{4}-\d\d-\d\d[ T]\d\d:\d\d(:\d\d)?$/.test(String(beforeIn || "")) ? String(beforeIn).replace("T", " ") : "9999";
    L = (await sql`select at, who, action, ref, detail from log where at < ${before} and not (action = any(${hide})) order by at desc limit 300`) as unknown as Row[];
  }
  return { mgr, rows: L.map((l) => ({ at: String(l.at || "").slice(0, 16), who: String(l.who || ""), action: String(l.action || ""), ref: String(l.ref || ""), detail: String(l.detail || "").slice(0, 240) })) };
}
const READS: Record<string, (...a: any[]) => Promise<unknown>> = { health, activity, stock, stockValue, batches, batchGet, carton, deliveries, toMake, transfers, transferGet, checkStatus, checkGet, scanCheck, ordersToPack, ordersNew, deliveryGet, whOverview, monthReport, catalog, prints, deliveryHistory, stickerList, photoData, deliveryPhotoData, transferPhotoData, draftsToCheck, me };
/* shadow mode: the page sends whether the Supabase answer matched the Apps Script one */
/* 11 Dec (Alfred: "move all to supabase ... everything within 0.2 s"): order / delivery buttons saved here first, same rules and messages as Apps Script.
   WhatsApp messages and the PowerPro release go to the outbox as jobs ('notify' = Apps Script notify_ with these arguments, 'release' = release_),
   which Apps Script runs right after copying the rows into the sheet. A new delivery for an order is still made by Apps Script (same numbering as the order sync). */
// deno-lint-ignore no-explicit-any
async function delLock(tx: any, id: string): Promise<Row> { const d = ((await tx`select * from deliveries where id = ${id} for update`) as unknown as Row[])[0]; if (!d) throw new UserErr("Delivery not found."); return d; }
const refOf = (d: Row) => String(d.invoice || d.ref || "");
async function deliverySend(tok: unknown, idIn: unknown, force: unknown) {
  const u = await user(tok), id = String(idIn);
  const r = await sql.begin(async (tx) => {
    const v = Date.now(), d = await delLock(tx, id);
    if (d.status !== "open") throw new UserErr("This delivery is already " + d.status + ".");
    await tx`select carton from cartons where delivery = ${id} and status = 'picked' for update`;   // no pick / unpick in between
    const C = await rows("Cartons"), B = await rows("Batches"), bs = bmapOf(B);
    const cs = C.filter((c) => c.delivery === id && c.status === "picked");
    const hasSample = String(d.need || "").indexOf('"sample":true') >= 0;
    if (!cs.length && !hasSample) throw new UserErr("No cartons scanned yet.");
    if (!d.photo) throw new UserErr("Take the dispatch photo first.");
    if (d.need && !d.confirmedAt) throw new UserErr("Confirm the order first.");
    { const par0 = d.parent ? (await rows("Deliveries")).find((x) => x.id === d.parent) : null; if (custHoldOf((await cfg("orders")) || [], String(par0 ? par0.invoice || "" : d.invoice || d.ref || ""))) throw new UserErr(HOLD_WHY); }
    const pre = deliveryInfo(d, C, bs);
    if (!pre.complete && !force) return { short: pre.need.filter((i: Row) => i.got !== i.n).map((i: Row) => tc(i.name) + ": " + i.got + " of " + i.n).concat(pre.extra.length ? [pre.extra.length + " carton(s) not in the order"] : []) } as Row;
    const at = stamp(), ch: Row = { status: "sent", cartons: cs.length, sentBy: u.name, sentAt: at }; if (!d.packedAt) ch.packedAt = at;
    for (const c of cs) await setRow(tx, "cartons", c.carton, { status: "sent", location: d.customer, updatedAt: at }, v);
    await setRow(tx, "deliveries", id, ch, v);
    const C2 = C.map((c) => c.delivery === id && c.status === "picked" ? Object.assign({}, c, { status: "sent", location: d.customer }) : c);
    const info = deliveryInfo(Object.assign({}, d, ch), C2, bs);
    const bl: Record<string, string> = {}; info.lines.forEach((l: Row) => l.cartons.forEach((c: Row) => { bl[c.batch] = c.bestBefore; }));
    const uniq = (a: string[]) => a.filter((x, i) => a.indexOf(x) === i);
    const CAT: Row[] = (await cfg("catalog")) || [];
    const text = ["📦 *ORDER PACKED & SENT* – " + (refOf(d) || id), "Customer: *" + d.customer + "*" + (info.ddDmy ? "\nDelivery date: " + info.ddDmy : "")]
      .concat([""], info.lines.map((l: Row) => "• *" + tc(l.name) + "* × " + l.n + " " + l.ctype + uniq(l.cartons.map((c: Row) => c.batch)).map((bt) => { const cc = l.cartons.filter((c: Row) => c.batch === bt); return "\n   batch " + bt + " (BB " + cc[0].bestBefore + ") – carton " + cc.map((c: Row) => c.carton.split("-").pop()).join(", "); }).join("")))
      .concat(info.samples.map((x: Row) => "• *Sample box* (4 pcs)" + (x.detail ? ": " + x.detail : "")))
      .concat(info.need.length && !info.complete ? ["", "⚠️ Not matching the order: " + info.need.filter((i: Row) => i.got !== i.n).map((i: Row) => tc(i.name) + " " + i.got + "/" + i.n).concat(info.extra.length ? [info.extra.length + " extra carton(s)"] : []).join(", ")] : [])
      .concat(["", (cs.length ? "Total " + cs.length + " carton" + (cs.length > 1 ? "s" : "") : "Sample box only") + " · by " + tc(u.name) + " · " + at.slice(0, 16), "Ref " + id]).join("\n");
    const cust = ["Hi! Your beku° order" + (refOf(d) ? " *" + refOf(d) + "*" : "") + " is on the way 🚚", ""]
      .concat(info.lines.map((l: Row) => "• " + tc(l.name) + " × " + l.n + " " + l.ctype))
      .concat(info.samples.map((x: Row) => "• Sample box" + (x.detail ? ": " + x.detail : "")))
      .concat(["", (info.ddDmy ? "Delivery date: " + info.ddDmy + "\n" : "") + "Photo: your cartons at dispatch" + (info.lines.length && info.lines.every((l: Row) => (CAT.find((x) => x.name === l.name) || {}).ambient) ? " (store in a cool, dry place)." : " (keep frozen at -18°C on arrival)."), "Thank you! – beku°"]).join("\n");
    await jobRow(tx, { job: "notify", a: ["delivery", refOf(d) || id, d.customer, text, cs.map((c) => c.carton).join(" "), Object.keys(bl).join(" "), d.photo, d.group ? cust : "", d.group || ""] });
    await logRow(tx, u.name, "send delivery", id, cs.length + " cartons", v);
    return { text } as Row;
  });
  if (r.short) return r;
  pullSoon();
  return { sent: true, info: await deliveryGet(tok, id), report: r.text, queued: true, wa: "https://wa.me/?text=" + encodeURIComponent(r.text) };
}
// deno-lint-ignore no-explicit-any
async function confirmTx(tx: any, u: { name: string }, id: string) {
  const v = Date.now(), d = await delLock(tx, id);
  if (d.status !== "open") throw new UserErr("This delivery is already " + d.status + ".");
  const [D, C, B] = await Promise.all([rows("Deliveries"), rows("Cartons"), rows("Batches")]), bs = bmapOf(B);
  if (d.confirmedAt) return deliveryInfo(d, C, bs);
  const at = stamp(), ch: Row = { confirmedBy: u.name, confirmedAt: at }; if (!d.dateOk && isoOf(d.deliveryDate)) ch.dateOk = "auto " + at;
  const D2 = D.map((x) => x.id === id ? Object.assign({}, x, ch) : x), plan: Row[] = planAll(D2, C, bs).per[id] || [];
  ch.plan = JSON.stringify(plan);
  await setRow(tx, "deliveries", id, ch, v);
  const d2 = Object.assign({}, d, ch), info = deliveryInfo(d2, C, bs);
  const text = ["✅ *ORDER CONFIRMED* – " + (refOf(d) || id), "Customer: *" + d.customer + "*" + (info.ddDmy ? "\nDelivery date: " + info.ddDmy : ""), ""]
    .concat(plan.map((p) => "• " + tc(p.name) + " × " + p.need + " ctn" + (p.toMake ? " — " + (p.fromStock + p.picked) + " from stock, *" + p.toMake + " to make*" : " — from stock")))
    .concat(info.samples.map((x: Row) => "• Sample box (4 pcs)" + (x.detail ? ": " + x.detail : "")))
    .concat(["", "Confirmed by " + tc(u.name) + " · " + at.slice(0, 16)]).join("\n");
  await jobRow(tx, { job: "notify", a: ["confirm", refOf(d) || id, d.customer, text, "", ""] });
  await logRow(tx, u.name, "confirm order", id, refOf(d), v);
  return info;
}
async function deliveryConfirm(tok: unknown, idIn: unknown) {
  const u = await user(tok), id = String(idIn);
  const info = await sql.begin((tx) => confirmTx(tx, u, id));
  pullSoon(); return info;
}
async function orderConfirm(tok: unknown, keyIn: unknown) {
  const u = await user(tok), key = clean(keyIn, 40);
  const [ORD0, D] = await Promise.all([cfg("orders"), rows("Deliveries")]), ORD: Row[] = ORD0 || [];
  const dr = ORD.find((x) => x.invoice === key || (x.web && x.web === key)); if (dr && dr.draft) throw new UserErr("This invoice is still a draft in Bukku. A manager confirms it with Mark Ready.");
  let d = D.find((x) => x.parent && x.status !== "cancelled" && String(x.ref) === key);
  if (!d) {
    const o = ORD.find((x) => x.invoice === key || (x.web && x.web === key)); if (!o) throw new UserErr("Order " + key + " not found in the order list.");
    d = D.find((x) => x.status !== "cancelled" && (String(x.invoice || x.ref) === o.invoice || (o.web && String(x.invoice || x.ref) === o.web)));
  }
  if (!d) throw new Error("GAS");   // no delivery yet: Apps Script makes it (same numbering as the order sync) and confirms
  const id = String(d.id);
  await sql.begin((tx) => confirmTx(tx, u, id));
  pullSoon();
  const [D2, C, B] = await Promise.all([rows("Deliveries"), rows("Cartons"), rows("Batches")]);
  const plan: Row[] = planAll(D2, C, bmapOf(B)).per[id] || [];
  return { id: id, toMake: plan.reduce((a, p) => a + (+p.toMake || 0), 0), fromStock: plan.reduce((a, p) => a + (+p.fromStock || 0) + (+p.picked || 0), 0) };
}
async function dateSet(tok: unknown, idIn: unknown, dateIn: unknown) {
  const u = await user(tok), id = String(idIn);
  const date = await sql.begin(async (tx) => {
    const v = Date.now(), d = await delLock(tx, id);
    if (d.releasedAt || d.status !== "open") throw new UserErr("Already released / sent.");
    const date = isoOf(dateIn); if (!date) throw new UserErr("Pick a valid date.");
    const old = isoOf(d.deliveryDate);
    await setRow(tx, "deliveries", id, { deliveryDate: date, dateOk: "manual " + stamp() }, v);
    await logRow(tx, u.name, "date set", id, refOf(d) + " " + old + " → " + date, v);
    if (!d.parent && old !== date && /^(INV-\d+|BKW-)/i.test(refOf(d))) await jobRow(tx, { job: "notify", a: ["date", refOf(d), d.customer, date] });
    await jobRow(tx, { job: "release" });
    return date;
  });
  pullSoon();
  return { id: id, deliveryDate: date, dateOk: true };
}
/* 21 Dec (Alfred: "when customer ask for deliver to dif location, should be able to do it. billing and delivery address"): staff pick another delivery
   address for an open order. The bot copies it to the Bukku invoice and Orders col F ('BEKU packing' job kind 'address'); Apps Script V141 keeps the
   staff's address meanwhile (3 days) and otherwise follows col F. */
async function addressSet(tok: unknown, idIn: unknown, addrIn: unknown) {
  const u = await user(tok); if (!canInv(u)) throw new UserErr("Managers only.");
  const id = String(idIn), a = String(addrIn || "").replace(/[ \t]+\n/g, "\n").trim().slice(0, 500);
  if (a.length < 8) throw new UserErr("Type the full delivery address.");
  const r = await sql.begin(async (tx) => {
    const v = Date.now(), d = await delLock(tx, id);
    if (d.status !== "open") throw new UserErr("Already sent.");
    if (String(d.address || "") === a) return { released: !!d.releasedAt };
    await setRow(tx, "deliveries", id, { address: a }, v);
    await logRow(tx, u.name, "address set", id, refOf(d) + " → " + a.slice(0, 200), v);
    if (!d.parent && /^INV-\d+/i.test(refOf(d))) await jobRow(tx, { job: "notify", a: ["address", refOf(d), d.customer, a] });
    return { released: !!d.releasedAt };
  });
  pullSoon();
  return { id: id, address: a, released: r.released };
}
/* the customer's known delivery places: same WhatsApp group or same name before " – ", from the bot's orders and our deliveries (newest first) */
const custBase = (c: unknown) => String(c || "").split(/\s[–-]\s/)[0].trim().toLowerCase();
function placesOf(d: Row, D: Row[], ORD: Row[]) {
  const g = String(d.group || ""), b = custBase(d.customer), seen: Record<string, number> = {}, out: Row[] = [];
  const same = (grp: unknown, cust: unknown) => (g && String(grp || "") === g) || (b && custBase(cust) === b);
  const add = (a: unknown, who: unknown) => { const t = String(a || "").trim(), k = t.toLowerCase().replace(/[^a-z0-9]/g, ""); if (t.length < 8 || seen[k]) return; seen[k] = 1; out.push({ address: t, customer: String(who || "") }); };
  add(d.address, d.customer);
  ORD.slice().reverse().forEach((o) => { if (same(o.group, o.customer)) add(o.address, o.customer); });
  D.slice().reverse().forEach((x) => { if (same(x.group, x.customer)) add(x.address, x.customer); });
  return out.slice(0, 8);
}
async function dateConfirm(tok: unknown, idIn: unknown, on: unknown) {
  const u = await user(tok), id = String(idIn);
  const ok = await sql.begin(async (tx) => {
    const v = Date.now(), d = await delLock(tx, id);
    if (d.releasedAt) throw new UserErr("Already released to PowerPro.");
    const val = on === false ? "" : stamp();
    await setRow(tx, "deliveries", id, { dateOk: val }, v);
    await logRow(tx, u.name, on === false ? "date unconfirmed" : "date confirmed", id, d.deliveryDate ? String(d.deliveryDate) : "", v);
    await jobRow(tx, { job: "release" });
    return !!val;
  });
  pullSoon();
  return { id: id, dateOk: ok };
}
async function readyQueue(tok: unknown, idIn: unknown) {
  const u = await user(tok); if (!isMgr(u)) throw new UserErr("Managers only.");
  const id = String(idIn);
  await sql.begin(async (tx) => {
    const v = Date.now(), d = await delLock(tx, id);
    if (d.status !== "open" || d.releasedAt) throw new UserErr("This order is already released or sent.");
    const inv = refOf(d); if (!/^INV-\d+/i.test(inv)) throw new UserErr("Only Bukku invoices (INV-…) can be marked Ready.");
    await jobRow(tx, { job: "notify", a: ["ready", inv, d.customer, "Mark invoice " + inv + " as Ready in Bukku (stock checked and confirmed in the packing app by " + u.name + ")."] });
    await logRow(tx, u.name, "ready queued", id, inv, v);
  });
  pullSoon();
  return { ok: true, at: stamp().slice(0, 16) };
}
async function orderReady(tok: unknown, invIn: unknown) {
  const u = await user(tok); if (!canInv(u)) throw new UserErr("Managers only.");
  const invoice = String(invIn), o = ((await cfg("orders")) || []).find((x: Row) => x.invoice === invoice); if (!o) throw new UserErr("Order " + invoice + " not found. The bot may have replaced the draft: refresh the list.");
  if (!o.draft && !o.check) throw new UserErr("This invoice is not a draft any more.");
  if (!/^INV-\d+/i.test(invoice)) throw new UserErr("Only Bukku invoices (INV-…) can be marked Ready.");
  await sql.begin(async (tx) => {
    await jobRow(tx, { job: "notify", a: ["ready", invoice, o.customer, "Mark invoice " + invoice + " as Ready in Bukku (stock checked and confirmed in the packing app by " + u.name + ")."] });
    await logRow(tx, u.name, "ready queued", invoice, invoice, Date.now());
  });
  pullSoon();
  return { ok: true, at: stamp().slice(0, 16) };
}
/* 11 Dec (Alfred: Haizul checks the bot's drafts and marks them Ready, without seeing totals): bot-made drafts that need a person.
   check = bot Orders "Bukku result" starts "DRAFT created" or "HELD" and source is the customer group or the website (Apps Script V99). No prices. */
const noMoney = (s: unknown) => String(s || "").replace(/(RM|S\$|SGD|MYR)\s?-?[\d,]+(\.\d+)?/gi, "$1 …");
async function draftsToCheck(tok: unknown) {
  const u = await user(tok); if (!canInv(u)) throw new UserErr("Only managers and customer-facing staff can open this.");   // Alfred 11 Dec: manager or customer-facing role only
  const [ALL0, CAT0, D] = await Promise.all([cfg("orders"), cfg("catalog"), rows("Deliveries")]);
  const ALL: Row[] = ALL0 || [], CAT: Row[] = (CAT0 || []).filter((p: Row) => !p.private);
  const ORD: Row[] = ALL.filter((o: Row) => o.check || (o.draft && /^INV-\d+/i.test(String(o.invoice))));   // 11 Dec 7:21 PM (Alfred): every Bukku draft is checked here; drafts made by hand are Ready-only (items changed in Bukku)
  /* 11 Dec (Alfred): invoices sent to the customer and not paid yet; the checker marks them paid with the payment ref + receipt (Alfred: may see each invoice's amount due) */
  const PAY: Row[] = ALL.filter((o: Row) => /^INV-\d+/i.test(String(o.invoice)) && !o.check && !o.draft && payOf(o) === "unpaid");
  const L = ORD.length || PAY.length ? await logBy(ORD.concat(PAY).map((o) => String(o.invoice)), ["ready queued", "draft edit queued", "paid queued"]) : [];
  const lastAt = (id: string, a: string) => { const l = L.filter((x) => String(x.ref) === id && x.action === a).pop(); return l ? String(l.at || "").slice(0, 16) : ""; };
  const ck = (p: Row) => { const c = (p.ct || [])[0] || {}; return c.pcs ? "carton of " + c.pcs : String(c.t || ""); };
  const nm = (x: unknown) => String(x || "").toLowerCase().replace(/[–—]/g, "-").replace(/\s*-\s*(individual|retail)\s*$/, " ($1)").replace(/\s+/g, " ").trim();
  const skuOf = (i: Row) => i.sku || ((CAT.find((p: Row) => nm(p.name) === nm(i.name)) || {}).sku || "");
  const list = ORD.map((o) => {
    const note = noMoney(o.note), res = noMoney(o.res);
    const warn = note.split("⚠").slice(1).map((x) => x.trim().replace(/\s+/g, " ")).filter(Boolean).map((x) => x.length > 240 ? x.slice(0, 237) + "…" : x);
    const ch = /(^|[^A-Z])(CHANGED[^\n]{0,200})/.exec(note); if (ch && !warn.some((w) => /CHANGED/.test(w))) warn.push(ch[2].trim());
    return { invoice: o.invoice, customer: o.customer, src: o.check ? (o.isWeb ? "web" : "group") : "bukku", hand: !o.check, date: o.date, deliveryDate: o.deliveryDate, ddDmy: o.deliveryDate ? dmy(String(o.deliveryDate)) : "",
      items: (o.items || []).map((i: Row) => ({ name: i.name, sku: skuOf(i), n: +i.n || 0, sample: !!i.sample, detail: i.detail || "", known: !!skuOf(i) || !!i.sample })),
      warn, note, res, held: /^held/i.test(String(o.res || "")), custHold: !!o.custHold, readyAt: readyAtOf(L, String(o.invoice)), editAt: lastAt(String(o.invoice), "draft edit queued"), link: o.link || "", bot: o.botEdit || null, address: String(o.address || "").slice(0, 400), gname: clean(o.gname, 80), dl: delState(String(o.invoice), D) };
  }).sort((a, b) => String(a.deliveryDate || "9").localeCompare(String(b.deliveryDate || "9")) || String(a.invoice).localeCompare(String(b.invoice)));
  const pay = PAY.map((o) => ({ invoice: o.invoice, customer: o.customer, ddDmy: o.deliveryDate ? dmy(String(o.deliveryDate)) : "", deliveryDate: o.deliveryDate || "", amt: +o.amt || 0, status: clean(o.paid, 80), hold: !!o.hold, link: o.link || "", paidAt: lastAt(String(o.invoice), "paid queued"), bot: o.botPaid || null, pre: o.pre || null, cur: String(o.cur || ""), address: String(o.address || "").slice(0, 400), gname: clean(o.gname, 80), items: (o.items || []).filter((i: Row) => !i.sample).map((i: Row) => ({ name: i.name, n: +i.n || 0 })), dl: delState(String(o.invoice), D) }))
    .sort((a, b) => (["delivered", "part", "sent"].includes(a.dl.k) ? 0 : 1) - (["delivered", "part", "sent"].includes(b.dl.k) ? 0 : 1) || String(a.deliveryDate || "9").localeCompare(String(b.deliveryDate || "9")) || String(a.invoice).localeCompare(String(b.invoice)));   // delivered and not paid first: chase those
  const products = CAT.map((p: Row) => ({ sku: p.sku, name: tc(String(p.name)), ct: ck(p) })).sort((a: Row, b: Row) => a.name.localeCompare(b.name));
  return { name: u.name, role: isChecker(u) ? "checker" : isMgr(u) ? "manager" : "staff", list, pay, products };
}
/* 11 Dec (Alfred): the checker fixes item / pack / quantity of a bot draft (never the price). The bot rebuilds the Bukku draft at the
   customer's own price (job 'draftEdit' in the bot tab 'BEKU packing'; the INV number changes). */
async function draftEdit(tok: unknown, invIn: unknown, linesIn: unknown) {
  const u = await user(tok); if (!canInv(u)) throw new UserErr("Only managers and customer-facing staff can open this.");   // Alfred 11 Dec: manager or customer-facing role only
  const inv = String(invIn), o = ((await cfg("orders")) || []).find((x: Row) => x.invoice === inv); if (!o) throw new UserErr("Order " + inv + " not found. The bot may have replaced the draft: refresh the list.");
  if (!o.check) throw new UserErr("Only drafts the bot made can be changed here. Change this one in Bukku.");
  const CAT: Row[] = (await cfg("catalog")) || [], arr = Array.isArray(linesIn) ? linesIn as Row[] : [];
  if (!arr.length || arr.length > 30) throw new UserErr("Add between 1 and 30 items.");
  const lines = arr.map((l) => {
    const p = CAT.find((x) => x.sku === String(l.sku)); if (!p || p.private) throw new UserErr("Pick a product for every line.");
    const q = Number(l.qty); if (!Number.isInteger(q) || q < 1 || q > 200) throw new UserErr("Quantity must be a whole number from 1 to 200 (" + tc(String(p.name)) + ").");
    const t = (p.ct || []).map((c: Row) => String(c.t || "")); const ctype = /INDIVIDUAL/i.test(String(p.name)) ? "" : t.some((x: string) => /CTN 12/i.test(x)) ? "12" : "";
    return { sku: p.sku, ctype, qty: q, name: tc(String(p.name)) };
  });
  const sum = lines.map((l) => l.name + " x " + l.qty).join("; ");
  await sql.begin(async (tx) => {
    await jobRow(tx, { job: "notify", a: ["draftEdit", inv, o.customer, JSON.stringify({ lines: lines.map((l) => ({ sku: l.sku, ctype: l.ctype, qty: l.qty })), by: u.name })] });
    await logRow(tx, u.name, "draft edit queued", inv, clean(sum, 300), Date.now());
  });
  pullSoon();
  return { ok: true, at: stamp().slice(0, 16), lines: sum };
}
/* 11 Dec (Alfred): a person records the customer's payment: payment ref + method + receipt photo. The bot records a READY Bukku payment
   with the receipt (job 'paid'); its paid watcher then marks the order Paid, sends "payment received" and the PowerPro release follows.
   The receipt goes to Supabase Storage, then Apps Script copies it to Drive folder "BEKU payment receipts" before the job reaches the bot. */
async function invoicePaid(tok: unknown, invIn: unknown, refIn: unknown, methodIn: unknown, dateIn: unknown, data: unknown) {
  const u = await user(tok); if (!canInv(u)) throw new UserErr("Only managers and customer-facing staff can open this.");   // Alfred 11 Dec: manager or customer-facing role only
  const inv = String(invIn), o = ((await cfg("orders")) || []).find((x: Row) => x.invoice === inv); if (!o) throw new UserErr("Order " + inv + " not found.");
  if (!/^INV-\d+/i.test(inv)) throw new UserErr("Only Bukku invoices (INV-…) can be marked paid here.");
  if (o.draft || o.check) throw new UserErr("This invoice is still a draft. Check it and mark it Ready first.");
  if (payOf(o) !== "unpaid") throw new UserErr("This invoice is already " + (payOf(o) === "paid" ? "paid" : "cancelled") + ".");
  const ref = clean(refIn, 60).replace(/\s+/g, " "); if (ref.replace(/\s/g, "").length < 4) throw new UserErr("Type the payment reference number (at least 4 characters).");
  /* Alfred 11 Dec: it must be the bank's payment reference, not an invoice / DO / receipt number of ours */
  if (/^(INV|DO|OR|BKW|CN|DN|QT|SO|PO|D\d{6})[\s-]?\d/i.test(ref) || ref.toUpperCase().replace(/\s/g, "") === inv.toUpperCase()) throw new UserErr("That looks like an invoice / DO number. Type the bank's payment reference from the receipt.");
  const method = methodIn === "qr" ? "qr" : "bank", date = /^\d{4}-\d{2}-\d{2}$/.test(String(dateIn || "")) ? String(dateIn) : todayIso();
  if (date > todayIso()) throw new UserErr("The payment date can't be in the future.");
  /* 12 Dec (Alfred): the receipt the customer sent in the group, pre-filled by the bot (already in Drive), can be used instead of a new photo */
  const pre = o.pre as Row | null, useDrive = !!(data && typeof data === "object" && (data as Row).drive);
  if (useDrive && !(pre && pre.fileId && String((data as Row).drive) === String(pre.fileId))) throw new UserErr("That receipt from the group is no longer waiting. Attach the receipt photo instead.");
  const p = useDrive ? null : photoIn(data);
  const L = await logBy([inv], ["paid queued"]), last = L.pop(), bp = o.botPaid as Row | null, refused = !!(bp && /^FAILED/i.test(String(bp.res || "")) && last && String(bp.at || "") >= String(last.at || "").slice(0, 16));
  if (last && !refused && Date.now() - new Date(String(last.at).replace(" ", "T") + "+08:00").getTime() < 15 * 60000) throw new UserErr("This payment was already sent at " + String(last.at).slice(11, 16) + ". Wait for the bot (about 5 minutes).");
  if (useDrive && pre) {
    const link = String(pre.link || "") || "https://drive.google.com/file/d/" + String(pre.fileId) + "/view";
    await sql.begin(async (tx) => {
      await jobRow(tx, { job: "notify", a: ["paid", inv, o.customer, JSON.stringify({ ref, method, date, by: u.name, prefill: String(pre.fileId) }), "", "", link] });
      await logRow(tx, u.name, "paid queued", inv, clean(ref + " · " + method + " · " + date + " · group receipt", 200), Date.now());
    });
    pullSoon();
    return { ok: true, at: stamp().slice(0, 16) };
  }
  const path = "receipts/" + safe(inv) + "_" + Date.now() + ".jpg", url = await stPut(path, p);
  await sql.begin(async (tx) => {
    await photoJob(tx, "Deliveries", "rcpt_" + inv, "receipt", path, url, "BEKU payment receipts", safe(inv + "_" + ref).slice(0, 80) + ".jpg", false);
    await jobRow(tx, { job: "notify", a: ["paid", inv, o.customer, JSON.stringify({ ref, method, date, by: u.name }), "", "", "sb:" + path] });
    await logRow(tx, u.name, "paid queued", inv, clean(ref + " · " + method + " · " + date, 200), Date.now());
  });
  pullSoon();
  return { ok: true, at: stamp().slice(0, 16) };
}
/* 11 Dec (bot thread): the bot records a payment only when the money is in the bank (an unused Hong Leong credit email of that amount).
   "money not in the bank yet" is a waiting state: send the same payment (same ref, same receipt) again once the bank email is in. */
async function paidRetry(tok: unknown, invIn: unknown) {
  const u = await user(tok); if (!canInv(u)) throw new UserErr("Only managers and customer-facing staff can open this.");
  const inv = String(invIn), o = ((await cfg("orders")) || []).find((x: Row) => x.invoice === inv); if (!o) throw new UserErr("Order " + inv + " not found.");
  if (payOf(o) !== "unpaid") throw new UserErr("This invoice is already " + (payOf(o) === "paid" ? "paid" : "cancelled") + ".");
  const bp = o.botPaid as Row | null; if (!bp || !/not in the bank/i.test(String(bp.res || ""))) throw new UserErr("Nothing to try again. Record the payment with the form.");
  const L = (await sql`select at, detail from log where ref = ${inv} and action = 'paid queued' order by (sheet_row < 0), abs(sheet_row)`) as unknown as Row[], last = L.pop();
  if (!last) throw new UserErr("Record the payment with the form.");
  if (Date.now() - new Date(String(last.at).replace(" ", "T") + "+08:00").getTime() < 5 * 60000 && String(bp.at || "") < String(last.at || "").slice(0, 16)) throw new UserErr("Already sent again at " + String(last.at).slice(11, 16) + ". Wait for the bot (about 5 minutes).");
  const [ref, method, date, srcTag] = String(last.detail || "").split(" · "), pre = o.pre as Row | null;
  if (srcTag === "group receipt" && pre && pre.fileId && ref) {
    const link = String(pre.link || "") || "https://drive.google.com/file/d/" + String(pre.fileId) + "/view";
    await sql.begin(async (tx) => {
      await jobRow(tx, { job: "notify", a: ["paid", inv, o.customer, JSON.stringify({ ref, method: method === "qr" ? "qr" : "bank", date: date || todayIso(), by: u.name, prefill: String(pre.fileId) }), "", "", link] });
      await logRow(tx, u.name, "paid queued", inv, clean(ref + " · " + (method || "bank") + " · " + (date || todayIso()) + " · group receipt · retry", 200), Date.now());
    });
    pullSoon();
    return { ok: true, at: stamp().slice(0, 16) };
  }
  const ps = ((await sql`select path from photo_store where tab = 'Deliveries' and key = ${"rcpt_" + inv} and col = 'receipt'`) as unknown as Row[])[0];
  if (!ps || !ref) throw new UserErr("Attach the receipt again with the form.");
  const path = String(ps.path), url = await stSign(path);
  await sql.begin(async (tx) => {
    await photoJob(tx, "Deliveries", "rcpt_" + inv, "receipt", path, url, "BEKU payment receipts", safe(inv + "_" + ref).slice(0, 80) + ".jpg", false);
    await jobRow(tx, { job: "notify", a: ["paid", inv, o.customer, JSON.stringify({ ref, method: method === "qr" ? "qr" : "bank", date: date || todayIso(), by: u.name }), "", "", "sb:" + path] });
    await logRow(tx, u.name, "paid queued", inv, clean(ref + " · " + (method || "bank") + " · " + (date || todayIso()) + " · retry", 200), Date.now());
  });
  pullSoon();
  return { ok: true, at: stamp().slice(0, 16) };
}
/* 11 Dec (bot thread, Alfred's pay-before-delivery message): can PowerPro deliver this invoice soon? ok = PowerPro holds every carton of it
   (stock not already kept for other confirmed orders), or it is already released / sent. Called by the bot's Apps Script with the shared key
   that the packing Apps Script writes to the bot sheet 'Key setup'!B5 (and to config 'ppkey'). Answers only ok + the short item names. */
async function ppPromise(b: Row) {
  const k = await cfg("ppkey"); if (!k || String(b.key || "") !== String(k)) throw new UserErr("Not allowed.");
  const inv = String(b.inv || "").trim().toUpperCase(); if (!/^INV-\d+$/.test(inv)) throw new UserErr("Give an invoice number (INV-…).");
  const [ALL0, CAT0, B, C, D] = await Promise.all([cfg("orders"), cfg("catalog"), rows("Batches"), rows("Cartons"), rows("Deliveries")]);
  const o = ((ALL0 || []) as Row[]).find((x) => String(x.invoice).toUpperCase() === inv), CAT: Row[] = CAT0 || [];
  const pl = whPlan(D, C, bmapOf(B)), ds = D.filter((d) => d.status !== "cancelled" && !d.bulk && (String(d.invoice || "").toUpperCase() === inv || String(d.ref || "").toUpperCase() === inv));
  if (ds.length && ds.every((d) => d.status === "sent" || d.releasedAt || (pl.per[d.id] && pl.per[d.id].whReady))) return { ok: true, inv, short: [], at: "PowerPro" };
  const nm = (x: unknown) => String(x || "").toLowerCase().replace(/[–—]/g, "-").replace(/\s*-\s*(individual|retail)\s*$/, " ($1)").replace(/\s+/g, " ").trim();
  let need: Row[] = [];
  const dOpen = ds.find((d) => d.status === "open" && d.need && !d.confirmedAt);
  if (dOpen) need = needOf(dOpen);
  else if (o) need = (o.items || []).filter((i: Row) => !i.sample).map((i: Row) => ({ name: i.name, sku: i.sku || (CAT.find((p) => nm(p.name) === nm(i.name)) || {}).sku || "", n: +i.n || 0 }));
  else return { ok: false, inv, short: [], why: "Invoice not in the packing app yet." };
  if (!need.length) return { ok: false, inv, short: [], why: "No items." };
  const short = need.filter((i) => !i.sku || (pl.free.wh[i.sku] || 0) < (+i.n || 0)).map((i) => tc(String(i.name || i.sku)) + (i.sku ? " (PowerPro " + Math.max(0, pl.free.wh[i.sku] || 0) + " of " + (+i.n || 0) + " ctn)" : " (product not matched)"));
  return { ok: !short.length, inv, short, at: short.length ? "" : "PowerPro" };
}
/* 11 Dec (bot thread, Alfred's Monday "how is it selling?" check-in): every invoice whose goods are not all marked delivered yet, however old
   (confirmed / packing / at PowerPro / sent), so the bot skips those customer groups. Cancelled / void left out. drafts = Bukku drafts not sent yet. Same key as ppPromise. */
async function undelivered(b: Row) {
  const k = await cfg("ppkey"); if (!k || String(b.key || "") !== String(k)) throw new UserErr("Not allowed.");
  const [ALL0, D] = await Promise.all([cfg("orders"), rows("Deliveries")]);
  const ALL: Row[] = ALL0 || [], out: Record<string, Row> = {}, drafts: string[] = [];
  ALL.forEach((o) => { const inv = String(o.invoice || ""); if (!/^INV-\d+/i.test(inv) || payOf(o) === "void") return;
    if (o.draft || o.check) { drafts.push(inv); return; }
    const st = delState(inv, D); if (st.k !== "delivered") out[inv] = { inv, customer: o.customer, state: st.k }; });
  D.forEach((d) => { if (d.status === "cancelled" || d.bulk || d.deliveredAt) return;   // deliveries made without a bot order (or older than its list)
    const par = d.parent ? D.find((x) => x.id === d.parent) : null, inv = String((par ? par.invoice || par.ref : d.invoice || d.ref) || "");
    if (/^INV-\d+/i.test(inv) && !out[inv] && !drafts.includes(inv)) out[inv] = { inv, customer: d.customer, state: d.status === "sent" ? "sent" : "open" }; });
  const list = Object.keys(out).sort().map((i) => out[i]);
  return { ok: true, invs: list.map((x) => x.inv), list, drafts };
}
async function me(tok: unknown) { const u = await user(tok); return { name: u.name, role: u.role, checker: isChecker(u), mgr: isMgr(u), inv: canInv(u) }; }
async function deliveryDelivered(tok: unknown, idIn: unknown, note: unknown) {
  const u = await user(tok), id = String(idIn);
  await sql.begin(async (tx) => {
    const v = Date.now(), d = await delLock(tx, id);
    if (d.status !== "sent") throw new UserErr("Mark it sent first.");
    if (d.deliveredAt) return;
    const at = stamp(), nt = clean(note || "", 300);
    await setRow(tx, "deliveries", id, { deliveredBy: u.name, deliveredAt: at, deliveredNote: nt }, v);
    const text = ["🏁 *DELIVERED* – " + (refOf(d) || id), "Customer: *" + d.customer + "*", "Delivered by " + tc(u.name) + " · " + at.slice(0, 16)].concat(nt ? ["Note: " + nt] : []).join("\n");
    await jobRow(tx, { job: "notify", a: ["delivered", refOf(d) || id, d.customer, text, "", "", "", "", d.group || ""] });
    await logRow(tx, u.name, "delivered", id, nt, v);
  });
  pullSoon();
  return await deliveryGet(tok, id);
}
async function releaseUndo(tok: unknown, idIn: unknown) {
  const u = await user(tok); if (!isMgr(u)) throw new UserErr("Managers only.");
  const id = String(idIn);
  await sql.begin(async (tx) => {
    const v = Date.now(), d = await delLock(tx, id);
    if (!d.releasedAt || d.status !== "open") throw new UserErr("This order is not waiting at PowerPro.");
    await setRow(tx, "deliveries", id, { releasedAt: "", source: "", dateOk: "" }, v);
    await logRow(tx, u.name, "release undone", id, refOf(d) + " date " + isoOf(d.deliveryDate), v);
    await jobRow(tx, { job: "relcache" });
  });
  pullSoon();
  return { ok: true };
}
async function orderSource(tok: unknown, idIn: unknown, srcIn: unknown) {
  const u = await user(tok), id = String(idIn);
  const src = /^(wh|hq|make)$/.test(String(srcIn)) ? String(srcIn) : "";
  await sql.begin(async (tx) => {
    const v = Date.now(), d = await delLock(tx, id);
    if (d.releasedAt) throw new UserErr("Already released to PowerPro.");
    await setRow(tx, "deliveries", id, { source: src }, v);
    await logRow(tx, u.name, "order source", id, src || "auto", v);
    await jobRow(tx, { job: "release" });
  });
  pullSoon();
  return { id: id, source: src };
}
/* 11 Dec: stock check start / move / finish / cancel saved here first, same rules, report text and message as Apps Script.
   The scans already live here (checkscans), so the finish report counts every scan, even ones not yet copied into the sheet. */
const expAt = (C: Row[], bs: Record<string, Row>, loc: string) => C.filter((c) => (c.status === "packed" || c.status === "picked") && locName(c.location).toUpperCase() === loc.toUpperCase() && bs[c.batch] && bs[c.batch].status !== "cancelled").map((c) => c.carton);
async function checkStart(tok: unknown, locIn: unknown) {
  const u = await user(tok), loc = locName(clean(locIn || "", 60));
  const id = await sql.begin(async (tx) => {
    const v = Date.now();
    await tx`select pg_advisory_xact_lock(424203)`;   // one new stock check at a time (number)
    const K = (await tx`select id, status, location from checks`) as unknown as Row[];
    const ex = K.find((k) => k.status === "open" && locName(k.location).toUpperCase() === loc.toUpperCase()); if (ex) return String(ex.id);
    const [C, B] = await Promise.all([rows("Cartons"), rows("Batches")]), exp = expAt(C, bmapOf(B), loc);
    const pre = "SC" + todayIso().slice(2).replace(/-/g, "") + "-", n = K.filter((k) => String(k.id).indexOf(pre) === 0).reduce((m, k) => Math.max(m, Number(String(k.id).slice(pre.length)) || 0), 0) + 1, cid = pre + ("0" + n).slice(-2);
    await insRows(tx, "checks", [{ id: cid, status: "open", location: loc, startedBy: u.name, startedAt: stamp(), expected: exp.join(" "), doneBy: "", doneAt: "", report: "", note: "", resolved: "" }], v);
    await logRow(tx, u.name, "stock check start", cid, exp.length + " expected", v);
    return cid;
  });
  pullSoon();
  return await checkGet(tok, id);
}
async function checkMove(tok: unknown, idIn: unknown, locIn: unknown) {
  const u = await user(tok), id = String(idIn), loc = locName(clean(locIn || "", 60));
  const moved = await sql.begin(async (tx) => {
    const v = Date.now();
    const k = ((await tx`select * from checks where id = ${id} for update`) as unknown as Row[])[0]; if (!k) throw new UserErr("Stock check not found.");
    if (k.status !== "open") throw new UserErr("This stock check is finished.");
    const from = locName(k.location); if (from.toUpperCase() === loc.toUpperCase()) return false;
    const K = (await tx`select id, status, location from checks where id <> ${id} and status = 'open'`) as unknown as Row[];
    if (K.some((x) => locName(x.location).toUpperCase() === loc.toUpperCase())) throw new UserErr("A stock check at " + loc + " is already open. Finish or cancel that one first.");
    const [C, B] = await Promise.all([rows("Cartons"), rows("Batches")]), exp = expAt(C, bmapOf(B), loc);
    await setRow(tx, "checks", id, { location: loc, expected: exp.join(" ") }, v);
    await logRow(tx, u.name, "stock check move", id, from + " -> " + loc + ", " + exp.length + " expected", v);
    return true;
  });
  if (moved) pullSoon();
  return await checkGet(tok, id);
}
async function checkFinish(tok: unknown, idIn: unknown, noteIn: unknown) {
  const u = await user(tok), id = String(idIn), note = noteIn ? clean(noteIn, 300) : "";
  const out = await sql.begin(async (tx) => {
    const v = Date.now();
    const k = ((await tx`select * from checks where id = ${id} for update`) as unknown as Row[])[0]; if (!k) throw new UserErr("Stock check not found.");
    if (k.status !== "open") throw new UserErr("This stock check is already finished.");
    const [C0, B, CAT0, S0, D] = await Promise.all([rows("Cartons"), rows("Batches"), cfg("catalog"), tx`select "check", carton, "by", at, verdict from checkscans where "check" = ${id} order by (sheet_row < 0), abs(sheet_row)`, rows("Deliveries")]);
    const bs = bmapOf(B), CAT: Row[] = CAT0 || [], S = S0 as unknown as Row[];
    const C = C0.map((c) => Object.assign({}, c)), byId: Record<string, Row> = {}; C.forEach((c) => { byId[c.carton] = c; });
    const loc = locName(k.location), swaps: Row[] = [];
    if (isWh(loc)) {   // PowerPro do not scan: a counted carton the system thinks was delivered swaps places with a missing carton of the same product
      const skuOf = (x: string) => { const c = byId[x], b = c && bs[c.batch]; return b ? b.sku : ""; };
      const sm0 = checkSum(k, C, bs, CAT, S, false), miss = sm0.missing.slice(); let exp = String(k.expected || "").split(" ").filter(Boolean);
      for (const o of sm0.odd.filter((o: Row) => byId[o.carton] && byId[o.carton].status === "sent" && byId[o.carton].delivery)) {
        const i = miss.findIndex((m: Row) => m.status !== "sent" && skuOf(m.carton) === skuOf(o.carton)); if (i < 0) continue;
        const m = miss.splice(i, 1)[0], co = byId[o.carton], cm = byId[m.carton], dl = co.delivery, at = stamp();
        Object.assign(cm, { status: "sent", delivery: dl, location: co.location, updatedAt: at }); await setRow(tx, "cartons", cm.carton, { status: "sent", delivery: dl, location: co.location, updatedAt: at }, v);
        Object.assign(co, { status: "packed", delivery: "", location: loc, updatedAt: at }); await setRow(tx, "cartons", co.carton, { status: "packed", delivery: "", location: loc, updatedAt: at }, v);
        exp = exp.map((x) => x === m.carton ? o.carton : x); swaps.push({ here: o.carton, gone: m.carton, delivery: dl, name: m.name });
        await logRow(tx, u.name, "stock check swap", id, o.carton + " here / " + m.carton + " delivered (" + dl + ")", v);
      }
      if (swaps.length) k.expected = exp.join(" ");
    }
    const sm = checkSum(k, C, bs, CAT, S, false, D), at = stamp(), held = sm.missing.filter((m: Row) => m.held), gone = sm.missing.filter((m: Row) => m.gone), lost = sm.missing.filter((m: Row) => !m.held && !m.gone);
    const text = ["🧊 *BEKU STOCK CHECK* – " + loc, "Counted by " + tc(u.name) + " · " + at.slice(0, 16), "",
      (lost.length || sm.odd.length ? "⚠️ " : "✅ ") + "*" + sm.found + " of " + sm.expected + " cartons found*" + (held.length ? " + " + held.length + " set aside for released orders" : "") + (gone.length ? " + " + gone.length + " delivered during the count" : ""), ""]
      .concat(sm.products.map((p: Row) => (p.found + (p.held || 0) + (p.gone || 0) === p.exp ? "✓ " : "✗ ") + tc(p.name) + ": " + p.found + " / " + p.exp + (p.held ? " (+" + p.held + " set aside)" : "") + (p.gone ? " (+" + p.gone + " delivered)" : "")))
      .concat(swaps.length ? ["", "🔁 *Corrected (" + swaps.length + ")* – PowerPro took a different carton than the system picked:"].concat(swaps.map((w) => "• " + w.here + " is here; " + w.gone + " was delivered (" + w.delivery + ")")) : [])
      .concat(held.length ? ["", "📦 *Set aside for released orders (" + held.length + ")* – not missing, PowerPro keeps them aside until delivery:"].concat(held.map((m: Row) => "• " + m.carton + " · " + tc(m.name) + " → " + m.held.ref + (m.held.date ? " (" + m.held.date + ")" : ""))) : [])
      .concat(gone.length ? ["", "🚚 *Delivered during the count (" + gone.length + ")* – not missing:"].concat(gone.map((m: Row) => "• " + m.carton + " · " + tc(m.name) + " → " + m.gone.ref)) : [])
      .concat(lost.length ? ["", "❌ *Missing (" + lost.length + ")*"].concat(lost.map((m: Row) => "• " + m.carton + " · " + tc(m.name))) : [])
      .concat(sm.odd.length ? ["", "⚠️ *Should not be here (" + sm.odd.length + ")*"].concat(sm.odd.map((o: Row) => "• " + o.carton + " · " + (o.name === "?" ? "unknown" : tc(o.name)) + " · system: " + o.status + (o.delivery ? " " + o.delivery : ""))) : [])
      .concat(sm.expired.length ? ["", "📅 *Expired, take out (" + sm.expired.length + ")*"].concat(sm.expired.map((x: string) => "• " + x)) : [])
      .concat(note ? ["", "Note: " + note] : []).concat(["", "Ref " + id]).join("\n");
    const ch: Row = { status: "done", doneBy: u.name, doneAt: at, report: text, note: note }; if (swaps.length) ch.expected = k.expected;
    await setRow(tx, "checks", id, ch, v);
    await jobRow(tx, { job: "notify", a: ["stockcheck", id, "", text, lost.map((m: Row) => m.carton).join(" "), ""] });
    await logRow(tx, u.name, "stock check done", id, sm.found + "/" + sm.expected, v);
    const res = checkSum(Object.assign({}, k, ch), C, bs, CAT, S, isMgr(u), D); res.report = text; res.queued = true; return res;
  });
  pullSoon();
  return out;
}
async function checkCancel(tok: unknown, idIn: unknown) {
  const u = await user(tok), id = String(idIn);
  await sql.begin(async (tx) => {
    const v = Date.now();
    const k = ((await tx`select status from checks where id = ${id} for update`) as unknown as Row[])[0]; if (!k || k.status !== "open") throw new UserErr("Nothing to cancel.");
    await setRow(tx, "checks", id, { status: "cancelled", doneBy: u.name, doneAt: stamp() }, v);
    await logRow(tx, u.name, "stock check cancel", id, "", v);
  });
  pullSoon();
  return await checkStatus(tok, "");
}
/* 11 Dec: delivery edit / cancel and sticker ticks saved here first, same rules as Apps Script. */
async function deliveryEdit(tok: unknown, idIn: unknown, cust: unknown, ref: unknown) {
  const u = await user(tok), id = String(idIn);
  await sql.begin(async (tx) => {
    const v = Date.now(), d = await delLock(tx, id), ch: Row = {};
    if (cust != null) ch.customer = clean(cust, 80) || d.customer;
    if (ref != null) ch.ref = clean(ref, 60);
    const nd = Object.assign({}, d, ch);
    await setRow(tx, "deliveries", id, ch, v);
    await logRow(tx, u.name, "edit delivery", id, nd.customer + " " + nd.ref, v);
  });
  pullSoon();
  return await deliveryGet(tok, id);
}
async function deliveryCancel(tok: unknown, idIn: unknown) {
  const u = await user(tok), id = String(idIn);
  await sql.begin(async (tx) => {
    const v = Date.now(), d = ((await tx`select status from deliveries where id = ${id} for update`) as unknown as Row[])[0];
    if (!d || d.status !== "open") throw new UserErr("Only an open delivery can be cancelled.");
    const at = stamp(), cs = (await tx`select carton from cartons where delivery = ${id} and status = 'picked' for update`) as unknown as Row[];
    for (const c of cs) await setRow(tx, "cartons", c.carton, { status: "packed", delivery: "", updatedAt: at }, v);
    await setRow(tx, "deliveries", id, { status: "cancelled", sentBy: u.name, sentAt: at }, v);
    await logRow(tx, u.name, "cancel delivery", id, "", v);
  });
  pullSoon();
  return { cancelled: true };
}
async function stickerDone(tok: unknown, ids: unknown) {
  const u = await user(tok), list = (Array.isArray(ids) ? ids : []).map((x) => String(x).toUpperCase());
  const n = await sql.begin(async (tx) => {
    const v = Date.now(), at = stamp();
    const [B, C, CAT] = await Promise.all([rows("Batches"), rows("Cartons"), cfg("catalog")]), M = stickerMap(C, bmapOf(B), CAT || []);
    const cs = ((await tx`select carton, sticker from cartons where carton = any(${list}) for update`) as unknown as Row[]).filter((c) => M[c.carton] && M[c.carton].need > stickHave(c.sticker));
    for (const c of cs) await setRow(tx, "cartons", c.carton, { sticker: M[c.carton].need + " " + at }, v);   // 11 Dec: '<n stickers> <stamp>'
    await logRow(tx, u.name, "sticker marked", "", cs.length + " cartons", v);
    return cs.length;
  });
  pullSoon();
  return { marked: n };
}
/* 11 Dec (Alfred: "everything within 0.2 s"): photos go to Supabase Storage (bucket 'photos') first. The row keeps 'sb:<path>' until
   Apps Script copies the file into the same Drive folder as before (outbox job photoCopy) and writes the Drive link back.
   photo_store remembers the Supabase copy, so the app shows the photo from here (about 0.2 s instead of 1-1.5 s from Drive). */
const SB_URL = Deno.env.get("SUPABASE_URL") || "", SB_SVC = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
function photoIn(data: unknown) {
  const m = /^data:image\/(jpeg|png|webp);base64,(.+)$/.exec(String(data || "")); if (!m) throw new UserErr("Photo missing.");
  if (m[2].length > 2.5e6) throw new UserErr("Photo too big.");
  return { type: "image/" + m[1], bytes: Uint8Array.from(atob(m[2]), (c) => c.charCodeAt(0)) };
}
async function stPut(path: string, p: { type: string; bytes: Uint8Array }) {
  if (!SB_URL || !SB_SVC) throw new Error("no storage key");
  const r = await fetch(SB_URL + "/storage/v1/object/photos/" + path, { method: "POST", headers: { Authorization: "Bearer " + SB_SVC, apikey: SB_SVC, "Content-Type": p.type, "x-upsert": "true" }, body: p.bytes });
  if (!r.ok) throw new Error("storage " + r.status + " " + (await r.text()).slice(0, 120));
  return await stSign(path);
}
async function stSign(path: string) {
  const s = await fetch(SB_URL + "/storage/v1/object/sign/photos/" + path, { method: "POST", headers: { Authorization: "Bearer " + SB_SVC, apikey: SB_SVC, "Content-Type": "application/json" }, body: JSON.stringify({ expiresIn: 7 * 86400 }) });
  if (!s.ok) throw new Error("storage sign " + s.status);
  const j = await s.json(); return SB_URL + "/storage/v1" + String(j.signedURL || j.signedUrl);
}
async function stGet(path: string) {
  const r = await fetch(SB_URL + "/storage/v1/object/photos/" + path, { headers: { Authorization: "Bearer " + SB_SVC, apikey: SB_SVC } });
  if (!r.ok) throw new Error("storage " + r.status);
  const b = new Uint8Array(await r.arrayBuffer()); let bin = ""; for (let i = 0; i < b.length; i += 0x8000) bin += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return "data:" + (r.headers.get("content-type") || "image/jpeg") + ";base64," + btoa(bin);
}
const safe = (s: string) => s.replace(/[^\w.-]+/g, "_");
// deno-lint-ignore no-explicit-any
async function photoJob(tx: any, tab: string, key: string, col: string, path: string, url: string, folder: string, name: string, share: boolean) {
  await tx`insert into photo_store (tab, key, col, path) values (${tab}, ${key}, ${col}, ${path}) on conflict (tab, key, col) do update set path = excluded.path, at = now()`;
  await jobRow(tx, { job: "photoCopy", tab, key, col, path, url, folder, name, share });
}
async function photo(tok: unknown, idIn: unknown, slotIn: unknown, data: unknown, nonce: unknown, takenAt: unknown) {
  const u = await user(tok), id = clean(idIn, 40).toUpperCase(), slot = +(slotIn as number) === 2 ? 2 : 1, p = photoIn(data), nk = nonce ? "n_" + clean(nonce, 60) : "";
  const chk = async (q: typeof sql) => {
    const c = ((await q`select * from cartons where carton = ${id}`) as unknown as Row[])[0]; if (!c) throw new UserErr("Carton not found.");
    if (c.status === "void") throw new UserErr("This carton number was voided. Do not use this sticker.");
    const b = ((await q`select status from batches where batch = ${c.batch}`) as unknown as Row[])[0]; if (!b) throw new UserErr("Batch not found.");
    if (b.status !== "open") throw new UserErr("Packing for this batch is already done.");
    return c;
  };
  const c0 = await chk(sql);
  if (nk && ((await sql`select 1 from photo_nonce where k = ${nk}`) as unknown as Row[]).length) return { carton: id, dup: true };
  const path = "cartons/" + safe(c0.batch) + "/" + safe(id) + "_" + slot + "_" + Date.now() + ".jpg", url = await stPut(path, p);
  const r = await sql.begin(async (tx) => {
    const v = Date.now();
    await tx`select carton from cartons where carton = ${id} for update`;
    const c = await chk(tx as unknown as typeof sql);
    if (nk && ((await tx`insert into photo_nonce (k) values (${nk}) on conflict do nothing returning k`) as unknown as Row[]).length === 0) return { carton: id, dup: true } as Row;
    const col = "photo" + slot, at = stamp(), ch: Row = { [col]: "sb:" + path, photoBy: u.name, photoAt: clean(takenAt, 30) || at, updatedAt: at };
    const p1 = slot === 1 || !!c.photo1;
    if (p1) ch.status = "packed"; else if (c.status === "printed") ch.status = "photo";
    await setRow(tx, "cartons", id, ch, v);
    await photoJob(tx, "Cartons", id, col, path, url, c.batch, id + "_" + slot + ".jpg", false);
    await logRow(tx, u.name, "photo " + slot, id, "", v);
    return { carton: id, status: ch.status || c.status, p1: p1, p2: slot === 2 || !!c.photo2 } as Row;
  });
  pullSoon();
  return r;
}
async function deliveryPhoto(tok: unknown, idIn: unknown, data: unknown) {
  const u = await user(tok), id = String(idIn), p = photoIn(data);
  const d0 = ((await sql`select status, invoice, ref from deliveries where id = ${id}`) as unknown as Row[])[0]; if (!d0) throw new UserErr("Delivery not found.");
  if (d0.status !== "open") throw new UserErr("This delivery is already " + d0.status + ".");
  const path = "deliveries/" + safe(id) + "_" + Date.now() + ".jpg", url = await stPut(path, p);
  await sql.begin(async (tx) => {
    const v = Date.now(), d = await delLock(tx, id);
    if (d.status !== "open") throw new UserErr("This delivery is already " + d.status + ".");
    await setRow(tx, "deliveries", id, { photo: "sb:" + path, photoBy: u.name, photoAt: stamp() }, v);
    await photoJob(tx, "Deliveries", id, "photo", path, url, "Deliveries", id + "_" + clean(refOf(d), 30) + "_dispatch.jpg", true);
    await logRow(tx, u.name, "dispatch photo", id, "", v);
  });
  pullSoon();
  return await deliveryGet(tok, id);
}
async function transferPhoto(tok: unknown, idIn: unknown, data: unknown, kind: unknown) {
  const u = await user(tok), id = String(idIn), stock = kind === "stock", p = photoIn(data);
  const t0 = ((await sql`select status from transfers where id = ${id}`) as unknown as Row[])[0]; if (!t0) throw new UserErr("Transfer not found.");
  if (!stock && t0.status !== "sent" && t0.status !== "received") throw new UserErr("Send the transfer first, then upload the signed list.");
  const path = "transfers/" + safe(id) + (stock ? "_stock_" : "_signed_") + Date.now() + ".jpg", url = await stPut(path, p);
  const st = await sql.begin(async (tx) => {
    const v = Date.now(), t = ((await tx`select * from transfers where id = ${id} for update`) as unknown as Row[])[0]; if (!t) throw new UserErr("Transfer not found.");
    if (!stock && t.status !== "sent" && t.status !== "received") throw new UserErr("Send the transfer first, then upload the signed list.");
    const at = stamp(), col = stock ? "stockPhoto" : "photo";
    await setRow(tx, "transfers", id, stock ? { stockPhoto: "sb:" + path, stockPhotoBy: u.name, stockPhotoAt: at } : { photo: "sb:" + path, photoBy: u.name, photoAt: at }, v);
    await photoJob(tx, "Transfers", id, col, path, url, "BEKU Transfers", "BEKU transfer " + id + (stock ? " stock loaded.jpg" : " signed list.jpg"), true);
    await logRow(tx, u.name, stock ? "transfer stock photo" : "transfer photo", id, t.status, v);
    if (t.status === "received") await jobRow(tx, { job: "transferPhotoPdf", id, stock });   // the PDF is made again (and the signed list posted) in the background
    return t.status;
  });
  pullSoon();
  return { id: id, photo: true, pdf: "", rebuilding: st === "received" };
}
async function stRead(tab: string, key: string, col: string, val: unknown) {
  const v = String(val || ""); if (!v) throw new UserErr("No photo yet.");
  let path = v.indexOf("sb:") === 0 ? v.slice(3) : "";
  if (!path) { const r = ((await sql`select path from photo_store where tab = ${tab} and key = ${key} and col = ${col}`) as unknown as Row[])[0]; if (r) path = String(r.path); }
  if (!path) throw new Error("GAS");   // an older photo: Apps Script reads it from Drive
  return await stGet(path);
}
async function photoData(tok: unknown, idIn: unknown, slotIn: unknown) {
  await user(tok); const id = clean(idIn, 40).toUpperCase(), slot = +(slotIn as number) === 2 ? 2 : 1;
  const c = ((await sql`select * from cartons where carton = ${id}`) as unknown as Row[])[0]; if (!c) throw new UserErr("Carton not found.");
  return { slot: slot, data: await stRead("Cartons", id, "photo" + slot, c["photo" + slot]) };
}
async function deliveryPhotoData(tok: unknown, idIn: unknown) {
  await user(tok); const id = String(idIn), d = ((await sql`select photo from deliveries where id = ${id}`) as unknown as Row[])[0]; if (!d || !d.photo) throw new UserErr("No photo yet.");
  return { data: await stRead("Deliveries", id, "photo", d.photo) };
}
async function transferPhotoData(tok: unknown, idIn: unknown, kind: unknown) {
  await user(tok); const id = String(idIn), col = kind === "stock" ? "stockPhoto" : "photo", t = ((await sql`select * from transfers where id = ${id}`) as unknown as Row[])[0];
  if (!t || !t[col]) throw new UserErr("No photo yet.");
  return { data: await stRead("Transfers", id, col, t[col]) };
}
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
    else if (b.fn === "undelivered") { const r = await undelivered(b); res = Object.assign({ result: r }, r); }   // bot: {fn, key} -> {ok, invs[], list[], drafts[]}
    else if (b.fn === "ppPromise") { const r = await ppPromise(b); res = Object.assign({ result: r }, r); }   // bot: {fn, key, inv} -> {ok, inv, short[]}
    else if (b.fn === "live") res = { ok: true, result: ((await cfg("live")) || []).filter((f: string) => READS[f] || WRITES[f] || f === "receiveSave" || f === "checkSave") };   // 11 Dec: receiveSave / checkSave are page switches for scanSave kinds   // screens switched to Supabase reads
    else if ((WRITES[b.fn] || READS[b.fn]) && Array.isArray(b.args)) await checkerGate(b.fn, b.args[0]);
    if (res) { /* answered above */ }
    else if (WRITES[b.fn]) res = { ok: true, result: await WRITES[b.fn](...(Array.isArray(b.args) ? b.args : [])) };
    else if (READS[b.fn]) res = { ok: true, result: await READS[b.fn](...(Array.isArray(b.args) ? b.args : [])) };
    else throw new Error("Unknown action.");
  } catch (e) {
    res = { ok: false, error: String((e as Error)?.message || e), user: e instanceof UserErr || undefined };   // user: a rule message to show as is (no Apps Script retry)
  }
  return new Response(JSON.stringify(res), { headers: { ...h, "Content-Type": "application/json" } });
});
