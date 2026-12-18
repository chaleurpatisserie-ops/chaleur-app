// chat-inbox: every WhatsApp message (all groups + private chats) in one place, so nothing a client says is missed.
// 18 Dec 2026 (Alfred: "app and bot should always read in the group chat from our clients and react too ... not just group, even chat with intention").
// Bot (Apps Script, header x-inbox-key = inbox_cfg 'key'):
//   ingest {ev, staff[]}        raw WasapBot webhook event -> rows; a staff / own message marks earlier open group rows answered
//   names  {rows:[{chat_id,name,contact_id,kind}]}
//   untagged {}                 up to 30 untagged rows + recent context per chat
//   tag    {items:[{id,tag,needs_human,urgency,summary,reply_hint,lang}]}
//   due    {}                   rows to alert Alfred about now (marks alerted_at)
//   outbox {} / sent {id,result} replies typed in the app, sent by the bot
// App (body tok = packing sign-in, managers + customer-facing roles): inbox, chat {chat_id}, done {id|chat_id}, reply {chat_id, text}
import postgres from "npm:postgres@3.4.5";

const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false, max: 3 });
const ORIGINS = ["https://chaleurpatisserie-ops.github.io"];
const isMgr = (u: { role?: string }) => /owner|manager|office|admin|director/.test(String(u.role || ""));
const INV_PEOPLE = ["CHONG ZHENG TONG"];
const canInv = (u: { role?: string; name?: string }) => isMgr(u) || /sales|customer|front|foh/.test(String(u.role || "")) || INV_PEOPLE.includes(String(u.name || "").trim().toUpperCase());
class UserErr extends Error {}
type Row = Record<string, any>;

async function sesKey(tok: string) {
  const b = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(tok)));
  return "ses_" + btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
async function user(tok: unknown) {
  const t = String(tok ?? "").trim();
  if (!/^b1\.[a-f0-9]{64}$/.test(t)) throw new UserErr("Please sign in again.");
  const r = await sql`select name, role, exp from sessions where h = ${await sesKey(t)}`;
  if (!r.length || !r[0].name || !(Date.now() < Number(r[0].exp))) throw new UserErr("Please sign in again.");
  const u = { name: r[0].name as string, role: (r[0].role || "") as string };
  if (!canInv(u)) throw new UserErr("Only managers and customer-facing staff can open Chats.");
  return u;
}
let KEY_C = { v: "", t: 0 };
async function botKey() {
  if (!KEY_C.v || Date.now() - KEY_C.t > 300000) { const r = await sql`select v from inbox_cfg where k = 'key'`; KEY_C = { v: String((r[0] || {}).v || ""), t: Date.now() }; }
  return KEY_C.v;
}

const num = (s: unknown) => String(s || "").replace(/@.*/, "").replace(/:\d+$/, "").replace(/\D/g, "");
function textOf(m: Row): { kind: string; body: string; media: Row | null } {
  const dwc = (m.documentWithCaptionMessage || {}).message?.documentMessage;
  if (m.conversation) return { kind: "text", body: m.conversation, media: null };
  if (m.extendedTextMessage) return { kind: "text", body: m.extendedTextMessage.text || "", media: null };
  if (m.imageMessage) return { kind: "image", body: m.imageMessage.caption || "", media: { mime: m.imageMessage.mimetype } };
  if (m.videoMessage) return { kind: "video", body: m.videoMessage.caption || "", media: { mime: m.videoMessage.mimetype } };
  if (m.audioMessage) { const a = m.audioMessage; return { kind: "voice", body: a.transcript ? "🎤 " + a.transcript : "", media: { secs: a.seconds, url: a.url, directPath: a.directPath, mediaKey: a.mediaKey, mime: a.mimetype } }; }
  if (m.documentMessage || dwc) { const d = m.documentMessage || dwc; return { kind: "document", body: [d.fileName, d.caption].filter(Boolean).join(" · "), media: { mime: d.mimetype, file: d.fileName } }; }
  if (m.locationMessage || m.liveLocationMessage) { const l = m.locationMessage || m.liveLocationMessage; return { kind: "location", body: [l.name, l.address, `https://maps.google.com/?q=${l.degreesLatitude},${l.degreesLongitude}`].filter(Boolean).join(" · "), media: null }; }
  if (m.stickerMessage) return { kind: "sticker", body: "", media: null };
  if (m.reactionMessage) return { kind: "reaction", body: m.reactionMessage.text || "", media: { to: m.reactionMessage.key?.id } };
  if (m.contactMessage) return { kind: "contact", body: m.contactMessage.displayName || "", media: null };
  if (m.pollCreationMessage || m.pollCreationMessageV3) { const p = m.pollCreationMessage || m.pollCreationMessageV3; return { kind: "poll", body: p.name || "", media: null }; }
  return { kind: "other", body: "", media: null };
}
function quotedOf(m: Row) {
  const ci = (m.extendedTextMessage || m.imageMessage || m.documentMessage || {}).contextInfo || {};
  const q = ci.quotedMessage; if (!q) return null;
  const t = textOf(q); return (t.body || "(" + t.kind + ")").slice(0, 300);
}

async function ingest(p: Row) {
  const d = p.ev?.data; if (!d) return { ok: true, n: 0 };
  const staff = new Set<string>((p.staff || []).map(num));
  let n = 0;
  if (d.event !== "messages.upsert") return { ok: true, n };
  for (const msg of [].concat(d.data || [])) {
    const k = (msg as Row).key || {}, m = (msg as Row).message || {};
    const jid = String(k.remoteJid || "");
    if (!jid || /status@broadcast|@newsletter|@broadcast/.test(jid)) continue;
    if (m.protocolMessage) {   // delete for everyone
      if (m.protocolMessage.type === "REVOKE" || m.protocolMessage.type === 0) await sql`update chat_inbox set status = 'ignored', summary = coalesce(summary, '') || ' (deleted by sender)' where id = ${String(m.protocolMessage.key?.id || "")}`;
      continue;
    }
    if (m.senderKeyDistributionMessage && Object.keys(m).length <= 2 && !m.conversation) continue;
    const isGroup = /@g\.us$/.test(jid);
    const chat = isGroup ? jid : num(k.remoteJidAlt || k.senderPn || jid);
    if (!chat) continue;
    const sender = isGroup ? num(k.participantAlt || k.participant) : (k.fromMe ? "" : chat);
    const t = textOf(m);
    if (t.kind === "other" && !t.body) continue;
    const fromMe = !!k.fromMe, isStaff = !fromMe && !!sender && (staff.has(sender) || staff.has(num(k.participant)));
    const ts = Number((msg as Row).messageTimestamp) || Math.floor(Date.now() / 1000);
    const at = new Date(ts * 1000).toISOString();
    const nm = await sql`select name, contact_id, kind from chat_names where chat_id = ${chat}`;
    // 18 Dec: chats marked 'mute' in chat_names (e.g. the CA WasapBot's own hand-over alerts to the BEKU number) are kept but never tagged
    const status = fromMe || isStaff || (nm[0] || {}).kind === "mute" ? "info" : (t.kind === "reaction" || t.kind === "sticker" ? "info" : "new");
    const chatName = (nm[0] || {}).name || (isGroup ? null : (fromMe ? null : (msg as Row).pushName || null));
    await sql`insert into chat_inbox ${sql({ id: String(k.id || crypto.randomUUID()), at, chat_id: chat, is_group: isGroup, chat_name: chatName, contact_id: (nm[0] || {}).contact_id ?? null,
      sender, sender_name: fromMe ? "BEKU" : String((msg as Row).pushName || sender || "").slice(0, 80), from_me: fromMe, staff: isStaff,
      kind: t.kind, body: String(t.body || "").slice(0, 4000), quoted: quotedOf(m), media: t.media ? sql.json(t.media) : null, status } as Row)}
      on conflict (id) do nothing`;
    if (!isGroup && !fromMe && !nm.length && (msg as Row).pushName) await sql`insert into chat_names (chat_id, name, kind) values (${chat}, ${String((msg as Row).pushName).slice(0, 80)}, 'private') on conflict (chat_id) do nothing`;
    // A human reply in a group answers what came before it (complaints stay open until ticked Done in the app)
    if ((fromMe || isStaff) && isGroup && t.kind !== "reaction") await sql`update chat_inbox set status = 'answered', answered_at = ${at} where chat_id = ${chat} and status = 'open' and at < ${at} and coalesce(tag, '') <> 'complaint'`;
    if (isStaff && !isGroup) await sql`update chat_inbox set status = 'answered', answered_at = ${at} where chat_id = ${chat} and status = 'open' and at < ${at} and coalesce(tag, '') <> 'complaint'`;
    n++;
  }
  return { ok: true, n };
}

async function names(p: Row) {
  let n = 0;
  for (const r of (p.rows || []) as Row[]) {
    const id = String(r.chat_id || "").trim(); if (!id) continue;
    await sql`insert into chat_names (chat_id, name, contact_id, kind, updated_at) values (${id}, ${String(r.name || "").slice(0, 120)}, ${r.contact_id ? Number(r.contact_id) : null}, ${String(r.kind || "")}, now())
      on conflict (chat_id) do update set name = excluded.name, contact_id = coalesce(excluded.contact_id, chat_names.contact_id), kind = excluded.kind, updated_at = now()`;
    await sql`update chat_inbox set chat_name = ${String(r.name || "").slice(0, 120)}, contact_id = coalesce(${r.contact_id ? Number(r.contact_id) : null}, contact_id) where chat_id = ${id} and (chat_name is distinct from ${String(r.name || "").slice(0, 120)})`;
    n++;
  }
  return { ok: true, n };
}

async function untagged() {
  const rows = await sql`select id, at, chat_id, is_group, chat_name, sender_name, kind, body, quoted from chat_inbox where status = 'new'
    and not (kind = 'voice' and coalesce(body, '') = '' and media ? 'mediaKey' and not media ? 'tx' and created_at > now() - interval '3 minutes') order by at limit 30`;
  const chats = [...new Set(rows.map((r) => r.chat_id))];
  const ctx: Row = {};
  for (const c of chats) {
    const first = rows.filter((r) => r.chat_id === c)[0].at;
    ctx[c] = (await sql`select at, sender_name, from_me, staff, kind, body from chat_inbox where chat_id = ${c} and at < ${first} order by at desc limit 8`).reverse();
  }
  const kinds = Object.fromEntries((await sql`select chat_id, kind from chat_names where chat_id = any(${chats})`).map((r) => [r.chat_id, r.kind]));
  return { ok: true, rows, ctx, kinds };
}

const TAGS = ["order", "change", "complaint", "feedback", "question", "delivery", "payment", "lead", "sample", "chitchat", "internal", "other"];
async function tag(p: Row) {
  let n = 0;
  for (const it of (p.items || []) as Row[]) {
    const tg = TAGS.includes(String(it.tag)) ? String(it.tag) : "other";
    const need = !!it.needs_human || tg === "complaint";
    await sql`update chat_inbox set tag = ${tg}, needs_human = ${need}, urgency = ${Math.max(1, Math.min(3, Number(it.urgency) || 1))},
      summary = ${String(it.summary || "").slice(0, 300)}, reply_hint = ${String(it.reply_hint || "").slice(0, 800)}, lang = ${String(it.lang || "").slice(0, 8)},
      tagged_at = now(), status = ${need ? "open" : "info"} where id = ${String(it.id)} and status = 'new'`;
    n++;
  }
  return { ok: true, n };
}

// Alert now: complaints / urgency 3 at once; other open items once nobody answered for 15 min (groups) or at once (private chats, the AI may have answered but a human is needed)
async function due() {
  const r = await sql`update chat_inbox set alerted_at = now() where id in (
      select id from chat_inbox where status = 'open' and alerted_at is null and at > now() - interval '2 days' and (
        tag = 'complaint' or urgency >= 3 or not is_group or at < now() - interval '15 minutes')
      order by at limit 20)
    returning id, at, chat_id, is_group, chat_name, sender_name, tag, urgency, summary, body`;
  return { ok: true, rows: r };
}

// 18 Dec (Alfred: "beku bot should be able to understand voice msg"): the bot decrypts + transcribes voice notes, then sets the text here
async function voice() {
  return { ok: true, rows: await sql`select id, media from chat_inbox where kind = 'voice' and coalesce(body, '') = '' and media ? 'mediaKey' and not media ? 'tx'
    and at > now() - interval '2 days' order by at limit 6` };
}
async function setbody(p: Row) {
  const text = String(p.body || "").trim();
  await sql`update chat_inbox set media = coalesce(media, '{}'::jsonb) || jsonb_build_object('tx', ${text ? "ok" : String(p.error || "failed").slice(0, 100)}::text),
    body = case when ${text} <> '' then ${"🎤 " + text.slice(0, 3900)} else body end,
    status = case when ${text} <> '' and status in ('open', 'info') and not from_me and not staff then 'new' else status end where id = ${String(p.id)}`;
  return { ok: true };
}
async function outbox() { return { ok: true, rows: await sql`select id, chat_id, body, by_name from chat_outbox where sent_at is null and at > now() - interval '1 hour' order by id limit 10` }; }
async function sent(p: Row) { await sql`update chat_outbox set sent_at = now(), result = ${String(p.result || "").slice(0, 200)} where id = ${Number(p.id)}`; return { ok: true }; }

// ---- app ----
async function inbox(tok: unknown) {
  await user(tok);
  const open = await sql`select id, at, chat_id, is_group, chat_name, sender_name, kind, body, tag, urgency, summary, reply_hint, status, alerted_at from chat_inbox
    where status in ('open', 'new') and at > now() - interval '14 days' order by urgency desc nulls last, at desc limit 200`;
  const chats = await sql`select distinct on (chat_id) chat_id, is_group, chat_name, at, sender_name, from_me, kind, body, tag, summary from chat_inbox
    where at > now() - interval '7 days' and kind not in ('reaction') order by chat_id, at desc`;
  chats.sort((a, b) => +new Date(b.at) - +new Date(a.at));
  return { ok: true, open, chats: chats.slice(0, 80) };
}
async function chat(tok: unknown, id: unknown) {
  await user(tok);
  const c = String(id || "");
  const rows = await sql`select id, at, sender_name, from_me, staff, kind, body, quoted, tag, summary, reply_hint, status, done_by from chat_inbox where chat_id = ${c} order by at desc limit 120`;
  const nm = await sql`select name, contact_id, kind from chat_names where chat_id = ${c}`;
  return { ok: true, chat_id: c, name: (nm[0] || {}).name || (rows.find((r) => !r.from_me) || {}).sender_name || c, rows: rows.reverse() };
}
async function done(tok: unknown, p: Row) {
  const u = await user(tok);
  if (p.id) await sql`update chat_inbox set status = 'done', done_by = ${u.name}, done_at = now() where id = ${String(p.id)}`;
  else if (p.chat_id) await sql`update chat_inbox set status = 'done', done_by = ${u.name}, done_at = now() where chat_id = ${String(p.chat_id)} and status in ('open', 'new')`;
  return { ok: true };
}
async function reply(tok: unknown, p: Row) {
  const u = await user(tok);
  const text = String(p.text || "").trim(); if (!text) throw new UserErr("Type a message first.");
  const c = String(p.chat_id || ""); if (!c) throw new UserErr("No chat.");
  const r = await sql`insert into chat_outbox (chat_id, body, by_name) values (${c}, ${text.slice(0, 3000)}, ${u.name}) returning id`;
  await sql`update chat_inbox set status = 'answered', answered_at = now(), done_by = ${u.name} where chat_id = ${c} and status = 'open' and coalesce(tag, '') <> 'complaint'`;
  return { ok: true, queued: r[0].id };
}

Deno.serve(async (req) => {
  const origin = req.headers.get("origin") || "";
  const cors: Record<string, string> = { "content-type": "application/json", "access-control-allow-headers": "content-type, x-inbox-key", "access-control-allow-methods": "POST, OPTIONS" };
  if (ORIGINS.includes(origin)) cors["access-control-allow-origin"] = origin;
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  const json = (s: number, b: unknown) => new Response(JSON.stringify(b), { status: s, headers: cors });
  if (req.method !== "POST") return json(405, { ok: false, error: "POST only" });
  let p: Row = {};
  try { p = JSON.parse(await req.text() || "{}"); } catch { return json(400, { ok: false, error: "bad json" }); }
  const fn = String(p.fn || "");
  try {
    const bk = req.headers.get("x-inbox-key") || "";
    if (bk) {
      if (bk !== await botKey()) return json(401, { ok: false, error: "unauthorized" });
      if (fn === "ingest") return json(200, await ingest(p));
      if (fn === "names") return json(200, await names(p));
      if (fn === "untagged") return json(200, await untagged());
      if (fn === "tag") return json(200, await tag(p));
      if (fn === "due") return json(200, await due());
      if (fn === "outbox") return json(200, await outbox());
      if (fn === "voice") return json(200, await voice());
      if (fn === "setbody") return json(200, await setbody(p));
      if (fn === "sent") return json(200, await sent(p));
      return json(400, { ok: false, error: "unknown fn" });
    }
    if (fn === "inbox") return json(200, await inbox(p.tok));
    if (fn === "chat") return json(200, await chat(p.tok, p.chat_id));
    if (fn === "done") return json(200, await done(p.tok, p));
    if (fn === "reply") return json(200, await reply(p.tok, p));
    return json(400, { ok: false, error: "unknown fn" });
  } catch (e) {
    if (e instanceof UserErr) return json(200, { ok: false, error: e.message });
    console.error(fn, e);
    return json(500, { ok: false, error: String((e as Error).message || e).slice(0, 200) });
  }
});
