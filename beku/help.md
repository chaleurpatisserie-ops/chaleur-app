# BEKU Packing app: help guide

Last updated: 2 Jan 2027 (the monthly stock report is now a stock bridge that always adds up (start of month + packed − sent − adjusted = left at month end, cakes with carton of 12 and carton of 6 side by side, every adjusted carton listed) and a PDF sent only to Alfred's own WhatsApp on the 1st of the month from 8 AM, not posted in the BEKU ORDER group; an order held because the customer's older invoices are overdue shows "⏸ Account blocked · older invoices are overdue" (Drafts: "⏸ Account blocked (overdue)"), works like a customer hold and comes off when those invoices are paid; PowerPro's monthly storage rental (RM220, "STORAGE FEE") shows apart under Other PowerPro charges, not flagged and not in the cost per carton; a bill in pieces (PCS in Bukku) is loose cake from an opened carton: it shows as "Loose, not cartons: … × N pcs", holds no carton and is never on To make, and a pieces-only bill is closed by itself with no stock taken; a picture in the PowerPro group closes an order only when it is from PowerPro and the order is due today or earlier, and our own team's pictures are held for a manager; long pages fold: tap a section title (▾) to close or open it, long lists start closed with their count, sections with buttons or fields stay open, and each phone remembers what you opened; order page shows Deliver to (delivery address) and Bill to (billing address) apart, managers can tap Change to pick another of the customer's places or type a new address, and the bot puts it on the Bukku invoice; an open order's delivery address now follows the invoice; new Menu > Bot learning for managers: every customer chat case with what the bot suggested, how sure it was and what the team actually replied, the weakest reply types first, and new reply rules that only Alfred approves; new Menu > Stock value for managers: what the stock costs, what it sells for, delivery and the estimated profit if all of it sells, from the master price sheet; managers see PowerPro transport cost in the Monthly report: cost per order, per our carton against our delivery cost rule, % of sale, orders over budget first in red, anything odd flagged; an order the customer asked to hold shows "⏸ On hold" and does not go to PowerPro or out of HQ until the hold is taken off in the bot; PowerPro photos with no invoice number are added to the order due today when no other released order is due today; receipts in a customer group that match the invoice and the Hong Leong email exactly are recorded by the bot by itself; an order with no delivery date is released as soon as it is paid, for the next working day; Mark paid counts at once; no Confirm button once the invoice is Ready in Bukku; who did what: every order, batch, carton, transfer and stock check page has "History · who did what" at the bottom, names show Claude for anything the bot, the sheet jobs or Claude did and the person's name for anything done while signed in, managers get Menu > Activity; new Chats page: every client group and private chat in one place, what needs a person, reply from the BEKU number; a PowerPro photo for a lot due later is held, not closed; new Menu tab at the bottom holds every page that is not a Home tile; Home shows alerts first, then the 6 tiles and open batches; PowerPro delivery photos: carton numbers that can be read on the photos are recorded, the rest are "not identified"; stock check shows cartons delivered since the count; Stock page filter All / HQ / PowerPro; stock check lists cartons set aside for released orders separately, not as missing; scan pages have a smaller camera box, ⤢ Bigger / ⤡ Smaller and a 🔦 Light button; a fully received transfer closes by itself; managers see a "things to look at" card on Home; a save tapped twice is sent once; manager button "Close · already out, no stock" for an order that went out from cartons opened earlier; after "Confirm: mark Ready in Bukku" the card shrinks to one line with a small Resend link; stock check counts swapped cartons right away; batch history on New batch; closing a batch again after a photo retake is reported as PHOTOS RETAKEN, not new stock; photo check flags only real problems, not glare, angle or small marks; each photo is checked the moment it is taken; batch photo check: Claude checks every carton photo after Done packing, red/orange numbers, manager cards with All OK / Send to team / Repack; staff tick to confirm photos at Done packing; managers can remove all photos of a packed batch; after Save on a draft invoice the new lines show as pending until Bukku has them; release to PowerPro early with the delivery date marked; sample credit on the Customers page; Customers page lists BEKU Bukku groups only; new Customers page for Alfred, Joscelyn and Haizul; Google Places key on the Settings page for the bot lead check).

This file is the knowledge of the "?" help chat in the app. The helper reads it live (refreshed every 10 minutes), so editing this file updates the helper without any deploy.
RULE: every change to the app updates this file in the same pull request. A topic marked [manager] is shown to managers only. Keep answers short and in plain words, and name buttons exactly as the app shows them.

## How to answer: page links
When the answer is done on a page of the app, end the answer with a link to that page, written exactly like [Open Orders](#orders). Use only the links in "App pages (links)" below, never make one up. The app turns the link into a button that opens the page. Give at most 2 links.

## App pages (links)
- [Open Home](#)
- [Open Menu](#menu): every page that is not a Home tile, in groups (history, print history, reports, PowerPro, consignment, customers, settings, help, sign out)
- [Open Orders](#orders): open orders, Late / Today / Coming up / At PowerPro; the Invoices & payments card is on top
- [Open Invoices & payments](#drafts): draft invoices to check, delivered not paid, not delivered not paid (managers, sales, Tong)
- [Open To make](#make): what the kitchen should make
- [Open New batch](#new): make a batch and print its stickers
- [Open Scan](#scan): scan a carton QR
- [Open Stock](#stock): stock per item and packing spec, stock check
- [Open Move](#move): transfers between HQ and PowerPro (load, send, receive)
- [Open PowerPro](#wh): PowerPro warehouse page (release messages, stock there)
- [Open Sent history](#history): deliveries already sent
- [Open Print history](#prints): stickers printed before, reprint
- [Open Monthly report](#report): monthly report
- [Open Consignment](#consign): outlets that keep our packs on consignment (Fishclub): stock there, send, sales reports, freezer counts, monthly bill, recon
- [Open Bot learning](#learn): how good the bot's suggested replies are per type of question (lowest confidence first), this week's cases, new reply rules to approve, the playbook the bot follows (managers)
- [Open Chats](#chats): every WhatsApp group and private chat of the BEKU number, the messages that need a person on top, reply from the app (managers, sales, Tong)
- [Open Customers](#customers): customer list with filters (orders, cartons, amount, unused credit, sample credit, free sample, follow up) and a WhatsApp button (Alfred, Joscelyn and Haizul only)
- [Open Settings](#keys): keys and settings (owner only)

## Pages and menu
The bar at the bottom of every screen has Home, Orders, Scan, Stock and Menu. Home shows anything that needs attention first (deliveries today, the managers' "things to look at" card, photo flags), then 6 big tiles: Orders, To make, New batch (print stickers), Scan carton, Stock and Move stock, then the open batches. Menu (the last tab) lists every other page in groups: Orders (Orders, Sent history, Invoices & payments), Kitchen & packing (To make, New batch, Print history), Stock (Stock, Move stock, PowerPro, Consignment), Reports & customers (Monthly report, Customers, Activity for managers) and App (Settings for managers, Help, Switch to Chaleur Atelier, Sign out). New pages are added to Menu, not to Home.

Who did what (19 Dec): every name the app shows ("by …", "Packing done by …", "Delivered … by …", history lines) is either the person who was signed in when the step was done, or "Claude". Claude means the step was done by the BEKU bot, by the sheet's own jobs (orders coming in from Bukku invoices, PowerPro delivery photos read by Claude, transfers closing by themselves), or by Claude fixing a record for Alfred. At the bottom of every order, batch, carton, transfer and stock check page there is "History · who did what": tap it to see each step with the name, date and time (10 carton photos by the same person in a row show as one line "carton photo ×10"). Managers also have Menu > Activity: everything done in the app, newest first, grouped by day, with a button per person (Everyone, Claude, each staff member) and a box to find one order, invoice, batch, carton, transfer or check number. Sign-ins are not listed. Older steps from before an item had a record of who did it show no name. The refresh button (round arrow, top right) loads fresh data from the server and shows "Up to date".

## Folding sections (long pages)
Every page is split into sections that fold. Tap a section title with ▾ to close it to one line, tap again to open it. A closed section shows ▸ and how many items or rows it holds. Long lists and long sections start closed so the page is short; sections with buttons or fields to fill stay open. The phone remembers what you opened or closed on each page. Scan pages and the Menu do not fold.

## Bills in pieces (PCS) [manager]
A Bukku line in PCS (for example 4 pcs of Santa for a walk-in) is loose cake from a carton that was already unpacked. The app shows it as "Loose, not cartons: Santa × 4 pcs". It never holds a carton, never shows as short or To make, and a bill that has only pieces closes by itself as delivered with no stock taken. Only CTN lines hold cartons. Unpack the carton the pieces came from as "sold loose" as usual.

## Who can do what
Managers are anyone whose Team role is owner, manager, office, admin or director. Only managers can repack, unpack a carton, mark delivered without scanning, take a PowerPro release back, close a batch, and edit or mark invoices Ready. Invoices & payments is open to managers, sales or customer-facing roles, and Tong. The Customers page is only for Alfred, Joscelyn and Haizul. Everyone else can pack, scan, load and receive.

## Confirm an order (no separate confirm any more)
There is no Confirm order button any more (changed 11 Dec 2026). The order confirms itself once a manager has checked the invoice in Orders > Invoices & payments and saved it as correct. The bot marks it Ready in Bukku and sends the invoice to the customer's group. About a minute later the app confirms the order: stock is kept for it, and anything missing goes on the To make list. Pay-first customers' orders confirm once they are paid. While it waits, the order shows "Waiting for the invoice check · confirms by itself". On an order page a manager may also see "Confirm: mark Ready in Bukku". After tapping it, the card shrinks to one line, "✓ Sent to Bukku to mark Ready <time> · Resend"; tap Resend only if Bukku still does not show Ready after a few minutes. Once the order is released to PowerPro the line disappears.

## Amended invoice, nothing to deliver [manager]
When a new invoice only replaces an earlier invoice that was already delivered (an amended invoice), the app would otherwise treat it as a new order and keep stock for it. Open its delivery from Orders, open the folded card "Manager only: order already left, amended invoice, or sold from opened cartons?", type the earlier invoice no. (the app suggests it when the same customer had the same items delivered in the last 30 days), and tap "Close as amended invoice (no stock)". The order closes as delivered on the earlier delivery date, nothing is taken from stock, and no message is sent. Payment is still chased on the new invoice in Invoices & payments.

When an order already went to the customer from cartons that were opened earlier (loose pieces that are no longer counted as stock), open its delivery from Orders, open the same folded manager card, add a short note if you like, and tap "Close · already out, no stock". The order closes as delivered, nothing is taken from stock, no message is sent, and its items stop being held for it on the Stock page. It works only before the order is released to PowerPro and before any carton is scanned on it. Example: Cash Sales INV-2612027 (18 Dec).

## Confirm an old order by hand [manager]
The auto-confirm skips orders whose delivery date is more than 3 days past. For those, open the delivery. A manager sees "Delivery date has passed · confirm it by hand".

## Invoices & payments
Open Orders and tap the card "Invoices & payments" at the top. It lists:
1. Invoices to check: every draft invoice in Bukku, from the bot (customer group or website) or made by hand. A TO CHECK ribbon marks them. SENT means it is done.
2. Delivered, not paid: chase these for payment (orange band).
3. Not delivered yet, not paid.
Each row shows the customer, a green "View <name> WhatsApp group" card, the delivery state and the payment state.

## Check a draft invoice [manager]
Open it from Invoices to check. A TO CHECK ribbon means it still needs checking; SENT means it was marked Ready and sent to the customer. Check the items, the pack (carton of 12, or carton of 6 individual) and the quantities against what the customer asked for in the group. Prices can't be changed here. To change an item, tap its name, type a few letters and pick the product (pictures are shown). "+ Add item" adds a line, and ✕ removes one. Save the changes and the bot rebuilds the Bukku draft. Right after Save the page shows your new lines with a "⏳ Saved" note (read only) while the bot updates Bukku, usually 1 to 3 minutes; the page checks again every 30 seconds by itself. Bukku may keep the same INV number or give a new one, both are fine. If the bot fails, the old lines come back with the reason. When it is right, tap the button to mark it correct (Ready). Invoices made by hand in Bukku can only be marked Ready here; change their items in Bukku itself.

## Receipt sent in the customer's group (pre-filled)
When a customer posts a payment receipt in their WhatsApp group, the bot reads it and pre-fills Mark paid for that invoice. The invoice shows "🧾 Receipt sent in the group · check and mark paid" in Invoices & payments. Open it: the receipt picture, the amount on the receipt (green ✓ if it matches the amount due), the bank ref, the date, whether it was paid to Chaleur Atelier F&B at HLB, and the bot's checks are shown, and the form is already filled in. Check them against the receipt, then tap Mark paid. No photo upload is needed. To use a different receipt, tap the attach button and pick another photo. The bot still runs all its checks before it records the payment.

Since 19 Dec the bot records most of these by itself, for every customer: when the receipt is paid to Chaleur Atelier F&B at HLB, the bank ref was never used before, the amount is exactly the invoice balance and the Hong Leong "Received a Payment" email for that amount has come in, the bot records the payment in Bukku with the receipt attached, and the management group gets "✅ Auto-recorded". The invoice then shows as paid and the customer gets the payment confirmation as usual. Anything that does not match exactly (part payment, unclear payee, no bank email within 3 days, ref used before) stays here for you to check and tap Mark paid.

## Mark an invoice paid
Open Orders > Invoices & payments and tap the unpaid invoice.
1. Attach the receipt (a photo or screenshot).
2. Type the bank's payment reference from the receipt, not the invoice or DO number.
3. Tap Mark paid.
The receipt must show the exact amount paid to Chaleur Atelier F&B at Hong Leong Bank. The bot checks the receipt and waits until the money shows in the bank. Then it records the payment in Bukku, tells the customer "payment received", and the order can go to PowerPro. A reference can only be used once. "Waiting for the money to reach the bank" means try again later with "Try again". A red "The bot refused" message says why: fix it and send again.

## Chats (client groups and private chats)
Open it from the Chats card on Orders, or Menu > Chats (managers, sales, Tong). The bot copies every message sent to the BEKU WhatsApp number, from every group (customer groups, team, PowerPro) and every private chat. Claude reads each one within about a minute and tags it: complaint, payment, delivery, question, order, change, lead, sample, feedback, or just chat.
- **Needs a person** (top): complaints, questions the bot cannot answer, leads ready to order, warehouse problems. Urgent ones are marked. Alfred also gets a WhatsApp alert: complaints and private chats at once, group messages if nobody answered in 15 minutes.
- Tap a row to open the chat. The reply box is pre-filled with Claude's suggestion. Check and change it, then Send: it goes from the BEKU number within about a minute.
- **Done ✓** clears one item, **All done ✓** clears the whole chat. A reply from staff in a group clears it too, except complaints, which stay until someone taps Done.
- Orders in customer groups still become draft invoices by themselves; Chats only shows them for information.
- Voice notes are turned into text (🎤 …) within about a minute, in every group and chat, so Claude reads them like a typed message. If one shows "(voice)" only, listen to it in WhatsApp.

## Bot learning [manager]
Open it from Menu > Bot learning (managers; only Alfred can approve rules). The bot learns from how the team really answers customers.
- Every customer message in a client group or private chat becomes a case: what the customer said, the reply Claude suggested and how sure it was (confidence 0-100%), and what BEKU actually replied (a person's reply, not the bot's own templates). If the team's reply is almost the same as the suggestion it counts as "Sent as suggested", otherwise "Changed by team".
- Each case has a type (new order, order change, hold / cancel, delivery timing, short / wrong delivery, quality complaint, payment question, payment sent, invoice, price / MOQ, product question, sample, new lead, odd request, feedback). If the type is wrong, change it with the drop-down on the case; the weekly review uses your type.
- **Where to improve first** lists the types of the week with the lowest bot confidence on top, with how often the suggestion was sent as it was and how many are still unanswered. Use ‹ › to see other weeks.
- **New rules to approve**: every Monday at 10 AM Claude reads the week's cases, starting with the weakest types, and drafts rules and sample replies in Alfred's tone. Alfred can edit the text, then Approve ✓, Save or Reject. Nothing is used by the bot until Alfred approves it.
- **Playbook**: the approved rules. The bot follows them for every new suggested reply from then on. Retire stops a rule.
- Alfred gets a WhatsApp at 9 PM every night with anything still unanswered (or "Nothing left unanswered tonight ✅"), and on the 1st of each month a report with the % of bot suggestions the team sent unchanged.
- Nothing in Bot learning ever sends a message to a customer.

## Customers page (Alfred, Joscelyn and Haizul)
Open it from the Customers card on Orders, or Menu > Customers. It shows one row per shop, built from the bot sheet: Bukku customers, customer WhatsApp groups, bot orders, sample boxes, leads who gave their details, prospects who replied, the FOC sample picks and the bot's chat log. Only Alfred, Joscelyn and Haizul can open it. Only BEKU customers are listed: a Bukku contact counts when it is in one of the BEKU groups in Bukku (Malaysia Food Service, Singapore, Singapore Food Service, Singapore Distributor). Chaleur Atelier customers are not shown. A shop that took a sample or gave its details but whose Bukku contact is in no BEKU group still shows, marked "Not in a BEKU group in Bukku": add it to the right group in Bukku. A customer missing from the list is usually not in a BEKU group in Bukku yet.
- Groups on top: Customers, Sample taken, Leads, Prospects, All. Search by shop name, area, Bukku code or phone.
- Filters: Unused credit, Sample credit open, Sample no order yet, Free sample (FOC), Follow up, Unpaid, No order 30+ days. Tap a filter again to switch it off.
- Sort: most or least orders, most or least cartons, highest or lowest amount, most unused credit, last order, last chat, name.
- The green button on the right opens WhatsApp: the customer's group when we have its invite link, otherwise a chat with their number.
- Tap a shop to see the details (phone, Bukku code, sample, lead details, last chat, recent bot orders). Write a note and tap Save note, or tap Followed up after you contact them. Notes are kept in the app's tab "Customer notes" and everyone on the page sees them.
- Follow up means they chatted with us, our last message was more than 2 days ago and they have not answered. Tapping Followed up takes the shop off that list until we write to them again.
- Sample credit open: the shop paid for a sample box (RM50) and has not used the credit yet. It comes from the bot's sample tracker, which shows the expiry date (one month after the sample was delivered). When a sample box delivery is marked delivered in this app, the app writes the delivered date into the tracker within 5 minutes, and the bot then sets the expiry.
- Amounts, cartons, unused credit and amounts owed come from Bukku every night at 2:30 AM (beku invoices only). Until that runs the page uses the bot orders since Nov 2026. The list itself refreshes every 10 minutes, and the refresh button loads it fresh.

## Orders page
Orders lists every open order: Late, Today, Coming up (by day), No delivery date, and At PowerPro. Each order has one line that says what it is waiting for. Tap an order to open its delivery. Rarely used buttons on an order are under More.

## When does an order go to PowerPro?
It goes automatically from 6 PM the day before the delivery date (at once if the date is today or already past), when PowerPro holds the whole order. An order with no delivery date does not wait: it goes as soon as it is paid and PowerPro holds it, for the next working day (Monday to Friday), and that date is set on the order. Marking an invoice paid in the app counts at once: the order shows PAID straight away and is released in the same minute (if the bot later refuses the payment, it shows unpaid again). Once the invoice is Ready in Bukku (sent to the customer), the order page shows "✓ Ready in Bukku" instead of the Confirm button. Pay-first customers must have paid first; credit-terms customers don't wait for payment. To send it earlier (Alfred 15 Dec: allowed once the order is confirmed), open the delivery and tap "Release from PowerPro now (deliver on …)". The PowerPro message always starts with the delivery date in bold (DELIVER ON …), and an early release adds "Sent early: please keep it and deliver on this date, not before". Customer notes for PowerPro (for example Fascination: take only cartons marked Fascination Masai, carton of 12) are added by the bot from the bot sheet tab "PowerPro notes". PowerPro customers marked "call first" (for example Vintage Coffee) get a reminder in the PowerPro group to call before delivery.

## PowerPro delivery
Orders that PowerPro delivers from the warehouse are released to the PowerPro group. PowerPro doesn't scan. They send a delivery photo with the invoice number in their group, and the app then marks the order Delivered and takes the cartons from the warehouse. The app reads the photos: every carton number it can read in full on a carton sticker is recorded as the carton that left. PowerPro don't need to send carton numbers or do anything new, and they don't always show the stickers, so the other cartons are "carton no. not identified": the app takes them by product (cartons PowerPro had set aside first, then orange sticker, then oldest) and says so in the order's delivery note and in the DELIVERED message. If the app took a different carton number than the one that really left, the next PowerPro stock check corrects it as a swap. If the photo names a lot that is due on a later date (for example a handwritten plan "23/12 ..." on the invoice), the app does not close that lot: nothing is taken and managers see it on the Home card "things to look at". If that lot really went early, a manager marks it delivered by hand. The photo shows under the order's Delivery proof. The "DELIVERED" message in the BEKU ORDER staff group then has one link, "Photos (N)", that opens the order's Delivery proof in the app with every photo, instead of one link per photo. A manager can Take the release back if it was released by mistake. PowerPro's photos don't always show the invoice number. When the order closes, the app also adds the other PowerPro photos taken that day since the order was released, as long as no other released order is due that day (up to 12 photos).

PowerPro transport cost (21 Dec, managers): every time PowerPro sends their transport invoice in the PowerPro group, the bot reads it and records each line against our invoice. Menu > Monthly report then has a "PowerPro transport" section for the month's PowerPro deliveries: what PowerPro charged, how many of our cartons went, the cost per our carton next to our rule (every 2 cartons, rounded up, costs RM20 in JB, RM30 Melaka, RM40 KL, so RM10 per carton in JB), and the cost as a % of the sale. The total line gives the average per carton against the rule. Orders that went over the budget are listed first, in red. Also flagged: PowerPro billed more cartons than we sent, the same order on two PowerPro invoices, an unusual rate, qty x rate not equal to the amount, a charge with no order, and an order delivered 3 weeks ago that is not on any PowerPro invoice. Flags also show on the managers' Home card. Singapore orders are shown but not counted in the totals. A Singapore GST line is shown for checking against the rule but not flagged. PowerPro's "STORAGE FEE" line is their fixed monthly storage rental (RM220, Alfred 31 Dec): it shows under Other PowerPro charges, is not flagged and is not counted in any order's delivery cost.

Delivery and billing address (21 Dec): the order page has a "Deliver to" box with the delivery address for this order, and under it "Bill to" with the customer's billing address from Bukku (or "same as delivery"). A customer can have several places (for example Kopi Awan: Awan Coffee Club and Kopi Awan JB). To send an order somewhere else, a manager (or invoice staff) taps Change, picks one of the customer's other places or types another address, and taps Save address. The bot then puts it on the Bukku invoice. If the customer asks the bot in their group to deliver elsewhere, the bot changes the invoice and the app follows by itself. If the address changes after the order went to PowerPro, the page and the managers' Home card say to tell PowerPro the new address.

Stock value (21 Dec, managers, Menu > Stock > Stock value): if all the cartons we have now (HQ, PowerPro and moving between them, not yet sent) were sold, what they cost, what they sell for, the delivery cost and the estimated profit, as totals and by product. Cost and prices come only from the master costing sheet, tab BEKU Prices (Malaysia): cost = loaded cake cost (ingredients + 15% misc + 5% handling) + packaging, per piece x pieces in the carton. Pick the price tier (Distributor, F&B, Wholesale & events; Wholesale & events is the default) and the delivery basis (our rule RM10 a carton in JB, or PowerPro's real average per carton from their invoices). Cartons already promised to confirmed orders are on their own line. Cartons past best before show their cost only. Products with no price or cost in the sheet (for example retail packs, Tulip, Chaleur retail) are listed as not counted. A price changed in the master sheet shows here within about 10 minutes.

Customer hold (21 Dec): a customer can ask in their group to hold an order. The bot then marks it "HELD by customer" and the app shows "⏸ On hold · the customer asked to wait" on the Orders list, on the order page and on the draft invoice (Drafts list: "⏸ On hold (customer)"). A held order is never released to PowerPro, not even with the Send from PowerPro button, and it cannot be sent from HQ. You can still fix the items on the draft invoice; saving rebuilds the draft. The hold comes off when the bot takes it off (the customer confirms, or the draft is edited), and the order then goes on as normal.

Account blocked (2 Jan, Otto first): when a customer on credit terms still has overdue invoices, the bot drafts their new order but holds it. The app then shows "⏸ Account blocked · older invoices are overdue" (Drafts list: "⏸ Account blocked (overdue)"), with the overdue invoice numbers. It works like a customer hold: not released to PowerPro and not sent from HQ. It comes off by itself once every invoice named is Paid.

## Send an order from HQ
Open the delivery, scan each carton (Scan cartons), take the dispatch photo with all cartons loaded and labels showing, and tap Send. After the customer has it, tap Delivered.

## Order delivered but nobody scanned it [manager]
Open the delivery, open the folded card "Manager only: order already left and nobody scanned it?", and tap Mark delivered without scanning. It works on HQ orders, orders released to PowerPro and each split part (L1, L2), but not on the main order of a split. It takes the cartons from stock, oldest batch first, and sends no message to the customer. A sample-only order (like a sample set the customer took) can be marked too, and takes nothing from stock.

## Scan a carton
Tap Scan in the menu and point the camera at the QR on the carton sticker. The carton card shows the picture, SKU, batch, carton n of N, best-before, days left and any orange sticker to put on. If the camera doesn't read it, type the carton number (for example PG101-261113-A-07). The scan page keeps the last 5 cartons, newest on top.

## Scan many cartons
On the transfer, delivery and stock check scan pages the camera keeps scanning, and several cartons in view are each read. Every code shows in the Scan list as saving, then OK or a problem. Saving happens in the background, so keep scanning.

On these pages the camera box is short, so the scan list and carton cards below stay in view. Tap ⤢ Bigger on the camera to make it big again (⤡ Smaller to shrink it). The phone remembers your choice. Tap 🔦 Light to turn on the phone's flashlight in a dark freezer, and tap it again to turn it off. It works on Android in Chrome and on iPhones whose iOS allows it. If the phone can't, the app says so: turn on the torch from the phone's quick settings or Control Centre instead.

## Pack a batch
Make the batch on New batch and print the stickers. Stick one on each carton, scan the carton, and take one photo from the top with the lid open and all cakes in it (the app writes the carton number on it). A tick then shows on the batch grid. When all cartons are done, tap Done packing, tick "I confirm every photo is its own carton" and close the batch.

## Batch history
At the bottom of New batch is Batch history: every batch, newest first, open, done or cancelled. Each line shows the product, batch number, how many cartons were packed (and sent or void), the carton type, the production date and who packed it. A red or orange dot means its photo check has flags. Pick a product above and the list shows only that product's batches. Search by batch number, date (for example 16/12) or name. Tap a batch to open it.

## Photo check (red and orange cartons)
Every carton needs its own photo. The moment a photo is taken, Claude compares it with the batch's earlier photos in the background (nobody has to wait and nothing is blocked). If no photo of a batch was checked yet, Done packing checks them all together. It only flags real problems. Red means two photos are surely the same carton, even from another angle: one-off details match (the same wrap creases, tape, dents or marks), not just the same cakes or layout. Orange means a real problem: a missing pack or piece, something in the carton that shouldn't be there, a smashed or melted cake, a different product mixed in, torn or open wrap, or a photo where the cakes can't be seen at all. Glare, angle, a cut-off edge, slight tilt, small marks and decoration differences are not flagged. Those carton numbers turn red or orange on the batch grid for everyone. Staff can carry on as normal.

## Photo check cards [manager]
A batch with a red or orange photo check shows as a card on the home page, above Open batches. Open it to see each flagged photo with the spot circled and the reason. Then choose: All OK (nothing wrong), Send to team (opens WhatsApp with the list of cartons and reasons; pick the group), or Repack (removes all photos of the batch so staff open each carton again and take new photos). Every check and choice is saved on the sheet tab "Photo checks".

## Remove all photos of a packed batch [manager]
On a finished batch, "Remove all photos · staff retake them" (or Repack on the photo check page) works only while every carton is still at HQ and none is picked for a delivery. The batch opens again, every carton goes back to grey and leaves stock until it has its own new photo, and the old photos go to the Drive trash. Staff scan each carton, open the lid and take a new photo, then tap Done packing again. When it closes again, the BEKU ORDER report starts with "PHOTOS RETAKEN · same cartons, NOT new stock": it is the same cartons, so they are never counted twice.

## Customer-only products
Some products are made for one customer only and sit in their own group on New batch, named after the customer: Food Fresh Pte Ltd (star lemon sablé, gingerbread chocolate cookie) and Cavern Restaurant (Raspberry Lychee Rose (Valentine Ispahan), BK-PG-103-CR, 35 pcs a B CTN, the same cake as Raspberry Rose Lychee with heart-shaped chocolate decor). Their stickers carry their own SKU and the customer's product name. They have no par level, so they are only made for that customer's orders.

## Chaleur Atelier retail packs (CA)
The 8 Chaleur Atelier retail packs for consignment outlets like Fishclub are in their own group on New batch, "Chaleur Atelier retail packs": Mango Vanilla, Raspberry, Strawberry, Coconut, Pistachio (the pistachio-shaped one sold at HQ), Passionfruit, Cherry and Acorn. SKUs start with CA- and end in -RT (for example CA-PG-113-RT). A carton holds 6 packs, 1 cake each. Their carton sticker is the Chaleur Atelier label (CA logo, not beku) with the product picture, like the beku labels: ingredients, allergens, "No pork · No lard", keep frozen at -18 °C. There is no weight on these labels. Best before is 9 months from production, like every product. Each pack also needs its own barcode sticker: open the batch and tap Barcode stickers (30×15). They are the only products that go to Fishclub through Consignment, so make and pack them before sending. Don't mix them with the beku Retail packs (BK-PG-…-RT): those carry the beku label.

## Carton packed but no tick
A carton already loaded into a transfer still counts as packed. If a carton shows no tick, open it and check both photos are uploaded. "N photos waiting to upload" means the phone will send them when it's online.

## Move stock (transfer HQ to PowerPro)
Go to Move > new transfer and choose from and to. Scan every carton to load it (only packed cartons at the From place can be loaded). Tap Loaded, then send. At the other end, scan every carton in (Receive). The number received must equal the number loaded. Only then tap Finish receiving. If every carton was scanned in but nobody tapped Finish receiving, the app closes the transfer by itself 30 minutes after the last carton was scanned in (note "Closed by the app: every carton was scanned in").

## Finish receiving with missing cartons
If some cartons aren't scanned in, Finish receiving asks you to type MISSING. Only do this if they really are missing. A closed transfer lists the missing cartons and has "Scan a missing carton in" for one found later.

## Wrong carton loaded in a transfer
While the transfer is still Loading, open Loaded cartons and tap the minus next to the carton. After Send it can't be removed, so tell a manager.

## Cancel a transfer
Only while it is still Loading: tap Cancel this transfer. The cartons go back on the shelf.

## Consignment (outlets like Fishclub)
Some outlets keep our retail packs in their freezer and pay only for what sells. The packs stay our stock until sold. Open Consignment (Menu > Consignment). Each outlet has tabs: Stock, Send, Sales & counts, Recon, and for managers Bill and Settings. Everything is counted in PACKS (a carton has 6).
- Send: pick the outlet location, From (PowerPro Warehouse or HQ Freezer) and the number of cartons per product. The app takes the cartons with the earliest best-before first and moves them to the outlet, and a Bukku delivery order is requested for the outlet. From PowerPro, at least 4 cartons to one location.
- Sales & counts: record the outlet's sales report (packs sold, with the period), or count their freezer yourself (photo required); the app works out what sold. If a count differs from the records, the count wins and the difference shows on Recon. Take back (return) packs near best-before, or write off damaged or expired packs with the cause and who pays (outlet handling or their freezer = outlet pays; delivery damage or a faulty pack = we pay).
- Recon: packs to pull back (best-before within the outlet's pull-back days, red on Stock), count vs records, damaged/expired list, the Bukku documents and history.

## Consignment bill and outlet settings [manager]
Bill: pick the period and tap Show what will be billed: every pack sold (and packs the outlet damaged) not billed yet, at the shelf price less the outlet's share. Make the Bukku invoice draft, then check and post it in Bukku. Packs are billed once only. Settings: outlet name, locations (one per freezer), Bukku contact, share %, days to pay, pull-back days and the shelf price per pack for each retail product. A product without a shelf price can't be billed.

## Orange stickers (PowerPro)
At PowerPro, when the same product and carton type has cartons from more than one made date, the OLDEST date gets 1 orange sticker. Cartons 30 or more days since made get 2 orange stickers. The scan card and the stock check card say how many to put on. Tick it and save during an open PowerPro check.

## Stock page
There is one line per item and packing spec (Carton of 12, Carton of 6 individual, ...). Use the buttons at the top to see All, HQ only or PowerPro only. With HQ or PowerPro, only the cartons at that place are listed; reserve there means released to PowerPro and going out. Orders confirmed but not released, drafts and par show under All only. In stock = cartons on the shelf. For orders = kept for confirmed orders. Left free = in stock minus for orders. Keep (par) = the weekly minimum. Bukku drafts are not kept, because only confirmed orders keep stock.

## To make (par and runs)
Par is the weekly minimum: carton of 6 = 2 weeks of sales (at least 2), carton of 12 = 2. Below par, the kitchen makes one run of about 10 cartons of that cake: carton of 12 up to 2, the rest in carton of 6, never more than 3 months of sales. URGENT means it sells and won't last the week, so it is always made this week. Other runs are max 3 cakes a week, lowest stock first. Orders short of stock also add to To make.

## Stock check
On the 15th of each month HQ Freezer is counted. Open the check and scan every carton once. The card on top lists each expected carton, counted or not, with best-before and days left. At the end you see the result and any difference. A carton the system had as delivered but that is on the shelf is a swap: PowerPro sent another carton of the same product. It counts as found straight away ("swapped" next to the count), and Done counting fixes the records. Only cartons that really should not be there show under "Should not be here".

At PowerPro, cartons for an order that was released and not delivered yet are usually set aside by PowerPro, so they are not in the freezer when you count. The check lists them under "Set aside for released orders" with the invoice, and they are not counted as missing (📦 in the lists). When that order is delivered, the app records those set-aside cartons as the ones that left (or the carton numbers it can read on the delivery photos). On an older check they then show under "Delivered since the count" with the invoice (🚚), not as missing, and they can't be marked Lost. Only cartons under "Missing" are really unaccounted for.

## Best-before
Every carton has a best-before on its batch. A carton past its best-before can't be loaded into a transfer, so take it out. Customers must get at least 6 months of shelf life.

## Void a sticker
Open the carton before the batch is closed and tap Void this sticker, then throw the sticker away. A mistaken void can be undone before the batch is closed.

## Wrongly packed carton (wrong spec) [manager]
Open a carton of the batch and use Repack into another spec, or Repack the whole batch. The old cartons are voided and a new batch is made with the same made date and best-before. Print the new stickers and throw the old ones away. Bukku stock is not changed, so adjust it by hand.

## Unpack a carton (sold loose, replacement, damaged) [manager]
Scan the carton, open "Unpack this carton", pick the reason (sold loose, replacement, damaged, sample, other), add an invoice or DO no. if there is one, and tap Unpack. The carton leaves stock at once. If you open cartons while receiving a transfer, use "Opened a carton instead of shelving it? Mark it unpacked" on the transfer page.

## Error: is not at HQ / is at
A carton can only be loaded from the place it is at. Check the From place of the transfer.

## Error: Only packed cartons can move
The carton isn't packed yet, or it is already in a transfer, an order or void. Open the carton page to see its status.

## Error: This transfer is received
The transfer is closed. Use Scan a missing carton in only for cartons listed as missing. Tell a manager if the carton isn't listed.

## Camera not working
Allow the camera for this site in the phone settings, then refresh the page. The page has its own backup reader for phones such as OPPO and Samsung. If it still fails, type the carton number.

## Sounds
High beep = QR read. Two rising notes = saved. Low buzz = error. The phone must not be on silent, and the page must have been tapped once.

## Things to look at (Home) [manager]
Managers see a red or orange card on Home when something went wrong or got stuck: the copy between the sheet and the app failing or not running for over 100 minutes, an invoice with two orders in the app, a transfer still on the way after a day, a stock check left open, an order sent but not marked delivered after 3 days, or a released order with no PowerPro photo a day after its date. Tap a line to open it. Red ones: tell Claude.

## Data looks old
Tap the refresh button (round arrow) on the page. It loads fresh data and shows "Up to date". Orders from the bot reach the app within about a minute.

## Settings and keys [manager]
Settings (Menu > Settings, managers) is where a manager pastes service keys (Supabase, Claude, and the old OpenAI backup). The Claude key also goes to the WhatsApp bot by itself within 5 minutes. The Google Places key is for the bot's lead check (is a new lead a real food business before it gets prices); it also goes to the bot by itself. Only the owner pastes keys, never staff.

## Report a problem
In this help chat, tap "Report a problem". A manager sees your question and the page you were on.

# FAQ

### Q: Why doesn't packed minus sent equal what is left in the monthly report?
Because stock from the month before is still there. The report adds up like this: Start (cartons in stock on the 1st) + Packed this month − Sent this month − Adjusted = Left at the end of the month. Adjusted is every carton that left stock without a delivery: removed (void), lost, damaged, or marked sent with no delivery record, each listed by carton number. December 2026: 32 + 153 − 132 − 3 = 50. If the records ever don't add up, the gap shows as "not explained" so someone can check it.

### Q: Why didn't the monthly report come in the BEKU ORDER group?
From January 2027 the monthly report (cartons packed, sent, by customer and in stock for last month) is a PDF that goes only to Alfred's own WhatsApp, on the 1st of each month from 8 AM. It is no longer posted in the group. Managers can still see the month's numbers any time in Menu > Monthly report.

### Why does an order say "Account blocked · older invoices are overdue"?
The customer still owes on older invoices, so the bot holds the new order. The message names the overdue invoices. Once they are all Paid, the hold comes off by itself and the order goes on as normal.

### Why is PowerPro's RM220 storage fee not in the delivery cost?
It is PowerPro's fixed monthly rental for keeping our stock, not a charge for one delivery. The Monthly report shows it apart under Other PowerPro charges, so the cost per carton only counts transport.

### I billed pieces (PCS) in Bukku. Why did the app count cartons?
Fixed on 26 Dec. A PCS line is loose cake now: no carton is held and nothing goes to To make. If a pieces bill still shows cartons, the bot has not copied the unit yet; tell a manager.

### Why didn't a PowerPro group picture close the order?
Only a delivery picture from PowerPro, on or after the delivery date, closes an order. Pictures from our own team, or for an order due later, are held so a manager can check and mark it delivered by hand.

### The page is too long. How do I find something without scrolling to the bottom?
Long sections and lists start closed, showing only their title and count. Tap the title (▸) to open the one you need, tap it again (▾) to close it. The phone remembers your choice for that page.

### The customer wants this order delivered to another outlet. How?
Open the order, tap Change in the "Deliver to" box, pick the other place (or type the address) and tap Save address. The bot updates the Bukku invoice. If the order is already at PowerPro, tell PowerPro the new address too.

### How much is my stock worth, and what profit if I sell everything?
Managers: Menu > Stock value. It shows the cost, the sell value, the delivery and the estimated profit, in total and by product. Pick the price tier and the delivery basis at the top. Products with no price or cost in the master sheet are listed as not counted.

### How good is the bot at answering customers, and what should we fix first?
Managers: Menu > Bot learning. The types of question with the lowest bot confidence are on top, with how often the team sent the bot's suggestion as it was. Every Monday Claude drafts new reply rules for the weakest types; Alfred approves them there and the bot follows them from then on.

### Why is an invoice already paid when nobody tapped Mark paid?
The bot recorded it. When a customer's receipt matches the invoice balance exactly, is paid to Chaleur Atelier F&B at HLB with a new bank ref, and the Hong Leong credit email has arrived, the bot records the payment in Bukku with the receipt attached and posts "✅ Auto-recorded" in the management group. Anything that doesn't match exactly still waits for you on the Pay page.

- **A customer complained in their group, where do I see it?** Orders > Chats. It is on top under Needs a person until someone taps Done.
The help chat shows these as tappable questions. "### Big topic" is a coloured card; "#### Smaller topic" and "##### Smaller again" open inside it; "- question" lines sit under the last heading. Everything below this heading is for the chat buttons only.

### Orders & invoices
#### Confirming orders
- How do I confirm an order now?
- Why is my order "Waiting for the invoice check"?
- An old order didn't confirm by itself. What do I do?
#### Checking draft invoices
##### Finding them
- Where do I check the bot's draft invoices?
- What do the TO CHECK and SENT ribbons mean?
##### Changing them
- How do I change an item or quantity on a draft invoice?
- How do I add or remove an item?
- Can I change the price?
- I saved a change but the invoice still shows the old items. Is it lost?
#### Hand-made invoices
- An invoice was made by hand in Bukku. How do I send it?

### Payments
#### Marking paid
- How do I mark an invoice paid?
- Which reference number do I type?
- What must the receipt show?
- The customer sent the receipt in the group. What do I do?
#### When the bot says no
- What does "Waiting for the money to reach the bank" mean?
- Why did the bot refuse a payment?
#### Chasing payment
- Which invoices are delivered but not paid?
- How do I open the customer's WhatsApp group?

### Customers
- Who can see the Customers page?
- Why is a customer missing from the Customers page?
- How do I find customers with unused credit?
- Which shops still have sample credit to use?
- What does Follow up mean on the Customers page?
- How do I note that I contacted a customer?
- Why is a customer's amount or carton count missing?

### Delivery & PowerPro
#### PowerPro
- Can we send an order to PowerPro before the day before delivery?
- When does an order go to PowerPro?
- How does an order close after PowerPro delivers?
- How do I take back a PowerPro release?
#### From HQ
- How do I send an order from HQ?
- What dispatch photo do I take?
#### Problems
- The order was delivered but nobody scanned it. What do I do?
- A sample set was taken. How do I close the order?
- A new invoice is only an amended copy of one already delivered. What do I do?
- The order went out from cartons we opened earlier. How do I close it without taking stock?
- Why does an order say "On hold · the customer asked to wait"?
- How much does PowerPro charge us per carton, and which orders went over budget?
- PowerPro's delivery photos are missing from an order. Why?

### Packing & scanning
#### Packing a batch
##### Before packing
- How do I print stickers for a new batch?
- Where is Cavern's Valentine Ispahan (or another customer-only product)?
- Where can I see all past batches?
##### While packing
- How do I pack a batch?
- A carton has no tick. Why?
- Why is a carton number red or orange on the batch?
- What do All OK, Send to team and Repack do on a photo check?
- How do I remove all the photos of a batch so staff retake them?
#### Scanning
- The camera won't read the QR. What can I do?
- Can I scan many cartons at once?
- How do I turn on the flashlight when scanning?
- The camera box is too small. How do I make it bigger?
- What do the sounds mean?
#### Mistakes
- A carton was packed in the wrong spec. How do I fix it?
- How do I void a sticker?
#### Orange stickers
- How many orange stickers does a carton need?

### Stock & To make
#### Stock page
- What do the numbers on the Stock page mean?
- How do I see only HQ or only PowerPro stock?
- Why doesn't a draft order keep stock?
#### To make
- What is par and how much should the kitchen make?
- What does URGENT mean on To make?
#### Stock changes
- How do I unpack a carton (sold loose or damaged)?
- How do I do the monthly stock check?
- Why does the stock check count look lower than what I counted by hand?
- What does "Set aside for released orders" mean on a PowerPro stock check?
- What does "Delivered since the count" mean on a stock check?
- The DELIVERED message says "carton no. not identified". What does that mean?
- Does PowerPro need to send the carton numbers?
- A carton is past its best-before. What now?

### Moving stock
#### Sending
- How do I move stock from HQ to PowerPro?
- I loaded the wrong carton. How do I remove it?
- How do I cancel a transfer?
#### Receiving
- How do I receive a transfer?
- Some cartons are missing when receiving. What do I do?

### Consignment
- How do I send packs to Fishclub?
- How do I record Fishclub's sales report?
- How do I count the packs in an outlet's freezer?
- A pack was damaged at the outlet. Who pays and how do I record it?
- How do I make the monthly consignment bill?
- Where are the Chaleur Atelier retail packs on New batch?
- Do the CA retail packs need barcode stickers?

### Account & app
- How good is the bot at answering customers, and what do we fix first?
- Who can do what in the app?
- How do I see who did something?
- Why does it say Claude?
- Where did Print history, Monthly report, PowerPro, Consignment and Settings go?
- How do I sign out?
- The data looks old. How do I refresh?
- What is the red or orange "things to look at" card on Home?
- How do I report a problem?
