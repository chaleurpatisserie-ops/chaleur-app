/* ---------- Supabase copy (step 1, 8 Dec 2026). The app still runs on the sheet; this only copies rows to Supabase.
   Keys: Script Properties SB_URL and SB_KEY (entered by Alfred). Runs from warmUp every 5 minutes; only changed rows are sent. A failure never blocks the app. ---------- */
const SB_TABLES_ = {
  Batches: { t: 'batches', k: 'batch', num: ['pcs', 'cartons'], cols: ['batch', 'sku', 'code', 'name', 'ctype', 'pcs', 'cartons', 'made', 'bestBefore', 'run', 'status', 'createdBy', 'createdAt', 'closedBy', 'closedAt', 'packed', 'voided', 'madeChanged'] },
  Cartons: { t: 'cartons', k: 'carton', num: ['n', 'of'], cols: ['carton', 'batch', 'n', 'of', 'status', 'photo1', 'photo2', 'photoBy', 'photoAt', 'location', 'updatedAt', 'delivery', 'sticker'] },
  Deliveries: { t: 'deliveries', k: 'id', num: ['cartons'], cols: ['id', 'customer', 'ref', 'status', 'cartons', 'createdBy', 'createdAt', 'sentBy', 'sentAt', 'note', 'invoice', 'deliveryDate', 'address', 'group', 'need', 'photo', 'photoBy', 'photoAt', 'confirmedBy', 'confirmedAt', 'plan', 'packedAt', 'deliveredBy', 'deliveredAt', 'deliveredNote', 'source', 'releasedAt', 'proof', 'dateOk', 'bulk', 'parent'] },
  Transfers: { t: 'transfers', k: 'id', num: [], cols: ['id', 'from', 'to', 'status', 'createdBy', 'createdAt', 'sentBy', 'sentAt', 'receivedBy', 'receivedAt', 'missing', 'note', 'pdf', 'photo', 'photoBy', 'photoAt', 'stockPhoto', 'stockPhotoBy', 'stockPhotoAt'] },
  Checks: { t: 'checks', k: 'id', num: [], cols: ['id', 'status', 'location', 'startedBy', 'startedAt', 'expected', 'doneBy', 'doneAt', 'report', 'note', 'resolved'] },
  Prints: { t: 'prints', k: 'sheet_row', num: ['count'], cols: ['at', 'who', 'batch', 'name', 'kind', 'count', 'cartons'] },
  Log: { t: 'log', k: 'sheet_row', num: [], cols: ['at', 'who', 'action', 'ref', 'detail'] },
  Speed: { t: 'speed', k: 'sheet_row', num: ['ms'], cols: ['at', 'call', 'ms', 'result'] }
};
function sbConf_() { const p = props_(), u = p.getProperty('SB_URL'), k = p.getProperty('SB_KEY'); return u && k ? { url: String(u).replace(/\/+$/, ''), key: String(k).trim() } : null; }
function sbRow_(m, r) {
  const o = {}; m.cols.forEach(c => { let v = r[c]; if (v === undefined || v === null) v = ''; o[c] = m.num.indexOf(c) >= 0 ? (v === '' || isNaN(+v) ? null : +v) : String(v); });
  if (m.k === 'sheet_row') o.sheet_row = r._row; o.synced_at = new Date().toISOString(); return o;
}
function sbPost_(cf, table, key, rows) {
  for (let i = 0; i < rows.length; i += 500) {
    const res = UrlFetchApp.fetch(cf.url + '/rest/v1/' + table + '?on_conflict=' + encodeURIComponent(key), { method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      headers: { apikey: cf.key, Authorization: 'Bearer ' + cf.key, Prefer: 'resolution=merge-duplicates,return=minimal' }, payload: JSON.stringify(rows.slice(i, i + 500)) });
    const c = res.getResponseCode(); if (c >= 300) throw new Error(table + ' ' + c + ' ' + res.getContentText().slice(0, 200));
  }
}
/* full = true sends every row (first copy, or from the editor); otherwise only rows whose content changed since the last run */
function sbSync(full) {
  const cf = sbConf_(); if (!cf) return 'no keys';
  const ch = CacheService.getScriptCache(), out = {}, was = FRESH_; FRESH_ = true;
  try {
    Object.keys(SB_TABLES_).forEach(tab => {
      const m = SB_TABLES_[tab]; let rows = [];
      try { rows = rows_(tab); } catch (e) { out[tab] = 'no tab'; return; }
      const hk = 'sbh_' + tab; let old = {}; if (full !== true) { try { old = JSON.parse(cacheGet_(hk) || '{}'); } catch (e) { old = {}; } }
      const nu = {}, send = [];
      rows.forEach(r => { const key = m.k === 'sheet_row' ? String(r._row) : String(r[m.k] || ''); if (!key) return; const row = sbRow_(m, r), sig = JSON.stringify(m.cols.map(c => row[c])); nu[key] = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, sig, Utilities.Charset.UTF_8)).slice(0, 22); if (old[key] !== nu[key]) send.push(row); });
      try { if (send.length) sbPost_(cf, m.t, m.k, send); cachePut_(hk, JSON.stringify(nu), 21600); out[tab] = send.length + '/' + rows.length; }
      catch (e) { out[tab] = 'ERROR ' + (e && e.message || e); }
    });
  } finally { FRESH_ = was; }
  props_().setProperty('SB_LAST', JSON.stringify({ at: stamp_(), full: full === true, tabs: out }));
  return out;
}
/* run once from the editor after the keys are in: copies everything */
function sbSyncAll() { return JSON.stringify(sbSync(true)); }
