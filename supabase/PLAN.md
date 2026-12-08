# BEKU packing app → Supabase (plan, 8 Dec 2026)

Alfred approved step 1 on 8 Dec. The live app keeps running on Google Sheets until step 3.

## Step 1: database + copy (2–3 days, no effect on the live app)
1. Alfred: create a Supabase account, a **Pro** project `beku-packing`, region **Singapore**. He pastes the project URL and the service-role key into Apps Script › Project settings › Script properties (`SB_URL`, `SB_KEY`) himself. Claude never handles keys.
2. Claude: run `schema.sql` in the Supabase SQL editor (tables mirror the sheet tabs 1:1).
3. Claude: Apps Script `sbSync()`: full copy of every tab, then every `setRow_` / `appendRow` also upserts to Supabase (fire-and-forget, a failure never blocks the app). The 5-minute `warmUp` re-copies any rows changed since the last run as a safety net.
4. Check: nightly compare of row counts and a hash per tab (sheet vs Supabase), result written to tab Speed.

## Step 2: move the reads and writes (5–7 days)
- The page calls Supabase directly for reads (orders, stock, cartons, transfers): expected well under 1 s instead of ~1.7 s+.
- Writes move to Supabase Edge Functions one area at a time (scan/photo, transfers, deliveries, checks).
- Bukku, WhatsApp queue (bot sheet), Drive photos stay on Apps Script at first, called from the Edge Functions.

## Step 3: side by side, then switch (2–3 days)
- Both systems run; results compared daily. Switch the page to Supabase. The sheet stays as a read-only backup (switch back = one setting).

## Not moving
- Bot sheet (BEKU Customers & Leads, tab Orders) stays where it is: owned by the bot.
- Photos stay in Google Drive.
