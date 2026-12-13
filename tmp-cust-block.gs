/* ---------- customers page (V118, Alfred 13 Dec 2026: "a new one for us customer list … filter by most order least order by qty by amount credit unused,
   sample credit, free sample, engage but no reply to follow up … include a whatsap button"). Who: Alfred, Joscelyn and Haizul only (Tong not).
   Reads the bot sheet (read only): Bukku customers (A–H; I–X nightly Bukku totals when the bot adds them), Groups, Orders, New customers, Samples,
   Lead checks, Prospects (only ones that replied / are interested), Dec FOC list (picked Y), Chat activity (bot v70). One row per shop, merged by
   WhatsApp number, Bukku contact / group, then shop name. Notes and "Followed up" are saved in this app's own tab 'Customer notes'. ---------- */
const CUST_PEOPLE_ = ['ALFRED', 'JOSCELYN', 'HAIZUL'];
function custOk_(u) { return CUST_PEOPLE_.indexOf(normName_(u && u.name)) >= 0; }
function custUser_(tok) { const u = user_(tok); if (!custOk_(u)) throw new Error('The customer list is only for Alfred, Joscelyn and Haizul.'); return u; }
function bigPut_(k, obj, ttl) {
  try { const js = JSON.stringify(obj), n = Math.ceil(js.length / 25000), m = {}; for (let i = 0; i < n; i++) m[k + '_' + i] = js.slice(i * 25000, (i + 1) * 25000);
    m[k] = String(n); CacheService.getScriptCache().putAll(m, ttl); } catch (e) {}
}
function bigGet_(k) {
  try { const ch = CacheService.getScriptCache(), n = +(ch.get(k) || 0); if (!n) return null; const ks = []; for (let i = 0; i < n; i++) ks.push(k + '_' + i);
    const g = ch.getAll(ks); let s = ''; for (let i = 0; i < n; i++) { if (g[ks[i]] == null) return null; s += g[ks[i]]; } return JSON.parse(s); } catch (e) { return null; }
}
function custNk_(s) { return String(s == null ? '' : s).toUpperCase().replace(/&/g, ' AND ').replace(/\b(SDN\.?\s*BHD\.?|SDN|BHD|ENTERPRISE|PLT|PTE\.?\s*LTD\.?|LTD|THE|CAFE|CAFÉ)\b/g, ' ').replace(/[^A-Z0-9㐀-鿿]/g, ''); }
function custBuild_() {
  const ss = SpreadsheetApp.openById(BOT_SS_ID), T0 = Date.now();
  const tab = n => { const sh = ss.getSheetByName(n); if (!sh || sh.getLastRow() < 1) return { ok: false, h: [], rows: [] }; const v = sh.getDataRange().getValues(); return { ok: true, h: (v[0] || []).map(x => String(x).trim().toLowerCase()), rows: v.slice(1) }; };
  const col = (t, re, not) => t.h.findIndex(x => re.test(x) && !(not && not.test(x)));
  const S = x => String(x == null ? '' : x).trim(), cell = (r, c) => c >= 0 ? S(r[c]) : '';
  const num = (r, c) => c >= 0 ? (Number(S(r[c]).replace(/[^\d.-]/g, '')) || 0) : 0;
  const day = (r, c) => { if (c < 0) return ''; const x = r[c]; if (x instanceof Date) return Utilities.formatDate(x, TZ, 'yyyy-MM-dd'); const s = S(x); let m = /^(\d{4})-(\d\d)-(\d\d)/.exec(s); if (m) return m[0];
    m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(s); if (m) { let a = +m[1], b = +m[2]; if (a > 12) { const t = a; a = b; b = t; } return m[3] + '-' + ('0' + a).slice(-2) + '-' + ('0' + b).slice(-2); } return ''; };
  const dtm = (r, c) => { if (c < 0) return ''; const x = r[c]; if (x instanceof Date) return Utilities.formatDate(x, TZ, 'yyyy-MM-dd HH:mm'); const s = S(x); return /^\d{4}-\d\d-\d\d/.test(s) ? s.slice(0, 16) : ''; };
  const team = {}; teamRows_().forEach(t => { if (t.phone) team[t.phone] = 1; });
  const E = [], byPh = {}, byNm = {}, byId = {}, byGrp = {};
  const ent = name => { const e = { n: S(name), lg: '', ph: [], tag: {}, area: '', type: '', code: '', cid: '', grp: '', link: '', inv: 0, bctn: 0, bqty: 0, bamt: 0, bcn: 0, out: 0, od: 0, credit: 0, foc: 0, i90: 0, a90: 0, first: '', blast: '', cur: '',
    on: 0, octn: 0, oamt: 0, olast: '', ofirst: '', unpaid: 0, r: [], s: null, lead: null, pr: null, fc: null, chat: null, src: {}, inactive: false }; E.push(e); return e; };
  const addPh = (e, p) => { p = normPhone_(p); if (p.length < 8 || e.ph.indexOf(p) >= 0) return; e.ph.push(p); if (!byPh[p]) byPh[p] = e; };
  const addNm = (e, n) => { const k = custNk_(n); if (k.length >= 3 && !byNm[k]) byNm[k] = e; };
  const find = (ph, name) => { const p = normPhone_(ph), k = custNk_(name); return (p.length >= 8 && byPh[p]) || (k.length >= 3 && byNm[k]) || null; };
  const get = (ph, name, src) => { let e = find(ph, name); if (!e) { e = ent(name); addNm(e, name); } if (!e.n && name) e.n = S(name); addPh(e, ph); e.src[src] = 1; return e; };

  /* 1. Bukku customers (contact list; I–X are the nightly Bukku totals) */
  const bc = tab('Bukku customers'); let hasB = false;
  if (bc.ok) {
    const c = (re, not) => col(bc, re, not), x8 = (re, not) => bc.h.findIndex((x, i) => i >= 8 && re.test(x) && !(not && not.test(x)));   // I–Y: the bot's nightly Bukku totals (beku invoices only)
    const L = c(/^legal/), D = c(/^display/), C = c(/^code/), P = c(/^phone/), St = c(/^status/), G0 = c(/^last inv/), H = c(/^invoices$/), I = x8(/contact|bukku\s*id/), J = x8(/currenc/), K = x8(/first/),
      L2 = x8(/last/), M = x8(/invoiced|invoice total|total invoiced/, /90|last|first/), N = x8(/credit note|\bcn\b/), O = x8(/outstanding/), Pd = x8(/overdue/), Q = x8(/unused|unapplied|credit left|available credit/), R = x8(/carton|ctn/),
      Sq = x8(/pack|other/), Tf = x8(/free|foc/), U = x8(/90/, /rm|amount|myr|value|invoiced|total/), Vv = x8(/90/, /^invoices? last/), X = x8(/whatsapp/), Y = x8(/beku inv/), G = L2 >= 0 ? L2 : G0;
    hasB = M >= 0 || Q >= 0;
    bc.rows.forEach(r => {
      const name = cell(r, D) || cell(r, L); if (!name) return;
      const e = ent(name); e.lg = cell(r, L) !== name ? cell(r, L) : ''; e.code = cell(r, C); e.cid = cell(r, I); e.src.bukku = 1; e.inactive = /inactive/i.test(cell(r, St));
      addPh(e, cell(r, P)); addPh(e, cell(r, X)); addNm(e, name); addNm(e, cell(r, L)); if (e.cid) byId[e.cid] = e;
      e.inv = Y >= 0 ? num(r, Y) : num(r, H); e.binvAll = num(r, H); e.blast = day(r, G); e.first = day(r, K); e.cur = cell(r, J);
      e.bamt = num(r, M); e.bcn = num(r, N); e.out = num(r, O); e.od = num(r, Pd); e.credit = num(r, Q); e.bctn = num(r, R); e.bqty = num(r, Sq); e.foc = num(r, Tf); e.i90 = num(r, U); e.a90 = num(r, Vv);
    });
  }
  /* 2. Groups (customer WhatsApp groups: Bukku contact id + invite link) */
  const gp = tab('Groups');
  if (gp.ok) { const gI = col(gp, /^group id/), gN = col(gp, /^group name/), gC = col(gp, /contact/), gU = col(gp, /^customer/), gL = col(gp, /invite/);
    gp.rows.forEach(r => { const id = cell(r, gI); if (!id) return; let e = byId[cell(r, gC)] || find('', cell(r, gU)) || find('', cell(r, gN));
      if (!e) { e = ent(cell(r, gU) || cell(r, gN)); addNm(e, e.n); }
      e.grp = id; e.link = /^https:\/\/chat\.whatsapp\.com\//.test(cell(r, gL)) ? cell(r, gL) : e.link; e.src.group = 1; byGrp[id] = e; }); }
  /* 3. Orders (bot orders since Nov 2026: group / private / website) */
  const od = tab('Orders');
  if (od.ok) { const oD = col(od, /^date$/), oW = col(od, /whatsapp/), oN = col(od, /business name/), oI = col(od, /items/), oSub = col(od, /^subtotal/), oInv = col(od, /invoice/), oPay = col(od, /^payment/),
      oSrc = col(od, /^source/), oSt = col(od, /^status$/), oRes = col(od, /bukku result/), oNote = col(od, /^notes?$/), oCur = col(od, /^currency/);
    od.rows.forEach(r => {
      const st = cell(r, oSt), res = cell(r, oRes), pay = cell(r, oPay), web = /^web/i.test(cell(r, oSrc));
      if (/^cancel/i.test(st) || /^cancel/i.test(res) || /refund/i.test(pay) || /\bTEST\b/.test(cell(r, oI))) return;
      if (web && !/^paid/i.test(pay)) return;
      const w = cell(r, oW), name = cell(r, oN); if (!w && !name) return;
      let e = /@g\.us$/.test(w) ? byGrp[w] : null; if (!e) e = get(/@g\.us$/.test(w) ? '' : w, name, 'orders'); e.src.orders = 1;
      const items = parseItems_(cell(r, oI)).filter(x => !x.sample), d = day(r, oD), inv = cell(r, oInv);
      e.on++; e.octn += items.reduce((a, x) => a + (+x.n || 0), 0); e.oamt += num(r, oSub);
      if (d && d > e.olast) e.olast = d; if (d && (!e.ofirst || d < e.ofirst)) e.ofirst = d;
      if (inv && !/^paid/i.test(pay) && !/draft/i.test(res)) e.unpaid++;
      if (!e.cur) e.cur = cell(r, oCur);
      e.r.push({ d: d, inv: inv, amt: num(r, oSub), it: items.map(x => x.name + ' ×' + x.n).join(', ').slice(0, 160), paid: /^paid/i.test(pay) ? 'paid' : inv ? (pay || 'unpaid').slice(0, 30) : 'no invoice yet' });
    }); }
  /* 4. New customers (details the bot collected) */
  const nc = tab('New customers');
  if (nc.ok) { const nD = col(nc, /^date/), nW = col(nc, /whatsapp/), nN = col(nc, /business name/), nT = col(nc, /business type/), nP = col(nc, /person/), nA = col(nc, /^area/), nS = col(nc, /^status/), nF = col(nc, /freezer/), nI = col(nc, /interested/);
    nc.rows.forEach(r => { const name = cell(r, nN), w = cell(r, nW); if (!name && !w) return; if (team[normPhone_(w)] && /chaleur/i.test(name)) return;
      const e = get(w, name, 'details'); e.lead = { d: day(r, nD), person: cell(r, nP), status: cell(r, nS), freezer: cell(r, nF).slice(0, 60), want: cell(r, nI).slice(0, 120) };
      if (!e.area) e.area = cell(r, nA); if (!e.type) e.type = cell(r, nT); }); }
  /* 5. Samples (sample boxes; J credit expires, K credit status) */
  const sp = tab('Samples');
  if (sp.ok) { const sD = col(sp, /^date/), sW = col(sp, /whatsapp/), sN = col(sp, /business name/), sI = col(sp, /sample items/), sInv = col(sp, /invoice/), sA = col(sp, /^amount/), sP = col(sp, /^payment/),
      sDl = col(sp, /delivered/), sX = col(sp, /expires/), sK = col(sp, /credit status/), sF = col(sp, /follow/), sNo = col(sp, /^notes?$/);
    sp.rows.forEach(r => { const name = cell(r, sN), w = cell(r, sW); if (!name && !w) return; if (/^(ff|test)$/i.test(name)) return;
      const e = get(w, name, 'sample'), amt = num(r, sA);
      e.s = { d: day(r, sD), items: cell(r, sI).slice(0, 200), inv: cell(r, sInv), amt: amt, paid: /^paid/i.test(cell(r, sP)), del: day(r, sDl), exp: day(r, sX), st: cell(r, sK).slice(0, 60), fu: cell(r, sF).slice(0, 60),
        free: amt === 0 || /\b(foc|free)\b/i.test(cell(r, sNo)) };
      if (e.s.free) e.foc = Math.max(e.foc, 1); }); }
  /* 6. Lead checks (bot looked the shop up) */
  const lc = tab('Lead checks');
  if (lc.ok) { const lD = col(lc, /^when/), lW = col(lc, /^phone/), lN = col(lc, /business name/), lL = col(lc, /location/), lS = col(lc, /^source/), lNo = col(lc, /^note/);
    lc.rows.forEach(r => { if (/^TEST/.test(cell(r, lNo))) return; const name = cell(r, lN), w = cell(r, lW); if (!name && !w) return;
      const e = get(w, name, 'lead'); if (!e.lead) e.lead = { d: day(r, lD), person: '', status: '', freezer: '', want: '' }; if (!e.area) e.area = cell(r, lL).slice(0, 60); e.lead.via = cell(r, lS); }); }
  /* 7. Prospects (shops we messaged): only the ones that replied, are interested or took a sample; others only add info to a known shop */
  const pr = tab('Prospects');
  if (pr.ok) { const pN = col(pr, /business name/), pT = col(pr, /^type/), pA = col(pr, /^area/), pW = col(pr, /^phone/), pE = col(pr, /date approached/), pRp = col(pr, /reply/), pS = col(pr, /sample sent/), pSt = col(pr, /^status/), pNo = col(pr, /^notes?$/), pLd = col(pr, /list date/);
    pr.rows.forEach(r => { const name = cell(r, pN), w = cell(r, pW); if (!name) return; const st = cell(r, pSt), rp = cell(r, pRp), sm = cell(r, pS);
      const keep = !/do not contact|^no\b/i.test(st) && (/^(y|yes)/i.test(rp) || /interest|customer|sample/i.test(st) || /^(y|yes)/i.test(sm));
      let e = find(w, name); if (!e && !keep) return; if (!e) e = get(w, name, 'prospect'); else { addPh(e, w); e.src.prospect = 1; }
      e.pr = { d: day(r, pE) || day(r, pLd), reply: rp.slice(0, 40), sample: sm.slice(0, 40), st: st.slice(0, 60), note: cell(r, pNo).slice(0, 160), dnc: /do not contact/i.test(st) };
      if (!e.area) e.area = cell(r, pA); if (!e.type) e.type = cell(r, pT); }); }
  /* 8. Dec FOC list (free sample drops Alfred picked Y) */
  const fc = tab('Dec FOC list');
  if (fc.ok) { const fP = col(fc, /^pick/), fN = col(fc, /^name/), fT = col(fc, /^type/), fA = col(fc, /^area/), fW = col(fc, /^phone/);
    fc.rows.forEach(r => { if (!/^y/i.test(cell(r, fP))) return; const name = cell(r, fN); if (!name) return;
      const e = get(cell(r, fW), name, 'foc'); e.fc = { list: 'Dec FOC list' }; if (!e.area) e.area = cell(r, fA); if (!e.type) e.type = cell(r, fT); }); }
  /* 9. Chat activity (bot v70: last message in / out per private chat) */
  const ca = tab('Chat activity'); let hasC = false;
  if (ca.ok) { const cP = col(ca, /^phone/), cN = col(ca, /^name/), cI = col(ca, /last in$/), cO = col(ca, /last out/), cT = col(ca, /last in text/), cPa = col(ca, /^paused$/);
    ca.rows.forEach(r => { const p = normPhone_(cell(r, cP)); if (p.length < 8 || team[p]) return; hasC = true;
      const e = get(p, find(p, '') ? '' : cell(r, cN), 'chat'); if (!e.n) e.n = cell(r, cN) || '+' + p;
      e.chat = { i: dtm(r, cI), o: dtm(r, cO), t: cell(r, cT).slice(0, 80), pz: /^y/i.test(cell(r, cPa)) }; }); }

  const today = todayIso_(), ago = n => addDays_(today, -n), old2 = Utilities.formatDate(new Date(Date.now() - 2 * 864e5), TZ, 'yyyy-MM-dd HH:mm');
  const rows = E.filter(e => (e.n || e.ph.length) && !(Object.keys(e.src).length === 1 && e.src.bukku && !e.inv)).map(e => {
    const orders = Math.max(e.inv, e.on), last = [e.blast, e.olast].sort().pop() || '';
    const sampleOnly = e.s && e.on === 0 && e.inv <= 1;
    const tag = e.inv > 0 && !sampleOnly || e.on > 0 ? 'Customer' : e.s ? 'Sample' : e.lead || e.chat || e.fc ? 'Lead' : e.pr ? 'Prospect' : 'Account';
    const s = e.s ? Object.assign({}, e.s, { open: !!(e.s.paid || e.s.free) && !/used|expired/i.test(e.s.st) && (!e.s.exp || e.s.exp >= today) }) : null;
    const noOrderAfterSample = !!(e.s && e.s.d && !(e.olast > e.s.d) && !(e.blast > addDays_(e.s.d, 1)));
    const fu = !!(e.chat && e.chat.o && (!e.chat.i || e.chat.i < e.chat.o) && e.chat.o < old2);
    const wa = e.link || (e.ph[0] ? 'https://wa.me/' + e.ph[0] : '');
    const keys = e.ph.map(p => 'P:' + p).concat(e.code ? ['B:' + e.code] : [], e.grp ? ['G:' + e.grp] : [], custNk_(e.n).length >= 3 ? ['N:' + custNk_(e.n)] : []);
    return { k: keys[0] || 'N:' + e.n, ks: keys, n: e.n || '+' + e.ph[0], lg: e.lg, tag: tag, area: e.area, type: e.type, ph: e.ph[0] || '', grp: !!e.grp, wa: wa, code: e.code, inactive: e.inactive,
      ord: orders, ctn: e.bctn || e.octn, qty: e.bqty, amt: Math.round(((e.bamt ? e.bamt - e.bcn : e.oamt)) * 100) / 100, amtSrc: e.bamt ? 'bukku' : 'orders', last: last, first: e.first || e.ofirst,
      credit: e.credit, out: e.out, od: e.od, unpaid: e.unpaid, i90: e.i90, a90: e.a90, cur: e.cur, foc: !!(e.foc || e.fc || (e.s && e.s.free)), s: s, sNo: noOrderAfterSample,
      lead: e.lead, pr: e.pr, chat: e.chat, fu: fu, quiet: tag === 'Customer' && !!last && last < ago(30), src: Object.keys(e.src), r: e.r.sort((a, b) => (b.d || '').localeCompare(a.d || '')).slice(0, 6) };
  });
  return { rows: rows, at: stamp_().slice(0, 16), hasBukku: hasB, hasChat: hasC, ms: Date.now() - T0 };
}
function custNotes_() {
  const sh = ss_().getSheetByName('Customer notes'); if (!sh || sh.getLastRow() < 2) return {};
  const out = {};
  sh.getRange(2, 1, sh.getLastRow() - 1, 6).getValues().forEach(r => { const k = String(r[2] || ''); if (!k) return; const o = out[k] || (out[k] = { note: '', noteAt: '', noteBy: '', fol: '', folBy: '', log: [] });
    const at = r[0] instanceof Date ? Utilities.formatDate(r[0], TZ, 'yyyy-MM-dd HH:mm') : String(r[0]).slice(0, 16), kind = String(r[4]), tx = String(r[5] || '');
    if (kind === 'note') { o.note = tx; o.noteAt = at; o.noteBy = String(r[1]); } if (kind === 'followed') { o.fol = at; o.folBy = String(r[1]); }
    o.log.push({ at: at, by: String(r[1]), kind: kind, t: tx.slice(0, 300) }); });
  Object.keys(out).forEach(k => { out[k].log = out[k].log.slice(-8).reverse(); });
  return out;
}
function custWithNotes_(base) {
  const N = custNotes_();
  base.rows.forEach(r => { const hit = r.ks.map(k => N[k]).filter(Boolean);
    if (!hit.length) return; const m = { note: '', noteAt: '', noteBy: '', fol: '', folBy: '', log: [] };
    hit.forEach(o => { if (o.noteAt >= m.noteAt) { m.note = o.note; m.noteAt = o.noteAt; m.noteBy = o.noteBy; } if (o.fol > m.fol) { m.fol = o.fol; m.folBy = o.folBy; } m.log = m.log.concat(o.log); });
    m.log.sort((a, b) => b.at.localeCompare(a.at)); m.log = m.log.slice(0, 8); r.nt = m;
    if (r.fu && m.fol && r.chat && m.fol >= r.chat.o) r.fu = false;   // followed up after our last message: off the follow-up list
  });
  return base;
}
function customersList(tok, fresh) {
  const u = custUser_(tok);
  let base = fresh ? null : bigGet_('cust_v1');
  if (!base) { base = custBuild_(); bigPut_('cust_v1', base, 600); }
  base = custWithNotes_(base); base.me = u.name;
  return base;
}
function customerNote(tok, key, name, kind, text) {
  const u = custUser_(tok); key = clean_(key, 120); if (!/^[PBGN]:/.test(key)) throw new Error('Unknown customer.');
  kind = kind === 'followed' ? 'followed' : 'note'; text = clean_(text, 1000).replace(/[\r\n]+/g, ' ');
  const ss = ss_(); let sh = ss.getSheetByName('Customer notes');
  if (!sh) { sh = ss.insertSheet('Customer notes'); sh.appendRow(['at', 'who', 'key', 'name', 'kind', 'text']); sh.setFrozenRows(1); sh.getRange(1, 1, 1, 6).setFontWeight('bold'); sh.getRange(1, 1, 1000, 6).setNumberFormat('@'); }
  const lock = wlock_(); lock.waitLock(20000);
  try { sh.appendRow([stamp_().slice(0, 16), u.name, key, clean_(name, 120), kind, text]); } finally { lock.releaseLock(); }
  log_(u.name, kind === 'followed' ? 'customer followed up' : 'customer note', clean_(name, 80), text.slice(0, 120));
  const N = custNotes_(); return { key: key, nt: N[key] || null };
}
/* editor check: builds the list once and logs counts (nothing is written) */
function custTest() { const b = custBuild_(), c = {}; b.rows.forEach(r => { c[r.tag] = (c[r.tag] || 0) + 1; });
  Logger.log(JSON.stringify({ rows: b.rows.length, tags: c, ms: b.ms, hasBukku: b.hasBukku, hasChat: b.hasChat, kb: Math.round(JSON.stringify(b).length / 1024), top: b.rows.filter(r => r.tag === 'Customer').sort((x, y) => y.ord - x.ord).slice(0, 3).map(r => [r.n, r.ord, r.ctn, r.amt, r.last, r.wa ? 'wa' : '']) })); return c; }
