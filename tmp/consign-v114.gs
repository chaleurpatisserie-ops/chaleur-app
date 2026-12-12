/* ---------- consignment (Alfred 12 Dec 2026: "send ok, balance ok, sales both, bill ok, recon ok"). First outlet Fishclub, CA retail packs.
   Tabs: Outlets (one row per outlet) and Consign (ledger, one row per movement, quantities in PACKS).
   kind: sent | sold (cause 'report' or 'count') | count (snapshot, qty = counted) | adjust (count found more than the records) | return | writeoff (payer outlet/us) | bill (a monthly bill, ref = job).
   Sold / write-off rows get ref = the bill id once billed. Every Bukku write is a bot job (tab 'BEKU packing'): 'consign do' and 'consign bill'. ---------- */
HEAD.Outlets = ['name', 'locations', 'contact', 'share', 'prices', 'terms', 'pullDays', 'active', 'note', 'updatedBy', 'updatedAt'];
HEAD.Consign = ['id', 'at', 'outlet', 'loc', 'kind', 'sku', 'batch', 'bb', 'qty', 'price', 'cause', 'payer', 'ref', 'photo', 'by', 'from', 'to', 'note'];
function addRow_(name, obj) {
  const sh = sheet_(name), h = HEAD[name], r = h.map(k => obj[k] == null ? '' : obj[k]);
  sh.appendRow(r);
  if (MEMO_[name]) { const o = { _row: MEMO_[name].length + 2 }; h.forEach((k, j) => { o[k] = r[j]; }); MEMO_[name].push(o); chg_(name, o._row); touch_(name); } else dropRows_(name);
}
function outlets_() {
  return rows_('Outlets').filter(o => String(o.name).trim()).map(o => {
    let prices = {}; try { prices = JSON.parse(o.prices || '{}') || {}; } catch (e) { prices = {}; }
    return { _row: o._row, name: String(o.name).trim(), locations: String(o.locations || '').split(/\s*[;\n]\s*/).map(x => x.trim()).filter(Boolean), contact: String(o.contact || ''), share: +o.share || 0,
      prices: prices, terms: +o.terms || 30, pullDays: +o.pullDays || 30, active: !/^(no|false|0)$/i.test(String(o.active || 'yes')), note: String(o.note || ''), updatedBy: o.updatedBy || '', updatedAt: String(o.updatedAt || '') };
  });
}
function outlet_(name) { const o = outlets_().find(x => x.name.toUpperCase() === String(name || '').trim().toUpperCase()); if (!o) throw new Error('Outlet not found: ' + name); return o; }
function outletOf_(loc) { const L = String(loc || '').toUpperCase(); return outlets_().find(o => o.locations.some(l => l.toUpperCase() === L)) || null; }
function csId_(pre) { const ymd = todayIso_().slice(2).replace(/-/g, ''), p = pre + ymd + '-', n = rows_('Consign').filter(r => String(r.id).indexOf(p) === 0).map(r => String(r.id)).filter((v, i, a) => a.indexOf(v) === i).length + 1; return p + ('0' + n).slice(-2); }
const r2_ = n => Math.round(n * 100) / 100;
function cPrice_(o, sku) { const s = +o.prices[sku] || 0; return { shelf: s, net: r2_(s * (1 - (+o.share || 0) / 100)) }; }
/* balance per outlet location and SKU (packs), batch split is FIFO by best-before (oldest sold first) */
function csBal_(o, all) {
  const rows = (all || rows_('Consign')).filter(r => String(r.outlet).toUpperCase() === o.name.toUpperCase());
  const by = {}, key = (l, s) => l + '|' + s;
  const g = (l, s) => by[key(l, s)] || (by[key(l, s)] = { loc: l, sku: s, sent: 0, soldReport: 0, soldCount: 0, ret: 0, woUs: 0, woOutlet: 0, adj: 0, batches: {}, lastCount: '', lastReport: '', counted: null });
  rows.forEach(r => {
    const q = +r.qty || 0, x = r.sku ? g(r.loc, r.sku) : null; if (!x) return;
    if (r.kind === 'sent') { x.sent += q; const b = x.batches[r.batch] || (x.batches[r.batch] = { batch: r.batch, bb: String(r.bb || ''), sent: 0 }); b.sent += q; }
    else if (r.kind === 'sold') { if (r.cause === 'count') x.soldCount += q; else { x.soldReport += q; if (String(r.at) > x.lastReport) x.lastReport = String(r.at).slice(0, 10); } }
    else if (r.kind === 'return') x.ret += q;
    else if (r.kind === 'adjust') x.adj += q;   // a count found MORE than the records: the count wins
    else if (r.kind === 'writeoff') { if (r.payer === 'outlet') x.woOutlet += q; else x.woUs += q; }
    else if (r.kind === 'count') { if (String(r.at) >= x.lastCount) { x.lastCount = String(r.at).slice(0, 10); x.counted = q; } }
  });
  const t = todayIso_();
  return Object.keys(by).map(k => {
    const x = by[k]; x.sold = x.soldReport + x.soldCount; x.onHand = x.sent + x.adj - x.sold - x.ret - x.woUs - x.woOutlet;
    let out = Math.max(0, x.sent - x.onHand); const bl = Object.keys(x.batches).map(b => x.batches[b]).sort((a, b) => String(a.bb).localeCompare(String(b.bb)));
    bl.forEach(b => { const u = Math.min(b.sent, Math.max(0, out)); out -= u; b.onHand = b.sent - u; b.days = b.bb ? Math.round((new Date(b.bb + 'T00:00:00Z') - new Date(t + 'T00:00:00Z')) / 864e5) : null; b.pull = b.onHand > 0 && b.days != null && b.days <= o.pullDays; });
    x.batches = bl; x.name = (CATALOG.find(p => p.sku === x.sku) || {}).name || x.sku; return x;
  }).sort((a, b) => (a.loc + a.name).localeCompare(b.loc + b.name));
}
/* sold + write-offs the outlet pays for, not billed yet */
function csUnbilled_(o, from, to, all) {
  const rows = (all || rows_('Consign')).filter(r => String(r.outlet).toUpperCase() === o.name.toUpperCase() && !r.ref && (r.kind === 'sold' || (r.kind === 'writeoff' && r.payer === 'outlet')) && (!from || String(r.at).slice(0, 10) >= from) && (!to || String(r.at).slice(0, 10) <= to));
  const per = {};
  rows.forEach(r => { const p = per[r.sku] || (per[r.sku] = Object.assign({ sku: r.sku, name: (CATALOG.find(c => c.sku === r.sku) || {}).name || r.sku, qty: 0, wo: 0 }, cPrice_(o, r.sku))); p.qty += +r.qty || 0; if (r.kind === 'writeoff') p.wo += +r.qty || 0; });
  const lines = Object.keys(per).map(k => per[k]).filter(l => l.qty); lines.forEach(l => { l.amount = r2_(l.qty * l.net); });
  return { rows: rows, lines: lines, total: r2_(lines.reduce((a, l) => a + l.amount, 0)), missingPrice: lines.filter(l => !l.shelf).map(l => l.sku) };
}
function consignHome(tok) {
  user_(tok); const all = rows_('Consign');
  return { outlets: outlets_().map(o => { const b = csBal_(o, all), u = csUnbilled_(o, '', '', all);
    return { name: o.name, active: o.active, locations: o.locations, share: o.share, onHand: b.reduce((a, x) => a + x.onHand, 0), unbilled: u.lines.reduce((a, l) => a + l.qty, 0), unbilledAmt: u.total,
      lastCount: b.reduce((a, x) => x.lastCount > a ? x.lastCount : a, ''), lastReport: b.reduce((a, x) => x.lastReport > a ? x.lastReport : a, ''), pull: b.reduce((a, x) => a + x.batches.filter(y => y.pull).length, 0) }; }),
    mgr: isMgr_(user_(tok)) };
}
function consignOutlet(tok, name) {
  const u = user_(tok), o = outlet_(name), all = rows_('Consign'), bal = csBal_(o, all), un = csUnbilled_(o, '', '', all);
  const mine = all.filter(r => String(r.outlet).toUpperCase() === o.name.toUpperCase());
  /* what can be sent: packed cartons of retail (-RT) SKUs at HQ / PowerPro, by SKU and source */
  const bs = bmap_(), avail = {};
  rows_('Cartons').forEach(c => { if (c.status !== 'packed') return; const b = bs[c.batch]; if (!b || b.status === 'cancelled' || !/-RT$/.test(String(b.sku))) return; const l = locName_(c.location); if (!(l === 'HQ Freezer' || isWh_(l))) return; if (String(b.bestBefore) < todayIso_()) return;
    const k = b.sku + '|' + l, a = avail[k] || (avail[k] = { sku: b.sku, name: b.name, from: l, cartons: 0, pcs: +b.pcs || 0 }); a.cartons++; });
  /* recon: per count, the packs the count found sold beyond what reports said (count wins) */
  const recon = mine.filter(r => (r.kind === 'sold' && r.cause === 'count') || r.kind === 'adjust').map(r => ({ at: String(r.at).slice(0, 16), loc: r.loc, sku: r.sku, name: (CATALOG.find(c => c.sku === r.sku) || {}).name || r.sku, qty: (r.kind === 'adjust' ? -1 : 1) * (+r.qty || 0), note: r.note || '' }));
  const losses = mine.filter(r => r.kind === 'writeoff').map(r => ({ at: String(r.at).slice(0, 16), loc: r.loc, sku: r.sku, name: (CATALOG.find(c => c.sku === r.sku) || {}).name || r.sku, qty: +r.qty || 0, cause: r.cause, payer: r.payer, photo: r.photo || '', by: r.by }));
  const bills = {}; mine.filter(r => r.kind === 'bill').forEach(r => { bills[r.id] = { id: r.id, at: String(r.at).slice(0, 16), from: r.from, to: r.to, total: +r.price || 0, packs: +r.qty || 0, by: r.by, note: r.note || '' }; });
  const sends = {}; mine.filter(r => r.kind === 'sent').forEach(r => { const s = sends[r.ref] || (sends[r.ref] = { id: r.ref, at: String(r.at).slice(0, 16), loc: r.loc, from: r.from, packs: 0, by: r.by }); s.packs += +r.qty || 0; });
  return { outlet: { name: o.name, locations: o.locations, contact: o.contact, share: o.share, prices: o.prices, terms: o.terms, pullDays: o.pullDays, active: o.active, note: o.note },
    mgr: isMgr_(u), bal: bal, unbilled: un.lines, unbilledTotal: un.total, missingPrice: un.missingPrice,
    avail: Object.keys(avail).map(k => avail[k]).sort((a, b) => (a.name + a.from).localeCompare(b.name + b.from)),
    retail: CATALOG.filter(p => /-RT$/.test(p.sku)).map(p => ({ sku: p.sku, name: p.name })),
    recon: recon.reverse().slice(0, 60), losses: losses.reverse().slice(0, 60), bills: Object.keys(bills).map(k => bills[k]).reverse(), sends: Object.keys(sends).map(k => sends[k]).reverse().slice(0, 30),
    history: mine.slice(-80).reverse().map(r => ({ at: String(r.at).slice(0, 16), kind: r.kind, loc: r.loc, sku: r.sku, qty: +r.qty || 0, cause: r.cause, payer: r.payer, ref: r.ref || r.id, by: r.by, photo: r.photo || '', note: r.note || '' })) };
}
function consignOutletSave(tok, d) {
  FRESH_ = true; const u = user_(tok); if (!isMgr_(u)) throw new Error('Managers only.');
  d = d || {}; const name = clean_(d.name, 80); if (!name) throw new Error('Type the outlet name.');
  const locs = (Array.isArray(d.locations) ? d.locations : String(d.locations || '').split(/[;\n]/)).map(x => clean_(x, 80)).filter(Boolean);
  if (!locs.length) throw new Error('Add at least one location (e.g. "Fishclub Mount Austin").');
  locs.forEach(l => { if (/^(hq|powerpro)/i.test(l) || isWh_(l)) throw new Error(l + ' is our own place, not an outlet location.'); const other = outletOf_(l); if (other && other.name.toUpperCase() !== name.toUpperCase()) throw new Error(l + ' already belongs to ' + other.name + '.'); });
  const share = +d.share; if (!(share >= 0 && share < 100)) throw new Error('Share must be 0 to 99 %.');
  const prices = {}; Object.keys(d.prices || {}).forEach(k => { const v = +d.prices[k]; if (v > 0) prices[clean_(k, 40)] = r2_(v); });
  const lock = wlock_(); lock.waitLock(20000);
  try {
    const ex = outlets_().find(x => x.name.toUpperCase() === (clean_(d.old, 80) || name).toUpperCase());
    const obj = { name: name, locations: locs.join('; '), contact: clean_(d.contact, 120), share: share, prices: JSON.stringify(prices), terms: Math.max(0, Math.round(+d.terms || 30)), pullDays: Math.max(0, Math.round(+d.pullDays || 30)), active: d.active === false ? 'no' : 'yes', note: clean_(d.note, 300), updatedBy: u.name, updatedAt: stamp_() };
    if (ex) { if (ex.name !== name && rows_('Consign').some(r => String(r.outlet).toUpperCase() === ex.name.toUpperCase())) throw new Error('This outlet already has movements, so its name cannot change.'); setRow_('Outlets', ex._row, obj); }
    else addRow_('Outlets', obj);
    log_(u.name, ex ? 'outlet edit' : 'outlet new', name, locs.join('; ') + ' · share ' + share + '%');
  } finally { lock.releaseLock(); }
  return consignOutlet(tok, name);
}
/* send by SKU and cartons; the app takes the cartons (oldest best-before first, stickered first) from HQ or PowerPro and moves them to the outlet location.
   Stock stays ours. A bot job makes the Bukku DELIVERY ORDER. From PowerPro: at least 4 cartons per location (Alfred). */
function consignSend(tok, outletName, loc, from, lines, note) {
  sbPullQ_(); FRESH_ = true; const u = user_(tok), o = outlet_(outletName);
  loc = clean_(loc, 80); if (o.locations.map(x => x.toUpperCase()).indexOf(loc.toUpperCase()) < 0) throw new Error('Pick one of ' + o.name + '\'s locations.'); loc = o.locations.find(x => x.toUpperCase() === loc.toUpperCase());
  from = locName_(clean_(from, 60)); if (!(from === 'HQ Freezer' || isWh_(from))) throw new Error('Send from HQ Freezer or the PowerPro Warehouse.');
  if (!o.active) throw new Error(o.name + ' is switched off.');
  const want = (lines || []).map(l => ({ sku: clean_(l.sku, 40), n: Math.floor(+l.n) })).filter(l => l.sku && l.n > 0); if (!want.length) throw new Error('Add at least one product with a number of cartons.');
  const tot = want.reduce((a, l) => a + l.n, 0); if (isWh_(from) && tot < 4) throw new Error('From PowerPro, send at least 4 cartons to one location.');
  const lock = wlock_(); lock.waitLock(20000);
  try {
    const bs = bmap_(), cs = rows_('Cartons'), id = csId_('CS'), at = stamp_(), got = [], per = {};
    want.forEach(l => {
      const pool = cs.filter(c => c.status === 'packed' && locName_(c.location) === from && bs[c.batch] && bs[c.batch].sku === l.sku && bs[c.batch].status !== 'cancelled' && String(bs[c.batch].bestBefore) >= todayIso_() && got.indexOf(c) < 0)
        .sort((a, b) => String(bs[a.batch].bestBefore).localeCompare(String(bs[b.batch].bestBefore)) || ((b.sticker ? 1 : 0) - (a.sticker ? 1 : 0)) || String(a.carton).localeCompare(String(b.carton)));
      if (pool.length < l.n) throw new Error(tc_((CATALOG.find(p => p.sku === l.sku) || {}).name || l.sku) + ': only ' + pool.length + ' carton(s) at ' + from + '.');
      pool.slice(0, l.n).forEach(c => got.push(c));
    });
    got.forEach(c => { const b = bs[c.batch]; c.status = 'consigned'; c.location = loc; c.delivery = id; c.updatedAt = at; setRow_('Cartons', c._row, c);
      const k = b.sku + '|' + b.batch, p = per[k] || (per[k] = { sku: b.sku, batch: b.batch, bb: String(b.bestBefore || ''), cartons: 0, packs: 0, ids: [] }); p.cartons++; p.packs += +b.pcs || 0; p.ids.push(c.carton); });
    Object.keys(per).forEach(k => { const p = per[k]; addRow_('Consign', { id: id, at: at, outlet: o.name, loc: loc, kind: 'sent', sku: p.sku, batch: p.batch, bb: p.bb, qty: p.packs, price: cPrice_(o, p.sku).net || '', ref: id, by: u.name, from: from, to: loc, note: p.cartons + ' ctn: ' + p.ids.join(' ') + (note ? ' | ' + clean_(note, 200) : '') }); });
    const L = Object.keys(per).map(k => per[k]);
    notify_('consign do', id, o.name, JSON.stringify({ outlet: o.name, contact: o.contact, location: loc, from: from, terms: o.terms, lines: L.map(p => ({ sku: p.sku, qty: p.packs, cartons: p.cartons, batch: p.batch, bb: p.bb, price: cPrice_(o, p.sku).net || null })), note: clean_(note, 200), by: u.name }), got.map(c => c.carton).join(' '), L.map(p => p.batch).join(' '));
    log_(u.name, 'consign send', id, o.name + ' · ' + loc + ' · ' + got.length + ' ctn from ' + from);
    return { id: id, cartons: got.length, packs: L.reduce((a, p) => a + p.packs, 0), lines: L.map(p => ({ sku: p.sku, name: (CATALOG.find(c => c.sku === p.sku) || {}).name || p.sku, batch: p.batch, bb: p.bb, cartons: p.cartons, packs: p.packs })) };
  } finally { lock.releaseLock(); }
}
/* kind: report (lines = packs SOLD in the period), count (lines = packs COUNTED in the freezer now), return (packs taken back), writeoff (packs thrown away, cause + payer) */
function consignRecord(tok, outletName, loc, kind, lines, extra) {
  FRESH_ = true; const u = user_(tok), o = outlet_(outletName); extra = extra || {};
  loc = clean_(loc, 80); const L0 = o.locations.find(x => x.toUpperCase() === loc.toUpperCase()); if (!L0) throw new Error('Pick one of ' + o.name + '\'s locations.'); loc = L0;
  if (['report', 'count', 'return', 'writeoff'].indexOf(kind) < 0) throw new Error('Unknown record type.');
  const ls = (lines || []).map(l => ({ sku: clean_(l.sku, 40), qty: Math.floor(+l.qty) })).filter(l => l.sku && l.qty >= 0 && (kind === 'count' || l.qty > 0));
  if (!ls.length) throw new Error('Type at least one quantity.');
  const from = clean_(extra.from, 10), to = clean_(extra.to, 10) || todayIso_();
  if (kind === 'report' && !/^\d{4}-\d{2}-\d{2}$/.test(from)) throw new Error('Give the report period (from and to).');
  if (kind === 'writeoff' && !clean_(extra.cause, 120)) throw new Error('Give the cause of the write-off.');
  if (kind === 'count' && !extra.photo) throw new Error('Take a photo of the freezer for the count.');
  const lock = wlock_(); lock.waitLock(20000);
  let photo = '';
  try {
    if (extra.photo) { const m = /^data:image\/(jpeg|png|webp);base64,(.+)$/.exec(String(extra.photo)); if (!m || m[2].length > 2.5e6) throw new Error('Photo missing or too big.');
      const P = props_(); let root; try { root = DriveApp.getFolderById(P.getProperty('ROOT_ID')); } catch (er) { root = DriveApp.getRootFolder(); }
      const it = root.getFoldersByName('BEKU Consignment'), fold = it.hasNext() ? it.next() : root.createFolder('BEKU Consignment');
      const f = fold.createFile(Utilities.newBlob(Utilities.base64Decode(m[2]), 'image/' + m[1], 'Consignment ' + o.name + ' ' + loc + ' ' + kind + ' ' + stamp_().replace(/[: ]/g, '') + '.jpg'));
      try { f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (er) {} photo = f.getUrl(); }
    const all = rows_('Consign'), bal = csBal_(o, all), id = csId_(kind === 'report' ? 'CR' : kind === 'count' ? 'CC' : kind === 'return' ? 'CT' : 'CW'), at = stamp_(), out = [];
    const cause = clean_(extra.cause, 120), payer = kind === 'writeoff' ? (extra.payer === 'outlet' ? 'outlet' : 'us') : '', note = clean_(extra.note, 300);
    ls.forEach(l => {
      const x = bal.find(b => b.loc === loc && b.sku === l.sku), have = x ? x.onHand : 0;
      if (kind !== 'count' && l.qty > have) throw new Error(tc_((CATALOG.find(p => p.sku === l.sku) || {}).name || l.sku) + ': only ' + have + ' pack(s) at ' + loc + ' by our records. Do a freezer count first if the records are wrong.');
      if (kind === 'count') {
        addRow_('Consign', { id: id, at: at, outlet: o.name, loc: loc, kind: 'count', sku: l.sku, qty: l.qty, photo: photo, by: u.name, note: 'expected ' + have + (note ? ' | ' + note : '') });
        const sold = have - l.qty;
        if (sold > 0) addRow_('Consign', { id: id, at: at, outlet: o.name, loc: loc, kind: 'sold', sku: l.sku, qty: sold, price: cPrice_(o, l.sku).net || '', cause: 'count', photo: photo, by: u.name, from: (x && (x.lastCount || '')) || '', to: todayIso_(), note: 'count: expected ' + have + ', counted ' + l.qty });
        out.push({ sku: l.sku, expected: have, counted: l.qty, sold: Math.max(0, sold), over: sold < 0 ? -sold : 0 });
        if (sold < 0) addRow_('Consign', { id: id, at: at, outlet: o.name, loc: loc, kind: 'adjust', sku: l.sku, qty: -sold, photo: photo, by: u.name, note: 'count: expected ' + have + ', counted ' + l.qty + ' (more than our records)' });
        if (sold < 0) log_(u.name, 'consign count over', id, o.name + ' · ' + loc + ' · ' + l.sku + ' counted ' + l.qty + ', records say ' + have);
      } else {
        addRow_('Consign', { id: id, at: at, outlet: o.name, loc: loc, kind: kind === 'report' ? 'sold' : kind, sku: l.sku, qty: l.qty, price: kind === 'report' || payer === 'outlet' ? (cPrice_(o, l.sku).net || '') : '', cause: kind === 'report' ? 'report' : cause, payer: payer, photo: photo, by: u.name, from: kind === 'report' ? from : '', to: kind === 'report' ? to : '', note: note });
        out.push({ sku: l.sku, qty: l.qty, left: have - l.qty });
      }
    });
    log_(u.name, 'consign ' + kind, id, o.name + ' · ' + loc + ' · ' + ls.map(l => l.sku + ' ' + l.qty).join(', '));
    return { id: id, kind: kind, lines: out, outlet: consignOutlet(tok, o.name) };
  } finally { lock.releaseLock(); }
}
/* monthly bill: sold packs (+ write-offs the outlet pays for) not billed yet, up to 'to', at shelf price less the outlet's share. The bot makes a Bukku INVOICE DRAFT; staff check it in Bukku. */
function consignBill(tok, outletName, from, to, preview) {
  FRESH_ = true; const u = user_(tok); if (!isMgr_(u)) throw new Error('Managers only.');
  const o = outlet_(outletName); from = clean_(from, 10); to = clean_(to, 10); if (!/^\d{4}-\d{2}-\d{2}$/.test(to)) throw new Error('Pick the last day of the bill.');
  const all = rows_('Consign'), un = csUnbilled_(o, from, to, all);
  if (preview) return { lines: un.lines, total: un.total, missingPrice: un.missingPrice };
  if (!un.lines.length) throw new Error('Nothing sold and not billed in that period.');
  if (un.missingPrice.length) throw new Error('Set the shelf price first for ' + un.missingPrice.join(', ') + '.');
  if (!o.contact) throw new Error('Set the outlet\'s Bukku contact first.');
  const lock = wlock_(); lock.waitLock(20000);
  try {
    const id = csId_('CB'), at = stamp_(), packs = un.lines.reduce((a, l) => a + l.qty, 0);
    rows_('Consign').forEach(r => { if (un.rows.some(x => x._row === r._row)) { r.ref = id; setRow_('Consign', r._row, r); } });
    addRow_('Consign', { id: id, at: at, outlet: o.name, kind: 'bill', qty: packs, price: un.total, ref: id, by: u.name, from: from, to: to, note: un.lines.map(l => l.sku + ' ' + l.qty + ' x ' + l.net).join('; ') });
    notify_('consign bill', id, o.name, JSON.stringify({ outlet: o.name, contact: o.contact, from: from, to: to, terms: o.terms, share: o.share, lines: un.lines.map(l => ({ sku: l.sku, qty: l.qty, unit_price: l.net, shelf_price: l.shelf, writeoff: l.wo })), total: un.total, by: u.name }), '', '');
    log_(u.name, 'consign bill', id, o.name + ' · ' + (from || 'start') + ' to ' + to + ' · ' + packs + ' packs · RM ' + un.total);
    return { id: id, lines: un.lines, total: un.total, outlet: consignOutlet(tok, o.name) };
  } finally { lock.releaseLock(); }
}
/* the bot's answer to consign jobs (tab 'BEKU packing', col I Error = "OK DO-…" / "OK INV-… (draft)" / "FAILED: …") */
function consignJobs(tok, outletName) {
  user_(tok); const o = outlet_(outletName), out = [];
  try { const b = SpreadsheetApp.openById(BOT_SS_ID).getSheetByName(BOT_TAB); const n = b ? b.getLastRow() : 0, from = Math.max(2, n - 400);
    if (n >= 2) b.getRange(from, 1, n - from + 1, 9).getValues().forEach(r => { const k = String(r[1]); if (!/^consign /.test(k) || String(r[3]).toUpperCase() !== o.name.toUpperCase()) return; out.push({ kind: k, ref: String(r[2]), queued: r[0] instanceof Date ? Utilities.formatDate(r[0], TZ, 'yyyy-MM-dd HH:mm') : String(r[0]).slice(0, 16), result: String(r[8] || '').slice(0, 200) }); }); } catch (e) {}
  return out.reverse();
}
