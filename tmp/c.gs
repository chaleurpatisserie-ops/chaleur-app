/* BEKU Packing — backend (Google Apps Script web app).
   Separate from the Chaleur back-office app: own Sheet, own Drive folder, own sessions.
   Sign-in reads the back-office Team tab (read only): same phone + PIN.
   Pages call: fetch(API, POST text/plain {fn, args}) -> {ok, result | error}. */

const TEAM_SS_ID = '1YUKdFbidUwwXUC2fJKIpQe2hNIhIYh91gPBDTf9A5-0'; // back-office Sheet (Team tab, read only)
const TZ = 'Asia/Kuala_Lumpur';
const SHELF_MONTHS = 9;
const BEKU_WA = '60143490928';
const BOT_SS_ID = '1QahunHiZ_0g8d0BCaWIXI6AfI9D8guFZtEIiwzHtcGg'; // BEKU Customers & Leads (WhatsApp bot sheet): Orders tab read only; posts queued in tab 'BEKU packing'
const BOT_TAB = 'BEKU packing';
const SITE = 'https://chaleurpatisserie-ops.github.io/chaleur-app/';

/* ---------- catalog (from the BEKU carton labels, 13 Nov 2026) ---------- */
const CATALOG = [{"sku":"BK-PG-101","code":"PG101","name":"OOLONG PEAR","fam":"pistachio","ct":[{"t":"CTN","pcs":12,"pack":"12 PCS × 120 g (±15 g)","net":"1.44 kg (±0.18 kg)"},{"t":"B CTN","pcs":35,"pack":"35 PCS × 120 g (±15 g)","net":"4.20 kg (±0.53 kg)"}],"ing":"Whipping cream blend (dairy cream, vegetable fat), water, sugar, eggs, pear puree, milk, wheat flour, white chocolate, peach fruit mix, pear fruit mix, cocoa butter, vegetable oil, milk chocolate, vegetable fat (cocoa butter replacer), gelatine, white compound chocolate, milk compound chocolate, pectin, modified corn starch, emulsifier, citric acid, oolong tea powder, lemon zest, baking powder, vanilla essence, vanilla seed paste, oolong tea.","contains":"milk, eggs, wheat (gluten)","may":"nuts, peanuts and soy","serve":"Thaw 2–3 hrs in chiller (0–5°C). Best consumed within 3 days after thawing."},{"sku":"BK-PG-102","code":"PG102","name":"PISTACHIO KUNAFA","fam":"pistachio","ct":[{"t":"CTN","pcs":12,"pack":"12 PCS × 120 g (±15 g)","net":"1.44 kg (±0.18 kg)"},{"t":"B CTN","pcs":35,"pack":"35 PCS × 120 g (±15 g)","net":"4.20 kg (±0.53 kg)"}],"ing":"Whipping cream, white chocolate, whipping cream blend (dairy cream, vegetable fat), pistachio paste (pistachios, sesame, almonds, vegetable oil, sugar, salt), sugar, egg white, eggs, milk, kunafa (wheat), butter, cocoa butter, milk chocolate, vegetable oil, wheat flour, water, vegetable fat (cocoa butter replacer), cooking cream, cocoa powder, corn starch, white compound chocolate, milk compound chocolate, gelatine, green tea powder, sea salt, vanilla essence, vanilla seed paste.","contains":"milk, eggs, wheat (gluten), tree nuts (pistachio, almond), sesame","may":"peanuts and soy","serve":"Thaw 2–3 hrs in chiller (0–5°C). Best consumed within 3 days after thawing."},{"sku":"BK-PG-103","code":"PG103","name":"RASPBERRY ROSE LYCHEE","fam":"bubblegum","ct":[{"t":"CTN","pcs":12,"pack":"12 PCS × 120 g (±15 g)","net":"1.44 kg (±0.18 kg)"},{"t":"B CTN","pcs":35,"pack":"35 PCS × 120 g (±15 g)","net":"4.20 kg (±0.53 kg)"}],"ing":"Whipping cream blend (dairy cream, vegetable fat), lychee, white chocolate, strawberry puree, water, milk, white compound chocolate, raspberry fruit mix, sugar, vegetable fat (cocoa butter replacer), cocoa butter, eggs, rose syrup, dark compound chocolate, raspberry puree, wheat flour, milk chocolate, milk compound chocolate, gelatine, modified corn starch, lychee fruit mix, vegetable oil, lychee syrup, pectin, vanilla essence, emulsifier, colour (titanium dioxide), baking powder, silver leaf.","contains":"milk, eggs, wheat (gluten)","may":"nuts, peanuts and soy","serve":"Thaw 2–3 hrs in chiller (0–5°C). Best consumed within 3 days after thawing."},{"sku":"BK-PG-104","code":"PG104","name":"PANDAN GULA MELAKA","fam":"lemon","ct":[{"t":"CTN","pcs":12,"pack":"12 PCS × 140 g (±15 g)","net":"1.68 kg (±0.18 kg)"},{"t":"B CTN","pcs":35,"pack":"35 PCS × 140 g (±15 g)","net":"4.90 kg (±0.53 kg)"}],"ing":"Whipping cream blend (dairy cream, vegetable fat), sugar, eggs, water, coconut, wheat flour, coconut milk, milk, palm sugar (gula merah), vegetable oil, gelatine, modified corn starch, emulsifier, pandan essence, pectin, baking powder, salt, citric acid.","contains":"milk, eggs, wheat (gluten)","may":"nuts, peanuts and soy","serve":"Thaw 2–3 hrs in chiller (0–5°C). Best consumed within 3 days after thawing."},{"sku":"BK-PG-105","code":"PG105","name":"CHOCOLATE HAZELNUT","fam":"cocoa","ct":[{"t":"CTN","pcs":12,"pack":"12 PCS × 110 g (±15 g)","net":"1.32 kg (±0.18 kg)"},{"t":"B CTN","pcs":35,"pack":"35 PCS × 110 g (±15 g)","net":"3.85 kg (±0.53 kg)"}],"ing":"Whipping cream blend (dairy cream, vegetable fat), dark chocolate, milk chocolate, hazelnut paste, feuilletine (wheat), white chocolate, cooking cream, milk, sugar, eggs, vegetable fat (cocoa butter replacer), cocoa butter, wheat flour, almonds, dark compound chocolate, vegetable oil, hazelnuts, butter, water, white compound chocolate, milk compound chocolate, cocoa powder, gelatine, salt, emulsifier, orange zest, baking powder, gold leaf.","contains":"milk, eggs, wheat (gluten), tree nuts (hazelnut, almond)","may":"peanuts and soy","serve":"Thaw 2–3 hrs in chiller (0–5°C). Best consumed within 3 days after thawing."},{"sku":"BK-PG-106","code":"PG106","name":"CHOCOLATE BANANA","fam":"tangerine","ct":[{"t":"CTN","pcs":12,"pack":"12 PCS × 140 g (±15 g)","net":"1.68 kg (±0.18 kg)"},{"t":"B CTN","pcs":35,"pack":"35 PCS × 140 g (±15 g)","net":"4.90 kg (±0.53 kg)"}],"ing":"Whipping cream blend (dairy cream, vegetable fat), milk, banana, water, sugar, eggs, brown sugar, milk chocolate, dark chocolate, wheat flour, white chocolate, cocoa butter, vegetable oil, vegetable fat (cocoa butter replacer), white compound chocolate, cocoa powder, milk compound chocolate, pectin, gelatine, modified corn starch, glucose syrup, emulsifier, baking powder, citric acid, cinnamon, vanilla essence, vanilla seed paste.","contains":"milk, eggs, wheat (gluten)","may":"nuts, peanuts and soy","serve":"Thaw 2–3 hrs in chiller (0–5°C). Best consumed within 3 days after thawing."},{"sku":"BK-PG-107","code":"PG107","name":"DECADENT CHOCOLATE","fam":"cocoa","ct":[{"t":"CTN","pcs":12,"pack":"12 PCS × 120 g (±15 g)","net":"1.44 kg (±0.18 kg)"},{"t":"B CTN","pcs":35,"pack":"35 PCS × 120 g (±15 g)","net":"4.20 kg (±0.53 kg)"}],"ing":"Whipping cream, dark chocolate, milk, cooking cream, sugar, whipping cream blend (dairy cream, vegetable fat), eggs, water, egg white, dark compound chocolate, vegetable fat (cocoa butter replacer), butter, milk chocolate, cocoa powder, wheat flour, gelatine, corn starch, glucose syrup, sea salt, pectin, modified corn starch, citric acid.","contains":"milk, eggs, wheat (gluten)","may":"nuts, peanuts and soy","serve":"Thaw 2–3 hrs in chiller (0–5°C). Best consumed within 3 days after thawing."},{"sku":"BK-PG-108","code":"PG108","name":"SANTA – VANILLA STRAWBERRY","fam":"bubblegum","ct":[{"t":"CTN","pcs":12,"pack":"12 PCS × 110 g (±15 g)","net":"1.32 kg (±0.18 kg)"},{"t":"B CTN","pcs":35,"pack":"35 PCS × 110 g (±15 g)","net":"3.85 kg (±0.53 kg)"}],"ing":"Whipping cream blend (dairy cream, vegetable fat), strawberry, water, sugar, gelatine, milk, eggs, wheat flour, dark compound chocolate, vegetable fat (cocoa butter replacer), desiccated coconut, modified corn starch, vegetable oil, pectin, lemon juice, vanilla essence, vanilla seed paste, lemon zest, emulsifier, citric acid, baking powder.","contains":"milk, eggs, wheat (gluten)","may":"nuts, peanuts and soy","serve":"Thaw 2–3 hrs in chiller (0–5°C). Best consumed within 3 days after thawing."},{"sku":"BK-PG-109","code":"PG109","name":"GINGERBREAD MAN – BLACK FOREST","fam":"cocoa","ct":[{"t":"CTN","pcs":12,"pack":"12 PCS × 110 g (±15 g)","net":"1.32 kg (±0.18 kg)"},{"t":"B CTN","pcs":35,"pack":"35 PCS × 110 g (±15 g)","net":"3.85 kg (±0.53 kg)"}],"ing":"Whipping cream blend (dairy cream, vegetable fat), cherries, sugar, milk compound chocolate, eggs, milk chocolate, dark chocolate, water, white chocolate, milk, wheat flour, cocoa butter, almonds, vegetable oil, vegetable fat (cocoa butter replacer), cocoa powder, white compound chocolate, modified corn starch, lemon juice, gelatine, pectin, emulsifier, baking powder, agar-agar.","contains":"milk, eggs, wheat (gluten), tree nuts (almond)","may":"peanuts and soy","serve":"Thaw 2–3 hrs in chiller (0–5°C). Best consumed within 3 days after thawing."},{"sku":"BK-PG-110","code":"PG110","name":"STAR – BLUEBERRY LAVENDER","fam":"lilac","ct":[{"t":"CTN","pcs":12,"pack":"12 PCS × 110 g (±15 g)","net":"1.32 kg (±0.18 kg)"},{"t":"B CTN","pcs":35,"pack":"35 PCS × 110 g (±15 g)","net":"3.85 kg (±0.53 kg)"}],"ing":"Whipping cream blend (dairy cream, vegetable fat), water, sugar, wheat flour, blueberry, blueberry puree, white chocolate, white compound chocolate, margarine, eggs, gelatine, icing sugar, vegetable fat (cocoa butter replacer), cocoa butter, milk, glucose syrup, lavender syrup, dark compound chocolate, modified corn starch, vegetable oil, milk chocolate, corn starch, ground almond, milk compound chocolate, lemon juice, pectin, lemon zest, vanilla essence, salt, emulsifier, citric acid, baking powder.","contains":"milk, eggs, wheat (gluten), tree nuts (almond)","may":"peanuts and soy","serve":"Thaw 2–3 hrs in chiller (0–5°C). Best consumed within 3 days after thawing."},{"sku":"BK-PG-112","code":"PG112","name":"TULIP – MANGO PASSIONFRUIT","fam":"lemon","ct":[{"t":"CTN","pcs":12,"pack":"12 PCS × 120 g (±15 g)","net":"1.44 kg (±0.18 kg)"},{"t":"B CTN","pcs":35,"pack":"35 PCS × 120 g (±15 g)","net":"4.20 kg (±0.53 kg)"}],"ing":"Whipping cream, cream cheese, mango, sugar, mango puree, eggs, passionfruit puree, water, whipping cream blend (dairy cream, vegetable fat), wheat flour, corn starch, vegetable oil, gelatine, milk, lime juice, vanilla essence, agar-agar, lime zest, emulsifier, pectin, baking powder, vanilla seed paste.","contains":"milk, eggs, wheat (gluten)","may":"nuts, peanuts and soy","serve":"Thaw 2–3 hrs in chiller (0–5°C). Best consumed within 3 days after thawing."},{"sku":"BK-PG-113","code":"PG113","name":"MANGO VANILLA (FRUIT SERIES)","fam":"lemon","ct":[{"t":"CTN","pcs":12,"pack":"12 PCS × 110 g (±15 g)","net":"1.32 kg (±0.18 kg)"}],"ing":"Whipping cream blend (dairy cream, vegetable fat), mango, water, sugar, white chocolate, eggs, vegetable fat (cocoa butter replacer), mango puree, wheat flour, cocoa butter, dark compound chocolate, milk, vegetable oil, passion fruit puree, milk chocolate, gelatine, lime juice, white compound chocolate, milk compound chocolate, modified corn starch, pectin, vanilla essence, agar, lime zest, emulsifier, vanilla seed paste, baking powder, citric acid.","contains":"milk, eggs, wheat (gluten)","may":"nuts, peanuts and soy","serve":"Serve frozen like an ice-cream cake, or thaw in the chiller (0–5°C)."},{"sku":"BK-PG-114","code":"PG114","name":"RASPBERRY (FRUIT SERIES)","fam":"bubblegum","ct":[{"t":"CTN","pcs":12,"pack":"12 PCS × 110 g (±15 g)","net":"1.32 kg (±0.18 kg)"}],"ing":"Whipping cream blend (dairy cream, vegetable fat), wheat flour, white chocolate, raspberry, margarine, milk, eggs, sugar, raspberry fruit mix, cocoa butter, icing sugar, water, gelatine, milk chocolate, vegetable fat (cocoa butter replacer), vegetable oil, raspberry puree, corn starch, white compound chocolate, milk compound chocolate, ground almond, modified corn starch, lemon juice, pectin, vanilla essence, salt, emulsifier, agar, baking powder.","contains":"milk, eggs, wheat (gluten), tree nuts (almond)","may":"peanuts and soy","serve":"Serve frozen like an ice-cream cake, or thaw in the chiller (0–5°C)."},{"sku":"BK-PG-115","code":"PG115","name":"STRAWBERRY (FRUIT SERIES)","fam":"tangerine","ct":[{"t":"CTN","pcs":12,"pack":"12 PCS × 110 g (±15 g)","net":"1.32 kg (±0.18 kg)"}],"ing":"Whipping cream blend (dairy cream, vegetable fat), strawberry, water, wheat flour, sugar, white chocolate, white compound chocolate, margarine, eggs, cocoa butter, icing sugar, gelatine, glucose syrup, milk, milk chocolate, vegetable fat (cocoa butter replacer), vegetable oil, corn starch, milk compound chocolate, ground almond, modified corn starch, pectin, lemon juice, vanilla essence, lemon zest, salt, vanilla seed paste, emulsifier, citric acid, baking powder.","contains":"milk, eggs, wheat (gluten), tree nuts (almond)","may":"peanuts and soy","serve":"Serve frozen like an ice-cream cake, or thaw in the chiller (0–5°C)."},{"sku":"BK-PG-117","code":"PG117","name":"OOLONG PEAR (INDIVIDUAL)","fam":"pistachio","ct":[{"t":"CTN 6 INDIV","pcs":6,"pack":"6 PCS × 120 g (±15 g), individually packed","net":"0.72 kg (±0.09 kg)"}],"ing":"Whipping cream blend (dairy cream, vegetable fat), water, sugar, eggs, pear puree, milk, wheat flour, white chocolate, peach fruit mix, pear fruit mix, cocoa butter, vegetable oil, milk chocolate, vegetable fat (cocoa butter replacer), gelatine, white compound chocolate, milk compound chocolate, pectin, modified corn starch, emulsifier, citric acid, oolong tea powder, lemon zest, baking powder, vanilla essence, vanilla seed paste, oolong tea.","contains":"milk, eggs, wheat (gluten)","may":"nuts, peanuts and soy","serve":"Thaw 2–3 hrs in chiller (0–5°C). Best consumed within 3 days after thawing."},{"sku":"BK-PG-118","code":"PG118","name":"PISTACHIO KUNAFA (INDIVIDUAL)","fam":"pistachio","ct":[{"t":"CTN 6 INDIV","pcs":6,"pack":"6 PCS × 120 g (±15 g), individually packed","net":"0.72 kg (±0.09 kg)"}],"ing":"Whipping cream, white chocolate, whipping cream blend (dairy cream, vegetable fat), pistachio paste (pistachios, sesame, almonds, vegetable oil, sugar, salt), sugar, egg white, eggs, milk, kunafa (wheat), butter, cocoa butter, milk chocolate, vegetable oil, wheat flour, water, vegetable fat (cocoa butter replacer), cooking cream, cocoa powder, corn starch, white compound chocolate, milk compound chocolate, gelatine, green tea powder, sea salt, vanilla essence, vanilla seed paste.","contains":"milk, eggs, wheat (gluten), tree nuts (pistachio, almond), sesame","may":"peanuts and soy","serve":"Thaw 2–3 hrs in chiller (0–5°C). Best consumed within 3 days after thawing."},{"sku":"BK-PG-119","code":"PG119","name":"RASPBERRY ROSE LYCHEE (INDIVIDUAL)","fam":"bubblegum","ct":[{"t":"CTN 6 INDIV","pcs":6,"pack":"6 PCS × 120 g (±15 g), individually packed","net":"0.72 kg (±0.09 kg)"}],"ing":"Whipping cream blend (dairy cream, vegetable fat), lychee, white chocolate, strawberry puree, water, milk, white compound chocolate, raspberry fruit mix, sugar, vegetable fat (cocoa butter replacer), cocoa butter, eggs, rose syrup, dark compound chocolate, raspberry puree, wheat flour, milk chocolate, milk compound chocolate, gelatine, modified corn starch, lychee fruit mix, vegetable oil, lychee syrup, pectin, vanilla essence, emulsifier, colour (titanium dioxide), baking powder, silver leaf.","contains":"milk, eggs, wheat (gluten)","may":"nuts, peanuts and soy","serve":"Thaw 2–3 hrs in chiller (0–5°C). Best consumed within 3 days after thawing."},{"sku":"BK-PG-120","code":"PG120","name":"PANDAN GULA MELAKA (INDIVIDUAL)","fam":"lemon","ct":[{"t":"CTN 6 INDIV","pcs":6,"pack":"6 PCS × 140 g (±15 g), individually packed","net":"0.84 kg (±0.09 kg)"}],"ing":"Whipping cream blend (dairy cream, vegetable fat), sugar, eggs, water, coconut, wheat flour, coconut milk, milk, palm sugar (gula merah), vegetable oil, gelatine, modified corn starch, emulsifier, pandan essence, pectin, baking powder, salt, citric acid.","contains":"milk, eggs, wheat (gluten)","may":"nuts, peanuts and soy","serve":"Thaw 2–3 hrs in chiller (0–5°C). Best consumed within 3 days after thawing."},{"sku":"BK-PG-121","code":"PG121","name":"CHOCOLATE HAZELNUT (INDIVIDUAL)","fam":"cocoa","ct":[{"t":"CTN 6 INDIV","pcs":6,"pack":"6 PCS × 110 g (±15 g), individually packed","net":"0.66 kg (±0.09 kg)"}],"ing":"Whipping cream blend (dairy cream, vegetable fat), dark chocolate, milk chocolate, hazelnut paste, feuilletine (wheat), white chocolate, cooking cream, milk, sugar, eggs, vegetable fat (cocoa butter replacer), cocoa butter, wheat flour, almonds, dark compound chocolate, vegetable oil, hazelnuts, butter, water, white compound chocolate, milk compound chocolate, cocoa powder, gelatine, salt, emulsifier, orange zest, baking powder, gold leaf.","contains":"milk, eggs, wheat (gluten), tree nuts (hazelnut, almond)","may":"peanuts and soy","serve":"Thaw 2–3 hrs in chiller (0–5°C). Best consumed within 3 days after thawing."},{"sku":"BK-PG-122","code":"PG122","name":"CHOCOLATE BANANA (INDIVIDUAL)","fam":"tangerine","ct":[{"t":"CTN 6 INDIV","pcs":6,"pack":"6 PCS × 140 g (±15 g), individually packed","net":"0.84 kg (±0.09 kg)"}],"ing":"Whipping cream blend (dairy cream, vegetable fat), milk, banana, water, sugar, eggs, brown sugar, milk chocolate, dark chocolate, wheat flour, white chocolate, cocoa butter, vegetable oil, vegetable fat (cocoa butter replacer), white compound chocolate, cocoa powder, milk compound chocolate, pectin, gelatine, modified corn starch, glucose syrup, emulsifier, baking powder, citric acid, cinnamon, vanilla essence, vanilla seed paste.","contains":"milk, eggs, wheat (gluten)","may":"nuts, peanuts and soy","serve":"Thaw 2–3 hrs in chiller (0–5°C). Best consumed within 3 days after thawing."},{"sku":"BK-PG-123","code":"PG123","name":"DECADENT CHOCOLATE (INDIVIDUAL)","fam":"cocoa","ct":[{"t":"CTN 6 INDIV","pcs":6,"pack":"6 PCS × 120 g (±15 g), individually packed","net":"0.72 kg (±0.09 kg)"}],"ing":"Whipping cream, dark chocolate, milk, cooking cream, sugar, whipping cream blend (dairy cream, vegetable fat), eggs, water, egg white, dark compound chocolate, vegetable fat (cocoa butter replacer), butter, milk chocolate, cocoa powder, wheat flour, gelatine, corn starch, glucose syrup, sea salt, pectin, modified corn starch, citric acid.","contains":"milk, eggs, wheat (gluten)","may":"nuts, peanuts and soy","serve":"Thaw 2–3 hrs in chiller (0–5°C). Best consumed within 3 days after thawing."},{"sku":"BK-PG-124","code":"PG124","name":"SANTA – VANILLA STRAWBERRY (INDIVIDUAL)","fam":"bubblegum","ct":[{"t":"CTN 6 INDIV","pcs":6,"pack":"6 PCS × 110 g (±15 g), individually packed","net":"0.66 kg (±0.09 kg)"}],"ing":"Whipping cream blend (dairy cream, vegetable fat), strawberry, water, sugar, gelatine, milk, eggs, wheat flour, dark compound chocolate, vegetable fat (cocoa butter replacer), desiccated coconut, modified corn starch, vegetable oil, pectin, lemon juice, vanilla essence, vanilla seed paste, lemon zest, emulsifier, citric acid, baking powder.","contains":"milk, eggs, wheat (gluten)","may":"nuts, peanuts and soy","serve":"Thaw 2–3 hrs in chiller (0–5°C). Best consumed within 3 days after thawing."},{"sku":"BK-PG-125","code":"PG125","name":"GINGERBREAD MAN – BLACK FOREST (INDIVIDUAL)","fam":"cocoa","ct":[{"t":"CTN 6 INDIV","pcs":6,"pack":"6 PCS × 110 g (±15 g), individually packed","net":"0.66 kg (±0.09 kg)"}],"ing":"Whipping cream blend (dairy cream, vegetable fat), cherries, sugar, milk compound chocolate, eggs, milk chocolate, dark chocolate, water, white chocolate, milk, wheat flour, cocoa butter, almonds, vegetable oil, vegetable fat (cocoa butter replacer), cocoa powder, white compound chocolate, modified corn starch, lemon juice, gelatine, pectin, emulsifier, baking powder, agar-agar.","contains":"milk, eggs, wheat (gluten), tree nuts (almond)","may":"peanuts and soy","serve":"Thaw 2–3 hrs in chiller (0–5°C). Best consumed within 3 days after thawing."},{"sku":"BK-PG-126","code":"PG126","name":"STAR – BLUEBERRY LAVENDER (INDIVIDUAL)","fam":"lilac","ct":[{"t":"CTN 6 INDIV","pcs":6,"pack":"6 PCS × 110 g (±15 g), individually packed","net":"0.66 kg (±0.09 kg)"}],"ing":"Whipping cream blend (dairy cream, vegetable fat), water, sugar, wheat flour, blueberry, blueberry puree, white chocolate, white compound chocolate, margarine, eggs, gelatine, icing sugar, vegetable fat (cocoa butter replacer), cocoa butter, milk, glucose syrup, lavender syrup, dark compound chocolate, modified corn starch, vegetable oil, milk chocolate, corn starch, ground almond, milk compound chocolate, lemon juice, pectin, lemon zest, vanilla essence, salt, emulsifier, citric acid, baking powder.","contains":"milk, eggs, wheat (gluten), tree nuts (almond)","may":"peanuts and soy","serve":"Thaw 2–3 hrs in chiller (0–5°C). Best consumed within 3 days after thawing."},{"sku":"BK-PG-127","code":"PG127","name":"MANGO VANILLA (FRUIT SERIES) (INDIVIDUAL)","fam":"lemon","ct":[{"t":"CTN 6 INDIV","pcs":6,"pack":"6 PCS × 110 g (±15 g), individually packed","net":"0.66 kg (±0.09 kg)"}],"ing":"Whipping cream blend (dairy cream, vegetable fat), mango, water, sugar, white chocolate, eggs, vegetable fat (cocoa butter replacer), mango puree, wheat flour, cocoa butter, dark compound chocolate, milk, vegetable oil, passion fruit puree, milk chocolate, gelatine, lime juice, white compound chocolate, milk compound chocolate, modified corn starch, pectin, vanilla essence, agar, lime zest, emulsifier, vanilla seed paste, baking powder, citric acid.","contains":"milk, eggs, wheat (gluten)","may":"nuts, peanuts and soy","serve":"Serve frozen like an ice-cream cake, or thaw in the chiller (0–5°C)."},{"sku":"BK-PG-128","code":"PG128","name":"RASPBERRY (FRUIT SERIES) (INDIVIDUAL)","fam":"bubblegum","ct":[{"t":"CTN 6 INDIV","pcs":6,"pack":"6 PCS × 110 g (±15 g), individually packed","net":"0.66 kg (±0.09 kg)"}],"ing":"Whipping cream blend (dairy cream, vegetable fat), wheat flour, white chocolate, raspberry, margarine, milk, eggs, sugar, raspberry fruit mix, cocoa butter, icing sugar, water, gelatine, milk chocolate, vegetable fat (cocoa butter replacer), vegetable oil, raspberry puree, corn starch, white compound chocolate, milk compound chocolate, ground almond, modified corn starch, lemon juice, pectin, vanilla essence, salt, emulsifier, agar, baking powder.","contains":"milk, eggs, wheat (gluten), tree nuts (almond)","may":"peanuts and soy","serve":"Serve frozen like an ice-cream cake, or thaw in the chiller (0–5°C)."},{"sku":"BK-PG-129","code":"PG129","name":"STRAWBERRY (FRUIT SERIES) (INDIVIDUAL)","fam":"tangerine","ct":[{"t":"CTN 6 INDIV","pcs":6,"pack":"6 PCS × 110 g (±15 g), individually packed","net":"0.66 kg (±0.09 kg)"}],"ing":"Whipping cream blend (dairy cream, vegetable fat), strawberry, water, wheat flour, sugar, white chocolate, white compound chocolate, margarine, eggs, cocoa butter, icing sugar, gelatine, glucose syrup, milk, milk chocolate, vegetable fat (cocoa butter replacer), vegetable oil, corn starch, milk compound chocolate, ground almond, modified corn starch, pectin, lemon juice, vanilla essence, lemon zest, salt, vanilla seed paste, emulsifier, citric acid, baking powder.","contains":"milk, eggs, wheat (gluten), tree nuts (almond)","may":"peanuts and soy","serve":"Serve frozen like an ice-cream cake, or thaw in the chiller (0–5°C)."},{"sku":"BK-SSB-201","code":"SSB201","name":"LEMON POUND CAKE","fam":"lemon","ct":[{"t":"CTN","pcs":10,"pack":"10 PCS × 350 g (±15 g)","net":"3.50 kg (±0.15 kg)"}],"ing":"Margarine, sugar, wheat flour, eggs, milk, baking powder, lemon zest, salt.","contains":"milk, eggs, wheat (gluten)","may":"nuts, peanuts and soy","serve":"Thaw at room temperature before serving."},{"sku":"BK-SSB-202","code":"SSB202","name":"SEA-SALT CHOCOLATE ALMOND BROWNIE","fam":"cocoa","ct":[{"t":"CTN","pcs":45,"pack":"45 PCS (5 × 9 PKT) × 85 g (±5 g)","net":"3.83 kg (±0.23 kg)"}],"ing":"Margarine, wheat flour, eggs, sugar, dark compound chocolate, chocolate chips, cocoa powder, almonds, corn starch, vanilla essence, salt, baking soda.","contains":"eggs, wheat (gluten), tree nuts (almond)","may":"milk, peanuts and soy","serve":"Thaw at room temperature before serving."},{"sku":"BK-CZ-301","code":"CZ301","name":"KIRIN – HEADSHOT CAKE","fam":"pistachio","ct":[{"t":"CTN","pcs":12,"pack":"12 PCS × 100 g (±15 g)","net":"1.20 kg (±0.18 kg)"}],"ing":"Whipping cream blend (dairy cream, vegetable fat), water, sugar, eggs, pear puree, milk, wheat flour, white chocolate, peach fruit mix, pear fruit mix, cocoa butter, vegetable oil, milk chocolate, vegetable fat (cocoa butter replacer), gelatine, white compound chocolate, milk compound chocolate, pectin, modified corn starch, emulsifier, citric acid, oolong tea powder, lemon zest, baking powder, vanilla essence, vanilla seed paste, oolong tea.","contains":"milk, eggs, wheat (gluten)","may":"nuts, peanuts and soy","serve":"Thaw 2–3 hrs in chiller (0–5°C). Best consumed within 3 days after thawing."},{"sku":"BK-CZ-302","code":"CZ302","name":"KIRIN – CHOCOLATE BANANA","fam":"tangerine","ct":[{"t":"CTN","pcs":12,"pack":"12 PCS × 100 g (±15 g)","net":"1.20 kg (±0.18 kg)"}],"ing":"Whipping cream blend (dairy cream, vegetable fat), milk, banana, water, sugar, eggs, brown sugar, milk chocolate, dark chocolate, wheat flour, white chocolate, cocoa butter, vegetable oil, vegetable fat (cocoa butter replacer), white compound chocolate, cocoa powder, milk compound chocolate, pectin, gelatine, modified corn starch, glucose syrup, emulsifier, baking powder, citric acid, cinnamon, vanilla essence, vanilla seed paste.","contains":"milk, eggs, wheat (gluten)","may":"nuts, peanuts and soy","serve":"Thaw 2–3 hrs in chiller (0–5°C). Best consumed within 3 days after thawing."},{"sku":"BK-SSB-208","code":"SSB208","name":"CHOCOLATE CHIP COOKIE (NO NUT)","fam":"cocoa","ambient":true,"ct":[{"t":"CTN","pcs":100,"pack":"100 PCS × 85 g (±10 g)","net":"8.50 kg (±1.00 kg)"}],"ing":"Chocolate chips, wheat flour, butter, dark compound chocolate, sugar, brown sugar, eggs, oats, vanilla essence, lemon juice, baking soda, salt, cinnamon.","contains":"eggs, milk, wheat (gluten)","may":"","handles":"nuts","serve":"Ready to eat. Keep sealed after opening."},{"sku":"BK-SSB-209-FFPL","code":"SSB209FFPL","name":"CHOCOLATE COOKIE (GINGERBREAD MAN-SHAPED)","fam":"cocoa","ambient":true,"ct":[{"t":"CTN","pcs":320,"pack":"8 BOX × 40 PCS × 15 g (±5 g)","net":"4.80 kg (±1.60 kg)"}],"ing":"Wheat flour, fat blend, sugar, eggs, corn starch, ground almond, cocoa powder, salt.","contains":"eggs, wheat (gluten), almonds (tree nuts)","may":"","handles":"","serve":"Ready to eat. Keep sealed after opening.","private":"Food Fresh Pte Ltd"},{"sku":"BK-SSB-210-FFPL","code":"SSB210FFPL","name":"LEMON SABLÉ (STAR-SHAPED)","fam":"lemon","ambient":true,"ct":[{"t":"CTN","pcs":608,"pack":"16 BOX × 38 PCS × 15 g (±5 g)","net":"9.12 kg (±3.04 kg)"}],"ing":"Wheat flour, fat blend, sugar, eggs, corn starch, ground almond, lemon zest, salt.","contains":"eggs, wheat (gluten), almonds (tree nuts)","may":"","handles":"","serve":"Ready to eat. Keep sealed after opening.","private":"Food Fresh Pte Ltd"},{"sku":"BK-PG-103-CR","code":"PG103CR","name":"RASPBERRY LYCHEE ROSE (VALENTINE ISPAHAN)","fam":"bubblegum","ct":[{"t":"B CTN","pcs":35,"pack":"35 PCS × 110 g (±15 g)","net":"3.85 kg (±0.53 kg)"}],"ing":"Whipping cream blend (dairy cream, vegetable fat), lychee, white chocolate, strawberry puree, water, milk, white compound chocolate, raspberry fruit mix, sugar, vegetable fat (cocoa butter replacer), cocoa butter, eggs, rose syrup, dark compound chocolate, raspberry puree, wheat flour, milk chocolate, milk compound chocolate, gelatine, modified corn starch, lychee fruit mix, vegetable oil, lychee syrup, pectin, vanilla essence, emulsifier, colour (titanium dioxide), baking powder, silver leaf.","contains":"milk, eggs, wheat (gluten)","may":"nuts, peanuts and soy","serve":"Thaw 2–3 hrs in chiller (0–5°C). Best consumed within 3 days after thawing.","private":"Cavern Restaurant"},{"sku":"BK-PG-117-RT","code":"PG117R","name":"OOLONG PEAR (RETAIL)","fam":"pistachio","ct":[{"t":"CTN 6 RETAIL","pcs":6,"pack":"6 PCS × 120 g (±15 g), individually packed","net":"0.72 kg (±0.09 kg)"}],"ing":"Whipping cream blend (dairy cream, vegetable fat), water, sugar, eggs, pear puree, milk, wheat flour, white chocolate, peach fruit mix, pear fruit mix, cocoa butter, vegetable oil, milk chocolate, vegetable fat (cocoa butter replacer), gelatine, white compound chocolate, milk compound chocolate, pectin, modified corn starch, emulsifier, citric acid, oolong tea powder, lemon zest, baking powder, vanilla essence, vanilla seed paste, oolong tea.","contains":"milk, eggs, wheat (gluten)","may":"nuts, peanuts and soy","serve":"Thaw 2–3 hrs in chiller (0–5°C). Best consumed within 3 days after thawing."},{"sku":"BK-PG-118-RT","code":"PG118R","name":"PISTACHIO KUNAFA (RETAIL)","fam":"pistachio","ct":[{"t":"CTN 6 RETAIL","pcs":6,"pack":"6 PCS × 120 g (±15 g), individually packed","net":"0.72 kg (±0.09 kg)"}],"ing":"Whipping cream, white chocolate, whipping cream blend (dairy cream, vegetable fat), pistachio paste (pistachios, sesame, almonds, vegetable oil, sugar, salt), sugar, egg white, eggs, milk, kunafa (wheat), butter, cocoa butter, milk chocolate, vegetable oil, wheat flour, water, vegetable fat (cocoa butter replacer), cooking cream, cocoa powder, corn starch, white compound chocolate, milk compound chocolate, gelatine, green tea powder, sea salt, vanilla essence, vanilla seed paste.","contains":"milk, eggs, wheat (gluten), tree nuts (pistachio, almond), sesame","may":"peanuts and soy","serve":"Thaw 2–3 hrs in chiller (0–5°C). Best consumed within 3 days after thawing."},{"sku":"BK-PG-119-RT","code":"PG119R","name":"RASPBERRY ROSE LYCHEE (RETAIL)","fam":"bubblegum","ct":[{"t":"CTN 6 RETAIL","pcs":6,"pack":"6 PCS × 120 g (±15 g), individually packed","net":"0.72 kg (±0.09 kg)"}],"ing":"Whipping cream blend (dairy cream, vegetable fat), lychee, white chocolate, strawberry puree, water, milk, white compound chocolate, raspberry fruit mix, sugar, vegetable fat (cocoa butter replacer), cocoa butter, eggs, rose syrup, dark compound chocolate, raspberry puree, wheat flour, milk chocolate, milk compound chocolate, gelatine, modified corn starch, lychee fruit mix, vegetable oil, lychee syrup, pectin, vanilla essence, emulsifier, colour (titanium dioxide), baking powder, silver leaf.","contains":"milk, eggs, wheat (gluten)","may":"nuts, peanuts and soy","serve":"Thaw 2–3 hrs in chiller (0–5°C). Best consumed within 3 days after thawing."},{"sku":"BK-PG-120-RT","code":"PG120R","name":"PANDAN GULA MELAKA (RETAIL)","fam":"lemon","ct":[{"t":"CTN 6 RETAIL","pcs":6,"pack":"6 PCS × 140 g (±15 g), individually packed","net":"0.84 kg (±0.09 kg)"}],"ing":"Whipping cream blend (dairy cream, vegetable fat), sugar, eggs, water, coconut, wheat flour, coconut milk, milk, palm sugar (gula merah), vegetable oil, gelatine, modified corn starch, emulsifier, pandan essence, pectin, baking powder, salt, citric acid.","contains":"milk, eggs, wheat (gluten)","may":"nuts, peanuts and soy","serve":"Thaw 2–3 hrs in chiller (0–5°C). Best consumed within 3 days after thawing."},{"sku":"BK-PG-121-RT","code":"PG121R","name":"CHOCOLATE HAZELNUT (RETAIL)","fam":"cocoa","ct":[{"t":"CTN 6 RETAIL","pcs":6,"pack":"6 PCS × 110 g (±15 g), individually packed","net":"0.66 kg (±0.09 kg)"}],"ing":"Whipping cream blend (dairy cream, vegetable fat), dark chocolate, milk chocolate, hazelnut paste, feuilletine (wheat), white chocolate, cooking cream, milk, sugar, eggs, vegetable fat (cocoa butter replacer), cocoa butter, wheat flour, almonds, dark compound chocolate, vegetable oil, hazelnuts, butter, water, white compound chocolate, milk compound chocolate, cocoa powder, gelatine, salt, emulsifier, orange zest, baking powder, gold leaf.","contains":"milk, eggs, wheat (gluten), tree nuts (hazelnut, almond)","may":"peanuts and soy","serve":"Thaw 2–3 hrs in chiller (0–5°C). Best consumed within 3 days after thawing."},{"sku":"BK-PG-122-RT","code":"PG122R","name":"CHOCOLATE BANANA (RETAIL)","fam":"tangerine","ct":[{"t":"CTN 6 RETAIL","pcs":6,"pack":"6 PCS × 140 g (±15 g), individually packed","net":"0.84 kg (±0.09 kg)"}],"ing":"Whipping cream blend (dairy cream, vegetable fat), milk, banana, water, sugar, eggs, brown sugar, milk chocolate, dark chocolate, wheat flour, white chocolate, cocoa butter, vegetable oil, vegetable fat (cocoa butter replacer), white compound chocolate, cocoa powder, milk compound chocolate, pectin, gelatine, modified corn starch, glucose syrup, emulsifier, baking powder, citric acid, cinnamon, vanilla essence, vanilla seed paste.","contains":"milk, eggs, wheat (gluten)","may":"nuts, peanuts and soy","serve":"Thaw 2–3 hrs in chiller (0–5°C). Best consumed within 3 days after thawing."},{"sku":"BK-PG-123-RT","code":"PG123R","name":"DECADENT CHOCOLATE (RETAIL)","fam":"cocoa","ct":[{"t":"CTN 6 RETAIL","pcs":6,"pack":"6 PCS × 120 g (±15 g), individually packed","net":"0.72 kg (±0.09 kg)"}],"ing":"Whipping cream, dark chocolate, milk, cooking cream, sugar, whipping cream blend (dairy cream, vegetable fat), eggs, water, egg white, dark compound chocolate, vegetable fat (cocoa butter replacer), butter, milk chocolate, cocoa powder, wheat flour, gelatine, corn starch, glucose syrup, sea salt, pectin, modified corn starch, citric acid.","contains":"milk, eggs, wheat (gluten)","may":"nuts, peanuts and soy","serve":"Thaw 2–3 hrs in chiller (0–5°C). Best consumed within 3 days after thawing."},{"sku":"BK-PG-124-RT","code":"PG124R","name":"SANTA – VANILLA STRAWBERRY (RETAIL)","fam":"bubblegum","ct":[{"t":"CTN 6 RETAIL","pcs":6,"pack":"6 PCS × 110 g (±15 g), individually packed","net":"0.66 kg (±0.09 kg)"}],"ing":"Whipping cream blend (dairy cream, vegetable fat), strawberry, water, sugar, gelatine, milk, eggs, wheat flour, dark compound chocolate, vegetable fat (cocoa butter replacer), desiccated coconut, modified corn starch, vegetable oil, pectin, lemon juice, vanilla essence, vanilla seed paste, lemon zest, emulsifier, citric acid, baking powder.","contains":"milk, eggs, wheat (gluten)","may":"nuts, peanuts and soy","serve":"Thaw 2–3 hrs in chiller (0–5°C). Best consumed within 3 days after thawing."},{"sku":"BK-PG-125-RT","code":"PG125R","name":"GINGERBREAD MAN – BLACK FOREST (RETAIL)","fam":"cocoa","ct":[{"t":"CTN 6 RETAIL","pcs":6,"pack":"6 PCS × 110 g (±15 g), individually packed","net":"0.66 kg (±0.09 kg)"}],"ing":"Whipping cream blend (dairy cream, vegetable fat), cherries, sugar, milk compound chocolate, eggs, milk chocolate, dark chocolate, water, white chocolate, milk, wheat flour, cocoa butter, almonds, vegetable oil, vegetable fat (cocoa butter replacer), cocoa powder, white compound chocolate, modified corn starch, lemon juice, gelatine, pectin, emulsifier, baking powder, agar-agar.","contains":"milk, eggs, wheat (gluten), tree nuts (almond)","may":"peanuts and soy","serve":"Thaw 2–3 hrs in chiller (0–5°C). Best consumed within 3 days after thawing."},{"sku":"BK-PG-126-RT","code":"PG126R","name":"STAR – BLUEBERRY LAVENDER (RETAIL)","fam":"lilac","ct":[{"t":"CTN 6 RETAIL","pcs":6,"pack":"6 PCS × 110 g (±15 g), individually packed","net":"0.66 kg (±0.09 kg)"}],"ing":"Whipping cream blend (dairy cream, vegetable fat), water, sugar, wheat flour, blueberry, blueberry puree, white chocolate, white compound chocolate, margarine, eggs, gelatine, icing sugar, vegetable fat (cocoa butter replacer), cocoa butter, milk, glucose syrup, lavender syrup, dark compound chocolate, modified corn starch, vegetable oil, milk chocolate, corn starch, ground almond, milk compound chocolate, lemon juice, pectin, lemon zest, vanilla essence, salt, emulsifier, citric acid, baking powder.","contains":"milk, eggs, wheat (gluten), tree nuts (almond)","may":"peanuts and soy","serve":"Thaw 2–3 hrs in chiller (0–5°C). Best consumed within 3 days after thawing."},{"sku":"BK-PG-127-RT","code":"PG127R","name":"MANGO VANILLA (FRUIT SERIES) (RETAIL)","fam":"lemon","ct":[{"t":"CTN 6 RETAIL","pcs":6,"pack":"6 PCS × 110 g (±15 g), individually packed","net":"0.66 kg (±0.09 kg)"}],"ing":"Whipping cream blend (dairy cream, vegetable fat), mango, water, sugar, white chocolate, eggs, vegetable fat (cocoa butter replacer), mango puree, wheat flour, cocoa butter, dark compound chocolate, milk, vegetable oil, passion fruit puree, milk chocolate, gelatine, lime juice, white compound chocolate, milk compound chocolate, modified corn starch, pectin, vanilla essence, agar, lime zest, emulsifier, vanilla seed paste, baking powder, citric acid.","contains":"milk, eggs, wheat (gluten)","may":"nuts, peanuts and soy","serve":"Serve frozen like an ice-cream cake, or thaw in the chiller (0–5°C)."},{"sku":"BK-PG-128-RT","code":"PG128R","name":"RASPBERRY (FRUIT SERIES) (RETAIL)","fam":"bubblegum","ct":[{"t":"CTN 6 RETAIL","pcs":6,"pack":"6 PCS × 110 g (±15 g), individually packed","net":"0.66 kg (±0.09 kg)"}],"ing":"Whipping cream blend (dairy cream, vegetable fat), wheat flour, white chocolate, raspberry, margarine, milk, eggs, sugar, raspberry fruit mix, cocoa butter, icing sugar, water, gelatine, milk chocolate, vegetable fat (cocoa butter replacer), vegetable oil, raspberry puree, corn starch, white compound chocolate, milk compound chocolate, ground almond, modified corn starch, lemon juice, pectin, vanilla essence, salt, emulsifier, agar, baking powder.","contains":"milk, eggs, wheat (gluten), tree nuts (almond)","may":"peanuts and soy","serve":"Serve frozen like an ice-cream cake, or thaw in the chiller (0–5°C)."},{"sku":"BK-PG-129-RT","code":"PG129R","name":"STRAWBERRY (FRUIT SERIES) (RETAIL)","fam":"tangerine","ct":[{"t":"CTN 6 RETAIL","pcs":6,"pack":"6 PCS × 110 g (±15 g), individually packed","net":"0.66 kg (±0.09 kg)"}],"ing":"Whipping cream blend (dairy cream, vegetable fat), strawberry, water, wheat flour, sugar, white chocolate, white compound chocolate, margarine, eggs, cocoa butter, icing sugar, gelatine, glucose syrup, milk, milk chocolate, vegetable fat (cocoa butter replacer), vegetable oil, corn starch, milk compound chocolate, ground almond, modified corn starch, pectin, lemon juice, vanilla essence, lemon zest, salt, vanilla seed paste, emulsifier, citric acid, baking powder.","contains":"milk, eggs, wheat (gluten), tree nuts (almond)","may":"peanuts and soy","serve":"Serve frozen like an ice-cream cake, or thaw in the chiller (0–5°C)."},{"sku":"CA-PG-127-RT","code":"CA127R","name":"MANGO VANILLA (CHALEUR RETAIL)","fam":"lemon","ct":[{"t":"CTN 6 RETAIL","pcs":6,"pack":"6 PACKS × 1 PC, individually packed","net":""}],"ing":"Whipping cream blend (dairy cream, vegetable fat), mango, water, sugar, white chocolate, egg, vegetable fat, mango purée, wheat flour, cocoa butter, dark chocolate compound, milk, vegetable oil, passion fruit purée, milk chocolate, lime juice, white chocolate compound, milk chocolate compound, modified corn starch, beef gelatine, pectin, vanilla, agar, lime zest, emulsifier, raising agent (baking powder), acidity regulator (citric acid).","contains":"wheat (gluten), egg, milk","may":"tree nuts, peanut and soy","serve":"Keep frozen at -18 °C. To serve: thaw 2–3 h in the chiller (0–5 °C), eat within 3 days. Do not refreeze.","brand":"CA","ean":"2958319271278"},{"sku":"CA-PG-128-RT","code":"CA128R","name":"RASPBERRY (CHALEUR RETAIL)","fam":"bubblegum","ct":[{"t":"CTN 6 RETAIL","pcs":6,"pack":"6 PACKS × 1 PC, individually packed","net":""}],"ing":"Whipping cream blend (dairy cream, vegetable fat), wheat flour, white chocolate, raspberries, margarine, water, milk, egg, sugar, raspberry fruit mix, cocoa butter, icing sugar, milk chocolate, vegetable fat, vegetable oil, raspberry purée, corn starch, white chocolate compound, milk chocolate compound, almond, beef gelatine, modified corn starch, lemon juice, pectin, vanilla, salt, emulsifier, agar, raising agent (baking powder).","contains":"wheat (gluten), egg, milk, tree nuts (almond)","may":"tree nuts, peanut and soy","serve":"Keep frozen at -18 °C. To serve: thaw 2–3 h in the chiller (0–5 °C), eat within 3 days. Do not refreeze.","brand":"CA","ean":"2958319271285"},{"sku":"CA-PG-129-RT","code":"CA129R","name":"STRAWBERRY (CHALEUR RETAIL)","fam":"tangerine","ct":[{"t":"CTN 6 RETAIL","pcs":6,"pack":"6 PACKS × 1 PC, individually packed","net":""}],"ing":"Whipping cream blend (dairy cream, vegetable fat), water, strawberries, wheat flour, sugar, white chocolate, white chocolate compound, margarine, egg, cocoa butter, icing sugar, glucose syrup, milk, milk chocolate, vegetable fat, vegetable oil, corn starch, milk chocolate compound, almond, beef gelatine, modified corn starch, pectin, lemon juice, vanilla, salt, emulsifier, acidity regulator (citric acid), raising agent (baking powder).","contains":"wheat (gluten), egg, milk, tree nuts (almond)","may":"tree nuts, peanut and soy","serve":"Keep frozen at -18 °C. To serve: thaw 2–3 h in the chiller (0–5 °C), eat within 3 days. Do not refreeze.","brand":"CA","ean":"2958319271292"},{"sku":"CA-PG-103-RT","code":"CA103R","name":"COCONUT (CHALEUR RETAIL)","fam":"lilac","ct":[{"t":"CTN 6 RETAIL","pcs":6,"pack":"6 PACKS × 1 PC, individually packed","net":""}],"ing":"Whipping cream blend (dairy cream, vegetable fat), coconut milk, whipping cream, water, sugar, desiccated coconut, white chocolate, butter, wheat flour, cocoa butter, egg, palm sugar (gula Melaka), cream, milk, vegetable fat, white chocolate compound, vegetable oil, beef gelatine, milk chocolate, milk chocolate compound, salt, pandan leaf, raising agent (baking powder), pectin.","contains":"wheat (gluten), egg, milk","may":"tree nuts, peanut and soy","serve":"Keep frozen at -18 °C. To serve: thaw 2–3 h in the chiller (0–5 °C), eat within 3 days. Do not refreeze.","brand":"CA","ean":"2958319271032"},{"sku":"CA-PG-113-RT","code":"CA113R","name":"PISTACHIO (CHALEUR RETAIL)","fam":"pistachio","ct":[{"t":"CTN 6 RETAIL","pcs":6,"pack":"6 PACKS × 1 PC, individually packed","net":""}],"ing":"Whipping cream, white chocolate, milk, pistachio paste, cocoa butter, cream, kunafa pastry (wheat), milk chocolate, water, sugar, egg, vegetable fat, vegetable oil, butter, wheat flour, white chocolate compound, milk chocolate compound, beef gelatine, egg yolk, cocoa powder, green tea powder, salt, emulsifier, vanilla, raising agent (baking powder).","contains":"wheat (gluten), egg, milk, tree nuts (pistachio)","may":"tree nuts, peanut and soy","serve":"Keep frozen at -18 °C. To serve: thaw 2–3 h in the chiller (0–5 °C), eat within 3 days. Do not refreeze.","brand":"CA","ean":"2958319271131"},{"sku":"CA-PG-111-RT","code":"CA111R","name":"PASSIONFRUIT (CHALEUR RETAIL)","fam":"lemon","ct":[{"t":"CTN 6 RETAIL","pcs":6,"pack":"6 PACKS × 1 PC, individually packed","net":""}],"ing":"Whipping cream, water, passion fruit purée, sugar, mango purée, cream cheese, white chocolate, cocoa butter, vegetable fat, dark chocolate compound, egg, milk chocolate, vegetable oil, wheat flour, white chocolate compound, milk chocolate compound, glucose syrup, modified corn starch, beef gelatine, pectin, milk, vanilla, agar, emulsifier, acidity regulator (citric acid), raising agent (baking powder).","contains":"wheat (gluten), egg, milk","may":"tree nuts, peanut and soy","serve":"Keep frozen at -18 °C. To serve: thaw 2–3 h in the chiller (0–5 °C), eat within 3 days. Do not refreeze.","brand":"CA","ean":"2958319271117"},{"sku":"CA-PG-CHE-RT","code":"CACHER","name":"CHERRY (CHALEUR RETAIL)","fam":"bubblegum","ct":[{"t":"CTN 6 RETAIL","pcs":6,"pack":"6 PACKS × 1 PC, individually packed","net":""}],"ing":"Whipping cream blend (dairy cream, vegetable fat), water, sour cherries, sugar, white chocolate, milk chocolate, dark chocolate, cocoa butter, egg, milk, dark chocolate compound, vegetable oil, vegetable fat, wheat flour, glucose syrup, modified corn starch, white chocolate compound, milk chocolate compound, lemon juice, beef gelatine, pectin, cocoa powder, emulsifier, acidity regulator (citric acid), raising agent (baking powder).","contains":"wheat (gluten), egg, milk","may":"tree nuts, peanut and soy","serve":"Keep frozen at -18 °C. To serve: thaw 2–3 h in the chiller (0–5 °C), eat within 3 days. Do not refreeze.","brand":"CA","ean":"2958319272039"},{"sku":"CA-PG-ACO-RT","code":"CAACOR","name":"ACORN (CHALEUR RETAIL)","fam":"cocoa","ct":[{"t":"CTN 6 RETAIL","pcs":6,"pack":"6 PACKS × 1 PC, individually packed","net":""}],"ing":"Whipping cream blend (dairy cream, vegetable fat), vegetable oil, white chocolate, milk chocolate, dark chocolate compound, feuilletine (wheat wafer), hazelnut paste, sugar, cocoa butter, milk, almond, wheat flour, egg, white chocolate compound, vegetable fat, candied orange, dark chocolate, water, hazelnut, margarine, butter, beef gelatine, cocoa powder, raising agent (baking powder), salt, colouring, emulsifier, orange zest.","contains":"wheat (gluten), egg, milk, tree nuts (almond, hazelnut)","may":"tree nuts, peanut and soy","serve":"Keep frozen at -18 °C. To serve: thaw 2–3 h in the chiller (0–5 °C), eat within 3 days. Do not refreeze.","brand":"CA","ean":"2958319272046"}];

/* ---------- storage ---------- */
function props_() { return PropertiesService.getScriptProperties(); }
let SS_ = null;
function ss_() {
  if (SS_) return SS_;
  const id = props_().getProperty('SS_ID');
  if (!id) throw new Error('BEKU is not set up yet (run setup).');
  return (SS_ = SpreadsheetApp.openById(id));
}
const HDR_OK_ = {};
function sheet_(name) {
  const ss = ss_(); let sh = ss.getSheetByName(name);
  if (!sh && HEAD[name]) { sh = ss.insertSheet(name); sh.appendRow(HEAD[name]); sh.setFrozenRows(1); sh.getRange(1, 1, 1, HEAD[name].length).setFontWeight('bold'); sh.getRange(1, 1, Math.max(sh.getMaxRows(), 1000), HEAD[name].length).setNumberFormat('@'); }
  else if (sh && HEAD[name] && !HDR_OK_[name]) { // new columns added in later versions
    const n = sh.getLastColumn();
    if (n < HEAD[name].length) { sh.getRange(1, 1, 1, HEAD[name].length).setValues([HEAD[name]]).setFontWeight('bold'); sh.getRange(1, n + 1, sh.getMaxRows(), HEAD[name].length - n).setNumberFormat('@'); }
  }
  HDR_OK_[name] = 1;
  return sh;
}
const HEAD = {
  Batches: ['batch', 'sku', 'code', 'name', 'ctype', 'pcs', 'cartons', 'made', 'bestBefore', 'run', 'status', 'createdBy', 'createdAt', 'closedBy', 'closedAt', 'packed', 'voided', 'madeChanged'],
  Cartons: ['carton', 'batch', 'n', 'of', 'status', 'photo1', 'photo2', 'photoBy', 'photoAt', 'location', 'updatedAt', 'delivery', 'sticker'],
  Deliveries: ['id', 'customer', 'ref', 'status', 'cartons', 'createdBy', 'createdAt', 'sentBy', 'sentAt', 'note', 'invoice', 'deliveryDate', 'address', 'group', 'need', 'photo', 'photoBy', 'photoAt', 'confirmedBy', 'confirmedAt', 'plan', 'packedAt', 'deliveredBy', 'deliveredAt', 'deliveredNote', 'source', 'releasedAt', 'proof', 'dateOk', 'bulk', 'parent'],
  Checks: ['id', 'status', 'location', 'startedBy', 'startedAt', 'expected', 'doneBy', 'doneAt', 'report', 'note', 'resolved'],
  CheckScans: ['check', 'carton', 'by', 'at', 'verdict'],
  Transfers: ['id', 'from', 'to', 'status', 'createdBy', 'createdAt', 'sentBy', 'sentAt', 'receivedBy', 'receivedAt', 'missing', 'note', 'pdf', 'photo', 'photoBy', 'photoAt', 'stockPhoto', 'stockPhotoBy', 'stockPhotoAt'],
  Log: ['at', 'who', 'action', 'ref', 'detail'],
  Prints: ['at', 'who', 'batch', 'name', 'kind', 'count', 'cartons']
};

/* Run once from the editor: creates the BEKU Sheet + Drive folder and remembers them. */
function setup() {
  const p = props_();
  let ss;
  if (p.getProperty('SS_ID')) ss = SpreadsheetApp.openById(p.getProperty('SS_ID'));
  else { ss = SpreadsheetApp.create('BEKU Packing Data'); p.setProperty('SS_ID', ss.getId()); }
  Object.keys(HEAD).forEach(n => {
    let sh = ss.getSheetByName(n);
    if (!sh) sh = ss.insertSheet(n);
    if (sh.getLastRow() === 0) { sh.appendRow(HEAD[n]); sh.setFrozenRows(1); sh.getRange(1, 1, 1, HEAD[n].length).setFontWeight('bold'); }
    if (sh.getMaxRows() < 3000) sh.insertRowsAfter(sh.getMaxRows(), 3000 - sh.getMaxRows());
    sh.getRange(1, 1, sh.getMaxRows(), HEAD[n].length).setNumberFormat('@');
  });
  const s1 = ss.getSheetByName('Sheet1'); if (s1 && ss.getSheets().length > 1) ss.deleteSheet(s1);
  if (!p.getProperty('ROOT_ID')) {
    const root = DriveApp.createFolder('BEKU Batches');
    p.setProperty('ROOT_ID', root.getId());
    try { DriveApp.getFileById(ss.getId()).moveTo(root); } catch (e) {}
  }
  SpreadsheetApp.openById(TEAM_SS_ID).getSheetByName('Team').getLastRow(); // checks access to the Team tab
  Logger.log('Sheet: ' + ss.getUrl());
  Logger.log('Folder: https://drive.google.com/drive/folders/' + p.getProperty('ROOT_ID'));
  return 'ok';
}

/* ---------- helpers ---------- */
function now_() { return new Date(); }
function iso_(d) { return Utilities.formatDate(d, TZ, 'yyyy-MM-dd'); }
function todayIso_() { return iso_(now_()); }
function stamp_() { return Utilities.formatDate(now_(), TZ, 'yyyy-MM-dd HH:mm:ss'); }
function clean_(s, n) { return String(s == null ? '' : s).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n || 200); }
const MEMO_ = {};
/* sheet snapshot cached in CacheService.
   8 Dec (V79): every tab has a version stamp (cache 'rv_<tab>'). A copy is used only when it carries the current stamp, so writers can use it too
   instead of re-reading the sheet (0.4-1.6 s a tab). Any change bumps the stamp; a writer that holds the lock stores its own up-to-date copy
   under a new stamp when it lets go (wlock_), so the next save starts from the cache. Anything else that changed a tab only bumps the stamp. */
function rowsKey_(name) { return 'rows3_' + name; }
let DIRTY_ = {}, SBQ_ = null; // step 2a: tabs written in this call, and the change packet queue (null = push off)
let TOUCH_ = {};              // tabs changed since the last stamp bump (cleared by verSettle_)
function verGet_(name) { try { return CacheService.getScriptCache().get('rv_' + name) || ''; } catch (e) { return ''; } }
function verBump_(name) { const v = Date.now().toString(36) + Math.random().toString(36).slice(2, 7); try { CacheService.getScriptCache().put('rv_' + name, v, 21600); } catch (e) {} return v; }
function touch_(name) { DIRTY_[name] = 1; TOUCH_[name] = 1; try { CacheService.getScriptCache().remove(rowsKey_(name)); } catch (e) {} verBump_(name); }
function dropRows_(name) { delete MEMO_[name]; CHG_[name] = 'all'; touch_(name); }
let CHG_ = {};   // V82: rows this call changed, by tab ('all' = unknown); the Supabase packet sends only these
function chg_(name, row) { if (CHG_[name] !== 'all') (CHG_[name] = CHG_[name] || {})[row] = 1; }
/* V80: load a tab's stamped copy from the cache only (never the sheet), so a writer can keep it in step instead of dropping it */
let PROF_ = []; function pm_(k) { if (T0_) PROF_.push(k + ' ' + (Date.now() - T0_)); }   // V81: where a call's time goes (returned as out.p)
function memoHot_(name) {
  if (MEMO_[name]) return true;
  const ver = verGet_(name); if (!ver) return false;
  try { const c = cacheGet_(rowsKey_(name)); if (c) { const o = JSON.parse(c); if (o && o.v === ver && Array.isArray(o.r)) { MEMO_[name] = o.r; return true; } } } catch (e) {}
  return false;
}
/* after changes: write them out, give every changed tab a new stamp; with the lock held, also store this call's copy under it */
function verSettle_(locked) {
  const ns = Object.keys(TOUCH_); if (!ns.length) return; TOUCH_ = {};
  try { SpreadsheetApp.flush(); } catch (e) {}
  pm_('flush'); ns.forEach(n => { const v = verBump_(n); if (locked && MEMO_[n]) try { if (sheet_(n).getLastRow() === MEMO_[n].length + 1) cachePut_(rowsKey_(n), JSON.stringify({ v: v, r: MEMO_[n] }), ROWS_TTL_); } catch (e) {} pm_('put ' + n); });   // V80: only a copy with the sheet's row count
}
/* the script lock, settling the tab stamps before it is let go */
function wlock_() {
  const l = LockService.getScriptLock();
  return { waitLock: ms => { l.waitLock(ms); pm_('lock'); }, tryLock: ms => l.tryLock(ms), hasLock: () => l.hasLock(), releaseLock: () => { pm_('rel'); try { verSettle_(true); } finally { l.releaseLock(); pm_('unlocked'); } } };
}
let FRESH_ = false; // writers: kept for the record; since V79 every reader uses only a copy with the current stamp
function rows_(name) {
  if (MEMO_[name]) return MEMO_[name].map(o => Object.assign({}, o));
  const ver = verGet_(name);
  if (ver) try { const c = cacheGet_(rowsKey_(name)); if (c) { const o = JSON.parse(c); if (o && o.v === ver && Array.isArray(o.r)) { MEMO_[name] = o.r; pm_('c ' + name); return MEMO_[name].map(x => Object.assign({}, x)); } } } catch (e) {}
  const v0 = ver || verBump_(name);   // stamp taken BEFORE reading: a change during the read moves the stamp on, and this copy is never used
  const sh = sheet_(name), v = sh.getDataRange().getValues(), h = v[0];
  const f = d => (d.getHours() || d.getMinutes() || d.getSeconds()) ? Utilities.formatDate(d, TZ, 'yyyy-MM-dd HH:mm:ss') : iso_(d);
  MEMO_[name] = v.slice(1).map((r, i) => { const o = { _row: i + 2 }; h.forEach((k, j) => { o[k] = r[j] instanceof Date ? f(r[j]) : r[j]; }); return o; });
  pm_('S ' + name); if (!TOUCH_[name]) try { cachePut_(rowsKey_(name), JSON.stringify({ v: v0, r: MEMO_[name] }), ROWS_TTL_); } catch (e) {}
  return MEMO_[name].map(o => Object.assign({}, o));
}
/* speed (8 Dec): big tabs no longer skip the cache: values over 90 KB are split into parts. The 5-minute warm-up keeps them loaded. */
let ROWS_TTL_ = 120;
function cachePut_(k, js, ttl) {
  const ch = CacheService.getScriptCache();
  if (js.length < 90000) { ch.put(k, js, ttl); return; }
  const n = Math.ceil(js.length / 90000), parts = {}, tag = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);   // parts of one copy never mix with another's
  if (n > 20) return;
  for (let i = 0; i < n; i++) parts[k + '_' + tag + '_p' + i] = js.slice(i * 90000, (i + 1) * 90000);
  ch.putAll(parts, ttl); ch.put(k, 'PARTS:' + n + ':' + tag, ttl);
}
function cacheGet_(k) {
  const ch = CacheService.getScriptCache(), v = ch.get(k); if (!v || v.indexOf('PARTS:') !== 0) return v;
  const pp = v.slice(6).split(':'), n = +pp[0], tg = pp[1] ? '_' + pp[1] : '', ks = []; for (let i = 0; i < n; i++) ks.push(k + tg + '_p' + i);
  const got = ch.getAll(ks); let js = ''; for (let i = 0; i < n; i++) { if (got[ks[i]] == null) return null; js += got[ks[i]]; }
  return js;
}
function setRow_(name, row, obj) {
  const sh = sheet_(name), h = HEAD[name]; if (!MEMO_[name]) memoHot_(name);
  /* keep this call's copy of the tab in step (V79: always, not only in a batch) instead of re-reading the sheet */
  chg_(name, row);
  if (MEMO_[name]) { const m = MEMO_[name].find(o => o._row === row); if (m) h.forEach(k => { m[k] = obj[k] == null ? '' : obj[k]; }); else delete MEMO_[name]; touch_(name); }
  else dropRows_(name);
  sh.getRange(row, 1, 1, h.length).setValues([h.map(k => obj[k] == null ? '' : obj[k])]); pm_('set ' + name);
}
function log_(who, action, ref, detail) {
  const r = [stamp_(), who, action, ref, typeof detail === 'string' ? detail : JSON.stringify(detail || '')];
  /* batch saving: Log rows are written together at the end of the batch (no sheet read between cartons) */
  memoHot_('Log');
  if (BATCH_) { BLOG_.push(r); BDROP_.Log = 1; if (MEMO_.Log) MEMO_.Log.push({ _row: MEMO_.Log.length + 2, at: r[0], who: r[1], action: r[2], ref: r[3], detail: r[4] }); else delete MEMO_.Log; return; }
  const sh = sheet_('Log'); sh.appendRow(r);
  if (MEMO_.Log) { MEMO_.Log.push({ _row: MEMO_.Log.length + 2, at: r[0], who: r[1], action: r[2], ref: r[3], detail: r[4] }); touch_('Log'); } else dropRows_('Log');
  if (SBQ_) try { SBQ_.log.push({ sheet_row: MEMO_.Log ? MEMO_.Log.length + 1 : sh.getLastRow(), at: r[0], who: String(r[1] == null ? '' : r[1]), action: String(r[2] == null ? '' : r[2]), ref: String(r[3] == null ? '' : r[3]), detail: String(r[4]) }); } catch (e) {}
}
function product_(sku) { const p = CATALOG.find(x => x.sku === sku); if (!p) throw new Error('Unknown product.'); return p; }
function addMonths_(isoDate, m) {
  const [y, mo, d] = isoDate.split('-').map(Number);
  const t = new Date(Date.UTC(y, mo - 1 + m, 1));
  const last = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate();
  t.setUTCDate(Math.min(d, last));
  return t.toISOString().slice(0, 10);
}
function dmy_(isoDate) { const [y, m, d] = isoDate.split('-'); return d + '/' + m + '/' + y; }
function cartonUrl_(id) { return SITE + 'b.html?c=' + encodeURIComponent(id); }

/* ---------- sign-in (same phone + PIN as the back office; Team tab read only) ---------- */
function normPhone_(s) {
  let d = String(s == null ? '' : s).replace(/\D/g, '');
  if (!d) return '';
  if (/^00/.test(d)) d = d.slice(2);
  if (/^0/.test(d)) d = '6' + d; else if (/^1\d{7,9}$/.test(d)) d = '60' + d;
  return d;
}
function normName_(s) { return String(s == null ? '' : s).toUpperCase().replace(/\s+/g, ' ').trim(); }
function teamRows_(fresh) {
  const cache = CacheService.getScriptCache();
  if (!fresh) { const c = cache.get('team_v1'); if (c) return JSON.parse(c); }
  const t = teamRowsRead_();
  try { cache.put('team_v1', JSON.stringify(t), 600); } catch (e) {}
  return t;
}
function teamRowsRead_() {
  const sh = SpreadsheetApp.openById(TEAM_SS_ID).getSheetByName('Team'); if (!sh) return [];
  return sh.getDataRange().getValues().slice(1).map(r => ({
    name: String(r[0] || '').trim(), pin: String(r[1] == null ? '' : r[1]).trim(),
    active: String(r[2]).toUpperCase() !== 'FALSE', role: String(r[4] || '').toLowerCase().trim(), phone: normPhone_(r[5])
  })).filter(x => x.name);
}
function pinHash_(name, pin) { return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, 'beku|' + normName_(name) + '|' + String(pin))).slice(0, 16); }
function sesKey_(tok) { return 'ses_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(tok))).replace(/=+$/, ''); }
function bump_(cache, k, ttl) { const n = +(cache.get(k) || 0) + 1; cache.put(k, String(n), ttl); return n; }
function login(id, pin, remember) {
  id = clean_(id, 80); pin = String(pin == null ? '' : pin).trim();
  if (!id || !pin) throw new Error('Enter your phone number and PIN.');
  const cache = CacheService.getScriptCache(), ph = normPhone_(id);
  const pick = t => t.filter(r => r.active && ((ph.length >= 8 && r.phone === ph) || normName_(r.name) === normName_(id)));
  let rows = pick(teamRows_());
  if (!rows.some(r => r.pin !== '' && r.pin === pin)) rows = pick(teamRows_(true)); // PIN or staff may have just changed
  const k = 'lf_' + (ph || normName_(id)).slice(0, 60);
  if (+(cache.get(k) || 0) >= 5) throw new Error('Too many wrong PINs. Please wait 15 minutes.');
  if (+(cache.get('lf_all') || 0) >= 100) throw new Error('Too many sign-in attempts right now. Please wait 10 minutes.');
  const hit = rows.filter(r => r.pin !== '' && r.pin === pin);
  if (hit.length !== 1) { bump_(cache, k, 900); bump_(cache, 'lf_all', 600); throw new Error('Phone number or PIN not recognised.'); }
  const u = hit[0], tok = 'b1.' + (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').toLowerCase();
  const exp = Date.now() + (remember ? 30 * 864e5 : 12 * 36e5);
  props_().setProperty(sesKey_(tok), JSON.stringify({ n: u.name, p: u.phone, h: pinHash_(u.name, u.pin), x: exp }));
  sesQ_(tok, u, exp);
  cache.remove(k);
  log_(u.name, 'sign in', '', '');
  return { token: tok, name: u.name, exp: exp };
}
function user_(tok) {
  tok = String(tok == null ? '' : tok).trim();
  if (SYS_TOK_ && tok === SYS_TOK_) return { name: 'SYSTEM', role: 'manager' };   // V89: order watch only (random per run, never leaves this run)
  if (BATCH_ && UMEMO_[tok]) return UMEMO_[tok];   // batch saving: one sign-in check per batch
  if (!/^b1\.[a-f0-9]{64}$/.test(tok)) throw new Error('Please sign in again.');
  const k = sesKey_(tok), raw = props_().getProperty(k);
  if (!raw) throw new Error('Please sign in again.');
  const s = JSON.parse(raw);
  if (!(Date.now() < +s.x)) { props_().deleteProperty(k); throw new Error('Your sign-in has expired. Please sign in again.'); }
  const match = t => t.filter(r => r.active && normName_(r.name) === normName_(s.n) && (r.phone || '') === (s.p || '') && pinHash_(r.name, r.pin) === s.h);
  let m = match(teamRows_()); if (m.length !== 1) m = match(teamRows_(true));
  if (m.length !== 1) { props_().deleteProperty(k); throw new Error('Please sign in again.'); }
  const out = { name: m[0].name, role: m[0].role };
  if (/checker/.test(String(out.role || '')) && FN_ && !/^(orderReady|draftsToCheck|me|logout|catalog)$/.test(FN_)) throw new Error('Your sign-in can only check bot drafts.');   // V99: checker role
  if (BATCH_) UMEMO_[tok] = out; pm_('user'); return out;
}
function logout(tok) { try { props_().deleteProperty(sesKey_(tok)); } catch (e) {} try { if (/^b1\.[a-f0-9]{64}$/.test(String(tok || '').trim())) sesQ_(String(tok).trim(), null, 0); } catch (e) {} return true; }
/* step 2a: a new or ended sign-in goes to Supabase in this call's change packet */
function sesQ_(tok, u, exp) { if (SBQ_) SBQ_.ses.push({ h: sesKey_(tok), name: u ? u.name : '', role: u ? (u.role || '') : '', exp: exp }); }
function me(tok) { return user_(tok); }

/* ---------- catalog (public) ---------- */
function catalog() { return CATALOG.map(p => ({ sku: p.sku, code: p.code, name: p.name, fam: p.fam, ct: p.ct, cust: p.private || '' })); }

/* ---------- batches ---------- */
function newBatch(tok, sku, ctype, count, made) {
  sbPullQ_(); FRESH_ = true;
  const u = user_(tok), p = product_(sku);
  const ct = p.ct.find(c => c.t === ctype); if (!ct) throw new Error('Pick a carton type.');
  count = Math.floor(+count);
  if (!(count >= 1 && count <= 200)) throw new Error('Number of cartons must be 1 to 200.');
  const today = todayIso_();
  made = /^\d{4}-\d{2}-\d{2}$/.test(String(made || '')) ? String(made) : today;
  if (made > today) throw new Error('Production date cannot be in the future.');
  if (made < addMonths_(today, -1)) throw new Error('Production date is more than a month ago. Please check.');
  const lock = wlock_(); lock.waitLock(20000);
  try {
    const ymd = made.slice(2).replace(/-/g, '');
    const used = rows_('Batches').filter(b => b.code === p.code && String(b.made) === made).map(b => String(b.run));
    let run = 'A'; while (used.indexOf(run) >= 0) run = String.fromCharCode(run.charCodeAt(0) + 1);
    const batch = p.code + '-' + ymd + '-' + run, bb = addMonths_(made, SHELF_MONTHS), at = stamp_();
    dropRows_('Batches'); dropRows_('Cartons');
    sheet_('Batches').appendRow(HEAD.Batches.map(k => ({ batch: batch, sku: p.sku, code: p.code, name: p.name, ctype: ct.t, pcs: ct.pcs, cartons: count, made: made, bestBefore: bb, run: run, status: 'open', createdBy: u.name, createdAt: at, closedBy: '', closedAt: '', packed: 0, voided: '', madeChanged: made !== today ? 'yes' : '' })[k]));
    const w = String(count).length < 2 ? 2 : String(count).length;
    const cr = [];
    for (let i = 1; i <= count; i++) { const n = ('000' + i).slice(-w); cr.push([batch + '-' + n, batch, i, count, 'printed', '', '', '', '', 'HQ Freezer', at]); }
    const sh = sheet_('Cartons'); room_(sh, cr.length); sh.getRange(sh.getLastRow() + 1, 1, cr.length, cr[0].length).setValues(cr); dropRows_('Batches'); dropRows_('Cartons');
    log_(u.name, 'new batch', batch, { sku: sku, ctype: ct.t, count: count, made: made });
    return batchGet(tok, batch);
  } finally { lock.releaseLock(); }
}
function batchInfo_(b) {
  const p = product_(b.sku), ct = p.ct.find(c => c.t === b.ctype) || p.ct[0];
  return { batch: b.batch, sku: b.sku, code: b.code, name: b.name, fam: p.fam, ctype: b.ctype, pcs: b.pcs, cartons: +b.cartons, made: String(b.made), bestBefore: String(b.bestBefore),
    madeDmy: dmy_(String(b.made)), bbDmy: dmy_(String(b.bestBefore)), pack: ct.pack, net: ct.net, status: b.status, createdBy: b.createdBy, createdAt: b.createdAt, closedBy: b.closedBy, closedAt: b.closedAt, madeChanged: b.madeChanged === 'yes' };
}
function batchGet(tok, id) {
  user_(tok);
  const b = rows_('Batches').find(x => x.batch === id); if (!b) throw new Error('Batch not found.');
  const cs = rows_('Cartons').filter(c => c.batch === id).sort((a, c) => a.n - c.n).map(c => ({ carton: c.carton, n: c.n, of: c.of, status: c.status, p1: !!c.photo1, p2: !!c.photo2, by: c.photoBy, at: c.photoAt, url: cartonUrl_(c.carton) }));
  const pr = rows_('Prints').filter(p => p.batch === id).map(p => ({ at: p.at, who: p.who, kind: p.kind, count: +p.count, cartons: p.cartons })).reverse();
  return Object.assign(batchInfo_(b), { list: cs, prints: pr });
}
/* print history: one row per PDF download. kind = 'all' | 'reprint' */
function printLog(tok, batch, ns, kind) {
  sbPullQ_(); FRESH_ = true;
  const u = user_(tok), b = rows_('Batches').find(x => x.batch === batch); if (!b) throw new Error('Batch not found.');
  ns = (ns || []).map(Number).filter(n => n >= 1 && n <= 999).sort((a, c) => a - c);
  const txt = ns.length === +b.cartons ? 'all ' + ns.length : ns.join(', ');
  dropRows_('Prints');
  sheet_('Prints').appendRow([stamp_(), u.name, batch, b.name, kind === 'reprint' ? 'reprint' : 'all', ns.length, txt]);
  return true;
}
function prints(tok) {
  user_(tok);
  return rows_('Prints').slice(-150).reverse().map(p => ({ at: p.at, who: p.who, batch: p.batch, name: p.name, kind: p.kind, count: +p.count, cartons: p.cartons }));
}
function batches(tok) {
  user_(tok);
  const cs = rows_('Cartons');
  return rows_('Batches').filter(b => b.status === 'open' || (b.status === 'closed' && String(b.closedAt).slice(0, 10) >= addMonths_(todayIso_(), -1).slice(0, 10)))
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).slice(0, 30)
    .map(b => { const mine = cs.filter(c => c.batch === b.batch); return Object.assign(batchInfo_(b), { done: mine.filter(c => ['packed', 'picked', 'sent', 'transit'].indexOf(c.status) >= 0).length, voidN: mine.filter(c => c.status === 'void').length }); });
}

/* V130 (Alfred 17 Dec 1:26 PM: "in new batch, give me a batch history"). Every batch, newest first (max 500), any status, with packed /
   sent / void counts and the latest photo check, for the history list on the New batch page. Read only. */
function batchHistory(tok) {
  user_(tok);
  const by = {}; rows_('Cartons').forEach(c => { const o = by[c.batch] || (by[c.batch] = { done: 0, out: 0, voidN: 0 });
    if (['packed', 'picked', 'sent', 'transit'].indexOf(c.status) >= 0) o.done++; if (['sent', 'transit'].indexOf(c.status) >= 0) o.out++; if (c.status === 'void') o.voidN++; });
  let pf = {}; try { pf = pfState_(); } catch (e) {}
  return rows_('Batches').sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).slice(0, 500).map(b => {
    const o = by[b.batch] || { done: 0, out: 0, voidN: 0 }, v = pf[b.batch] ? pf[b.batch].verdict : '';
    return { batch: b.batch, sku: b.sku, name: b.name, ctype: b.ctype, cartons: +b.cartons || 0, made: String(b.made).slice(0, 10), status: b.status,
      createdBy: b.createdBy, createdAt: String(b.createdAt).slice(0, 16), closedBy: b.closedBy, closedAt: String(b.closedAt || '').slice(0, 16),
      done: o.done, out: o.out, voidN: o.voidN, check: /^flag-/.test(v) ? v.slice(5) : v === 'ok' || v === 'resolved' ? 'ok' : '' };
  });
}

/* ---------- cartons ---------- */
function carton(id, tok) {
  id = clean_(id, 40).toUpperCase();
  const c = rows_('Cartons').find(x => x.carton === id); if (!c) throw new Error('Carton not found.');
  const b = rows_('Batches').find(x => x.batch === c.batch), info = batchInfo_(b), p = product_(b.sku);
  const pub = { carton: c.carton, n: c.n, of: c.of, batch: b.batch, sku: p.sku, name: p.name, fam: p.fam, pack: info.pack, net: info.net, made: info.madeDmy, bestBefore: info.bbDmy,
    ing: p.ing, contains: p.contains, may: p.may, handles: p.handles || '', serve: p.serve, ambient: !!p.ambient, void: c.status === 'void' };
  if (tok) { try { const u = user_(tok); pub.staff = { status: c.status, p1: !!c.photo1, p2: !!c.photo2, by: c.photoBy, at: c.photoAt, batchStatus: b.status, location: c.location, delivery: c.delivery || '', user: u.name }; if (isMgr_(u) && c.status === 'packed' && !c.delivery) pub.staff.repack = repackOpts_(c, b, p); if (isMgr_(u) && ((c.status === 'packed' && !c.delivery) || c.status === 'transit')) pub.staff.unpack = true; } catch (e) { pub.staffError = e.message; } }
  return pub;
}
function folderFor_(batch) {
  const root = DriveApp.getFolderById(props_().getProperty('ROOT_ID'));
  const it = root.getFoldersByName(batch); return it.hasNext() ? it.next() : root.createFolder(batch);
}
/* PowerPro's delivery photo (from their group) attached to an order, as a data URL */
function proofData(tok, id, i) {   // V91: i = which photo (0 = first); n = how many
  user_(tok); const d = rows_('Deliveries').find(x => x.id === id); if (!d || !d.proof) throw new Error('No delivery photo yet.');
  const ids = proofIds_(d.proof), k = Math.max(0, Math.min(ids.length - 1, +i || 0));
  if (!ids.length) return { url: String(d.proof), n: 1 };
  const url = 'https://drive.google.com/file/d/' + ids[k] + '/view';
  try { const bl = DriveApp.getFileById(ids[k]).getBlob(); return { data: 'data:' + (bl.getContentType() || 'image/jpeg') + ';base64,' + Utilities.base64Encode(bl.getBytes()), url: url, n: ids.length, i: k }; } catch (e) { return { url: url, n: ids.length, i: k }; }
}
/* returns a photo as a data URL so staff can see it in the app (Drive files stay private). */
function photoData(tok, id, slot) {
  user_(tok); id = clean_(id, 40).toUpperCase(); slot = +slot === 2 ? 2 : 1;
  const c = rows_('Cartons').find(x => x.carton === id); if (!c) throw new Error('Carton not found.');
  const url = String(c['photo' + slot] || ''); if (!url) throw new Error('No photo yet.');
  const m = /\/d\/([\w-]{10,})/.exec(url) || /[?&]id=([\w-]{10,})/.exec(url); if (!m) throw new Error('Photo link not readable.');
  const b = DriveApp.getFileById(m[1]).getBlob();
  return { slot: slot, data: 'data:' + (b.getContentType() || 'image/jpeg') + ';base64,' + Utilities.base64Encode(b.getBytes()) };
}
/* slot 1 = cakes in the open box (top), slot 2 = label side. data = dataURL (jpeg). nonce makes a re-send harmless. */
function photo(tok, id, slot, data, nonce, takenAt) {
  FRESH_ = true;
  const u = user_(tok); id = clean_(id, 40).toUpperCase(); slot = +slot === 2 ? 2 : 1;
  const m = /^data:image\/(jpeg|png|webp);base64,(.+)$/.exec(String(data || ''));
  if (!m) throw new Error('Photo missing.');
  if (m[2].length > 2.5e6) throw new Error('Photo too big.');
  const key = 'n_' + clean_(nonce, 60);
  const chk = c => {
    if (!c) throw new Error('Carton not found.');
    if (c.status === 'void') throw new Error('This carton number was voided. Do not use this sticker.');
    const b = rows_('Batches').find(x => x.batch === c.batch); if (!b) throw new Error('Batch not found.');
    if (b.status !== 'open') throw new Error('Packing for this batch is already done.');
  };
  /* checks + the slow Drive upload happen BEFORE the shared lock, so a photo can never block other people's batches or scans */
  const c0 = rows_('Cartons').find(x => x.carton === id); chk(c0);
  if (nonce && props_().getProperty(key)) return { carton: id, dup: true };
  const f = folderFor_(c0.batch).createFile(Utilities.newBlob(Utilities.base64Decode(m[2]), 'image/' + m[1], id + '_' + slot + '.jpg'));
  const lock = wlock_();
  try { lock.waitLock(20000); } catch (er) { try { f.setTrashed(true); } catch (x) {} throw er; }
  let kept = false;
  try {
    const c = rows_('Cartons').find(x => x.carton === id); chk(c);
    if (nonce && props_().getProperty(key)) return { carton: id, dup: true };
    c['photo' + slot] = f.getUrl(); c.photoBy = u.name; c.photoAt = clean_(takenAt, 30) || stamp_(); c.updatedAt = stamp_();
    if (c.photo1) c.status = 'packed'; else if (c.status === 'printed') c.status = 'photo';   // 8 Dec (Alfred): one photo (cakes from the top) = packed
    setRow_('Cartons', c._row, c);
    if (nonce) props_().setProperty(key, String(Date.now()));
    kept = true;
    log_(u.name, 'photo ' + slot, id, '');
    return { carton: id, status: c.status, p1: !!c.photo1, p2: !!c.photo2 };
  } finally { lock.releaseLock(); if (!kept) { try { f.setTrashed(true); } catch (x) {} } }
}
function voidCartons(tok, batch, ids) {
  FRESH_ = true;
  const bb = rows_('Batches').find(x => x.batch === batch); if (!bb || bb.status !== 'open') throw new Error('This batch is not open.');
  const u = user_(tok), set = (ids || []).map(x => clean_(x, 40).toUpperCase());
  const cs = rows_('Cartons').filter(c => c.batch === batch && set.indexOf(c.carton) >= 0 && ['packed', 'picked', 'sent', 'transit', 'void'].indexOf(c.status) < 0);
  cs.forEach(c => { c.status = 'void'; c.updatedAt = stamp_(); setRow_('Cartons', c._row, c); });
  log_(u.name, 'void', batch, cs.map(c => c.carton).join(' '));
  return batchGet(tok, batch);
}
/* ---------- repack: cartons of one spec -> cartons of another spec (manager only) ---------- */
function baseName_(n) { return norm_(n).replace(/\s*(INDIVIDUAL|RETAIL)\s*/g, ' ').replace(/\s+/g, ' ').trim(); }
function repackOpts_(c, b, p) {
  const same = rows_('Cartons').filter(x => x.batch === b.batch && x.status === 'packed' && !x.delivery && (x.location || '') === (c.location || ''));
  const opts = [];
  CATALOG.forEach(p2 => {
    if (p2.private && p2.sku !== p.sku) return;
    if (baseName_(p2.name) !== baseName_(p.name)) return;
    p2.ct.forEach(t => { if (p2.sku === p.sku && t.t === b.ctype) return; opts.push({ sku: p2.sku, ctype: t.t, pcs: t.pcs, name: p2.name, pack: t.pack }); });
  });
  return { avail: same.map(x => x.carton), pcs: +b.pcs || 0, ctype: b.ctype, opts: opts };
}
function repackCarton(tok, id, n, sku, ctype) {
  FRESH_ = true;
  const u = user_(tok); if (!isMgr_(u)) throw new Error('Managers only.');
  id = clean_(id, 40).toUpperCase(); n = Math.floor(+n);
  const lock = wlock_(); lock.waitLock(20000);
  try {
    dropRows_('Batches'); dropRows_('Cartons');
    const c = rows_('Cartons').find(x => x.carton === id); if (!c) throw new Error('Carton not found.');
    if (c.status !== 'packed' || c.delivery) throw new Error('Only a packed carton in stock can be repacked.');
    const b = rows_('Batches').find(x => x.batch === c.batch), p = product_(b.sku), o = repackOpts_(c, b, p);
    const pick = o.opts.find(x => x.sku === sku && x.ctype === ctype); if (!pick) throw new Error('That spec is not available for this product.');
    if (!(n >= 1 && n <= o.avail.length)) throw new Error('Pick 1 to ' + o.avail.length + ' cartons (packed, in stock, same place).');
    const src = [id].concat(o.avail.filter(x => x !== id)).slice(0, n), total = n * (+b.pcs || 0);
    if (!total || total % pick.pcs) throw new Error(total + ' pcs do not fill whole cartons of ' + pick.pcs + '. Pick a number of cartons that does (' + pick.pcs + ' per carton).');
    const count = total / pick.pcs; if (count > 200) throw new Error('That makes more than 200 cartons.');
    const p2 = product_(sku), made = String(b.made), bb = String(b.bestBefore), ymd = made.slice(2).replace(/-/g, '');
    const used = rows_('Batches').filter(x => x.code === p2.code && String(x.made) === made).map(x => String(x.run));
    let run = 'A'; while (used.indexOf(run) >= 0) run = String.fromCharCode(run.charCodeAt(0) + 1);
    const batch = p2.code + '-' + ymd + '-' + run, at = stamp_(), loc = c.location || 'HQ Freezer';
    sheet_('Batches').appendRow(HEAD.Batches.map(k => ({ batch: batch, sku: p2.sku, code: p2.code, name: p2.name, ctype: pick.ctype, pcs: pick.pcs, cartons: count, made: made, bestBefore: bb, run: run, status: 'open', createdBy: u.name, createdAt: at, closedBy: '', closedAt: '', packed: 0, voided: '', madeChanged: 'repack from ' + b.batch })[k]));
    const w = String(count).length < 2 ? 2 : String(count).length, cr = [];
    for (let i = 1; i <= count; i++) cr.push([batch + '-' + ('000' + i).slice(-w), batch, i, count, 'printed', '', '', '', '', loc, at]);
    const sh = sheet_('Cartons'); room_(sh, cr.length); sh.getRange(sh.getLastRow() + 1, 1, cr.length, cr[0].length).setValues(cr);
    rows_('Cartons').filter(x => src.indexOf(x.carton) >= 0).forEach(x => { x.status = 'void'; x.updatedAt = at; setRow_('Cartons', x._row, x); });
    dropRows_('Batches'); dropRows_('Cartons');
    log_(u.name, 'repack', batch, { from: b.batch, cartons: src.join(' '), pcs: total, to: pick.ctype + ' x ' + count });
    return { ok: true, batch: batch, count: count, ctype: pick.ctype, name: p2.name, from: src };
  } finally { lock.releaseLock(); }
}
function reopenCarton(tok, id) { // undo a void before close
  FRESH_ = true;
  const u = user_(tok); const c = rows_('Cartons').find(x => x.carton === id); if (!c || c.status !== 'void') return carton(id, tok);
  const b = rows_('Batches').find(x => x.batch === c.batch); if (!b || b.status !== 'open') throw new Error('This batch is closed. Void stays.');
  c.status = c.photo1 ? 'packed' : (c.photo2 ? 'photo' : 'printed'); setRow_('Cartons', c._row, c); log_(u.name, 'unvoid', id, ''); return carton(id, tok);
}
/* 8 Dec: a manager opens a packed carton (sold loose, replacement, damaged...) or a carton still on a transfer: it leaves stock (void) and the reason is kept in the Log */
function cartonUnpack(tok, id, reason, ref) {
  sbPullQ_(); FRESH_ = true; const u = user_(tok); if (!isMgr_(u)) throw new Error('Managers only.');
  id = clean_(id, 40).toUpperCase(); reason = clean_(reason, 60) || 'other'; ref = clean_(ref, 60);
  const lock = wlock_(); lock.waitLock(20000);
  try {
    const c = rows_('Cartons').find(x => x.carton === id); if (!c) throw new Error('Carton not found.');
    const why = 'unpacked: ' + reason + (ref ? ' · ' + ref : '');
    if (c.status === 'transit') {
      const t = rows_('Transfers').find(x => x.id === c.delivery); if (!t || t.status !== 'sent') throw new Error('Only a carton on a transfer that is being received can be unpacked here.');
      c.status = 'void'; c.location = t.to; c.delivery = ''; c.updatedAt = stamp_(); setRow_('Cartons', c._row, c);
      log_(u.name, 'void', t.id, id + ' | ' + why);
      return { ok: true, carton: id, transfer: t.id, info: transferInfo2_(t) };
    }
    if (c.status !== 'packed' || c.delivery) throw new Error(id + ' is ' + c.status + (c.delivery ? ' (' + c.delivery + ')' : '') + '. Only a packed carton on a shelf can be unpacked.');
    c.status = 'void'; c.updatedAt = stamp_(); setRow_('Cartons', c._row, c);
    log_(u.name, 'unpack', id, why + ' · at ' + locName_(c.location));
    return { ok: true, carton: id };
  } finally { lock.releaseLock(); }
}
function tc_(s) { return String(s || '').toLowerCase().replace(/(^|[\s–-])([a-z])/g, (m, a, c) => a + c.toUpperCase()); }
/* cancel a whole batch (wrong product, wrong date...): only while nothing is packed. All its stickers become void. */
function cancelBatch(tok, id, reason) {
  FRESH_ = true;
  const u = user_(tok);
  const lock = wlock_(); lock.waitLock(20000);
  try {
    const b = rows_('Batches').find(x => x.batch === id); if (!b) throw new Error('Batch not found.');
    if (b.status !== 'open') throw new Error('This batch is already ' + b.status + '.');
    const cs = rows_('Cartons').filter(c => c.batch === id);
    if (cs.some(c => c.status === 'packed' || c.status === 'photo')) throw new Error('Some cartons already have photos. Void the wrong cartons one by one, or close the batch.');
    cs.forEach(c => { c.status = 'void'; c.updatedAt = stamp_(); setRow_('Cartons', c._row, c); });
    b.status = 'cancelled'; b.closedBy = u.name; b.closedAt = stamp_(); b.packed = 0; b.voided = 'all';
    setRow_('Batches', b._row, b);
    log_(u.name, 'cancel batch', id, clean_(reason, 200));
    return { cancelled: true };
  } finally { lock.releaseLock(); }
}
/* V129 (17 Dec audit: SSB202-261216-A showed as packed twice, 16 Dec 4:21 PM and again 17 Dec 1:08 PM after the photo retake).
   A batch whose photos a manager removed (Photo checks row 'reset') was already reported when it first closed. Closing it again is the
   SAME cartons with new photos: it goes out as Kind 'batch retake', Qty 0, first line "PHOTOS RETAKEN ... NOT new stock", never as a
   second Kind 'batch', so nothing that counts packed cartons from the BEKU packing tab counts it twice. Stock itself = carton rows. */
function batchNotify_(b, cs, by) {
  const pk = cs.filter(c => ['packed', 'picked', 'sent', 'transit'].indexOf(c.status) >= 0); let again = false;
  try { again = pcRows_().some(r => r[2] === b.batch && r[4] === 'reset'); } catch (e) {}
  let text = report_(b, cs, by);
  if (again) text = '🔁 *PHOTOS RETAKEN* · same ' + pk.length + ' carton(s) as the first report, NOT new stock\n' + text;
  const queued = notify_(again ? 'batch retake' : 'batch', b.batch, '', text, pk.map(c => c.carton).join(' '), b.batch, '', '', '', b.sku, b.ctype, again ? 0 : pk.length);
  return { text: text, queued: queued, again: again };
}
function report_(b, cs, by) {
  const packed = cs.filter(c => c.status === 'packed' || c.status === 'picked' || c.status === 'sent' || c.status === 'transit'), voided = cs.filter(c => c.status === 'void');
  const people = {}; packed.forEach(c => { if (c.photoBy) people[c.photoBy] = 1; });
  const times = packed.map(c => String(c.photoAt)).filter(Boolean).sort();
  const t = s => s ? s.slice(11, 16) : '';
  const folder = props_().getProperty('ROOT_ID') ? folderFor_(b.batch).getUrl() : '';
  return ['🧊 *BEKU PACKING DONE* ✅', '*' + tc_(b.name) + '* · batch ' + b.batch,
    packed.length + ' ' + b.ctype + ' packed' + (voided.length ? ' (' + voided.map(c => String(c.n)).join(', ') + ' void)' : '') + ' · ' + packed.length + '/' + packed.length + ' photos',
    'Made ' + dmy_(String(b.made)) + ' · Best before ' + dmy_(String(b.bestBefore)),
    'By ' + (Object.keys(people).map(tc_).join(', ') || tc_(by)) + (times.length ? ' · ' + t(times[0]) + '–' + t(times[times.length - 1]) : ''),
    'Closed by ' + tc_(by), 'Photos: ' + folder].join('\n');
}
function closeBatch(tok, id, voidRest) {
  sbPullQ_(); FRESH_ = true;
  const u = user_(tok);
  const lock = wlock_(); lock.waitLock(20000);
  try {
    const b = rows_('Batches').find(x => x.batch === id); if (!b) throw new Error('Batch not found.');
    let cs = rows_('Cartons').filter(c => c.batch === id);
    const isPk = c => c.status === 'packed' || c.status === 'picked' || c.status === 'sent' || c.status === 'transit';
    const open = cs.filter(c => !isPk(c) && c.status !== 'void');
    if (open.length && !voidRest) return { needConfirm: true, missing: open.map(c => ({ carton: c.carton, n: c.n, status: c.status })) };
    open.forEach(c => { c.status = 'void'; c.updatedAt = stamp_(); setRow_('Cartons', c._row, c); });
    cs = rows_('Cartons').filter(c => c.batch === id);
    const packed = cs.filter(isPk).length;
    if (!packed) throw new Error('No carton has a photo yet.');
    b.status = 'closed'; b.closedBy = u.name; b.closedAt = stamp_(); b.packed = packed; b.voided = cs.filter(c => c.status === 'void').map(c => c.n).join(' ');
    setRow_('Batches', b._row, b);
    log_(u.name, 'close batch', id, { packed: packed, voided: b.voided });
    const nb = batchNotify_(b, cs, u.name), text = nb.text, queued = nb.queued;
    return { closed: true, packed: packed, report: text, queued: queued, wa: 'https://wa.me/?text=' + encodeURIComponent(text) };
  } finally { lock.releaseLock(); }
}


/* ---------- auto sign-in from the Chaleur back-office app (same website, so its saved sign-in is readable) ---------- */
const CA_API = 'https://script.google.com/macros/s/AKfycbyX_DH98Kfqa3SHKgM_XXCM7MIJaJokTbjuCq8Rcf6uueS7kSDy7wg2CmvXsOACtZfivw/exec';
function loginCA(caTok, remember) {
  caTok = String(caTok || '').trim();
  if (!/^s1\.[a-f0-9]{64}$/.test(caTok)) throw new Error('Please sign in.');
  let r;
  try { r = JSON.parse(UrlFetchApp.fetch(CA_API, { method: 'post', contentType: 'text/plain;charset=utf-8', payload: JSON.stringify({ fn: 'me', args: [caTok] }), muteHttpExceptions: true, followRedirects: true }).getContentText()); }
  catch (e) { throw new Error('Please sign in.'); }
  if (!r || !r.ok || !r.result || !r.result.name) throw new Error('Please sign in.');
  const nm = normName_(String(r.result.name).replace(/\s*\(as [^)]*\)\s*$/, ''));
  const rows = teamRows_().filter(x => x.active && normName_(x.name) === nm);
  if (rows.length !== 1) throw new Error('Please sign in.');
  const u = rows[0], tok = 'b1.' + (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').toLowerCase();
  const exp = Date.now() + (remember === false ? 12 * 36e5 : 30 * 864e5);
  props_().setProperty(sesKey_(tok), JSON.stringify({ n: u.name, p: u.phone, h: pinHash_(u.name, u.pin), x: exp }));
  sesQ_(tok, u, exp);
  log_(u.name, 'sign in (from CA app)', '', '');
  return { token: tok, name: u.name, exp: exp };
}

/* ---------- stock ---------- */
function stock(tok) {
  const mgrU = isMgr_(user_(tok));
  const bs = {}; rows_('Batches').forEach(b => { bs[b.batch] = b; });
  const today = todayIso_(), soon = addMonths_(today, 2);
  const out = {}, LOC = {}, TR = {};
  rows_('Cartons').forEach(c => {
    if (c.status !== 'packed' && c.status !== 'picked' && c.status !== 'transit') return;
    const b = bs[c.batch]; if (!b || b.status === 'cancelled') return;
    if (c.status === 'transit') { TR[b.sku] = (TR[b.sku] || 0) + 1; return; }
    const ln = locName_(c.location); LOC[ln] = (LOC[ln] || 0) + 1;
    const p = CATALOG.find(x => x.sku === b.sku) || { name: b.name, fam: '' };
    const k = b.sku;
    if (!out[k]) out[k] = { sku: b.sku, code: b.code, name: p.name, fam: p.fam, inStock: 0, picked: 0, lots: {} };
    const o = out[k], lk = b.batch + '|' + b.ctype + '|' + ln;
    if (!o.lots[lk]) o.lots[lk] = { loc: ln, batch: b.batch, ctype: b.ctype, bestBefore: String(b.bestBefore), bbDmy: dmy_(String(b.bestBefore)), inStock: 0, picked: 0, expired: String(b.bestBefore) < today, soon: String(b.bestBefore) < soon };
    if (c.status === 'packed') { o.inStock++; o.lots[lk].inStock++; } else { o.picked++; o.lots[lk].picked++; }
  });
  /* released to PowerPro but not delivered yet = pending delivery: still on the shelf, but already promised, so not available */
  const PEND = {}; rows_('Deliveries').filter(d => d.status === 'open' && d.releasedAt && d.need).forEach(d => needOf_(d).forEach(i => { if (i.sku) PEND[i.sku] = (PEND[i.sku] || 0) + (+i.n || 0); }));
  const list = Object.keys(out).map(k => { const o = out[k]; o.transit = TR[k] || 0; o.lots = Object.keys(o.lots).map(x => o.lots[x]).sort((a, b) => a.bestBefore.localeCompare(b.bestBefore));
    let rem = PEND[k] || 0; o.pending = 0;
    o.lots.forEach(l => { l.pending = 0; if (rem > 0 && isWh_(l.loc)) { l.pending = Math.min(rem, l.inStock); rem -= l.pending; o.pending += l.pending; } l.avail = l.inStock - l.pending; });
    o.avail = o.inStock - o.pending; return o; })
    .sort((a, b) => a.code.localeCompare(b.code));
  /* orders waiting (confirmed or draft invoice in the order list, not released / sent yet): demand against stock, so Alfred can check and confirm */
  const ORD = orders_(), DEM = {};
  rows_('Deliveries').filter(d => d.status === 'open' && d.confirmedAt && d.need && !d.releasedAt && !d.bulk).forEach(d => {
    const o = ORD.find(x => x.invoice === String(d.invoice || d.ref)), pay = o ? (/^paid/i.test(String(o.paid || '')) ? 'paid' : 'unpaid') : '';
    needOf_(d).forEach(i => { if (i.sku) (DEM[i.sku] = DEM[i.sku] || []).push({ inv: String(d.invoice || d.ref || ''), cust: d.customer, date: d.deliveryDate ? dmy_(isoOf_(d.deliveryDate)) : '', n: +i.n || 0, pay: mgrU ? pay : '' }); });
  });
  const OPEN = {}; rows_('Deliveries').forEach(d => { if (d.status !== 'cancelled') OPEN[String(d.invoice || d.ref || '')] = 1; });
  ORD.filter(o => o.draft && !OPEN[o.invoice]).forEach(o => o.items.filter(i => !i.sample && i.sku).forEach(i => { (DEM[i.sku] = DEM[i.sku] || []).push({ inv: o.invoice, cust: o.customer, date: o.deliveryDate ? dmy_(o.deliveryDate) : '', n: +i.n || 0, pay: '', draft: true }); }));
  Object.keys(DEM).forEach(k => {
    let o = list.find(x => x.sku === k);
    if (!o) { const p = CATALOG.find(x => x.sku === k); if (!p) return; o = { sku: k, code: p.code, name: p.name, fam: p.fam, inStock: 0, picked: 0, transit: 0, lots: [], pending: 0, avail: 0 }; list.push(o); }
    o.orders = DEM[k]; o.onOrder = DEM[k].reduce((a, x) => a + x.n, 0); o.short = Math.max(0, o.onOrder - o.avail); o.resv = DEM[k].filter(x => !x.draft).reduce((a, x) => a + x.n, 0); o.draftN = DEM[k].filter(x => x.draft).reduce((a, x) => a + x.n, 0);
  });
  list.forEach(o => { if (!o.orders) { o.orders = []; o.onOrder = 0; o.short = 0; o.resv = 0; o.draftN = 0; } o.reserved = (o.pending || 0) + o.resv; o.remaining = Math.max(0, o.inStock - o.reserved); });
  list.sort((a, b) => String(a.code).localeCompare(String(b.code)));
  return list;
}

/* ---------- daily jobs (run by the first app use each day): expiry alerts, monthly report ---------- */
const EXPIRY_DAYS = [60, 30];
function daysBetween_(a, b) { return Math.round((new Date(b + 'T00:00:00Z') - new Date(a + 'T00:00:00Z')) / 864e5); }
function locName_(l) { return String(l || '') || 'HQ Freezer'; }
const WH = 'PowerPro Warehouse', WH_ADDR = '11 Jalan Perniagaan Setia 6, Setia Business Park 2, Johor Bahru', OLD_DAYS = 30;
function isWh_(l) { return /warehouse/i.test(String(l || '')); }
function isOld_(b) { const m = b && isoOf_(b.made); return !!m && addDays_(m, OLD_DAYS) < todayIso_(); }
/* stock at one location: per product, count, old (> 30 days after production), stickered, with carton ids */
function locStock_(loc) {
  const bs = bmap_(), out = {};
  rows_('Cartons').forEach(c => {
    if (c.status !== 'packed' || locName_(c.location).toUpperCase() !== String(loc).toUpperCase()) return;
    const b = bs[c.batch]; if (!b || b.status === 'cancelled') return;
    const k = b.sku + '|' + b.ctype; const l = out[k] || (out[k] = { sku: b.sku, name: b.name, ctype: b.ctype, n: 0, old: 0, stickered: 0, cartons: [] });
    const old = isOld_(b), st = !!c.sticker; l.n++; if (old) l.old++; if (st) l.stickered++;
    l.cartons.push({ carton: c.carton, batch: c.batch, bb: dmy_(String(b.bestBefore)), made: isoOf_(b.made) ? dmy_(isoOf_(b.made)) : '', old: old, sticker: st });
  });
  return Object.keys(out).map(k => out[k]).sort((a, b) => String(a.sku).localeCompare(String(b.sku)));
}
function pdfHtml_(title, sub, blocks, foot) {
  const e = x => String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  return '<html><body style="font-family:Arial,sans-serif;font-size:11px;color:#17558c"><div style="background:#17558c;color:#fff;padding:10px 14px;border-radius:6px"><span style="font-size:22px;font-weight:bold">beku°</span> &nbsp; <span style="font-size:13px">' + e(title) + '</span></div><div style="margin:8px 2px;color:#444">' + sub.map(e).join('<br>') + '</div>' + blocks.map(b => '<h3 style="margin:14px 0 4px;font-size:13px;page-break-after:avoid;break-after:avoid">' + e(b.h) + '</h3>' + (b.note ? '<div style="color:#666;margin-bottom:4px">' + e(b.note) + '</div>' : '') + '<table style="border-collapse:collapse;width:100%">' + (b.head ? '<tr>' + b.head.map(h => '<th style="text-align:left;border-bottom:2px solid #17558c;padding:3px 6px">' + e(h) + '</th>').join('') + '</tr>' : '') + b.rows.map(r => '<tr style="page-break-inside:avoid;break-inside:avoid">' + r.map(c => '<td style="border-bottom:1px solid #cbe9f8;padding:3px 6px">' + e(c) + '</td>').join('') + '</tr>').join('') + '</table>').join('') + (foot || '') + '<div style="margin-top:16px;color:#888;font-size:9px">Chaleur Atelier F&amp;B Sdn. Bhd. · beku° wholesale frozen desserts · generated ' + e(stamp_().slice(0, 16)) + '</div></body></html>';
}
function savePdf_(name, html) {
  const blob = HtmlService.createHtmlOutput(html).getBlob().getAs('application/pdf').setName(name + '.pdf');
  const P = props_(); let root; try { root = DriveApp.getFolderById(P.getProperty('ROOT_ID')); } catch (er) { root = DriveApp.getRootFolder(); }
  const fn = 'BEKU Transfers', it = root.getFoldersByName(fn), fold = it.hasNext() ? it.next() : root.createFolder(fn);
  const f = fold.createFile(blob); try { f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (er) {}
  return f.getUrl();
}
function ctl_(c) { const m = /^CTN (\d+) (INDIV|RETAIL)$/i.exec(String(c || '')); return m ? 'CTN (' + m[1] + (/RETAIL/i.test(m[2]) ? ' retail packs each)' : ' individual each)') : String(c || ''); } /* readable carton type */
function dn_(x) { return isWh_(x) ? 'Power Pro Transport Sdn Bhd' : x; } /* display name of a place in PDFs and messages */
function stockBlocks_(loc) {
  const st = locStock_(loc), tot = st.reduce((a, l) => a + l.n, 0), old = st.reduce((a, l) => a + l.old, 0);
  return [{ h: 'Stock at ' + dn_(loc) + ' now: ' + tot + ' cartons' + (old ? ' (' + old + ' old stock, take the stickered ones first)' : ''), head: ['Product', 'Type', 'Cartons', 'Old (30+ days)'], rows: st.map(l => [tc_(l.name), ctl_(l.ctype), l.n, l.old || '']) }];
}
/* small photos of every carton in the transfer (slot 1 = cakes in the open box), 5 per row, so the PDF stays short */
function cartonPhotos_(info, miss) {
  try {
    const skip = {}; miss.forEach(x => { skip[x] = 1; });
    const ids = []; info.lines.forEach(l => l.cartons.forEach(c => { if (!skip[c.carton]) ids.push(c.carton); })); ids.sort();
    const cs = {}; rows_('Cartons').forEach(c => { cs[c.carton] = c; });
    const items = []; ids.forEach(id => { const u = String((cs[id] || {}).photo1 || ''), m = /\/d\/([\w-]{10,})/.exec(u) || /[?&]id=([\w-]{10,})/.exec(u); if (m) items.push({ id: id, fid: m[1] }); });
    if (!items.length) return '';
    const cells = [];
    items.forEach(it => {
      let src = '';
      try { const tb = DriveApp.getFileById(it.fid).getThumbnail(); if (tb) src = 'data:' + (tb.getContentType() || 'image/jpeg') + ';base64,' + Utilities.base64Encode(tb.getBytes()); } catch (er) {}
      if (src) cells.push('<td style="width:20%;padding:3px;text-align:center;vertical-align:top"><img src="' + src + '" style="width:122px;border:1px solid #cfdcea"><div style="font-size:7px;color:#555">' + it.id + '</div></td>');
    });
    if (!cells.length) return '';
    let rowsH = ''; for (let i = 0; i < cells.length; i += 5) { const row = cells.slice(i, i + 5); while (row.length < 5) row.push('<td style="width:20%"></td>'); rowsH += '<tr style="page-break-inside:avoid;break-inside:avoid">' + row.join('') + '</tr>'; }
    return '<h3 style="margin:18px 0 4px;font-size:13px;page-break-after:avoid;break-after:avoid">Photos of the cartons (' + cells.length + ' cartons, cakes in the open box)</h3><table style="width:100%;border-collapse:collapse">' + rowsH + '</table>';
  } catch (er) { log_('system', 'transfer photos failed', '', String(er && er.message || er)); return ''; }
}
function transferPdf_(t) {
  const info = transferInfo2_(t), bs = bmap_(), miss = String(t.missing || '').split(' ').filter(Boolean);
  const blocks = [{ h: 'Moved in this transfer: ' + info.received + ' cartons received' + (miss.length ? ', ' + miss.length + ' missing' : ''), head: ['Product', 'Type', 'Cartons'], rows: info.lines.map(l => [tc_(l.name), ctl_(l.ctype), l.recv || l.n]) }]
    .concat(info.lines.map(l => ({ h: tc_(l.name) + (/\(individual\)/i.test(l.name) || l.ctype === 'CTN' ? '' : ' (' + ctl_(l.ctype) + ')') + ' – carton IDs', head: ['Carton ID', 'Batch', 'Best before', 'Made'], rows: l.cartons.slice().sort((a, z) => String(a.carton).localeCompare(String(z.carton))).map(c => { const b = bs[c.batch] || {}; return [c.carton, c.batch, b.bestBefore ? dmy_(String(b.bestBefore)) : '', isoOf_(b.made) ? dmy_(isoOf_(b.made)) : '']; }) })))
    .concat(miss.length ? [{ h: 'Missing (still in transit)', head: ['Carton ID'], rows: miss.map(x => [x]) }] : [])
    .concat(isWh_(t.to) ? stockBlocks_(t.to) : []);
  const sub = [t.from + ' → ' + (isWh_(t.to) ? 'Power Pro Transport Sdn Bhd' : t.to) + (isWh_(t.to) ? ' (' + WH_ADDR + ')' : ''), 'Transfer ' + t.id + ' · sent ' + String(t.sentAt || '').slice(0, 16) + ' · received ' + String(t.receivedAt || '').slice(0, 16) + ' by ' + tc_(t.receivedBy || ''), 'Loaded by ' + tc_(t.sentBy || '')];
  let foot = cartonPhotos_(info, miss); try { if (t.stockPhoto) { const m0 = /\/d\/([\w-]{10,})/.exec(String(t.stockPhoto)); if (m0) { const b0 = DriveApp.getFileById(m0[1]).getBlob(); foot += '<h3 style="margin:18px 0 4px;font-size:13px;page-break-after:avoid;break-after:avoid">Stock loaded</h3><img src="data:' + (b0.getContentType() || 'image/jpeg') + ';base64,' + Utilities.base64Encode(b0.getBytes()) + '" style="max-width:100%;max-height:420px;border:1px solid #17558c"><div style="color:#666;font-size:9px">Photo by ' + tc_(t.stockPhotoBy || '') + ' · ' + String(t.stockPhotoAt || '').slice(0, 16) + '</div>'; } } } catch (er) {}
  foot += '<h3 style="margin:18px 0 4px;font-size:13px;page-break-after:avoid;break-after:avoid">Received by ' + (isWh_(t.to) ? 'Power Pro Transport Sdn Bhd' : tc_(t.to)) + ' (name, chop / sign, date)</h3>';
  let img = ''; try { if (t.photo) { const mm = /\/d\/([\w-]{10,})/.exec(String(t.photo)); if (mm) { const b = DriveApp.getFileById(mm[1]).getBlob(); img = 'data:' + (b.getContentType() || 'image/jpeg') + ';base64,' + Utilities.base64Encode(b.getBytes()); } } } catch (er) {}
  foot += img ? '<img src="' + img + '" style="max-width:100%;max-height:520px;border:1px solid #17558c"><div style="color:#666;font-size:9px">Signed list photo by ' + tc_(t.photoBy || '') + ' · ' + String(t.photoAt || '').slice(0, 16) + '</div>' : '<div style="border:1px solid #17558c;height:90px"></div>';
  return savePdf_('BEKU transfer ' + t.id + ' ' + t.from + ' to ' + dn_(t.to), pdfHtml_('Stock transfer ' + t.id, sub, blocks, foot));
}
function transferPdf(tok, id) {
  FRESH_ = true; user_(tok);
  const t = rows_('Transfers').find(x => x.id === id); if (!t || t.status !== 'received') throw new Error('The PDF is made when the transfer is received.');
  const url = transferPdf_(t); t.pdf = url; setRow_('Transfers', t._row, t); return { url: url };
}
/* photo of the printed transfer list signed / chopped by PowerPro. Allowed once the transfer is sent. After it is received the PDF is rebuilt with the photo and queued to the bot again. */
function transferPhoto(tok, id, data, kind) {
  const stock = kind === 'stock';
  FRESH_ = true; const u = user_(tok);
  const m = /^data:image\/(jpeg|png|webp);base64,(.+)$/.exec(String(data || '')); if (!m) throw new Error('Photo missing.');
  if (m[2].length > 2.5e6) throw new Error('Photo too big.');
  let rebuild = null;
  const lock = wlock_(); lock.waitLock(20000);
  try {
    const t = rows_('Transfers').find(x => x.id === id); if (!t) throw new Error('Transfer not found.');
    if (!stock && t.status !== 'sent' && t.status !== 'received') throw new Error('Send the transfer first, then upload the signed list.');
    const P = props_(); let root; try { root = DriveApp.getFolderById(P.getProperty('ROOT_ID')); } catch (er) { root = DriveApp.getRootFolder(); }
    const it = root.getFoldersByName('BEKU Transfers'), fold = it.hasNext() ? it.next() : root.createFolder('BEKU Transfers');
    const f = fold.createFile(Utilities.newBlob(Utilities.base64Decode(m[2]), 'image/' + m[1], 'BEKU transfer ' + id + (stock ? ' stock loaded.jpg' : ' signed list.jpg')));
    try { f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (er) {}
    if (stock) { t.stockPhoto = f.getUrl(); t.stockPhotoBy = u.name; t.stockPhotoAt = stamp_(); } else { t.photo = f.getUrl(); t.photoBy = u.name; t.photoAt = stamp_(); } setRow_('Transfers', t._row, t);
    log_(u.name, stock ? 'transfer stock photo' : 'transfer photo', id, t.status);
    rebuild = t.status === 'received' ? t : null;
  } finally { lock.releaseLock(); }
  /* the PDF (about 30 photos) takes a long time: build it AFTER the lock is released so batches, scans and stock checks are never blocked */
  let pdfUrl = '';
  if (rebuild) {
    try {
      pdfUrl = transferPdf_(rebuild);
      const lk = wlock_(); lk.waitLock(20000);
      try { const t2 = rows_('Transfers').find(x => x.id === id); if (t2) { t2.pdf = pdfUrl; setRow_('Transfers', t2._row, t2); } } finally { lk.releaseLock(); }
      if (!stock) notify_('transfer signed', id, rebuild.to, xferBody_(rebuild, '✅ *TRANSFER COMPLETE* – ' + id, String(rebuild.missing || '').split(' ').filter(Boolean), ['PDF (stock + carton IDs + signed list): ' + pdfUrl]), '', '');
    } catch (er) { log_('system', 'transfer signed pdf failed', id, String(er && er.message || er)); }
  }
  return { id: id, photo: true, pdf: pdfUrl };
}
function transferPhotoData(tok, id, kind) {
  user_(tok); const t = rows_('Transfers').find(x => x.id === id), pu = t && (kind === 'stock' ? t.stockPhoto : t.photo); if (!t || !pu) throw new Error('No photo yet.');
  const mm = /\/d\/([\w-]{10,})/.exec(String(pu)); if (!mm) throw new Error('Photo link not readable.');
  const b = DriveApp.getFileById(mm[1]).getBlob();
  return { data: 'data:' + (b.getContentType() || 'image/jpeg') + ';base64,' + Utilities.base64Encode(b.getBytes()) };
}
function stockPdf(tok, loc) {
  user_(tok); loc = clean_(loc || WH, 60);
  const url = savePdf_('BEKU stock at ' + dn_(loc) + ' ' + todayIso_(), pdfHtml_('Stock at ' + dn_(loc), [(isWh_(loc) ? WH_ADDR + ' · ' : '') + 'as of ' + stamp_().slice(0, 16)], stockBlocks_(loc).concat(locStock_(loc).map(l => ({ h: tc_(l.name) + (/\(individual\)/i.test(l.name) || l.ctype === 'CTN' ? '' : ' (' + ctl_(l.ctype) + ')') + ' – carton IDs', head: ['Carton ID', 'Batch', 'Best before', 'Old'], rows: l.cartons.map(c => [c.carton, c.batch, c.bb, c.old ? (c.sticker ? 'old · stickered' : 'old · needs sticker') : '']) })))));
  return { url: url };
}
function daily_() {
  const P = props_(), today = todayIso_();
  if (P.getProperty('daily_run') === today) return;
  if (+Utilities.formatDate(new Date(), TZ, 'H') < 8) return;   // V144 (2 Jan 2027): daily jobs from 8 AM KL (run by warmUp every 5 min, not only when someone opens a stock check)
  const lock = wlock_(); if (!lock.tryLock(1000)) return;
  try {
    if (P.getProperty('daily_run') === today) return;
    P.setProperty('daily_run', today);
    try { const all = P.getProperties(), cut = Date.now() - 45 * 864e5; Object.keys(all).forEach(k => { if (/^n_/.test(k)) { const t = +all[k]; if (!(t > 1e12)) P.setProperty(k, String(Date.now())); else if (t < cut) P.deleteProperty(k); } else if (/^ses_/.test(k)) { try { if (!(Date.now() < +JSON.parse(all[k]).x)) P.deleteProperty(k); } catch (e) { P.deleteProperty(k); } } }); } catch (e) { log_('system', 'property cleanup failed', '', String(e && e.message || e)); }
    try { expiryAlerts_(); } catch (e) { log_('system', 'expiry alert failed', '', String(e && e.message || e)); }
    try { const prev = addMonths_(today.slice(0, 7) + '-01', -1).slice(0, 7); if (prev >= '2026-11' && !P.getProperty('report_' + prev)) { const r = monthReport_(prev), pdf = monthReportPdf_(r); notify_('report', prev, '', '📊 BEKU monthly report – ' + r.label + ' (PDF)', '', '', pdf); P.setProperty('report_' + prev, today); } } catch (e) { log_('system', 'monthly report failed', '', String(e && e.message || e)); }
  } finally { lock.releaseLock(); }
}
function expiryAlerts_() {
  const P = props_(), today = todayIso_(), bs = bmap_(), lots = {};
  rows_('Cartons').forEach(c => {
    if (c.status !== 'packed' && c.status !== 'picked' && c.status !== 'transit') return;
    const b = bs[c.batch]; if (!b || b.status === 'cancelled') return;
    const k = b.batch; const l = lots[k] || (lots[k] = { b: b, n: 0, locs: {} }); l.n++; const ln = c.status === 'transit' ? 'in transit' : locName_(c.location); l.locs[ln] = (l.locs[ln] || 0) + 1;
  });
  const lines = { expired: [], 30: [], 60: [] };
  Object.keys(lots).forEach(k => {
    const l = lots[k], left = daysBetween_(today, String(l.b.bestBefore));
    const where = Object.keys(l.locs).map(x => l.locs[x] + ' at ' + x).join(', ');
    const line = '• ' + tc_(l.b.name) + ' · batch ' + k + ' · BB ' + dmy_(String(l.b.bestBefore)) + ' · ' + l.n + ' ctn (' + where + ')';
    let t = null; if (left < 0) t = 'expired'; else if (left <= 30) t = 30; else if (left <= 60) t = 60;
    if (t === null) return;
    const key = 'exp_' + k + '_' + t; if (P.getProperty(key)) return;
    P.setProperty(key, today); lines[t].push(line + (t === 'expired' ? '' : ' · ' + left + ' days left'));
  });
  if (!lines.expired.length && !lines[30].length && !lines[60].length) return;
  const text = ['⏰ *BEKU EXPIRY ALERT* – ' + dmy_(today)]
    .concat(lines.expired.length ? ['', '⛔ *Expired – take out, do not send*'].concat(lines.expired) : [])
    .concat(lines[30].length ? ['', '🔴 *30 days or less – send these first*'].concat(lines[30]) : [])
    .concat(lines[60].length ? ['', '🟡 *60 days or less*'].concat(lines[60]) : []).join('\n');
  notify_('expiry', 'EXP-' + today, '', text, '', Object.keys(lots).filter(k => text.indexOf(k) >= 0).join(' '));
}
/* month = yyyy-mm. Counts by product, no money. */
function monthReport_(ym) {
  /* V144b (2 Jan 2027, Alfred: "153 pack sold and send 130, left 50, dosent make sence"): the report is a stock bridge that always adds up:
     Start (in stock on the 1st) + Packed − Sent − Adjusted = Left (in stock at the month's end), per product and in total.
     A carton is in stock at time t when its packing photo is before t and it had not yet left: sent on a delivery (that delivery's sent time),
     or voided / lost / damaged / marked sent with no delivery (its last change). Adjusted lists every carton that left stock without a delivery;
     any rest it cannot explain shows as "not explained", never hidden. */
  const bs = bmap_(), cs = rows_('Cartons'), ds = rows_('Deliveries'), today = todayIso_();
  const s0 = ym + '-01', s1 = addMonths_(s0, 1), inM = t => t >= s0 && t < s1;
  const nm = sku => tc_((CATALOG.find(x => x.sku === sku) || {}).name || sku);
  const dm = {}; ds.forEach(d => { dm[d.id] = d; });
  const packed = {}, sent = {}, cust = {}, loss = [], start = {}, end = {}, adj = {}, adjList = [], add = (o, k, n) => { o[k] = (o[k] || 0) + (n || 1); };
  const sentDsSet = {};
  cs.forEach(c => { const b = bs[c.batch]; if (!b) return;
    const sku = b.sku, pAt = String(c.photoAt || ''), has = !!(c.photo1 && pAt), up = String(c.updatedAt || '');
    let rem = null;
    if (c.status === 'void' || b.status === 'cancelled') rem = { t: up, why: 'void' };
    else if (c.status === 'lost' || c.status === 'damaged') rem = { t: up, why: c.status };
    else if (c.status === 'sent') { const d = dm[c.delivery]; rem = d && d.status === 'sent' && d.sentAt ? { t: String(d.sentAt), why: 'sent', d: d } : { t: up, why: 'nodel' }; }
    const inAt = t => has && pAt < t && (!rem || rem.t >= t);
    if (inAt(s0)) add(start, sku);
    if (inAt(s1)) add(end, sku);
    if (has && inM(pAt) && !(rem && rem.why === 'void' && rem.t < s1 && rem.t >= pAt)) add(packed, sku);
    if (rem && rem.why === 'sent' && inM(rem.t)) { add(sent, sku); add(cust, rem.d.customer); sentDsSet[rem.d.id] = 1;
      if (!has || pAt >= rem.t) { add(adj, sku, -1); adjList.push(c.carton + ' · ' + nm(sku) + ' · sent with no packing photo (+1)'); } }
    if (rem && rem.why !== 'sent' && inM(rem.t) && has && pAt < rem.t && !inM(pAt) ) {   // was in stock on the 1st and left this month without a delivery
      add(adj, sku); adjList.push(c.carton + ' · ' + nm(sku) + ' · ' + (rem.why === 'void' ? 'removed (void) ' + rem.t.slice(0, 10) : rem.why === 'nodel' ? 'marked sent' + (c.location ? ' to ' + c.location : '') + ' with no delivery record' : rem.why));
    } else if (rem && (rem.why === 'lost' || rem.why === 'damaged' || rem.why === 'nodel') && inM(rem.t) && has && inM(pAt) && pAt < rem.t) {   // packed this month, left without a delivery
      add(adj, sku); adjList.push(c.carton + ' · ' + nm(sku) + ' · ' + (rem.why === 'nodel' ? 'marked sent' + (c.location ? ' to ' + c.location : '') + ' with no delivery record' : rem.why));
    }
    if ((c.status === 'lost' || c.status === 'damaged') && inM(up)) loss.push(c.carton + ' · ' + nm(sku) + ' · ' + c.status);
  });
  // whatever the listed reasons do not explain (should be 0)
  const skus = {}; [start, packed, sent, end, adj].forEach(o => Object.keys(o).forEach(k => { skus[k] = 1; }));
  let unexplained = 0;
  Object.keys(skus).forEach(k => { const gap = (start[k] || 0) + (packed[k] || 0) - (sent[k] || 0) - (adj[k] || 0) - (end[k] || 0); if (gap) { add(adj, k, gap); unexplained += gap; adjList.push(nm(k) + ' · ' + gap + ' not explained by the records'); } });
  Object.keys(adj).forEach(k => { if (!adj[k]) delete adj[k]; });
  const sentDs = ds.filter(d => sentDsSet[d.id]);
  const st = {}, exp = []; cs.forEach(c => { const b = bs[c.batch]; if (!b || c.status !== 'packed' || b.status === 'cancelled') return; st[b.sku] = (st[b.sku] || 0) + 1; if (String(b.bestBefore) < today && exp.indexOf(b.batch) < 0) exp.push(b.batch); });
  const sum = o => Object.keys(o).reduce((a, k) => a + o[k], 0), list = o => Object.keys(o).sort().map(k => '• ' + nm(k) + ': ' + o[k]);
  const label = ['January','February','March','April','May','June','July','August','September','October','November','December'][+ym.slice(5, 7) - 1] + ' ' + ym.slice(0, 4);
  const endLabel = iso_(new Date(new Date(s1 + 'T00:00:00').getTime() - 86400000)).slice(8, 10).replace(/^0/, '') + ' ' + label.slice(0, 3);
  const bridge = sum(start) + ' in stock on 1 ' + label.slice(0, 3) + ' + ' + sum(packed) + ' packed − ' + sum(sent) + ' sent − ' + sum(adj) + ' adjusted = ' + sum(end) + ' left on ' + endLabel;
  const text = ['📊 *BEKU MONTHLY REPORT* – ' + label, '', bridge, '',
    '*Packed:* ' + sum(packed) + ' cartons'].concat(list(packed))
    .concat(['', '*Sent:* ' + sum(sent) + ' cartons in ' + sentDs.length + ' deliveries']).concat(list(sent))
    .concat(Object.keys(cust).length ? ['', '*By customer*'].concat(Object.keys(cust).sort((a, b) => cust[b] - cust[a]).map(k => '• ' + k + ': ' + cust[k] + ' ctn')) : [])
    .concat(['', '*Adjusted (left stock without a delivery):* ' + sum(adj)]).concat(adjList.map(x => '• ' + x))
    .concat(['', '*Left on ' + endLabel + ':* ' + sum(end) + ' cartons']).concat(list(end))
    .concat(exp.length ? ['', '⛔ Expired still in stock: ' + exp.join(', ')] : []).join('\n');
  return { ym: ym, label: label, endLabel: endLabel, packed: packed, sent: sent, customers: cust, loss: loss, stock: st, start: start, end: end, adj: adj, adjList: adjList, unexplained: unexplained, bridge: bridge, expired: exp, deliveries: sentDs.length, text: text };
}
function monthReport(tok, ym) {
  user_(tok); ym = /^\d{4}-\d{2}$/.test(String(ym || '')) ? String(ym) : todayIso_().slice(0, 7);
  const r = monthReport_(ym), nm = sku => tc_((CATALOG.find(x => x.sku === sku) || {}).name || sku), arr = o => Object.keys(o).sort().map(k => ({ name: nm(k), n: o[k] }));
  return { ym: ym, label: r.label, packed: arr(r.packed), sent: arr(r.sent), customers: Object.keys(r.customers).sort((a, b) => r.customers[b] - r.customers[a]).map(k => ({ name: k, n: r.customers[k] })), loss: r.loss, stock: arr(r.stock), expired: r.expired, deliveries: r.deliveries, text: r.text };
}

/* V144 (2 Jan 2027, Alfred: "Can skip this in group. Send to me personal instate, in a pdf is enf." / "Well design pdf."):
   the monthly report is one designed PDF (BEKU look: navy + baby blue, Fredoka / DM Sans, beku° wordmark), saved in Drive folder 'BEKU Reports'.
   Cakes are one table with carton of 12 and carton of 6 side by side (packed / sent / in stock); everything else is in 'Other products'.
   daily_ queues it as 'BEKU packing' Kind 'report' with the PDF link in Photo; the bot sends it to Alfred's own number, never to a group. */
function rptFonts_() {
  const out = [], F = [['Fredoka', 'ofl/fredoka/Fredoka%5Bwdth,wght%5D.ttf'], ['DM Sans', 'ofl/dmsans/DMSans%5Bopsz,wght%5D.ttf']];
  F.forEach(f => { try { const r = UrlFetchApp.fetch('https://raw.githubusercontent.com/google/fonts/main/' + f[1], { muteHttpExceptions: true });
    if (r.getResponseCode() === 200) out.push("@font-face{font-family:'" + f[0] + "';src:url(data:font/ttf;base64," + Utilities.base64Encode(r.getContent()) + ") format('truetype');font-weight:100 900}"); } catch (e) {} });
  return out.join('');
}
function monthReportHtml_(r, fonts) {
  const tcr = x => String(x || '').toLowerCase().replace(/(^|[\s–(-])([a-zà-ÿ])/g, (m, p, c) => p + c.toUpperCase()), e = x => String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;'), sum = o => Object.keys(o || {}).reduce((a, k) => a + o[k], 0);
  const cat = {}; CATALOG.forEach(p => { cat[p.sku] = p; });
  const COLS = ['start', 'packed', 'sent', 'adj', 'end'], cakes = {}, other = {};
  COLS.forEach(col => Object.keys(r[col] || {}).forEach(sku => {
    const p = cat[sku] || { name: sku }, nm = String(p.name || sku), ind = /\(individual\)/i.test(nm), rt = /-RT$/i.test(sku) || /^CA-/i.test(sku);
    const twelve = !ind && !rt && (p.ct || []).some(c => c.t === 'CTN' && +c.pcs === 12) && /^BK-PG-/i.test(sku) && !/-CR$/i.test(sku);
    if (ind || twelve) { const k = tcr(nm.replace(/\s*\(individual\)\s*/i, '')), c = cakes[k] || (cakes[k] = {}); COLS.forEach(x => { c[x] = c[x] || {}; }); c[col][ind ? 6 : 12] = (c[col][ind ? 6 : 12] || 0) + r[col][sku]; }
    else { const k = tcr(nm), c = other[k] || (other[k] = {}); c[col] = (c[col] || 0) + r[col][sku]; }
  }));
  const n = v => v ? String(v) : '<span style="color:#b9cadb">–</span>';
  const mon = r.label.slice(0, 3), HEAD = ['Start<br>1 ' + mon, '+ Packed', '− Sent', '− Adjusted', '= Left<br>' + r.endLabel];
  const th = 'padding:6px 3px;font-size:10px;color:#17558c;font-weight:700;text-align:center;border-bottom:2px solid #17558c';
  const td = 'padding:4px 3px;font-size:11.5px;text-align:center;border-bottom:1px solid #e3edf6', tdl = td.replace('text-align:center', 'text-align:left').replace('padding:4px 3px', 'padding:4px 6px');
  const W0 = 'width:150pt', W = 'width:37pt', strong = col => col === 'end' ? ';font-weight:700' : '';
  const stripe = i => { const bg = i % 2 ? '#f6fbfe' : '#ffffff'; return ' bgcolor="' + bg + '" style="background-color:' + bg + '"'; };
  const ck = Object.keys(cakes).sort(), ok = Object.keys(other).sort();
  const cakeRows = ck.map((k, i) => '<tr' + stripe(i) + '><td style="' + tdl + ';font-weight:600;' + W0 + '">' + e(k) + '</td>' + COLS.map(col => '<td style="' + td + ';' + W + strong(col) + '">' + n(cakes[k][col][12]) + '</td><td style="' + td + ';' + W + strong(col) + ';border-right:1px solid #dbe8f3">' + n(cakes[k][col][6]) + '</td>').join('') + '</tr>').join('');
  const tot = (col, t) => ck.reduce((a, k) => a + (cakes[k][col][t] || 0), 0);
  const cakeTot = '<tr bgcolor="#cbe9f8" style="background-color:#cbe9f8"><td style="' + tdl + ';font-weight:700">Total cakes</td>' + COLS.map(col => '<td style="' + td + ';font-weight:700">' + tot(col, 12) + '</td><td style="' + td + ';font-weight:700">' + tot(col, 6) + '</td>').join('') + '</tr>';
  const cakeHead = '<tr><th style="' + th + ';text-align:left;' + W0 + '" rowspan="2">Cake</th>' + HEAD.map(h => '<th style="' + th + '" colspan="2">' + h + '</th>').join('') + '</tr>' +
    '<tr>' + COLS.map(() => '<th style="' + th + ';font-weight:600;font-size:9px;border-bottom:1px solid #17558c;' + W + '">of 12</th><th style="' + th + ';font-weight:600;font-size:9px;border-bottom:1px solid #17558c;' + W + '">of 6</th>').join('') + '</tr>';
  const otherRows = ok.map((k, i) => '<tr' + stripe(i) + '><td style="' + tdl + ';font-weight:600;width:190pt">' + e(k) + '</td>' + COLS.map(col => '<td style="' + td + strong(col) + '">' + n(other[k][col]) + '</td>').join('') + '</tr>').join('');
  const custs = Object.keys(r.customers).sort((a, b) => r.customers[b] - r.customers[a]);
  const tile = (big, lab, sub, hi) => '<td width="20%" bgcolor="' + (hi ? '#17558c' : '#cbe9f8') + '" style="background-color:' + (hi ? '#17558c' : '#cbe9f8') + ';padding:10px 4px;text-align:center;border:4px solid #ffffff"><div><div style="font-family:Fredoka,Arial,sans-serif;font-size:24px;font-weight:600;color:' + (hi ? '#ffffff' : '#17558c') + '">' + big + '</div><div style="font-size:10px;font-weight:700;color:' + (hi ? '#ffffff' : '#17558c') + '">' + lab + '</div><div style="font-size:9px;color:' + (hi ? '#cbe9f8' : '#4d7aa3') + '">' + (sub || '&nbsp;') + '</div></div></td>';
  const h2 = t => '<div style="font-family:Fredoka,Arial,sans-serif;font-size:16px;font-weight:600;color:#17558c;margin:18px 0 6px;page-break-after:avoid">' + t + '</div>';
  const nowTot = sum(r.stock), endTot = sum(r.end);
  return '<html><head><meta charset="utf-8"><style>' + (fonts || '') + '@page{size:A4;margin:1.4cm}body{font-family:"DM Sans",Arial,sans-serif;color:#17558c;margin:0}table{border-collapse:collapse;width:100%}td,th{font-family:"DM Sans",Arial,sans-serif;color:#17558c}</style></head><body>' +
    '<table bgcolor="#17558c" cellpadding="0"><tr><td bgcolor="#17558c" style="background-color:#17558c;vertical-align:middle;padding:14px 20px;border:1px solid #17558c"><span style="font-family:Fredoka,Arial,sans-serif;font-size:34px;font-weight:600;color:#fff">beku°</span></td>' +
    '<td bgcolor="#17558c" style="background-color:#17558c;text-align:right;vertical-align:middle;padding:14px 20px;border:1px solid #17558c"><div style="font-family:Fredoka,Arial,sans-serif;font-size:19px;font-weight:500;color:#fff">Monthly stock report</div><div style="font-size:13px;color:#cbe9f8">' + e(r.label) + '</div></td></tr></table>' +
    '<table style="margin-top:12px"><tr>' + tile(sum(r.start), 'start', 'in stock 1 ' + mon) + tile('+' + sum(r.packed), 'packed', 'this month') + tile('−' + sum(r.sent), 'sent', r.deliveries + ' deliveries') + tile('−' + sum(r.adj), 'adjusted', 'left without a delivery') + tile('= ' + endTot, 'left', 'in stock ' + r.endLabel, true) + '</tr></table>' +
    '<div style="font-size:11.5px;margin:8px 2px 0;font-weight:600">' + e(r.bridge) + '</div>' +
    (ck.length ? h2('Cakes (cartons)') + '<table>' + cakeHead + cakeRows + cakeTot + '</table><div style="font-size:9px;color:#4d7aa3;margin-top:3px">of 12 = carton of 12 cakes · of 6 = carton of 6 individually packed</div>' : '') +
    (ok.length ? h2('Other products (cartons)') + '<table><tr><th style="' + th + ';text-align:left;width:190pt">Product</th>' + HEAD.map(h => '<th style="' + th + '">' + h + '</th>').join('') + '</tr>' + otherRows + '</table>' : '') +
    h2('Adjusted: left stock without a delivery') + (r.adjList.length ? '<table>' + r.adjList.map((x, i) => '<tr' + stripe(i) + '><td style="' + tdl + '">' + e(x) + '</td></tr>').join('') + '</table>' : '<div style="font-size:12px">None this month.</div>') +
    (custs.length ? h2('Sent by customer') + '<table>' + custs.map((k, i) => '<tr' + stripe(i) + '><td style="' + tdl + '">' + e(k) + '</td><td style="' + td + ';text-align:right;font-weight:700;width:90px">' + r.customers[k] + ' ctn</td></tr>').join('') + '</table>' : '') +
    (r.expired.length ? h2('Expired, still in stock') + '<div style="font-size:12px;color:#a30f47;font-weight:700">' + e(r.expired.join(', ')) + '</div>' : '') +
    '<div style="margin-top:20px;padding-top:8px;border-top:1px solid #cbe9f8;font-size:9px;color:#4d7aa3">Cartons, from the BEKU packing app, all places (HQ and PowerPro). Start = in stock on the 1st. Packed = cartons photographed this month. Sent = cartons on deliveries marked sent this month. Adjusted = cartons that left stock without a delivery (removed, lost, damaged, or marked sent with no delivery record). Left = in stock at the end of the month.' +
    (nowTot !== endTot ? ' In stock today: ' + nowTot + '.' : '') + ' Made ' + e(stamp_().slice(0, 16)) + '.</div>' +
    '</body></html>';
}
function rptDocPdf_(html, name) {   // V144: the HTML-to-PDF maker drops every background colour; a Google Doc made from the same HTML keeps them and has Fredoka / DM Sans
  const tok = ScriptApp.getOAuthToken(), bd = 'bekurpt' + Date.now();
  const meta = JSON.stringify({ name: name, mimeType: 'application/vnd.google-apps.document' });
  const payload = '--' + bd + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + meta + '\r\n--' + bd + '\r\nContent-Type: text/html; charset=UTF-8\r\n\r\n' + html + '\r\n--' + bd + '--';
  const up = UrlFetchApp.fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id', { method: 'post', contentType: 'multipart/related; boundary=' + bd,
    payload: Utilities.newBlob(payload).getBytes(), headers: { Authorization: 'Bearer ' + tok }, muteHttpExceptions: true });
  if (up.getResponseCode() !== 200) throw new Error('doc upload ' + up.getResponseCode() + ' ' + up.getContentText().slice(0, 200));
  const id = JSON.parse(up.getContentText()).id;
  try {
    const ex = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + id + '/export?mimeType=application/pdf', { headers: { Authorization: 'Bearer ' + tok }, muteHttpExceptions: true });
    if (ex.getResponseCode() !== 200) throw new Error('pdf export ' + ex.getResponseCode());
    return ex.getBlob().setName(name + '.pdf');
  } finally { try { DriveApp.getFileById(id).setTrashed(true); } catch (e) {} }
}
function monthReportPdf_(r) {
  const nm = 'BEKU monthly report ' + r.label; let blob;
  try { blob = rptDocPdf_(monthReportHtml_(r, ''), nm); } catch (e) { log_('system', 'report pdf via doc failed', r.ym, String(e && e.message || e)); blob = HtmlService.createHtmlOutput(monthReportHtml_(r, rptFonts_())).getBlob().getAs('application/pdf').setName(nm + '.pdf'); }
  const P = props_(); let root; try { root = DriveApp.getFolderById(P.getProperty('ROOT_ID')); } catch (er) { root = DriveApp.getRootFolder(); }
  const fn = 'BEKU Reports', it = root.getFoldersByName(fn), fold = it.hasNext() ? it.next() : root.createFolder(fn);
  const f = fold.createFile(blob); try { f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (er) {}
  return f.getUrl();
}
/* editor one-offs (2 Jan 2027): make the December PDF for Alfred to see (nothing sent); then, once he likes it and the bot sends 'report' rows to him only, queue it once. */
function reportPreview0102() { const url = monthReportPdf_(monthReport_('2026-12')); props_().setProperty('rpt_prev_url', url); Logger.log('PDF ' + url); return url; }
function reportSend0102() {   // the checked December PDF (Drive 1zVTL-H0m-JnrWx1_tdFyFlLNh1f4TS3b, made 3:26 PM); earlier test copies of the same name are trashed
  const keep = '1zVTL-H0m-JnrWx1_tdFyFlLNh1f4TS3b', f = DriveApp.getFileById(keep), par = f.getParents().next(), it = par.getFilesByName(f.getName());
  while (it.hasNext()) { const x = it.next(); if (x.getId() !== keep) try { x.setTrashed(true); } catch (e) {} }
  notify_('report', '2026-12', '', '📊 BEKU monthly report – December 2026 (PDF)', '', '', f.getUrl()); props_().setProperty('report_2026-12', todayIso_()); Logger.log('QUEUED ' + f.getUrl()); }

/* ---------- transfers: HQ Freezer ⇄ cold room / outlet. Scan out (cartons in transit), scan in at the other end; missing flagged. ---------- */
function transfers(tok) {
  user_(tok);
  const ts = rows_('Transfers').filter(t => t.status !== 'cancelled'), cs = rows_('Cartons'), locs = {};
  cs.forEach(c => { if (c.status === 'packed' || c.status === 'picked') locs[locName_(c.location)] = 1; });
  ts.forEach(t => { locs[t.from] = 1; locs[t.to] = 1; });
  return { list: ts.slice().reverse().slice(0, 40).map(t => t.status === 'loading' ? transferInfo_(t, cs) : transferInfo2_(t)), locations: Object.keys(locs).filter(Boolean).sort() };
}
function transferInfo_(t, cs) {
  const mine = cs.filter(c => c.delivery === t.id), bs = bmap_(), lines = {};
  mine.forEach(c => { const b = bs[c.batch] || {}; const k = b.sku + '|' + b.ctype; const l = lines[k] || (lines[k] = { name: b.name, ctype: b.ctype, n: 0, recv: 0, cartons: [] }); l.n++; if (c.status !== 'transit' && locName_(c.location) === t.to) l.recv++; l.cartons.push({ carton: c.carton, batch: c.batch, status: c.status, here: c.status !== 'transit' && locName_(c.location) === t.to }); });
  const missing = t.status === 'received' ? String(t.missing || '').split(' ').filter(Boolean) : [];
  return { id: t.id, from: t.from, to: t.to, status: t.status, createdBy: t.createdBy, createdAt: String(t.createdAt), sentBy: t.sentBy, sentAt: String(t.sentAt || ''), receivedBy: t.receivedBy, receivedAt: String(t.receivedAt || ''), note: t.note || '',
    count: mine.length, pdf: t.pdf || '', photo: !!t.photo, photoBy: t.photoBy || '', photoAt: String(t.photoAt || ''), stockPhoto: !!t.stockPhoto, stockPhotoBy: t.stockPhotoBy || '', stockPhotoAt: String(t.stockPhotoAt || ''), received: mine.filter(c => c.status !== 'transit' && locName_(c.location) === t.to).length, missing: missing, lines: Object.keys(lines).map(k => lines[k]) };
}
function transferNew(tok, from, to) {
  FRESH_ = true;
  const u = user_(tok); from = locName_(clean_(from, 60)); to = locName_(clean_(to, 60));
  if (from.toUpperCase() === to.toUpperCase()) throw new Error('From and To are the same place.');
  const lock = wlock_(); lock.waitLock(20000);
  try {
    const ymd = todayIso_().slice(2).replace(/-/g, ''), pre = 'T' + ymd + '-', n = rows_('Transfers').filter(t => String(t.id).indexOf(pre) === 0).length + 1, id = pre + ('0' + n).slice(-2);
    const tr = [id, from, to, 'loading', u.name, stamp_(), '', '', '', '', '', ''];
    sheet_('Transfers').appendRow(tr);
    if (MEMO_.Transfers) { const o = { _row: MEMO_.Transfers.length + 2 }; HEAD.Transfers.forEach((k, j) => { o[k] = tr[j] == null ? '' : tr[j]; }); MEMO_.Transfers.push(o); chg_('Transfers', o._row); touch_('Transfers'); } else dropRows_('Transfers');
    log_(u.name, 'transfer new', id, from + ' → ' + to);
    return transferGet(tok, id);
  } finally { lock.releaseLock(); }
}
function transferGet(tok, id) { user_(tok); const t = rows_('Transfers').find(x => x.id === id); if (!t) throw new Error('Transfer not found.'); const i = t.status === 'loading' ? transferInfo_(t, rows_('Cartons')) : transferInfo2_(t); if (t.status === 'received') i.missing = String(t.missing || '').split(' ').filter(Boolean); return i; }
function transferScan(tok, id, cid) {
  FRESH_ = true;
  const u = user_(tok); cid = clean_(cid, 40).toUpperCase();
  const lock = wlock_(); lock.waitLock(20000);
  try {
    const t = rows_('Transfers').find(x => x.id === id); if (!t) throw new Error('Transfer not found.');
    const cs = rows_('Cartons'), c = cs.find(x => x.carton === cid); if (!c) throw new Error('Carton not found: ' + cid);
    const b = bmap_()[c.batch], name = b ? tc_(b.name) : '';
    if (t.status === 'loading') {
      if (c.delivery === id) return { msg: 'Already loaded', carton: cid, name: name, info: transferInfo_(t, cs) };
      if (c.status !== 'packed') throw new Error(cid + ' is ' + c.status + (c.delivery ? ' (' + c.delivery + ')' : '') + '. Only packed cartons can move.');
      if (locName_(c.location).toUpperCase() !== String(t.from).toUpperCase()) throw new Error(cid + ' is at ' + locName_(c.location) + ', not at ' + t.from + '.');
      if (b && String(b.bestBefore) < todayIso_()) throw new Error(cid + ' is past its best-before. Do not move it, take it out.');
      c.status = 'transit'; c.delivery = id; c.updatedAt = stamp_(); setRow_('Cartons', c._row, c);
      return { msg: 'Loaded', carton: cid, name: name, info: transferGet(tok, id) };
    }
    if (t.status === 'sent') {
      if (c.delivery !== id) throw new Error(cid + ' is not in this transfer.');
      if (c.status !== 'transit') return { msg: 'Already received', carton: cid, name: name, info: transferInfo_(t, cs) };
      c.status = 'packed'; c.location = t.to; c.delivery = ''; c.updatedAt = stamp_();
      setRow_('Cartons', c._row, c);
      // keep the link for the record: carton's delivery cleared, Log keeps it
      log_(u.name, 'transfer receive', id, cid);
      const ts = transferInfo2_(t); return { msg: 'Received', carton: cid, name: name, info: ts };
    }
    if (t.status === 'received') { /* closed too early: a carton reported missing can still be scanned in late */
      if (c.delivery !== id) throw new Error(cid + ' is not in this transfer.');
      if (c.status !== 'transit') return { msg: 'Already received', carton: cid, name: name, info: transferInfo2_(t) };
      c.status = 'packed'; c.location = t.to; c.delivery = ''; c.updatedAt = stamp_(); setRow_('Cartons', c._row, c);
      log_(u.name, 'transfer receive', id, cid); log_(u.name, 'transfer late', id, cid);
      t.missing = String(t.missing || '').split(/\s+/).filter(x => x && x !== cid).join(' '); setRow_('Transfers', t._row, t);
      const out = transferInfo2_(t); return { msg: 'Received (it was reported missing)', carton: cid, name: name, info: out };
    }
    throw new Error('This transfer is ' + t.status + '.');
  } finally { lock.releaseLock(); }
}
/* after receiving, cartons no longer carry the transfer id; count from the Log */
function transferInfo2_(t) {
  const cs = rows_('Cartons'), got = rows_('Log').filter(l => l.action === 'transfer receive' && l.ref === t.id).map(l => String(l.detail));
  const info = transferInfo_(t, cs); const bs = bmap_();
  got.forEach(cid => { const c = cs.find(x => x.carton === cid); if (!c) return; const b = bs[c.batch] || {}; let l = info.lines.find(x => x.name === b.name && x.ctype === b.ctype); if (!l) { l = { name: b.name, ctype: b.ctype, n: 0, recv: 0, cartons: [] }; info.lines.push(l); } l.n++; l.recv++; l.cartons.push({ carton: cid, batch: c.batch, status: c.status, here: true }); });
  info.count += got.length; info.received = got.length;
  // cartons unpacked / voided out of this transfer (Log 'void' rows with the transfer id as ref: "ID ID ... | reason")
  const vd = []; rows_('Log').filter(l => l.action === 'void' && l.ref === t.id).forEach(l => { const s = String(l.detail || ''), k = s.indexOf('|'), why = k >= 0 ? s.slice(k + 1).trim() : ''; (k >= 0 ? s.slice(0, k) : s).split(/\s+/).filter(Boolean).forEach(cid => { const c = cs.find(x => x.carton === cid), b = c ? bs[c.batch] || {} : {}; vd.push({ carton: cid, name: b.name || '', ctype: b.ctype || '', why: why }); }); });
  info.unpacked = vd; info.note = String(t.note || ''); return info;
}
/* cancel a transfer that is still being loaded (opened by mistake): cartons go back to their shelf, the transfer disappears from the list */
function transferCancel(tok, id) {
  sbPullQ_(); FRESH_ = true; const u = user_(tok);
  const lock = wlock_(); lock.waitLock(20000);
  try {
    const t = rows_('Transfers').find(x => x.id === id); if (!t) throw new Error('Transfer not found.');
    if (t.status !== 'loading') throw new Error('Only a transfer that is still loading can be cancelled.');
    let n = 0; rows_('Cartons').filter(c => c.delivery === id && c.status === 'transit').forEach(c => { c.status = 'packed'; c.delivery = ''; c.updatedAt = stamp_(); setRow_('Cartons', c._row, c); n++; });
    t.status = 'cancelled'; t.note = 'cancelled by ' + u.name + ' ' + stamp_().slice(0, 16); setRow_('Transfers', t._row, t);
    log_(u.name, 'transfer cancel', id, n + ' carton(s) back on shelf');
    return { cancelled: true, back: n };
  } finally { lock.releaseLock(); }
}
function transferUnscan(tok, id, cid) {
  sbPullQ_(); FRESH_ = true; const u = user_(tok);
  const t = rows_('Transfers').find(x => x.id === id); if (!t || t.status !== 'loading') throw new Error('This transfer cannot be changed.');
  const c = rows_('Cartons').find(x => x.carton === cid && x.delivery === id && x.status === 'transit'); if (!c) throw new Error('Carton not in this transfer.');
  c.status = 'packed'; c.delivery = ''; c.updatedAt = stamp_(); setRow_('Cartons', c._row, c); log_(u.name, 'transfer unload', id, cid);
  return transferGet(tok, id);
}
function transferSend(tok, id) {
  sbPullQ_(); FRESH_ = true; const u = user_(tok);
  const t = rows_('Transfers').find(x => x.id === id); if (!t || t.status !== 'loading') throw new Error('This transfer is already sent.');
  const info = transferInfo_(t, rows_('Cartons')); if (!info.count) throw new Error('No cartons loaded yet.');
  t.status = 'sent'; t.sentBy = u.name; t.sentAt = stamp_(); setRow_('Transfers', t._row, t);
  const text = xferBody_(t, '🚚 *STOCK TRANSFER* – ' + id, [], ['Loaded by ' + tc_(u.name) + ' · ' + stamp_().slice(0, 16), 'Receiver: scan every carton in at ' + t.to + '.']);
  notify_('transfer', id, t.to, text, rows_('Cartons').filter(c => c.delivery === id).map(c => c.carton).join(' '), '');
  log_(u.name, 'transfer send', id, info.count + ' cartons');
  return transferInfo_(t, rows_('Cartons'));
}
/* message body for the PowerPro group: destination as Power Pro Transport Sdn Bhd, Total line, one line per item (name · batch · qty) */
function xferBody_(t, head, missing, tail) {
  const info = transferInfo2_(t), miss = {}; (missing || []).forEach(x => { miss[x] = 1; });
  let tot = 0; const blocks = [];
  info.lines.forEach(l => { const by = {}; l.cartons.forEach(c => { if (miss[c.carton]) return; by[c.batch] = (by[c.batch] || 0) + 1; }); const bl = Object.keys(by).sort(); if (!bl.length) return; bl.forEach(b => { tot += by[b]; }); blocks.push(['*' + tc_(l.name) + '*'].concat(bl.map(b => 'BN: ' + b + '\nQty: ' + by[b] + ' ' + ctl_(l.ctype))).join('\n')); });
  return [head, t.from + ' → *' + dn_(t.to) + '*', '', '*Total : ' + tot + ' ctn*', ''].concat(blocks.sort().join('\n\n')).concat(tail && tail.length ? [''].concat(tail) : []).join('\n');
}
function transferClose(tok, id, note) {
  sbPullQ_(); FRESH_ = true; const u = user_(tok);
  const t = rows_('Transfers').find(x => x.id === id); if (!t || t.status !== 'sent') throw new Error('Only a sent transfer can be closed.');
  const cs = rows_('Cartons'), missing = cs.filter(c => c.delivery === id && c.status === 'transit');
  const info = transferInfo2_(t);
  t.status = 'received'; t.receivedBy = u.name; t.receivedAt = stamp_(); t.missing = missing.map(c => c.carton).join(' '); t.note = clean_(note || '', 300); setRow_('Transfers', t._row, t);
  const mids = missing.map(c => c.carton);
  const text = xferBody_(t, (missing.length ? '⚠️' : '✅') + ' *TRANSFER RECEIVED* – ' + id, mids, (missing.length ? ['', '❌ *Missing (' + missing.length + ')* – still in transit:'].concat(mids.map(x => '• ' + x)) : []).concat(t.note ? ['Note: ' + t.note] : []));
  let pdfUrl = ''; try { pdfUrl = transferPdf_(t); t.pdf = pdfUrl; setRow_('Transfers', t._row, t); } catch (er) { log_('system', 'transfer pdf failed', id, String(er && er.message || er)); }
  if (missing.length) notify_('transfer', id, t.to, text + (pdfUrl ? '\n\nPDF (stock + carton IDs' + (t.photo ? ' + signed list' : '') + '): ' + pdfUrl : ''), missing.map(c => c.carton).join(' '), '');
  /* signed list was uploaded BEFORE the transfer was received: no photo upload will follow, so send the COMPLETE message now */
  else if (t.photo && pdfUrl) notify_('transfer signed', id, t.to, xferBody_(t, '✅ *TRANSFER COMPLETE* – ' + id, [], ['PDF (stock + carton IDs + signed list): ' + pdfUrl]), '', '');
  log_(u.name, 'transfer close', id, missing.length + ' missing'); try { CacheService.getScriptCache().remove('rel'); release_(); } catch (er) {}
  const out = transferInfo2_(t); out.missing = missing.map(c => c.carton); out.status = 'received'; return out;
}

/* ---------- stock check (HQ Freezer) ---------- */
const CHECK_DAY = 15, CHECK_FROM = '2026-12-15'; // stock check once a month on the 15th, first one 15 Dec 2026
function the15th_(iso, add) { const y = +iso.slice(0, 4), m = +iso.slice(5, 7) - 1 + (add || 0); const d = new Date(Date.UTC(y, m, CHECK_DAY)); return d.toISOString().slice(0, 10); }
function isMgr_(u) { return /owner|manager|office|admin|director/.test(String(u.role || '')); }
function checkSummary_(k, cs, bs, scans) {
  const exp = String(k.expected || '').split(' ').filter(Boolean), seen = {}, odd = [];
  scans.forEach(s => { seen[s.carton] = s; });
  const byId = {}; cs.forEach(c => { byId[c.carton] = c; });
  const prod = {}, P = sku => prod[sku] || (prod[sku] = { sku: sku, name: (CATALOG.find(x => x.sku === sku) || {}).name || sku, exp: 0, found: 0, ids: [] });
  const missing = [];
  exp.forEach(id => { const c = byId[id], b = c && bs[c.batch]; const p = P(b ? b.sku : '?'); p.exp++; p.ids.push({ c: id, f: !!seen[id] }); if (seen[id]) p.found++; else missing.push({ carton: id, name: p.name, status: c ? c.status : '?', bb: b ? dmy_(String(b.bestBefore)) : '' }); });
  const today = todayIso_();
  scans.forEach(s => { if (exp.indexOf(s.carton) < 0) { const c = byId[s.carton], b = c && bs[c.batch]; odd.push({ carton: s.carton, name: b ? (CATALOG.find(x => x.sku === b.sku) || {}).name || b.name : '?', status: c ? c.status : 'unknown', delivery: c ? c.delivery || '' : '', by: s.by }); } });
  const expired = scans.map(s => byId[s.carton]).filter(c => c && bs[c.batch] && String(bs[c.batch].bestBefore) < today).map(c => c.carton);
  return { id: k.id, status: k.status, startedBy: k.startedBy, startedAt: String(k.startedAt), doneBy: k.doneBy, doneAt: String(k.doneAt || ''), expected: exp.length,
    found: exp.length - missing.length, scanned: scans.length, products: Object.keys(prod).map(x => prod[x]).sort((a, b) => String(a.sku).localeCompare(String(b.sku))),
    missing: missing, odd: odd, expired: expired, resolved: k.resolved ? JSON.parse(k.resolved) : {} };
}
function checkScans_(id) { return rows_('CheckScans').filter(s => s.check === id && s.verdict !== 'removed'); }   // V88: a taken-back scan stays as 'removed' (rows never shift: Supabase keys on the row)
/* 8 Dec: batch saving. The page sends every carton waiting in its scan queue in one call; each carton is saved exactly as a single scan
   (same checks, same order), but the tabs are read once for the whole batch instead of once per carton. */
/* run from the editor after anyone edits the data sheet by hand: every tab gets a new stamp, so no saved copy is used */
function cacheReset() { Object.keys(HEAD).forEach(n => verBump_(n)); return 'all tab copies dropped'; }
/* test: every tab's stamped copy (if any) against the sheet itself. Reads only. */
function cacheCheck(tok) {
  if (tok) user_(tok); const out = [];
  Object.keys(HEAD).forEach(n => {
    const ver = verGet_(n); let c = null; try { const js = cacheGet_(rowsKey_(n)); const o = js && JSON.parse(js); if (o && o.v === ver) c = o.r; } catch (e) {}
    const sh = sheet_(n), v = sh.getDataRange().getValues(), h = v[0], f = d => (d.getHours() || d.getMinutes() || d.getSeconds()) ? Utilities.formatDate(d, TZ, 'yyyy-MM-dd HH:mm:ss') : iso_(d);
    const s = v.slice(1).map((r, i) => { const o = { _row: i + 2 }; h.forEach((k, j) => { o[k] = r[j] instanceof Date ? f(r[j]) : r[j]; }); return o; });
    if (!c) { out.push(n + ' no copy'); return; }
    const norm = r => JSON.stringify(h.map(k => String(r[k] == null ? '' : r[k])));
    let bad = 0, first = ''; s.forEach((r, i) => { if (!c[i] || norm(c[i]) !== norm(r)) { bad++; if (!first) first = ' first diff row ' + r._row; } });
    out.push(n + (bad || c.length !== s.length ? ' DIFF ' + bad + ' (copy ' + c.length + ' / sheet ' + s.length + ')' + first : ' same ' + s.length));
  });
  return out;
}
/* 8 Dec: measures where a save's fixed time goes (reads only, changes nothing) */
function speedProbe(tok) {
  const T = [], t0 = Date.now(), mark = k => T.push(k + ' ' + (Date.now() - t0));
  user_(tok); mark('user'); ss_(); mark('openSS');
  FRESH_ = true; ['Transfers', 'Cartons', 'Batches', 'Deliveries', 'Log'].forEach(n => { delete MEMO_[n]; rows_(n); mark('sheet ' + n + ' ' + MEMO_[n].length); });
  const lock = LockService.getScriptLock(); lock.waitLock(20000); mark('lock'); lock.releaseLock(); mark('unlock');
  FRESH_ = false; ['Cartons', 'Batches', 'Log'].forEach(n => { delete MEMO_[n]; rows_(n); mark('cache ' + n); });
  sheet_('Log').getLastRow(); mark('lastRow'); props_().getProperty('SS_ID'); mark('prop');
  return T;
}
let BATCH_ = false, BDROP_ = {}, BLOG_ = [], UMEMO_ = {};
function scanMany(tok, kind, id, cids) {
  if (!Array.isArray(cids) || !cids.length) throw new Error('Nothing to save.');
  const fn = kind === 'transfer' ? transferScan : kind === 'check' ? checkScan : null; if (!fn) throw new Error('Unknown scan.');
  user_(tok); const out = []; BDROP_ = {}; BLOG_ = []; UMEMO_ = {};
  if (kind === 'transfer') try { rows_('Log'); } catch (e) {}   // receiving counts from the Log: keep it in memory for the batch
  else try { rows_('CheckScans'); } catch (e) {}
  BATCH_ = true;
  try {
    cids.slice(0, 40).forEach(c => { c = String(c);
      try { const r = fn(tok, id, c); out.push({ id: c, ok: true, msg: r.msg || '', name: r.name || '', verdict: r.verdict || '', expired: !!r.expired, bb: r.bb || '' }); }
      catch (e) { out.push({ id: c, ok: false, err: String(e && e.message || e) }); } });
  } finally {
    BATCH_ = false; UMEMO_ = {};
    if (BLOG_.length) { const sh = sheet_('Log'), L = BLOG_; BLOG_ = []; L.forEach(r => sh.appendRow(r));
      if (SBQ_) try { const last = sh.getLastRow(); L.forEach((r, i) => SBQ_.log.push({ sheet_row: last - L.length + 1 + i, at: r[0], who: String(r[1] == null ? '' : r[1]), action: String(r[2] == null ? '' : r[2]), ref: String(r[3] == null ? '' : r[3]), detail: String(r[4]) })); } catch (e) {} }
    const bd = Object.keys(BDROP_); bd.forEach(n => touch_(n));
    if (bd.length) try { const lk = wlock_(); if (lk.tryLock(5000)) lk.releaseLock(); } catch (e) {}   // V80: store the batch's up-to-date copies under the new stamps
  }
  return { results: out, info: kind === 'transfer' ? transferGet(tok, id) : checkGet(tok, id) };
}
function checkStatus(tok, loc) {
  user_(tok); loc = locName_(clean_(loc || '', 60));
  try { daily_(); } catch (e) {}
  const ks = rows_('Checks').filter(k => locName_(k.location).toUpperCase() === loc.toUpperCase()), open = ks.find(k => k.status === 'open'), done = ks.filter(k => k.status === 'done').sort((a, b) => String(b.doneAt).localeCompare(String(a.doneAt)));
  const last = done[0], lastDay = last ? String(last.doneAt).slice(0, 10) : '';
  const today = todayIso_(), cur = +today.slice(8, 10) >= CHECK_DAY ? the15th_(today, 0) : the15th_(today, -1);
  let due = false, dueOn;
  if (cur < CHECK_FROM) dueOn = CHECK_FROM;
  else { const doneThis = done.some(k => String(k.doneAt).slice(0, 10) >= cur); due = !open && !doneThis; dueOn = doneThis ? the15th_(cur, 1) : cur; }
  return { open: open ? open.id : '', last: last ? { id: last.id, at: String(last.doneAt).slice(0, 16), by: last.doneBy } : null, due: due, dueOn: dueOn, every: 'month',
    loc: loc, recent: done.slice(0, 6).map(k => ({ id: k.id, at: String(k.doneAt).slice(0, 16), by: k.doneBy, note: k.note || '' })) };
}
function checkStart(tok, loc) {
  FRESH_ = true; loc = locName_(clean_(loc || '', 60));
  const u = user_(tok), lock = wlock_(); lock.waitLock(20000);
  try {
    const ex = rows_('Checks').find(k => k.status === 'open' && locName_(k.location).toUpperCase() === loc.toUpperCase()); if (ex) return checkGet(tok, ex.id);
    const bs = bmap_();
    const exp = rows_('Cartons').filter(c => (c.status === 'packed' || c.status === 'picked') && locName_(c.location).toUpperCase() === loc.toUpperCase() && bs[c.batch] && bs[c.batch].status !== 'cancelled').map(c => c.carton);
    const ymd = todayIso_().slice(2).replace(/-/g, ''), pre = 'SC' + ymd + '-', n = rows_('Checks').filter(k => String(k.id).indexOf(pre) === 0).length + 1, id = pre + ('0' + n).slice(-2);
    sheet_('Checks'); dropRows_('Checks');
    sheet_('Checks').appendRow([id, 'open', loc, u.name, stamp_(), exp.join(' '), '', '', '', '', '']);
    log_(u.name, 'stock check start', id, exp.length + ' expected');
    return checkGet(tok, id);
  } finally { lock.releaseLock(); }
}
/* 9 Dec (Alfred): a check started at the wrong place moves to the right one. Scans are kept; the expected list is made again for the new place. */
function checkMove(tok, id, loc) {
  sbPullQ_(); FRESH_ = true; loc = locName_(clean_(loc || '', 60));
  const u = user_(tok), lock = wlock_(); lock.waitLock(20000);
  try {
    const k = rows_('Checks').find(x => x.id === id); if (!k) throw new Error('Stock check not found.');
    if (k.status !== 'open') throw new Error('This stock check is finished.');
    const from = locName_(k.location); if (from.toUpperCase() === loc.toUpperCase()) return checkGet(tok, id);
    if (rows_('Checks').some(x => x.id !== id && x.status === 'open' && locName_(x.location).toUpperCase() === loc.toUpperCase())) throw new Error('A stock check at ' + loc + ' is already open. Finish or cancel that one first.');
    const bs = bmap_();
    const exp = rows_('Cartons').filter(c => (c.status === 'packed' || c.status === 'picked') && locName_(c.location).toUpperCase() === loc.toUpperCase() && bs[c.batch] && bs[c.batch].status !== 'cancelled').map(c => c.carton);
    k.location = loc; k.expected = exp.join(' '); setRow_('Checks', k._row, k);
    log_(u.name, 'stock check move', id, from + ' -> ' + loc + ', ' + exp.length + ' expected');
    return checkGet(tok, id);
  } finally { lock.releaseLock(); }
}
function checkGet(tok, id) {
  const u = user_(tok);
  const k = rows_('Checks').find(x => x.id === id); if (!k) throw new Error('Stock check not found.');
  const out = checkSummary_(k, rows_('Cartons'), bmap_(), checkScans_(id)); out.mgr = isMgr_(u); out.loc = locName_(k.location); return out;
}
function checkScan(tok, id, cid) {
  FRESH_ = true;
  const u = user_(tok); cid = clean_(cid, 40).toUpperCase();
  const lock = wlock_(); lock.waitLock(20000);
  try {
    const k = rows_('Checks').find(x => x.id === id); if (!k) throw new Error('Stock check not found.');
    if (k.status !== 'open') throw new Error('This stock check is finished.');
    const c = rows_('Cartons').find(x => x.carton === cid), bs = bmap_(), b = c && bs[c.batch];
    const exp = String(k.expected || '').split(' ').indexOf(cid) >= 0;
    const name = b ? tc_((CATALOG.find(x => x.sku === b.sku) || {}).name || b.name) : '';
    const already = checkScans_(id).some(s => s.carton === cid);
    let verdict = exp ? 'found' : !c ? 'unknown' : 'odd';
    if (!already) { const sh = sheet_('CheckScans'), row = [id, cid, u.name, stamp_(), verdict];
      if (BATCH_ && MEMO_.CheckScans) { BDROP_.CheckScans = 1; sh.appendRow(row); MEMO_.CheckScans.push({ _row: MEMO_.CheckScans.length + 2, check: id, carton: cid, by: u.name, at: row[3], verdict: verdict }); }
      else { dropRows_('CheckScans'); sh.appendRow(row); } }
    const msg = already ? 'Already counted' : verdict === 'found' ? 'Counted' : verdict === 'unknown' ? 'Not a BEKU carton in the system' : 'In the system as ' + (c.status === 'sent' ? 'SENT' + (c.delivery ? ' (' + c.delivery + ')' : '') : String(c.status).toUpperCase()) + ', should not be here';
    const expired = b && String(b.bestBefore) < todayIso_();
    return { carton: cid, name: name, verdict: already ? 'dup' : verdict, msg: msg, expired: !!expired, bb: b ? dmy_(String(b.bestBefore)) : '', sum: checkGet(tok, id) };
  } finally { lock.releaseLock(); }
}
function checkUnscan(tok, id, cid) {
  sbPullQ_(); FRESH_ = true;
  const u = user_(tok), k = rows_('Checks').find(x => x.id === id); if (!k || k.status !== 'open') throw new Error('This stock check is finished.');
  const s = checkScans_(id).find(x => x.carton === cid); if (!s) return checkGet(tok, id);
  s.verdict = 'removed'; setRow_('CheckScans', s._row, s); log_(u.name, 'stock check unscan', id, cid);
  return checkGet(tok, id);
}
function checkFinish(tok, id, note) {
  sbPullQ_(); FRESH_ = true;
  const u = user_(tok), lock = wlock_(); lock.waitLock(20000);
  try {
    const k = rows_('Checks').find(x => x.id === id); if (!k) throw new Error('Stock check not found.');
    if (k.status !== 'open') throw new Error('This stock check is already finished.');
    const loc = locName_(k.location), swaps = [];
    if (isWh_(loc)) {   // PowerPro do not scan: the system picked cartons oldest-first, the real ones may differ. A counted carton the system thinks was delivered swaps places with a missing carton of the same product.
      const cs0 = rows_('Cartons'), bs0 = bmap_(), byId = {}; cs0.forEach(c => { byId[c.carton] = c; });
      const skuOf = x => { const c = byId[x], b = c && bs0[c.batch]; return b ? b.sku : ''; };
      const sm0 = checkSummary_(k, cs0, bs0, checkScans_(id)), miss = sm0.missing.slice(); let exp = String(k.expected || '').split(' ').filter(Boolean);
      sm0.odd.filter(o => byId[o.carton] && byId[o.carton].status === 'sent' && byId[o.carton].delivery).forEach(o => {
        const i = miss.findIndex(m => skuOf(m.carton) === skuOf(o.carton)); if (i < 0) return;
        const m = miss.splice(i, 1)[0], co = byId[o.carton], cm = byId[m.carton], dl = co.delivery;
        cm.status = 'sent'; cm.delivery = dl; cm.location = co.location; cm.updatedAt = stamp_(); setRow_('Cartons', cm._row, cm);
        co.status = 'packed'; co.delivery = ''; co.location = loc; co.updatedAt = stamp_(); setRow_('Cartons', co._row, co);
        exp = exp.map(x => x === m.carton ? o.carton : x); swaps.push({ here: o.carton, gone: m.carton, delivery: dl, name: m.name });
        log_(u.name, 'stock check swap', id, o.carton + ' here / ' + m.carton + ' delivered (' + dl + ')');
      });
      if (swaps.length) { k.expected = exp.join(' '); setRow_('Checks', k._row, k); }
    }
    const sm = checkSummary_(k, rows_('Cartons'), bmap_(), checkScans_(id));
    const text = ['🧊 *BEKU STOCK CHECK* – ' + loc, 'Counted by ' + tc_(u.name) + ' · ' + stamp_().slice(0, 16), '',
      (sm.missing.length || sm.odd.length ? '⚠️ ' : '✅ ') + '*' + sm.found + ' of ' + sm.expected + ' cartons found*', '']
      .concat(sm.products.map(p => (p.found === p.exp ? '✓ ' : '✗ ') + tc_(p.name) + ': ' + p.found + ' / ' + p.exp))
      .concat(swaps.length ? ['', '🔁 *Corrected (' + swaps.length + ')* – PowerPro took a different carton than the system picked:'].concat(swaps.map(w => '• ' + w.here + ' is here; ' + w.gone + ' was delivered (' + w.delivery + ')')) : [])
      .concat(sm.missing.length ? ['', '❌ *Missing (' + sm.missing.length + ')*'].concat(sm.missing.map(m => '• ' + m.carton + ' · ' + tc_(m.name))) : [])
      .concat(sm.odd.length ? ['', '⚠️ *Should not be here (' + sm.odd.length + ')*'].concat(sm.odd.map(o => '• ' + o.carton + ' · ' + (o.name === '?' ? 'unknown' : tc_(o.name)) + ' · system: ' + o.status + (o.delivery ? ' ' + o.delivery : ''))) : [])
      .concat(sm.expired.length ? ['', '📅 *Expired, take out (' + sm.expired.length + ')*'].concat(sm.expired.map(x => '• ' + x)) : [])
      .concat(note ? ['', 'Note: ' + clean_(note, 300)] : []).concat(['', 'Ref ' + id]).join('\n');
    k.status = 'done'; k.doneBy = u.name; k.doneAt = stamp_(); k.report = text; k.note = clean_(note || '', 300); setRow_('Checks', k._row, k);
    const queued = notify_('stockcheck', id, '', text, sm.missing.map(m => m.carton).join(' '), '');
    log_(u.name, 'stock check done', id, sm.found + '/' + sm.expected);
    const out = checkSummary_(k, rows_('Cartons'), bmap_(), checkScans_(id)); out.report = text; out.queued = queued; return out;
  } finally { lock.releaseLock(); }
}
function checkCancel(tok, id) {
  sbPullQ_(); FRESH_ = true;
  const u = user_(tok), k = rows_('Checks').find(x => x.id === id); if (!k || k.status !== 'open') throw new Error('Nothing to cancel.');
  k.status = 'cancelled'; k.doneBy = u.name; k.doneAt = stamp_(); setRow_('Checks', k._row, k); log_(u.name, 'stock check cancel', id, '');
  return checkStatus(tok);
}
/* manager only: a missing carton is written off as lost or damaged (leaves stock). */
function checkResolve(tok, id, cid, kind) {
  sbPullQ_(); FRESH_ = true;
  const u = user_(tok); if (!isMgr_(u)) throw new Error('Only a manager can write off a carton.');
  kind = kind === 'damaged' ? 'damaged' : kind === 'found' ? 'found' : 'lost';
  const lock = wlock_(); lock.waitLock(20000);
  try {
    const k = rows_('Checks').find(x => x.id === id); if (!k || k.status !== 'done') throw new Error('Finish the stock check first.');
    const c = rows_('Cartons').find(x => x.carton === cid); if (!c) throw new Error('Carton not found.');
    if (kind !== 'found') { if (c.status !== 'packed' && c.status !== 'picked') throw new Error('Carton is ' + c.status + ' now.'); c.status = kind; c.location = kind.toUpperCase() + ' (' + id + ')'; c.updatedAt = stamp_(); setRow_('Cartons', c._row, c); }
    const r = k.resolved ? JSON.parse(k.resolved) : {}; r[cid] = { kind: kind, by: u.name, at: stamp_() }; k.resolved = JSON.stringify(r); setRow_('Checks', k._row, k);
    log_(u.name, 'stock check ' + kind, id, cid);
    if (kind !== 'found') { const b = bmap_()[c.batch] || {}; notify_('writeoff', cid, '', '🗑️ *STOCK WRITE-OFF* – ' + kind.toUpperCase() + '\n' + cid + ' · ' + tc_(b.name || '') + ' · batch ' + c.batch + '\nStock check ' + id + ' · by ' + tc_(u.name), cid, c.batch, '', '', '', b.sku, b.ctype, -1); }
    return checkGet(tok, id);
  } finally { lock.releaseLock(); }
}

/* ---------- orders from the WhatsApp bot sheet (read only) ---------- */
function norm_(s) { return String(s || '').toUpperCase().replace(/[–—-]/g, ' ').replace(/[^A-Z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(); }
function skuFor_(name) {
  const n = norm_(name); if (!n) return '';
  const ex = CATALOG.find(p => norm_(p.name) === n); if (ex) return ex.sku;
  if (/INDIV/.test(n)) { const base = n.replace(/\s*(INDIVIDUAL(LY)?|INDIV)\s*/g, ' ').replace(/\s+/g, ' ').trim(), ind = CATALOG.filter(p => /INDIVIDUAL/.test(norm_(p.name)) && norm_(p.name).indexOf(base) >= 0); if (ind.length === 1) return ind[0].sku; }
  let part = CATALOG.filter(p => n.indexOf(norm_(p.name)) >= 0 || norm_(p.name).indexOf(n) >= 0);
  if (part.length > 1 && !/INDIV|RETAIL/.test(n)) { const nonInd = part.filter(p => !/INDIVIDUAL|RETAIL/.test(norm_(p.name))); if (nonInd.length) part = nonInd; }   // "Mango Vanilla" = the carton, not the individually packed one
  return part.length === 1 ? part[0].sku : '';
}
function isoOf_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, TZ, 'yyyy-MM-dd');
  const s = String(v || '').trim(); let m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(s); if (m) return m[3] + '-' + ('0' + m[1]).slice(-2) + '-' + ('0' + m[2]).slice(-2);
  m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s); return m ? m[0] : '';
}
/* "Name x N ctn; Name x N ctn" and "SAMPLE BOX: 1 x Name, 1 x Name" (pieces, not cartons) */
function parseItems_(txt) {
  return String(txt || '').split(/;|\n/).map(x => x.trim()).filter(Boolean).map(x => {
    const sb = /^sample\s*box\s*:?\s*(.*)$/i.exec(x);
    if (sb) return { name: 'Sample box', n: 1, sku: '', sample: true, detail: sb[1].trim() };
    const m = /^(.*?)\s*[x×]\s*(\d+)\s*(ctns?|cartons?|b\s*ctn|pcs?|pieces?)?\.?\s*$/i.exec(x); const name = m ? m[1].trim() : x;
    /* V142 (26 Dec, Cash Sales INV-2612034: 4 PCS of Santa + 4 PCS of Star were counted as 4 cartons each): a Bukku line in pieces ("x 4 pcs", bot v102+)
       is loose cake from an unpacked carton. It needs no carton, reserves nothing and is never "to make". */
    if (m && /^p/i.test(m[3] || '')) return { name: name, n: 0, pcs: +m[2], sku: skuFor_(name), loose: true };
    return { name: name, n: m ? +m[2] : 1, sku: skuFor_(name) };
  });
}
function addDays_(iso, n) { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function orders_() {
  if (MEMO_.orders) return MEMO_.orders;
  const ch = CacheService.getScriptCache(), hit = ch.get('orders_v1'); if (hit) return (MEMO_.orders = JSON.parse(hit));
  let out = [];
  try {
    const sh = SpreadsheetApp.openById(BOT_SS_ID).getSheetByName('Orders');
    const v = sh ? sh.getDataRange().getValues() : []; const h = (v[0] || []).map(x => String(x).trim().toLowerCase());
    const col = re => h.findIndex(x => re.test(x));
    const cInv = col(/invoice/), cName = col(/business name/), cItems = col(/items/), cDel = col(/delivery date/), cAddr = col(/delivery address/) >= 0 ? col(/delivery address/) : col(/address/), cBill = col(/billing/), cTo = col(/whatsapp/), cPay = col(/payment/), cDate = col(/^date$/),
      cNote = col(/^notes?$/), cSrc = col(/^source/), cSt = col(/^status$/), cRes = col(/bukku result/), cSub = col(/^subtotal/), cFee = col(/delivery fee/), cCur = col(/^currency/);   // V110 (12 Dec): invoice currency (MYR / SGD) written by the bot
    const cell = (r, c) => c >= 0 ? String(r[c] == null ? '' : r[c]).trim() : '';
    const num = (r, c) => c >= 0 ? (Number(String(r[c] == null ? '' : r[c]).replace(/[^\d.-]/g, '')) || 0) : 0;
    /* V100 (Alfred 11 Dec): the customer's WhatsApp group invite link (bot tab Groups, column 'Invite link', key = group id = Orders col B) */
    const GL = {}, GN = {}; try { const g = sh.getParent().getSheetByName('Groups'); if (g) { const gv = g.getDataRange().getValues(), gh = (gv[0] || []).map(x => String(x).trim().toLowerCase()), cl = gh.findIndex(x => /invite/.test(x)); if (cl >= 0) gv.slice(1).forEach(r => { const k = String(r[0] || '').trim(), l = String(r[cl] || '').trim(); if (k && /^https:\/\/chat\.whatsapp\.com\//.test(l)) GL[k] = l; if (k && gv[0] && /group name/i.test(String(gv[0][1]))) GN[k] = String(r[1] || '').trim(); }); } } catch (e) {}
    /* V101 (Alfred 11 Dec): the bot's answer to the app's 'paid' / 'draftEdit' jobs (tab BEKU packing, col I 'Error' = OK … / FAILED: …), shown in the app */
    const BR = {}; try { const b = sh.getParent().getSheetByName(BOT_TAB); const n = b ? b.getLastRow() : 0, from = Math.max(2, n - 300); if (n >= 2) b.getRange(from, 1, n - from + 1, 9).getValues().forEach(r => { const k = String(r[1]); if (k !== 'paid' && k !== 'draftEdit') return; const iv = String(r[2] || '').trim(), res = String(r[8] || '').trim(); if (!iv) return; BR[k + '|' + iv] = { at: r[0] instanceof Date ? Utilities.formatDate(r[0], 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm:ss') : String(r[0]).slice(0, 19), res: res.slice(0, 240) }; }); } catch (e) {}
    /* V108 (Alfred 12 Dec "pre fill if the customer send the reciept"): the bot reads a receipt posted in the customer's group into tab 'Receipt prefill'
       (A Received, E Invoice, F Amount, G Bank ref, H Receipt date, I Receipt time, J Payee OK, K Drive file id, L Drive link, M Checks, N Status NEW/USED, O From).
       The latest NEW row per invoice pre-fills Mark paid in the app; staff check it and confirm. */
    const PF = {}; try { const pz = sh.getParent().getSheetByName('Receipt prefill'); const n = pz ? pz.getLastRow() : 0, from = Math.max(2, n - 300);
      const tz = 'Asia/Kuala_Lumpur', st = x => String(x == null ? '' : x).trim();
      if (n >= 2) pz.getRange(from, 1, n - from + 1, 15).getValues().forEach(r => { const iv = st(r[4]).toUpperCase(); if (!/^INV-\d+/.test(iv) || !/^new/i.test(st(r[13])) || !st(r[10])) return;
        PF[iv] = { at: r[0] instanceof Date ? Utilities.formatDate(r[0], tz, 'yyyy-MM-dd HH:mm') : st(r[0]).slice(0, 16), amt: Number(st(r[5]).replace(/[^\d.-]/g, '')) || 0, ref: st(r[6]).slice(0, 60),
          date: r[7] instanceof Date ? Utilities.formatDate(r[7], tz, 'yyyy-MM-dd') : st(r[7]).slice(0, 20), time: r[8] instanceof Date ? Utilities.formatDate(r[8], tz, 'HH:mm') : st(r[8]).slice(0, 20),
          payee: st(r[9]).slice(0, 20), fileId: st(r[10]).slice(0, 120), link: st(r[11]).slice(0, 300), checks: st(r[12]).slice(0, 600), from: st(r[14]).slice(0, 60) }; }); } catch (e) {}
    if (cInv >= 0) out = v.slice(1).map(r => {
      const inv = cell(r, cInv), web = (/WEB ORDER\s+(BKW-[\w-]+)/i.exec(cell(r, cNote)) || [])[1] || '';
      const isWeb = /^web/i.test(cell(r, cSrc)) || !!web, st = cell(r, cSt), pay = cell(r, cPay);
      if (/^cancel/i.test(st) || /^cancel/i.test(cell(r, cRes))) return null;   // bot writes "Cancelled – draft removed in Bukku" in Bukku result
      if (isWeb && !/^paid/i.test(pay)) return null;   // website orders show only once paid (with or without a Bukku invoice no.)
      if (!inv && !web) return null;
      const hold = /production only after payment/i.test(cell(r, cNote)) && !/^paid/i.test(pay), draft = /^(draft in bukku|draft created)/i.test(cell(r, cRes));
      const its = parseItems_(cell(r, cItems));   // V142: loose pieces kept apart from cartons
      const res = cell(r, cRes), check = /^(draft created|held)/i.test(res) && /group|web/i.test(cell(r, cSrc));   // V99 (Alfred 11 Dec): bot-made drafts a checker looks at
      const custHold = /^held by customer/i.test(res);   // V137 (21 Dec, bot v82): the customer asked to hold the order; never released / sent until the bot takes it off
      return { hold: hold, draft: draft, check: check, custHold: custHold, note: check ? cell(r, cNote).slice(0, 1500) : '', res: check ? res.slice(0, 200) : '', amt: Math.round((num(r, cSub) + num(r, cFee)) * 100) / 100, link: GL[cell(r, cTo)] || '', gname: GN[cell(r, cTo)] || '', botPaid: inv ? BR['paid|' + inv] || null : null, botEdit: inv ? BR['draftEdit|' + inv] || null : null, cur: cell(r, cCur).toUpperCase().slice(0, 3), pre: inv && !/^paid/i.test(pay) ? PF[inv.toUpperCase()] || null : null, invoice: inv || web, web: web, isWeb: isWeb, customer: cell(r, cName), date: isoOf_(r[cDate]), deliveryDate: isoOf_(r[cDel]),
        address: cell(r, cAddr), billing: cell(r, cBill).slice(0, 400), group: cell(r, cTo), paid: pay, items: its.filter(i => !i.loose), loose: its.filter(i => i.loose).map(i => ({ name: i.name, sku: i.sku, pcs: i.pcs })), looseOnly: !its.some(i => !i.loose) && its.some(i => i.loose) };
    }).filter(Boolean);
  } catch (e) { out = []; }
  ch.put('orders_v1', JSON.stringify(out), 60);
  return (MEMO_.orders = out);
}
/* keep OPEN deliveries in step with the bot-sheet order (new items, edited quantities, voided/cancelled invoice). At most once a minute. Sent deliveries and ones with scanned cartons are never cancelled here. */
function cancelledKeys_() {
  const out = {};
  try {
    const sh = SpreadsheetApp.openById(BOT_SS_ID).getSheetByName('Orders'); if (!sh) return out;
    const v = sh.getDataRange().getValues(), h = (v[0] || []).map(x => String(x).trim().toLowerCase());
    const cInv = h.findIndex(x => /invoice/.test(x)), cSt = h.findIndex(x => /^status$/.test(x)), cNote = h.findIndex(x => /^notes?$/.test(x)), cRes = h.findIndex(x => /bukku result/.test(x));
    if (cInv < 0 || cSt < 0) return out;
    v.forEach(r => { if (cRes >= 0 && /^cancel/i.test(String(r[cRes] || '').trim())) r[cSt] = 'Cancelled'; });
    const live = {};
    v.slice(1).forEach(r => { if (!/^cancel/i.test(String(r[cSt] || '').trim())) { const k = String(r[cInv] || '').trim(); if (k) live[k] = 1; const w = (/WEB ORDER\s+(BKW-[\w-]+)/i.exec(String(cNote >= 0 ? r[cNote] : '')) || [])[1]; if (w) live[w] = 1; } });
    v.slice(1).forEach(r => { if (/^cancel/i.test(String(r[cSt] || '').trim())) { const k = String(r[cInv] || '').trim(); if (k && !live[k]) out[k] = 1; const w = (/WEB ORDER\s+(BKW-[\w-]+)/i.exec(String(cNote >= 0 ? r[cNote] : '')) || [])[1]; if (w && !live[w]) out[w] = 1; } });
  } catch (e) {}
  return out;
}
/* V90 (Alfred 9 Dec): sometimes an invoice is voided and a new one opened (or Bukku renumbers it). An open delivery whose invoice is no
   longer a live order moves to the new invoice when the same customer has exactly one new order with the same items and no delivery yet
   (dates within 7 days). Confirmation, picked cartons and PowerPro release stay; nothing is cancelled and no second order is made.
   If it was already released, PowerPro gets the new number (release text + the new invoice PDF via the bot). */
function relink_() {
  const was = FRESH_; FRESH_ = true;
  try { relinkRun_(); } finally { FRESH_ = was; }
}
function relinkRun_() {
  const ds = rows_('Deliveries').filter(d => d.status !== 'cancelled'), os = orders_();
  const has = k => ds.some(x => String(x.invoice || x.ref) === k);
  const cu = s => String(s || '').trim().toUpperCase();
  const sigOf = a => JSON.stringify((a || []).filter(i => !i.sample).map(i => (i.sku || cu(i.name)) + 'x' + (+i.n || 0)).sort());
  const far = (a, b) => !!(a && b) && Math.abs(new Date(a) - new Date(b)) > 7 * 864e5;
  ds.filter(d => d.status === 'open' && !d.parent && !d.bulk && /^INV-/i.test(String(d.invoice || d.ref))).forEach(d => {
    const old = String(d.invoice || d.ref);
    if (os.some(o => o.invoice === old || (o.web && o.web === old))) return;
    let need = []; try { need = JSON.parse(d.need || '[]'); } catch (e) {}
    if (!need.length) return;
    const c = os.filter(o => /^INV-/i.test(o.invoice) && o.invoice !== old && !has(o.invoice) && cu(o.customer) === cu(d.customer) && sigOf(o.items) === sigOf(need) && !far(o.deliveryDate, isoOf_(d.deliveryDate)));
    if (c.length !== 1) return;
    const o = c[0];
    d.invoice = o.invoice; if (!d.ref || d.ref === old) d.ref = o.invoice; setRow_('Deliveries', d._row, d); ds.push({ invoice: o.invoice });
    log_('system', 'delivery moved to new invoice', d.id, old + ' → ' + o.invoice);
    if (d.releasedAt && dispatchLive_()) notify_('dispatch', o.invoice, d.customer, '🔁 *INVOICE NUMBER CHANGED* – ' + old + ' is now *' + o.invoice + '*\nCustomer: *' + d.customer + '*\n\nSame delivery, same cartons. Please write ' + o.invoice + ' on the delivery photo.', '', '', '', '', d.group || '');
  });
}
function syncDeliveries_() {
  const ch = CacheService.getScriptCache(); if (ch.get('dsync')) return;
  ch.put('dsync', '1', 45);
  try { relink_(); } catch (e) { try { log_('system', 'relink failed', '', String(e && e.message || e)); } catch (x) {} }
  const was = FRESH_; FRESH_ = true;
  try {
    const ds = rows_('Deliveries').filter(d => d.status === 'open' && (d.invoice || d.ref)); if (!ds.length) return;
    const canc = cancelledKeys_(), os = orders_(), cs = rows_('Cartons'), allD = rows_('Deliveries');
    ds.forEach(d => {
      const key = String(d.invoice || d.ref), picked = cs.some(c => c.delivery === d.id && (c.status === 'picked' || c.status === 'sent'));
      /* V138 (21 Dec, Otto Space INV-2612033 split by the bot into one invoice per date): a lot ("INV-… L1") goes with its parent's invoice. Lots already at PowerPro stay (PowerPro must be told). */
      const par = d.parent ? allD.find(x => x.id === d.parent) : null, pkey = par ? String(par.invoice || par.ref) : '';
      if (par && pkey && canc[pkey] && !d.releasedAt) { if (!picked) { d.status = 'cancelled'; d.sentBy = 'system'; d.sentAt = stamp_(); setRow_('Deliveries', d._row, d); log_('system', 'delivery cancelled (order cancelled/void)', d.id, key + ' (invoice ' + pkey + ')'); } return; }
      if (canc[key]) { if (!picked) { d.status = 'cancelled'; d.sentBy = 'system'; d.sentAt = stamp_(); setRow_('Deliveries', d._row, d); log_('system', 'delivery cancelled (order cancelled/void)', d.id, key); } return; }
      const o = os.find(x => x.invoice === key || (x.web && x.web === key)); if (!o) return;
      /* V142: an invoice billed in pieces only (loose cake from an unpacked carton) needs no carton: its open delivery closes as delivered, nothing taken from stock */
      if (o.looseOnly && !picked && !d.parent && !d.bulk && !d.releasedAt) {
        const at = stamp_(), what = o.loose.map(i => i.pcs + ' pcs ' + i.name).join(', ');
        d.status = 'sent'; d.sentBy = 'system'; d.sentAt = at; d.deliveredBy = 'system'; d.deliveredAt = at; d.cartons = 0;
        d.deliveredNote = clean_('Sold loose (pieces, not cartons): ' + what + '. No stock taken.', 300); setRow_('Deliveries', d._row, d);
        log_('system', 'closed no stock', d.id, key + ' · billed in pieces: ' + what); return;
      }
      const nu = JSON.stringify(o.items);
      let old = []; try { old = d.need ? JSON.parse(d.need) : []; } catch (e) {}
      const sig = a => JSON.stringify((a || []).map(i => [String(i.name || ''), +i.n || 0, i.sku || '', !!i.sample, i.detail || '']));
      const manDate = /^manual/.test(String(d.dateOk || '')), dateChg = !!o.deliveryDate && !manDate && String(d.deliveryDate) !== o.deliveryDate;
      /* V141 (21 Dec, Alfred: "when customer ask for deliver to dif location, should be able to do it. billing and delivery address"): an open order's delivery
         address follows the bot's Orders col F (it was only copied when the order was made). A staff change in the app waits up to 3 days for the bot to copy it. */
      if (o.address && String(o.address) !== String(d.address || '') && d.status === 'open' && !addrWait_(d, o.address)) {
        const was0 = String(d.address || ''); d.address = o.address; setRow_('Deliveries', d._row, d);
        log_('system', d.releasedAt && was0 ? 'address changed after release' : 'address updated from order', d.id, key + (was0 ? ' (was: ' + was0.slice(0, 120) + ')' : ''));
      }
      if (sig(old) !== sig(o.items) || dateChg) {
        const oldDate = String(d.deliveryDate || '');
        d.need = nu; if (dateChg) { d.deliveryDate = o.deliveryDate; if (d.confirmedAt) d.dateOk = 'auto ' + stamp_(); } if (o.customer) d.customer = o.customer;
        if (d.confirmedAt) { try { d.plan = JSON.stringify((planAll_(rows_('Deliveries'), cs, bmap_()).per[d.id]) || []); } catch (e) {} }
        setRow_('Deliveries', d._row, d); log_('system', 'delivery updated from order', d.id, key + (oldDate !== d.deliveryDate ? ' date ' + oldDate + ' → ' + d.deliveryDate : '') + ' items changed');
      }
    });
    /* V141: a lot ("INV-… L1") takes its parent's delivery address unless staff set one for the lot itself */
    rows_('Deliveries').filter(d => d.status === 'open' && d.parent).forEach(d => { const p = rows_('Deliveries').find(x => x.id === d.parent);
      if (p && p.address && String(p.address) !== String(d.address || '') && !addrWait_(d, p.address, true)) { const was0 = String(d.address || ''); d.address = p.address; setRow_('Deliveries', d._row, d);
        log_('system', d.releasedAt && was0 ? 'address changed after release' : 'address updated from order', d.id, String(d.ref || '') + (was0 ? ' (was: ' + was0.slice(0, 120) + ')' : '')); } });
  } catch (e) { try { log_('system', 'sync failed', '', String(e && e.message || e)); } catch (x) {} }
  finally { FRESH_ = was; }
}
/* orders still to send: delivery date from 3 days ago onward (or no date), not already sent */
/* an invoice in the order list = a confirmed order: open + confirm its delivery automatically (stock is reserved, the rest goes on To make). Once a minute. */
function autoConfirm_(tok) {
  const ch = CacheService.getScriptCache(); if (ch.get('aconf')) return;
  ch.put('aconf', '1', 40);
  try { relink_(); } catch (e) {}   // V90: move a voided/renumbered invoice's delivery before making a new one
  try {
    const ds = rows_('Deliveries').filter(d => d.status !== 'cancelled'), cut = addDays_(todayIso_(), -3);
    orders_().filter(o => !o.deliveryDate || o.deliveryDate >= cut).forEach(o => {
      const d = ds.find(x => { const k = String(x.invoice || x.ref); return k === o.invoice || (o.web && k === o.web); });
      if (d && (d.confirmedAt || d.status !== 'open')) return;
      if (!o.items.length || o.hold || o.draft) return;   // a Bukku DRAFT waits on the Orders page for the stock check + Confirm (mark Ready)
      try { orderConfirm(tok, o.invoice); } catch (e) { log_('system', 'auto-confirm failed', o.invoice, String(e && e.message || e)); }
    });
  } catch (e) {}
}
function ordersToPack(tok) {
  const me = user_(tok), mgr = isMgr_(me); syncDeliveries_(); autoConfirm_(tok); dateBackfill_(); release_(); proofs_();
  const ds = rows_('Deliveries').filter(d => d.status !== 'cancelled'), cut = addDays_(todayIso_(), -3), cs = rows_('Cartons'), out = [];
  let PL = { per: {} }; try { PL = whPlan_(); } catch (e) {}
  const OPEN = {}; ds.forEach(x => { if (x.status === 'open') OPEN[String(x.invoice || x.ref)] = 1; });
  const ORD = orders_(), LIVE = dispatchLive_();
  const why = d => { if (!d || !d.confirmedAt || d.status !== 'open' || d.releasedAt || d.bulk) return ''; const p = PL.per[d.id] || {}; if (p.source !== 'wh') return ''; try { return relTry_(d, PL, LIVE, false, ds, ORD, false); } catch (e) { return ''; } };
  const mk = (o, d, over) => {
    const got = d ? cs.filter(c => c.delivery === d.id && (c.status === 'picked' || c.status === 'sent')).length : 0, items = over && over.items || o.items;
    return Object.assign({ invoice: o.invoice, web: o.web, isWeb: o.isWeb, customer: o.customer, deliveryDate: o.deliveryDate, ddDmy: o.deliveryDate ? dmy_(o.deliveryDate) : '', items: items,
      need: items.filter(i => !i.sample).reduce((a, i) => a + i.n, 0), samples: items.filter(i => i.sample).length, confirmed: !!(d && d.confirmedAt), packed: !!(d && d.packedAt), got: got, delivery: d ? d.id : '', status: d ? d.status : 'new', pay: mgr ? (/^paid/i.test(String(o.paid || '')) ? 'paid' : /^(cancel|refund)/i.test(String(o.paid || '')) ? 'void' : 'unpaid') : '', ship: d && d.confirmedAt && d.status === 'open' ? (function () { const p = PL.per[d.id] || {}; return { src: p.source || '', whReady: !!p.whReady, hqReady: !!p.hqReady, released: !!d.releasedAt, at: d.releasedAt ? String(d.releasedAt).slice(0, 16) : '' }; })() : null, why: why(d) }, over && over.f || {});
  };
  orders_().filter(o => (!o.looseOnly || OPEN[o.invoice]) && (!o.deliveryDate || o.deliveryDate >= cut || OPEN[o.invoice] || (o.web && OPEN[o.web]))).forEach(o => {   // V142: pieces-only bills are not packed
    const d = ds.find(x => !x.parent && (() => { const k = String(x.invoice || x.ref); return k === o.invoice || (o.web && k === o.web); })());
    if (d && d.bulk) {   // bulk order: show each confirmed lot instead of the whole order
      ds.filter(l => l.parent === d.id).forEach(l => { const dd = isoOf_(l.deliveryDate); out.push(mk(o, l, { items: needOf_(l).map(i => ({ name: i.name, n: +i.n || 0, sku: i.sku })), f: { invoice: l.ref, web: '', deliveryDate: dd, ddDmy: dd ? dmy_(dd) : '' } })); });
      return;
    }
    out.push(mk(o, d));
  });
  return out.filter(o => o.status !== 'sent').sort((a, b) => (a.deliveryDate || '9').localeCompare(b.deliveryDate || '9'));
}
/* V131 (18 Dec): the next free D number, read straight from the sheet (never a cached copy), skipping any number already used */
function newDelId_() {
  SpreadsheetApp.flush(); const sh = sheet_('Deliveries'), last = sh.getLastRow();
  const have = {}; (last >= 2 ? sh.getRange(2, 1, last - 1, 1).getValues() : []).forEach(r => { have[String(r[0])] = 1; });
  const pre = 'D' + todayIso_().slice(2).replace(/-/g, '') + '-'; let n = Object.keys(have).filter(k => k.indexOf(pre) === 0).length + 1, id;
  do { id = pre + ('0' + n).slice(-2); n++; } while (have[id]);
  return id;
}
/* V131: rows with the same key (e.g. two deliveries D261216-01) made Supabase refuse the whole tab on every copy (error 21000), so screens
   went stale. Keep the first row of each key and log the repeat (at most once an hour per tab). */
function sbUniq_(tab, m, rows) {
  const seen = {}, dup = [], out = rows.filter(r => { const k = String(r[m.k]); if (seen[k]) { dup.push(k); return false; } seen[k] = 1; return true; });
  if (dup.length) try { const ch = CacheService.getScriptCache(), ck = 'sbdup_' + tab; if (!ch.get(ck)) { ch.put(ck, '1', 3600); log_('system', 'sync duplicate', tab, dup.join(' ').slice(0, 300)); } } catch (e) {}
  return out;
}
/* V131 one-time (18 Dec, Alfred "FIX ALL"): remove the second, empty copy of each repeated delivery number (keeps the row with the most filled cells) */
function fixDupDeliveries() {
  const lock = wlock_(); lock.waitLock(20000); const done = [];
  try {
    const sh = sheet_('Deliveries'), v = sh.getDataRange().getValues(), by = {};
    for (let r = 1; r < v.length; r++) { const id = String(v[r][0] || ''); if (id) (by[id] = by[id] || []).push(r); }
    const del = [];
    Object.keys(by).forEach(id => { const rs = by[id]; if (rs.length < 2) return;
      const fill = r => v[r].filter(x => String(x) !== '').length, keep = rs.slice().sort((a, b) => fill(b) - fill(a) || a - b)[0];
      rs.forEach(r => { if (r !== keep) { del.push(r); done.push(id + ' row ' + (r + 1) + ' (kept row ' + (keep + 1) + ')'); } }); });
    del.sort((a, b) => b - a).forEach(r => sh.deleteRow(r + 1));
    dropRows_('Deliveries');
    if (done.length) log_('ALFRED (via Claude)', 'duplicate delivery removed', '', done.join('; '));
  } finally { lock.releaseLock(); }
  const res = sbSync();
  Logger.log('FIXDUP ' + JSON.stringify(done) + ' SYNC ' + JSON.stringify(res));
  return done;
}
function deliveryFromOrder(tok, invoice) {
  FRESH_ = true;
  const u = user_(tok); invoice = clean_(invoice, 40);
  const lotD = rows_('Deliveries').find(x => x.parent && x.status !== 'cancelled' && String(x.ref) === invoice); if (lotD) return deliveryGet(tok, lotD.id);
  const o = orders_().find(x => x.invoice === invoice || (x.web && x.web === invoice)); if (!o) throw new Error('Order ' + invoice + ' not found in the order list.');
  invoice = o.invoice;
  const lock = wlock_(); lock.waitLock(20000);
  try {
    delete MEMO_.Deliveries;   // V131 (18 Dec): a second tap read the list before the first one saved, so it made the same D number again
    const ex = rows_('Deliveries').find(x => x.status !== 'cancelled' && (String(x.invoice || x.ref) === invoice || (o.web && String(x.invoice || x.ref) === o.web)));
    if (ex) return deliveryGet(tok, ex.id);
    const id = newDelId_();
    sheet_('Deliveries'); dropRows_('Deliveries');
    sheet_('Deliveries').appendRow([id, o.customer, invoice, 'open', 0, u.name, stamp_(), '', '', '', invoice, o.deliveryDate, o.address, o.group, JSON.stringify(o.items)]);
    log_(u.name, 'delivery from order', id, invoice);
    return deliveryGet(tok, id);
  } finally { lock.releaseLock(); }
}
/* queue a message for the BEKU ORDER staff group. The WhatsApp bot (its own 5-min trigger) posts rows whose "Sent at" is empty, then fills Sent at / Error. */
function notify_(kind, ref, customer, text, cartons, batches, photo, custText, custGroup, sku, ctype, qty) {
  try {
    const ss = SpreadsheetApp.openById(BOT_SS_ID); let sh = ss.getSheetByName(BOT_TAB);
    const H = ['Queued', 'Kind', 'Invoice / batch', 'Customer', 'Message', 'Cartons', 'Batches', 'Sent at', 'Error', 'Photo', 'Customer message', 'Customer group', 'Customer sent at', 'SKU', 'Carton type', 'Qty'];
    if (!sh) { sh = ss.insertSheet(BOT_TAB); sh.appendRow(H); sh.setFrozenRows(1); }
    else {
      if (sh.getMaxColumns() < H.length) sh.insertColumnsAfter(sh.getMaxColumns(), H.length - sh.getMaxColumns());
      H.forEach((h, i) => { if (i >= 9 && String(sh.getRange(1, i + 1).getValue()) !== h) sh.getRange(1, i + 1).setValue(h); });
    }
    if (/^(dispatch|bukku do|date|ready)$/.test(kind)) {   // never queue the same release twice within 2 minutes (two taps / two page loads at the same moment)
      const n = sh.getLastRow(), from = Math.max(2, n - 25), v = n >= 2 ? sh.getRange(from, 1, n - from + 1, 5).getValues() : [], now = Date.now();
      if (v.some(r => String(r[1]) === kind && String(r[2]) === String(ref) && String(r[4]) === String(text) && Math.abs(now - new Date(r[0]).getTime()) < 120000)) return true;
    }
    sh.appendRow([stamp_(), kind, ref, customer || '', text, cartons || '', batches || '', '', '', photo || '', custText || '', custGroup || '', '', sku || '', ctype || '', qty === undefined || qty === '' ? '' : qty]);
    return true;
  } catch (e) { try { log_('system', 'notify failed', ref, String(e && e.message || e)); } catch (x) {} return false; }
}

/* ---------- PowerPro warehouse: source per order, release, proof of delivery ---------- */
/* Orders are served in delivery-date order. Source: Warehouse if it holds every item (whole invoice, no 2nd delivery) → else HQ if HQ covers it → else To make. d.source (wh|hq|make) overrides. */
function whPlan_() {
  const cs = rows_('Cartons'), bs = bmap_(), today = todayIso_(), sup = { wh: {}, hq: {} };
  cs.forEach(c => { const b = bs[c.batch]; if (c.status !== 'packed' || !b || b.status === 'cancelled' || String(b.bestBefore) < today) return; const k = isWh_(locName_(c.location)) ? 'wh' : 'hq'; sup[k][b.sku] = (sup[k][b.sku] || 0) + 1; });
  const open = rows_('Deliveries').filter(d => d.status === 'open' && d.confirmedAt && d.need && !d.bulk).sort((a, b) => (isoOf_(a.deliveryDate) || '9').localeCompare(isoOf_(b.deliveryDate) || '9') || String(a.confirmedAt).localeCompare(String(b.confirmedAt)));
  const per = {};
  open.forEach(d => {
    let need = []; try { need = JSON.parse(d.need).filter(i => !i.sample); } catch (e) {}
    const picked = need.some(i => cs.some(c => c.delivery === d.id && c.status === 'picked'));
    const covers = k => need.length && need.every(i => i.sku && (sup[k][i.sku] || 0) >= (+i.n || 0));
    const whCov = !!covers('wh'), hqCov = !!covers('hq') || picked;
    let src = String(d.source || ''), auto = !src;
    if (d.releasedAt) src = 'wh'; else if (!src) src = covers('wh') ? 'wh' : (picked || covers('hq')) ? 'hq' : 'make';
    if (src === 'wh' || src === 'hq') need.forEach(i => { if (i.sku) sup[src][i.sku] = Math.max(0, (sup[src][i.sku] || 0) - (+i.n || 0)); });
    per[d.id] = { source: src, auto: auto, whReady: whCov || !!d.releasedAt, hqReady: hqCov, released: !!d.releasedAt };
  });
  return { per: per, free: sup };
}
function dispatchLive_() { return props_().getProperty('DISPATCH_LIVE') === 'yes'; }
function setDispatchLive(tok, on) { const u = user_(tok); props_().setProperty('DISPATCH_LIVE', on ? 'yes' : 'no'); REL_CHG_ = true; log_(u.name, 'dispatch live', '', on ? 'yes' : 'no'); return { live: !!on }; }
function dispatchText_(d, need) {
  const bs = bmap_(), cs = rows_('Cartons').filter(c => c.status === 'packed' && isWh_(locName_(c.location))), lines = [], stick = [];
  need.forEach(i => {
    const mine = cs.filter(c => (bs[c.batch] || {}).sku === i.sku), hasSt = mine.some(c => c.sticker || isOld_(bs[c.batch]));
    lines.push('☐ ' + (i.sku ? '[' + i.sku + '] ' : '') + tc_(i.name) + ' × ' + i.n + ' ctn' + (hasSt ? ' (take the one with sticker first)' : '')); if (hasSt) stick.push(tc_(i.name));
  });
  /* V123 (Alfred 15 Dec: "Can send early if we get to confirm early. Just mark the delivery date"): the delivery date is the second line, in bold, always;
     a release that goes before 6 PM the day before says so, so PowerPro keeps it until that date. */
  const dd = isoOf_(d.deliveryDate), early = dd && (todayIso_() < addDays_(dd, -1) || (todayIso_() === addDays_(dd, -1) && +Utilities.formatDate(new Date(), TZ, 'H') < 18));
  const when = dd ? '🗓️ *DELIVER ON: ' + Utilities.formatDate(new Date(dd + 'T12:00:00+08:00'), TZ, 'EEE d MMM yyyy').toUpperCase() + '*' + (early ? '\n⚠️ Sent early: please keep it and deliver on this date, not before.' : '') : '🗓️ *DELIVER ON: date to be confirmed*';
  return ['📦 *DELIVERY ORDER* – ' + (d.invoice || d.ref), when, '', 'Customer: *' + d.customer + '*' + (d.address ? '\nAddress: ' + d.address : ''), '', 'Pick list (all from the warehouse, one delivery):'].concat(lines)
    .concat(stick.length ? ['', 'Old stock has a sticker – same item, take the stickered carton first.'] : []).concat(['', 'Please send the delivery photo here with the invoice number ' + (d.invoice || d.ref) + '.']).join('\n');
}
/* when the warehouse holds the whole invoice → release once (message to the PowerPro group). Held as a draft until Alfred switches dispatch live. */
/* release rule per customer: paid = only after the invoice is paid (default) · credit = credit terms, no payment needed · manual = never automatic, only the Send from PowerPro button */
const RULE_NAMES = { paid: 'Paid first', credit: 'Credit terms', manual: 'Manual only' };
function rules_() { try { return JSON.parse(props_().getProperty('REL_RULES') || '{}') || {}; } catch (e) { return {}; } }
function custRule_(c) { const r = rules_()[String(c || '').trim().toUpperCase()]; return RULE_NAMES[r] ? r : 'paid'; }
function ruleSet(tok, customer, rule) {
  const u = user_(tok); if (!isMgr_(u)) throw new Error('Only a manager can change a customer rule.');
  customer = String(customer || '').trim().toUpperCase(); if (!customer) throw new Error('Customer missing.');
  const R = rules_(); if (!RULE_NAMES[rule] || rule === 'paid') delete R[customer]; else R[customer] = rule;
  props_().setProperty('REL_RULES', JSON.stringify(R)); REL_CHG_ = true; log_(u.name, 'release rule', customer, rule || 'paid'); CacheService.getScriptCache().remove('rel'); release_(); return { customer: customer, rule: custRule_(customer) };
}
/* why can this delivery not go to PowerPro yet? '' = it can (and, when do is true, it is released now). force = the Send from PowerPro button (also for Manual-only customers). */
function relTry_(d, pl, live, force, all, orders, doIt) {
  if (d.releasedAt) return 'Already released to PowerPro.';
  if (!d.confirmedAt || !d.need) return 'The order is not confirmed yet.';
  { const p0 = d.parent ? all.find(x => x.id === d.parent) : null, k0 = String(p0 ? p0.invoice || '' : d.invoice || d.ref), o0 = (orders || []).find(x => x.invoice === k0 || (x.web && x.web === k0));
    if (o0 && o0.custHold) return 'On hold: the customer asked to wait. It does not go to PowerPro or out of HQ until the hold is taken off in the bot.'; }   // V137 (21 Dec, bot v82 "HELD by customer")
  const dd = isoOf_(d.deliveryDate);
  if (!force) {   // part 1 (Alfred 8 Dec): no separate date confirm. Automatic release from 6 PM the day before delivery (at once if the date is today or past).
    /* V136 (Alfred 19 Dec, Vintage Coffee INV-2612032: "order paid and confirm but not released" / "should be released to powerpro for delivery already"):
       an order with no delivery date no longer waits. It is released as soon as it is paid and PowerPro holds it, for the next working day (Mon-Fri). */
    if (dd) {
    const eve = addDays_(dd, -1), td = todayIso_(), hr = +Utilities.formatDate(new Date(), TZ, 'H');
    if (td < eve || (td === eve && hr < 18)) return 'Goes to PowerPro automatically ' + (td === eve ? 'today' : dmy_(eve)) + ' at 6 PM.';
    }
  }
  const rule = custRule_(d.customer);
  if (rule === 'manual' && !force) return 'Rule for this customer: manual only (use the Send from PowerPro button).';
  const p = pl.per[d.id]; if (!p || p.source !== 'wh' || !p.whReady) return 'PowerPro does not hold all of this delivery yet.';
  const par = d.parent ? all.find(x => x.id === d.parent) : null;
  if (par && par.bulk === 'split') {
    const sibs = all.filter(x => x.parent === d.parent && x.status !== 'cancelled');
    const ready = x => { const q = pl.per[x.id]; return !!x.releasedAt || !!(q && ((q.source === 'wh' && q.whReady) || (q.source === 'hq' && q.hqReady))); };
    if (sibs.length < 2 || !sibs.every(ready)) return 'Waiting: the other part of this split order is not ready yet (nothing leaves early).';
  }
  if (rule !== 'credit' && !(force && relMgr_)) { const pk = String(par ? par.invoice || '' : d.invoice || d.ref); const o = orders.find(x => x.invoice === pk || (x.web && x.web === pk)); if (!o || !(/^(paid|bank credit seen)/i.test(String(o.paid || '')) || paidQ_(pk, o))) return 'Not paid yet (this customer pays first).'; /* 8 Dec: bot v52 "Bank credit seen" = Hong Leong credit matched to exactly one unpaid invoice */ }
  if (!doIt) return '';
  let need = []; try { need = JSON.parse(d.need).filter(i => !i.sample); } catch (e) {}
  if (!isoOf_(d.deliveryDate)) { d.deliveryDate = nextWorkDay_(); d.dateOk = 'auto ' + stamp_() + ' (no date, released when paid)'; }   // V136
  const text = dispatchText_(d, need);
  d.releasedAt = stamp_(); d.source = 'wh'; setRow_('Deliveries', d._row, d);
  notify_(live ? 'dispatch' : 'dispatch draft', d.invoice || d.ref, d.customer, text, '', '', '', '', d.group || '');
  if (live && d.parent) notify_('bukku do', d.invoice || d.ref, d.customer, need.map(i => (i.sku || tc_(i.name)) + ' x ' + i.n).join('; '), need.reduce((t, i) => t + (+i.n || 0), 0));   // V89 (Alfred 9 Dec): a new Bukku DO only for a split / lot delivery. A whole order goes with the invoice's own delivery note (same INV number), sent by the bot.
  log_(force ? user_name_ : 'system', 'release to PowerPro' + (live ? '' : ' (draft)'), d.id, d.invoice || d.ref);
  return '';
}
/* V136 (Alfred 19 Dec "the paid still delay on the update. please make it fast and accurate"): Mark paid in the app (Log 'paid queued') counts as paid
   right away for the PowerPro release, unless the bot refused that payment afterwards (tab BEKU packing 'FAILED'). The bot still records it in Bukku. */
function paidQ_(inv, o) {
  inv = String(inv || '').toUpperCase(); if (!/^INV-\d+/.test(inv)) return false;
  const L = rows_('Log').filter(l => l.action === 'paid queued' && String(l.ref).toUpperCase() === inv); if (!L.length) return false;
  const last = String(L[L.length - 1].at || '').slice(0, 16), bp = o && o.botPaid;
  return !(bp && /^FAILED/i.test(String(bp.res || '')) && String(bp.at || '') >= last);
}
function nextWorkDay_() { let d = addDays_(todayIso_(), 1); while ([0, 6].indexOf(new Date(d + 'T00:00:00Z').getUTCDay()) >= 0) d = addDays_(d, 1); return d; }   // no Saturday / Sunday delivery
/* V92 (11 Dec): release rules + the PowerPro messages switch, copied to Supabase config 'rel' so the Orders / order / PowerPro pages can be read from Supabase */
let REL_CHG_ = false;
function relJson_() { return JSON.stringify({ rules: rules_(), live: dispatchLive_() }); }
let user_name_ = 'system', relMgr_ = false;   // V89 (Alfred 9 Dec): a manager's Send from PowerPro button may release before payment
/* when the warehouse holds the whole invoice (or, for a split order, both parts are ready) → release once (message to the PowerPro group). Held as a draft until Alfred switches dispatch live. */
function release_() {
  const ch = CacheService.getScriptCache(); if (ch.get('rel')) return; ch.put('rel', '1', 30);
  const was = FRESH_; FRESH_ = true;
  try {
    const pl = whPlan_(), live = dispatchLive_(), all = rows_('Deliveries'), ords = orders_();
    all.filter(d => d.status === 'open' && d.confirmedAt && d.need && !d.releasedAt && !d.bulk).forEach(d => { relTry_(d, pl, live, false, all, ords, true); });
  } catch (e) { try { log_('system', 'release failed', '', String(e && e.message || e)); } catch (x) {} }
  finally { FRESH_ = was; }
}
/* manager switches an order's source (wh | hq | make | '' = automatic). Not after release. */
function orderSource(tok, id, src) {
  FRESH_ = true; const u = user_(tok), d = rows_('Deliveries').find(x => x.id === id); if (!d) throw new Error('Delivery not found.');
  if (d.releasedAt) throw new Error('Already released to PowerPro.');
  src = /^(wh|hq|make)$/.test(src) ? src : ''; d.source = src; setRow_('Deliveries', d._row, d); log_(u.name, 'order source', id, src || 'auto'); release_(); return { id: id, source: src };
}
/* The order is confirmed but the customer may not have fixed the delivery date yet: stock stays reserved, nothing goes to PowerPro until the date is confirmed. */
/* Pick & send date picker: the manager/staff fixes the delivery date the customer agreed. It counts as confirmed, and the order-list sync no longer overwrites it. */
function dateSet(tok, id, date) {
  FRESH_ = true; const u = user_(tok), d = rows_('Deliveries').find(x => x.id === id); if (!d) throw new Error('Delivery not found.');
  if (d.releasedAt || d.status !== 'open') throw new Error('Already released / sent.');
  date = isoOf_(date); if (!date) throw new Error('Pick a valid date.');
  const old = isoOf_(d.deliveryDate); d.deliveryDate = date; d.dateOk = 'manual ' + stamp_(); setRow_('Deliveries', d._row, d);
  log_(u.name, 'date set', id, (d.invoice || d.ref || '') + ' ' + old + ' → ' + date);
  if (!d.parent && old !== date && /^(INV-\d+|BKW-)/i.test(String(d.invoice || d.ref || ''))) notify_('date', d.invoice || d.ref, d.customer, date);
  CacheService.getScriptCache().remove('rel'); release_();
  return { id: id, deliveryDate: date, dateOk: true };
}
/* V141: staff picked another delivery address for this order: keep it while the bot has not copied it to Orders col F (3 days; a lot keeps its own for good) */
function addrWait_(d, botAddr, lot) {
  try { const L = rows_('Log').filter(x => String(x.ref) === String(d.id) && x.action === 'address set'); const l = L[L.length - 1]; if (!l) return false;
    if (lot) return true; const t = Date.parse(String(l.at).replace(' ', 'T') + '+08:00'); return String(d.address || '') !== String(botAddr || '') && Date.now() - t < 3 * 864e5; } catch (e) { return false; }
}
function addressSet(tok, id, addr) {
  FRESH_ = true; const u = user_(tok); if (!isMgr_(u) && !/sales|customer|front|foh/.test(String(u.role || '')) && ['CHONG ZHENG TONG'].indexOf(String(u.name || '').trim().toUpperCase()) < 0) throw new Error('Managers only.');
  const d = rows_('Deliveries').find(x => x.id === id); if (!d) throw new Error('Delivery not found.');
  if (d.status !== 'open') throw new Error('Already sent.');
  const a = String(addr || '').replace(/\s+\n/g, '\n').trim().slice(0, 500); if (a.length < 8) throw new Error('Type the full delivery address.');
  const old = String(d.address || ''); if (a === old) return { id: id, address: a };
  d.address = a; setRow_('Deliveries', d._row, d);
  log_(u.name, 'address set', id, (d.invoice || d.ref || '') + ' → ' + a.slice(0, 200));
  if (!d.parent && /^INV-\d+/i.test(String(d.invoice || d.ref || ''))) notify_('address', d.invoice || d.ref, d.customer, a);
  return { id: id, address: a, released: !!d.releasedAt };
}
/* once: open, confirmed orders that already carry a delivery date count as date-confirmed (Alfred 2 Dec: an order with a date is released without an extra tap) */
function dateBackfill_() {
  const pr = props_(); if (pr.getProperty('DATEOK_BF')) return; pr.setProperty('DATEOK_BF', '1');
  try { rows_('Deliveries').filter(d => d.status === 'open' && d.confirmedAt && !d.releasedAt && !d.dateOk && isoOf_(d.deliveryDate)).forEach(d => { d.dateOk = 'auto ' + stamp_(); setRow_('Deliveries', d._row, d); log_('system', 'date auto-confirmed (backfill)', d.id, d.invoice || d.ref || ''); }); } catch (e) {}
}
function dateConfirm(tok, id, on) {
  FRESH_ = true; const u = user_(tok), d = rows_('Deliveries').find(x => x.id === id); if (!d) throw new Error('Delivery not found.');
  if (d.releasedAt) throw new Error('Already released to PowerPro.');
  d.dateOk = on === false ? '' : stamp_(); setRow_('Deliveries', d._row, d); log_(u.name, on === false ? 'date unconfirmed' : 'date confirmed', id, d.deliveryDate ? String(d.deliveryDate) : ''); CacheService.getScriptCache().remove('rel'); release_(); return { id: id, dateOk: !!d.dateOk };
}
/* the Send from PowerPro button: releases now if every rule allows it, otherwise says exactly what is missing */
/* manager: take a release back (wrong date, sent by mistake). The order goes back to "date not confirmed"; picking the date again releases it again. */
function releaseUndo(tok, id) {
  FRESH_ = true; const u = user_(tok); if (!isMgr_(u)) throw new Error('Managers only.');
  const d = rows_('Deliveries').find(x => x.id === id); if (!d) throw new Error('Delivery not found.');
  if (!d.releasedAt || d.status !== 'open') throw new Error('This order is not waiting at PowerPro.');
  d.releasedAt = ''; d.source = ''; d.dateOk = ''; setRow_('Deliveries', d._row, d);
  log_(u.name, 'release undone', id, (d.invoice || d.ref || '') + ' date ' + isoOf_(d.deliveryDate)); CacheService.getScriptCache().remove('rel');
  return { ok: true };
}
/* was the last release of this delivery only a draft (group messages were off)? */
function relDraft_(id) {
  try { const L = rows_('Log').filter(x => String(x.ref) === String(id) && /^(release to PowerPro|resend release)/.test(String(x.action))); const last = L[L.length - 1]; return !!last && /\(draft\)/.test(String(last.action)); } catch (e) { return false; }
}
/* re-send the release message to the PowerPro group for an order that was released while messages were off (draft only) */
/* manager confirms the order (stock checked): ask the bot to mark the Bukku invoice Ready. Packing never calls Bukku itself. */
function readyAt_(id) { try { const L = rows_('Log').filter(x => String(x.ref) === String(id) && x.action === 'ready queued'); const l = L[L.length - 1]; return l ? String(l.at || '').slice(0, 16) : ''; } catch (e) { return ''; } }
function readyQueue(tok, id) {
  FRESH_ = true; const u = user_(tok); if (!isMgr_(u)) throw new Error('Managers only.');
  const d = rows_('Deliveries').find(x => x.id === id); if (!d) throw new Error('Delivery not found.');
  if (d.status !== 'open' || d.releasedAt) throw new Error('This order is already released or sent.');
  const inv = String(d.invoice || d.ref || ''); if (!/^INV-\d+/i.test(inv)) throw new Error('Only Bukku invoices (INV-…) can be marked Ready.');
  notify_('ready', inv, d.customer, 'Mark invoice ' + inv + ' as Ready in Bukku (stock checked and confirmed in the packing app by ' + u.name + ').');
  log_(u.name, 'ready queued', id, inv);
  return { ok: true, at: stamp_().slice(0, 16) };
}
function resendRelease(tok, id) {
  FRESH_ = true; const u = user_(tok), d = rows_('Deliveries').find(x => x.id === id); if (!d) throw new Error('Delivery not found.');
  if (!d.releasedAt || d.status !== 'open') throw new Error('This order is not waiting at PowerPro.');
  if (!dispatchLive_()) throw new Error('Tick "Send release messages to the PowerPro group" on the PowerPro stock page first.');
  if (!relDraft_(id)) throw new Error('The release message was already sent to the group.');
  let need = []; try { need = JSON.parse(d.need).filter(i => !i.sample); } catch (e) {}
  notify_('dispatch', d.invoice || d.ref, d.customer, dispatchText_(d, need), '', '', '', '', d.group || '');
  if (d.parent) notify_('bukku do', d.invoice || d.ref, d.customer, need.map(i => (i.sku || tc_(i.name)) + ' x ' + i.n).join('; '), need.reduce((t, i) => t + (+i.n || 0), 0));   // V89: split / lot only
  log_(u.name, 'resend release (live)', id, d.invoice || d.ref); return { ok: true };
}
function sendFromWh(tok, id) {
  FRESH_ = true; const u = user_(tok), d = rows_('Deliveries').find(x => x.id === id); if (!d) throw new Error('Delivery not found.');
  if (!d.releasedAt && d.source !== 'wh') { const q = whPlan_().per[id]; if (q && q.whReady) { d.source = 'wh'; setRow_('Deliveries', d._row, d); } }   // only switch to PowerPro when PowerPro really holds it all
  const lock = wlock_(); lock.waitLock(20000);
  try {
    user_name_ = u.name; relMgr_ = isMgr_(u); const all = rows_('Deliveries'), dd = all.find(x => x.id === id);
    const why = relTry_(dd, whPlan_(), dispatchLive_(), true, all, orders_(), true);
    return { ok: !why, why: why, live: dispatchLive_() };
  } finally { user_name_ = 'system'; relMgr_ = false; lock.releaseLock(); }
}
/* split plan for one open delivery: PowerPro first, HQ for the rest. Only when neither place holds all of it alone and the two together do. */
function splitPlan_(d, pl) {
  if (d.releasedAt || d.status !== 'open' || !d.confirmedAt || d.bulk || d.parent) return { ok: false, why: '' };
  let all = []; try { all = JSON.parse(d.need || '[]'); } catch (e) {}
  if (all.some(i => i.sample)) return { ok: false, why: 'Has sample lines, cannot split.' };
  const need = all.filter(i => i.sku && (+i.n || 0) > 0), p = pl.per[d.id] || {}, free = { wh: Object.assign({}, pl.free.wh), hq: Object.assign({}, pl.free.hq) };
  if (p.source === 'wh' || p.source === 'hq') need.forEach(i => { free[p.source][i.sku] = (free[p.source][i.sku] || 0) + (+i.n || 0); });
  if (!need.length) return { ok: false, why: '' };
  const cov = k => need.every(i => (free[k][i.sku] || 0) >= (+i.n || 0));
  if (cov('wh') || cov('hq')) return { ok: false, why: '' };
  const wh = [], hq = [];
  for (const i of need) { const n = +i.n || 0, w = Math.min(n, free.wh[i.sku] || 0), h = n - w; if (h > (free.hq[i.sku] || 0)) return { ok: false, why: 'Not enough stock between PowerPro and HQ: part is still to make.' }; if (w) wh.push({ sku: i.sku, n: w, name: tc_(i.name) }); if (h) hq.push({ sku: i.sku, n: h, name: tc_(i.name) }); }
  if (!wh.length || !hq.length) return { ok: false, why: '' };
  return { ok: true, wh: wh, hq: hq };
}
function orderSplit(tok, id) {
  FRESH_ = true; const u = user_(tok), d = rows_('Deliveries').find(x => x.id === id); if (!d) throw new Error('Delivery not found.');
  const sp = splitPlan_(d, whPlan_()); if (!sp.ok) throw new Error(sp.why || 'No split needed: one place can send all of it.');
  if (rows_('Cartons').some(c => c.delivery === id && c.status === 'picked')) throw new Error('Cartons are already picked for this order. Unpick them first.');
  if (!isoOf_(d.deliveryDate)) throw new Error('Set the delivery date on the order first.');
  d.bulk = 'split'; setRow_('Deliveries', d._row, d);
  let a, b;
  try { a = lotAdd(tok, id, d.deliveryDate, sp.wh.map(i => ({ sku: i.sku, n: i.n }))); b = lotAdd(tok, id, d.deliveryDate, sp.hq.map(i => ({ sku: i.sku, n: i.n }))); }
  catch (e) { FRESH_ = true; rows_('Deliveries').filter(l => l.parent === id && l.status !== 'cancelled').forEach(l => { l.status = 'cancelled'; setRow_('Deliveries', l._row, l); }); const pd = rows_('Deliveries').find(x => x.id === id); pd.bulk = ''; setRow_('Deliveries', pd._row, pd); throw e; }
  FRESH_ = true; [[a.id, 'wh'], [b.id, 'hq']].forEach(x => { const l = rows_('Deliveries').find(y => y.id === x[0]); if (l) { l.source = x[1]; setRow_('Deliveries', l._row, l); } });
  log_(u.name, 'order split', id, a.ref + ' PowerPro · ' + b.ref + ' HQ'); CacheService.getScriptCache().remove('rel'); release_();
  return { a: a.ref, b: b.ref };
}
function orderUnsplit(tok, id) {
  FRESH_ = true; const u = user_(tok), d = rows_('Deliveries').find(x => x.id === id); if (!d || d.bulk !== 'split') throw new Error('This order is not split.');
  const lots = rows_('Deliveries').filter(l => l.parent === id && l.status !== 'cancelled');
  if (lots.some(l => l.releasedAt || l.status !== 'open')) throw new Error('A part is already released or sent, cannot undo.');
  if (rows_('Cartons').some(c => lots.some(l => l.id === c.delivery) && c.status === 'picked')) throw new Error('Cartons are picked for a part. Unpick them first.');
  lots.forEach(l => { l.status = 'cancelled'; l.sentBy = u.name; l.sentAt = stamp_(); setRow_('Deliveries', l._row, l); });
  d.bulk = ''; setRow_('Deliveries', d._row, d); log_(u.name, 'order unsplit', id, d.invoice || d.ref); CacheService.getScriptCache().remove('rel'); release_(); return { id: id };
}
/* ---- bulk orders: one invoice, the customer confirms later how many go on which date. Each confirmed lot is its own delivery (ref "INV-… L1"). ---- */
function needOf_(d) { try { return JSON.parse(d.need || '[]').filter(i => !i.sample); } catch (e) { return []; } }
function bulkInfo_(d, all) {
  const lots = all.filter(l => l.parent === d.id && l.status !== 'cancelled'), items = needOf_(d);
  const used = {}; lots.forEach(l => needOf_(l).forEach(i => { used[i.sku] = (used[i.sku] || 0) + (+i.n || 0); }));
  return { id: d.id, invoice: d.invoice || d.ref, customer: d.customer,
    items: items.map(i => ({ sku: i.sku, name: tc_(i.name), n: +i.n || 0, scheduled: used[i.sku] || 0, left: Math.max(0, (+i.n || 0) - (used[i.sku] || 0)) })),
    lots: lots.map(l => ({ id: l.id, ref: l.ref, date: l.deliveryDate ? dmy_(isoOf_(l.deliveryDate)) : '', released: !!l.releasedAt, sent: l.status === 'sent', items: needOf_(l).map(i => ({ name: tc_(i.name), n: +i.n || 0 })) })) };
}
function bulkSet(tok, id, on) {
  FRESH_ = true; const u = user_(tok), d = rows_('Deliveries').find(x => x.id === id); if (!d) throw new Error('Delivery not found.');
  if (d.parent) throw new Error('This is a lot, not an order.');
  if (on) {
    if (d.releasedAt || d.status !== 'open') throw new Error('This order is already sent.');
    if (rows_('Cartons').some(c => c.delivery === id && c.status === 'picked')) throw new Error('Cartons are already picked for this order. Unpick them first.');
    d.bulk = 'yes';
  } else {
    if (rows_('Deliveries').some(l => l.parent === id && l.status !== 'cancelled')) throw new Error('Cancel the lots first.');
    d.bulk = '';
  }
  setRow_('Deliveries', d._row, d); log_(u.name, on ? 'bulk on' : 'bulk off', id, d.invoice || d.ref); return { id: id, bulk: !!d.bulk };
}
function lotAdd(tok, parentId, date, items) {
  FRESH_ = true; const u = user_(tok), lock = wlock_(); lock.waitLock(20000);
  try {
    const par = rows_('Deliveries').find(x => x.id === parentId); if (!par || !par.bulk) throw new Error('Mark the order as a bulk order first.');
    date = isoOf_(date); if (!date) throw new Error('Pick the delivery date the customer confirmed.');
    const all = rows_('Deliveries'), info = bulkInfo_(par, all), take = [];
    (items || []).forEach(it => { const n = Math.floor(+it.n || 0); if (n <= 0) return; const l = info.items.find(x => x.sku === it.sku); if (!l) throw new Error('Not in this order: ' + it.sku); if (n > l.left) throw new Error(l.name + ': only ' + l.left + ' left to schedule.'); const src = needOf_(par).find(x => x.sku === it.sku); take.push({ name: src.name, n: n, sku: it.sku }); });
    if (!take.length) throw new Error('Enter how many cartons go on this date.');
    const nLot = all.filter(l => l.parent === parentId).length + 1, ref = String(par.invoice || par.ref) + ' L' + nLot;
    const id = newDelId_();
    const o = { id: id, customer: par.customer, ref: ref, status: 'open', cartons: 0, createdBy: u.name, createdAt: stamp_(), invoice: '', deliveryDate: date, address: par.address, group: par.group, need: JSON.stringify(take), parent: parentId };
    sheet_('Deliveries'); dropRows_('Deliveries'); sheet_('Deliveries').appendRow(HEAD.Deliveries.map(k => o[k] === undefined ? '' : o[k]));
    log_(u.name, 'lot add', id, ref + ' ' + date);
    FRESH_ = true; deliveryConfirm(tok, id);
    const d = rows_('Deliveries').find(x => x.id === id); d.dateOk = stamp_(); setRow_('Deliveries', d._row, d);
    CacheService.getScriptCache().remove('rel'); release_();
    return { id: id, ref: ref };
  } finally { lock.releaseLock(); }
}
function lotCancel(tok, id) {
  FRESH_ = true; const u = user_(tok), d = rows_('Deliveries').find(x => x.id === id); if (!d || !d.parent) throw new Error('Lot not found.');
  if (d.releasedAt || d.status !== 'open') throw new Error('This lot is already released.');
  if (rows_('Cartons').some(c => c.delivery === id && c.status === 'picked')) throw new Error('Cartons are picked for this lot. Unpick them first.');
  d.status = 'cancelled'; d.sentBy = u.name; d.sentAt = stamp_(); setRow_('Deliveries', d._row, d); log_(u.name, 'lot cancel', id, d.ref); return { id: id };
}
/* Photos PowerPro send to their group are saved by the bot on tab "PowerPro proofs" (Received at | Invoice | Photo link | Sender | Processed). Each one marks that invoice Delivered. */
/* V91 (Alfred 10 Dec: "should have all the picture"). PowerPro sends several photos per delivery (signed invoice + each carton).
   The bot saves every group photo in Drive folder "BEKU PowerPro delivery photos"; a delivery's proof is now ALL images saved there within
   10 minutes of the matched photo that no other delivery already uses. Deliveries.proof = links separated by spaces. */
const PP_FOLDER_ = '1lNgDLoOFbHjSVGIqf5W-8Mm1r2FAPVfj';
function proofIds_(s) { const out = []; String(s || '').split(/\s+/).forEach(u => { const m = /\/d\/([\w-]{10,})/.exec(u) || /[?&]id=([\w-]{10,})/.exec(u); if (m && out.indexOf(m[1]) < 0) out.push(m[1]); }); return out; }
function proofBurst_(proof, d, all) {
  const ids = proofIds_(proof); if (!ids.length) return proof;
  const used = {}; (all || rows_('Deliveries')).forEach(x => { if (x.id !== d.id) proofIds_(x.proof).forEach(i => { used[i] = 1; }); });
  const keep = ids.slice();
  try {
    const t0 = DriveApp.getFileById(ids[0]).getDateCreated().getTime();
    let fo; try { fo = DriveApp.getFolderById(PP_FOLDER_); } catch (e) { const it = DriveApp.getFoldersByName('BEKU PowerPro delivery photos'); fo = it.hasNext() ? it.next() : null; }
    /* V137 (21 Dec, Vintage Coffee INV-2612032: "marked as delivered, but the img is incomplete"): PowerPro's 10:01 drop had no invoice no. and two releases were
       open (the other due 23 Dec), so only the 13:31 photos naming the invoice were filed. When every other open release is due after today, unused photos taken
       today since this order was released are this order's too (max 12 photos in all). */
    const td = todayIso_(), day = String(Utilities.formatDate(new Date(t0), TZ, 'yyyy-MM-dd')), rel = d.releasedAt ? new Date(String(d.releasedAt).replace(' ', 'T') + '+08:00').getTime() : 0;
    const alone = day === td && rel && !(all || rows_('Deliveries')).some(x => x.id !== d.id && x.status === 'open' && x.releasedAt && !(isoOf_(x.deliveryDate) > td));
    if (fo) { const fs = fo.getFiles(), near = [];
      while (fs.hasNext()) { const f = fs.next(); if (!/^image\//.test(f.getMimeType())) continue; const t = f.getDateCreated().getTime(); if (used[f.getId()]) continue;
        if (Math.abs(t - t0) <= 10 * 60000 || (alone && t >= rel && t <= t0 + 10 * 60000 && Utilities.formatDate(new Date(t), TZ, 'yyyy-MM-dd') === td)) near.push([t, f.getId()]); }
      near.sort((a, b) => a[0] - b[0]).forEach(x => { if (keep.indexOf(x[1]) < 0 && keep.length < 12) keep.push(x[1]); }); }
  } catch (e) {}
  return keep.map(i => 'https://drive.google.com/file/d/' + i + '/view').join(' ');
}
function proofBackfill_() {
  const pr = props_(); if (pr.getProperty('PROOF_BURST_BF')) return; pr.setProperty('PROOF_BURST_BF', '1');
  try { const all = rows_('Deliveries'); all.filter(d => d.status === 'sent' && d.proof && proofIds_(d.proof).length === 1).forEach(d => { const p = proofBurst_(d.proof, d, all); if (p !== d.proof) { d.proof = p; setRow_('Deliveries', d._row, d); log_('system', 'delivery photos added', d.id, proofIds_(p).length + ' photos'); } }); } catch (e) {}
}
/* V133 (18 Dec, SC261217-01): PowerPro pulls a released order's cartons aside before delivery, so a PowerPro stock check done after the release
   does not count them. When that order is delivered, those not-counted cartons of the right product are the ones that left: take them first,
   so the records name the real cartons (IMIAOU INV-2612023 took 4 other carton numbers on 18 Dec). */
/* V133: carton numbers that can be read on PowerPro's delivery photos (the sticker prints the carton number under the QR). Only numbers read in full. */
function proofCartons_(cell) {
  const ids = proofIds_(cell).slice(0, 10), key = props_().getProperty('ANTHROPIC_KEY'); if (!ids.length || !key) return [];
  try {
    const content = []; let tot = 0; ids.forEach((id, k) => { try { const b = DriveApp.getFileById(id).getBlob(), by = b.getBytes(); if (by.length > 3500000 || tot + by.length > 20000000) return; tot += by.length;
      content.push({ type: 'text', text: 'Photo ' + (k + 1) + ':' }, { type: 'image', source: { type: 'base64', media_type: /png/i.test(b.getContentType() || '') ? 'image/png' : 'image/jpeg', data: Utilities.base64Encode(by) } }); } catch (e) {} });
    if (!content.length) return [];
    content.push({ type: 'text', text: 'Reply with the JSON only.' });
    const sys = 'These are delivery photos from a warehouse (invoice, cartons, opened boxes). BEKU cartons carry a white sticker with a QR code and a printed carton number such as PG119-261204-A-10 or SSB209FFPL-261208-A-08 ' +
      '(product code, dash, 6-digit date, dash, one letter, dash, 2-3 digit carton number). List every carton number you can read IN FULL on a sticker. Never guess a digit: if any part is unreadable, leave that one out. ' +
      'Do not list invoice numbers or product SKUs like BK-PG-119. Reply with JSON only: {"cartons": ["..."]}. None readable: {"cartons": []}.';
    const txt = claudeAsk_(key, { model: props_().getProperty('PHOTO_CLAUDE_MODEL') || CLAUDE_MODEL_DEFAULT_, max_tokens: 2000, output_config: { effort: 'medium' }, system: sys, messages: [{ role: 'user', content: content }] });
    const m = txt.match(/\{[\s\S]*\}/); if (!m) return [];
    const out = []; (JSON.parse(m[0]).cartons || []).forEach(x => { const c = String(x || '').toUpperCase().replace(/\s+/g, ''); if (/^[A-Z][A-Z0-9]*-\d{6}-[A-Z]-\d{2,3}$/.test(c) && out.indexOf(c) < 0) out.push(c); });
    return out;
  } catch (e) { try { log_('system', 'proof read failed', '', String(e && e.message || e).slice(0, 200)); } catch (x) {} return []; }
}
function tsS_(x) { return x instanceof Date ? Utilities.formatDate(x, TZ, 'yyyy-MM-dd HH:mm:ss') : String(x || ''); }
function aside_(d) {
  const out = {}; try {
    const rel = tsS_(d.releasedAt); if (!rel) return out;
    const ks = rows_('Checks').filter(k => k.status === 'done' && isWh_(locName_(k.location)) && tsS_(k.startedAt) >= rel).sort((a, b) => tsS_(b.doneAt).localeCompare(tsS_(a.doneAt)));
    if (!ks.length) return out; const k = ks[0], seen = {}; let rs = {}; try { rs = JSON.parse(k.resolved || '{}'); } catch (e) {}
    rows_('CheckScans').forEach(x => { if (x.check === k.id && x.verdict !== 'removed') seen[x.carton] = 1; });
    String(k.expected || '').split(' ').filter(Boolean).forEach(c => { if (!seen[c] && !rs[c]) out[c] = 1; });
  } catch (e) {} return out;
}
const PROOF_STAFF_ = /^(alfred|joscelyn|haizul|chaleur|beku)\b/i;   // V142: senders that are our own team, not PowerPro
function proofs_() {
  const ch = CacheService.getScriptCache(); if (ch.get('proofs')) return; ch.put('proofs', '1', 45);
  const was = FRESH_; FRESH_ = true;
  try {
    try { proofBackfill_(); } catch (e) {}
    const sh = SpreadsheetApp.openById(BOT_SS_ID).getSheetByName('PowerPro proofs'); if (!sh) return;
    const v = sh.getDataRange().getValues(), h = (v[0] || []).map(x => String(x).trim().toLowerCase()), col = re => h.findIndex(x => re.test(x));
    const cInv = col(/invoice/), cPh = col(/photo|link/), cAt = col(/received|time|date/), cPr = col(/processed/), cSd = col(/sender/); if (cInv < 0 || cPr < 0) return;
    const bs = bmap_();
    for (let r = 1; r < v.length; r++) {
      if (String(v[r][cPr] || '').trim()) continue;
      const key = String(v[r][cInv] || '').trim(); if (!key) continue;
      const mark = t => sh.getRange(r + 1, cPr + 1).setValue(t);
      const km = /(INV-\d+|BKW-[\w-]+)(?:\s*(?:L|LOT)\s*(\d+))?/i.exec(key), kInv = km ? km[1].toUpperCase() : key.toUpperCase(), kLot = km && km[2] ? km[2] : '';
      const alls = rows_('Deliveries').filter(x => x.status !== 'cancelled' && !x.bulk);
      let d;
      if (kLot) d = alls.find(x => String(x.ref).toUpperCase() === kInv + ' L' + kLot);
      else { const c = alls.filter(x => (x.parent ? String((rows_('Deliveries').find(p => p.id === x.parent) || {}).invoice || '').toUpperCase() === kInv : String(x.invoice || x.ref).toUpperCase() === kInv)); const rel = c.filter(x => x.parent && x.status === 'open' && x.releasedAt); d = c.length === 1 ? c[0] : rel.length === 1 ? rel[0] : null; if (!d && c.length > 1) { mark('which lot? ask for ' + kInv + ' L1/L2…'); continue; } }
      if (!d) { mark('no matching invoice'); continue; }
      /* V135 (18 Dec, Fascination INV-2611021): the handwritten plan on the invoice ("18/12 Lychee 7ctn, 23/12 Lychee 6ctn Vanilla 4ctn") was read as
         two deliveries, and the 23 Dec lot was closed on 18 Dec. A photo for a lot whose delivery date is after today is held: nothing is taken,
         the managers' Home card shows it, and a manager marks it delivered by hand if it really went early. */
      /* V142 (26 Dec, Fo Guang Shan INV-2612042 D261226-01, due Sun 27 Dec): a picture Alfred posted in the PowerPro group on the 26th ("I'll send this one myself")
         closed the whole order with 42 cartons. Now ANY order due after today is held (not only lots), and so is a picture from our own team
         (sender Alfred / Joscelyn / Haizul / Chaleur / BEKU): a manager marks it delivered by hand if it really went. */
      const own = PROOF_STAFF_.test(String(cSd >= 0 ? v[r][cSd] : '').trim());
      if (d.status !== 'sent' && (own || (isoOf_(d.deliveryDate) && isoOf_(d.deliveryDate) > todayIso_()))) {
        if (!String(sh.getRange(r + 1, cPr + 1).getValue() || '').trim()) { mark('held: ' + (d.ref || d.id) + (own ? ' · picture from our own team (' + String(v[r][cSd]).slice(0, 30) + '), not PowerPro' : ' is due ' + dmy_(isoOf_(d.deliveryDate)) + ', not today')); log_('system', 'delivery photo held', d.id, (d.ref || '') + ' due ' + isoOf_(d.deliveryDate) + ' · photo ' + String(v[r][cAt] || '').slice(0, 16)); }
        continue;
      }
      if (d.status === 'sent') { const add = proofIds_(v[r][cPh]).filter(i => proofIds_(d.proof).indexOf(i) < 0); if (add.length && d.sentBy === 'PowerPro') { d.proof = (String(d.proof || '') + ' ' + add.map(i => 'https://drive.google.com/file/d/' + i + '/view').join(' ')).trim(); setRow_('Deliveries', d._row, d); mark('photo added'); } else mark('already delivered'); continue; }   // V91: a later photo for the same invoice is added
      /* V134 (review): reading the photos can take a minute. Only one run works on an order at a time (10 minutes), the photos read are the whole
         burst PowerPro sent, and the order and cartons are read again under the lock after the read, so two runs can never take stock twice. */
      const gk = 'pfr_' + d.id; if (ch.get(gk)) continue; ch.put(gk, '1', 600);
      const burst = proofBurst_(String(v[r][cPh] || ''), d, alls), seenIds = proofCartons_(burst), idd = [], offP = [];
      const lock = wlock_(); lock.waitLock(25000);
      let got = [], short = [], at = '', nId = 0;
      try {
      delete MEMO_.Deliveries; delete MEMO_.Cartons;
      if (String(sh.getRange(r + 1, cPr + 1).getValue() || '').trim()) continue;
      d = rows_('Deliveries').find(x => x.id === d.id); if (!d || d.status === 'cancelled') { mark('no matching invoice'); continue; }
      if (d.status === 'sent') { mark('already delivered'); continue; }
      let need = []; try { need = JSON.parse(d.need || '[]').filter(i => !i.sample); } catch (e) {}
      const all0 = rows_('Cartons'), cs = all0.filter(c => c.status === 'packed' && isWh_(locName_(c.location)) && bs[c.batch] && bs[c.batch].status !== 'cancelled');
      const asd = aside_(d);   // V133: cartons PowerPro set aside for this order (not counted at a check after the release) go first
      /* V133 (Alfred 18 Dec: "u try to read from the delivered photos ... those we couldn't we just leave it as carton id unidentified"):
         carton numbers readable on PowerPro's photos are the ones that left; the rest are taken by product (set aside, stickered, oldest) and counted as not identified. */
      need.forEach(i => { let n = +i.n || 0; seenIds.forEach(id => { if (n <= 0) return; const c = cs.find(x => x.carton === id && bs[x.batch].sku === i.sku && got.indexOf(x) < 0); if (c) { got.push(c); idd.push(c.carton); n--; } }); i._left = n; });
      need.forEach(i => {
        const pool = cs.filter(c => bs[c.batch].sku === i.sku && got.indexOf(c) < 0).sort((a, b) => ((asd[b.carton] ? 1 : 0) - (asd[a.carton] ? 1 : 0)) || ((b.sticker ? 1 : 0) - (a.sticker ? 1 : 0)) || ((isOld_(bs[b.batch]) ? 1 : 0) - (isOld_(bs[a.batch]) ? 1 : 0)) || String(bs[a.batch].made).localeCompare(String(bs[b.batch].made)) || String(a.carton).localeCompare(String(b.carton)));
        const want = i._left == null ? (+i.n || 0) : i._left; const take = pool.slice(0, want); take.forEach(c => got.push(c)); if (take.length < want) short.push(tc_(i.name) + ' short ' + (want - take.length));
      });
      got.forEach(c => { c.status = 'sent'; c.delivery = d.id; c.location = d.customer; c.updatedAt = stamp_(); setRow_('Cartons', c._row, c); });
      seenIds.forEach(id => { if (idd.indexOf(id) < 0) offP.push(id); });   // on a photo but not this order's product in warehouse stock (other order's carton, already recorded out, misread)
      at = stamp_(); nId = got.length - idd.length;
      const idNote = (idd.length ? 'Carton no. read from the photos: ' + idd.join(' ') + '. ' : '') + (nId ? nId + ' carton no. not identified (not on the photos): stock taken by product, set-aside / stickered / oldest first.' : '');
      d.status = 'sent'; d.sentBy = 'PowerPro'; d.sentAt = at; d.deliveredBy = 'PowerPro'; d.deliveredAt = at; d.deliveredNote = clean_((short.length ? 'Stock short: ' + short.join(', ') + '. ' : '') + idNote, 300);
      d.proof = burst; d.packedAt = d.packedAt || at; d.cartons = got.length; setRow_('Deliveries', d._row, d);
      log_('PowerPro', 'delivered (photo)', d.id, got.length + ' cartons' + (short.length ? ' · ' + short.join(', ') : '') + (idd.length ? ' · read on photos: ' + idd.join(' ') : '') + (offP.length ? ' · on photos but not taken: ' + offP.join(' ') : ''));
      mark('done ' + got.length + ' cartons' + (short.length ? ' · ' + short.join(', ') : ''));
      } finally { lock.releaseLock(); ch.remove(gk); }
      notify_('delivered', d.invoice || d.ref, d.customer, ['🏁 *DELIVERED* – ' + (d.invoice || d.ref), 'Customer: *' + d.customer + '*', 'By PowerPro · ' + at.slice(0, 16), got.length + ' cartons taken from the warehouse' + (idd.length ? ' (' + idd.length + ' carton no. read from the photos' + (nId ? ', ' + nId + ' not identified' : '') + ')' : ' (carton no. not identified on the photos)')].concat(short.length ? ['⚠️ ' + short.join(', ')] : []).concat(d.proof ? ['Photos (' + (proofIds_(d.proof).length || 1) + '): https://chaleurpatisserie-ops.github.io/chaleur-app/beku.html#send/' + encodeURIComponent(d.id)] : [])   /* V111 (Alfred 12 Dec): one link to the order's Delivery proof in the app, not one Drive link per photo */.join('\n'), got.map(c => c.carton).join(' '), '', d.proof || '', '', d.group || '');
    }
  } catch (e) { try { log_('system', 'proofs failed', '', String(e && e.message || e)); } catch (x) {} }
  finally { FRESH_ = was; }
}
/* old stock (> 30 days after production) at the warehouse that still needs a sticker */
function stickerList(tok) {
  user_(tok); const bs = bmap_();
  const list = rows_('Cartons').filter(c => c.status === 'packed' && isWh_(locName_(c.location)) && isOld_(bs[c.batch]) && !c.sticker).map(c => ({ carton: c.carton, name: tc_(bs[c.batch].name), ctype: bs[c.batch].ctype, made: dmy_(isoOf_(bs[c.batch].made)), bb: dmy_(String(bs[c.batch].bestBefore)) })).sort((a, b) => a.name.localeCompare(b.name) || a.carton.localeCompare(b.carton));
  return { list: list };
}
function stickerDone(tok, ids) {
  FRESH_ = true; const u = user_(tok); const set = {}; (ids || []).forEach(x => { set[String(x).toUpperCase()] = 1; });
  let n = 0; rows_('Cartons').forEach(c => { if (set[c.carton] && !c.sticker) { c.sticker = stamp_(); setRow_('Cartons', c._row, c); n++; } });
  log_(u.name, 'sticker marked', '', n + ' cartons'); return { marked: n };
}
function whOverview(tok) {
  user_(tok); const st = locStock_(WH), pl = whPlan_(), all = rows_('Deliveries'), ds = all.filter(d => d.status === 'open' && d.confirmedAt && d.need && !d.bulk);
  return { address: WH_ADDR, loc: WH, live: dispatchLive_(), stock: st.map(l => ({ sku: l.sku, name: tc_(l.name), ctype: l.ctype, n: l.n, old: l.old, stickered: l.stickered })), total: st.reduce((a, l) => a + l.n, 0),
    bulk: all.filter(d => d.bulk === 'yes' && d.status === 'open').map(d => bulkInfo_(d, all)), rules: RULE_NAMES,
    orders: ds.map(d => { const p = pl.per[d.id] || {}; const sp = splitPlan_(d, pl), why = d.releasedAt ? '' : relTry_(d, pl, false, true, all, orders_(), false), par = d.parent ? all.find(x => x.id === d.parent) : null; return { rule: custRule_(d.customer), why: why, split: par && par.bulk === 'split' ? par.id : '', canSplit: !!sp.ok, splitText: sp.ok ? 'PowerPro: ' + sp.wh.map(i => i.n + '× ' + i.name).join(', ') + ' · HQ: ' + sp.hq.map(i => i.n + '× ' + i.name).join(', ') : sp.why || '', bulkable: !d.parent && !d.releasedAt, lot: !!d.parent, id: d.id, invoice: d.invoice || d.ref, customer: d.customer, date: d.deliveryDate ? dmy_(isoOf_(d.deliveryDate)) : '', dateIso: isoOf_(d.deliveryDate) || '', source: p.source || '', auto: !!p.auto, released: !!d.releasedAt, whReady: !!p.whReady, dateOk: !!d.dateOk, paid: (function () { const o = orders_().find(x => x.invoice === String(d.invoice || d.ref)); return !!(o && /^paid/i.test(String(o.paid || ''))); })() }; }) };
}

/* ---------- deliveries (pick & send) ---------- */
function deliveryInfo_(d, cs, bs) {
  const mine = cs.filter(c => c.delivery === d.id && (c.status === 'picked' || c.status === 'sent'));
  const lines = {};
  mine.forEach(c => { const b = bs[c.batch] || {}; const k = b.sku + '|' + b.ctype; if (!lines[k]) lines[k] = { sku: b.sku, name: b.name, ctype: b.ctype, n: 0, cartons: [] }; lines[k].n++; lines[k].cartons.push({ carton: c.carton, batch: c.batch, bestBefore: dmy_(String(b.bestBefore || '')) }); });
  let need = []; try { need = d.need ? JSON.parse(d.need) : []; } catch (e) { need = []; }
  const samples = need.filter(i => i.sample).map(i => ({ name: i.name, detail: i.detail || '' })); need = need.filter(i => !i.sample);
  need = need.map(i => ({ name: i.name, sku: i.sku, n: +i.n || 0, got: mine.filter(c => i.sku && (bs[c.batch] || {}).sku === i.sku).length }));
  const extra = mine.filter(c => need.length && !need.some(i => i.sku && (bs[c.batch] || {}).sku === i.sku)).map(c => c.carton);
  const complete = need.length ? need.every(i => i.got === i.n) && !extra.length : true;
  return { id: d.id, customer: d.customer, ref: d.ref, invoice: d.invoice || '', deliveryDate: d.deliveryDate ? isoOf_(d.deliveryDate) : '', ddDmy: d.deliveryDate && isoOf_(d.deliveryDate) ? dmy_(isoOf_(d.deliveryDate)) : '', address: d.address || '',
    status: d.status, createdBy: d.createdBy, createdAt: d.createdAt, sentBy: d.sentBy, sentAt: d.sentAt, note: d.note, count: mine.length, need: need, samples: samples, extra: extra, complete: complete, photo: !!d.photo, photoBy: d.photoBy || '', photoAt: d.photoAt ? String(d.photoAt) : '', confirmedBy: d.confirmedBy || '', confirmedAt: d.confirmedAt ? String(d.confirmedAt) : '', packedAt: d.packedAt ? String(d.packedAt) : '', deliveredBy: d.deliveredBy || '', deliveredAt: d.deliveredAt ? String(d.deliveredAt) : '', deliveredNote: d.deliveredNote || '', isOrder: !!d.need,
    lines: Object.keys(lines).map(k => lines[k]).sort((a, b) => String(a.sku).localeCompare(String(b.sku))) };
}
function bmap_() { const bs = {}; rows_('Batches').forEach(b => { bs[b.batch] = b; }); return bs; }
function deliveries(tok) {
  user_(tok);
  const cs = rows_('Cartons'), bs = bmap_(), ds = rows_('Deliveries');
  const cut = addMonths_(todayIso_(), -1);
  const list = ds.filter(d => d.status === 'open' || String(d.createdAt).slice(0, 10) >= cut).reverse().slice(0, 40).map(d => deliveryInfo_(d, cs, bs));
  const cust = {}; ds.forEach(d => { if (d.customer) cust[String(d.customer)] = 1; });
  return { list: list, customers: Object.keys(cust).sort() };
}
/* sent history: filter by sent date (from/to), customer, and free text (invoice / batch / carton). */
/* ---------- order status flow: confirm → packed → (sent) → delivered; production plan ---------- */
/* Stock is given to confirmed open orders by earliest delivery date; what stock can't cover is "to make". */
function planAll_(ds, cs, bs) {
  const today = todayIso_(), supply = {};
  cs.forEach(c => { const b = bs[c.batch]; if (c.status === 'packed' && b && b.status !== 'cancelled' && String(b.bestBefore) >= today) supply[b.sku] = (supply[b.sku] || 0) + 1; });
  const open = ds.filter(d => d.status === 'open' && d.confirmedAt && !d.bulk).sort((a, b) => (isoOf_(a.deliveryDate) || '9').localeCompare(isoOf_(b.deliveryDate) || '9') || String(a.confirmedAt).localeCompare(String(b.confirmedAt)));
  const per = {}, make = {};
  open.forEach(d => {
    let need = []; try { need = d.need ? JSON.parse(d.need) : []; } catch (e) {}
    const got = sku => cs.filter(c => c.delivery === d.id && c.status === 'picked' && bs[c.batch] && bs[c.batch].sku === sku).length;
    per[d.id] = need.filter(i => !i.sample).map(i => {
      const left = Math.max(0, (+i.n || 0) - (i.sku ? got(i.sku) : 0));
      const fromStock = i.sku ? Math.min(left, supply[i.sku] || 0) : 0; if (i.sku) supply[i.sku] = (supply[i.sku] || 0) - fromStock;
      const toMake = left - fromStock;
      if (toMake > 0) { const k = i.sku || i.name; const m = make[k] || (make[k] = { sku: i.sku, name: i.name, n: 0, orders: [] }); m.n += toMake; m.orders.push({ id: d.id, customer: d.customer, key: d.invoice || d.ref, date: isoOf_(d.deliveryDate), n: toMake }); }
      return { sku: i.sku, name: i.name, need: +i.n || 0, picked: (+i.n || 0) - left, fromStock: fromStock, toMake: toMake };
    });
  });
  const samples = open.map(d => { let need = []; try { need = d.need ? JSON.parse(d.need) : []; } catch (e) {} return need.filter(i => i.sample).map(i => ({ id: d.id, customer: d.customer, key: d.invoice || d.ref, date: isoOf_(d.deliveryDate), detail: i.detail || '' })); }).reduce((a, b) => a.concat(b), []);
  return { per: per, make: Object.keys(make).map(k => make[k]).sort((a, b) => String(a.orders[0].date || '9').localeCompare(String(b.orders[0].date || '9'))), samples: samples, free: supply };
}
/* Orders page: paid orders not yet confirmed, with a preview of what comes from stock (stock left after confirmed orders) and what must be made */
function ordersNew(tok) {
  const os = ordersToPack(tok).filter(o => !o.confirmed), mgrN = isMgr_(user_(tok)), DR = {}; orders_().forEach(o => { if (o.draft) DR[o.invoice] = 1; });
  const free = Object.assign({}, planAll_(rows_('Deliveries'), rows_('Cartons'), bmap_()).free);
  return os.map(o => {
    const lines = o.items.filter(i => !i.sample).map(i => { const n = +i.n || 0, fs = i.sku ? Math.max(0, Math.min(n, free[i.sku] || 0)) : 0; if (i.sku) free[i.sku] = (free[i.sku] || 0) - fs; return { name: i.name, sku: i.sku || '', n: n, fromStock: fs, toMake: n - fs }; });
    return { invoice: o.invoice, web: o.web, isWeb: o.isWeb, customer: o.customer, deliveryDate: o.deliveryDate, ddDmy: o.ddDmy, draft: !!DR[o.invoice], mgr: mgrN, readyAt: DR[o.invoice] ? readyAt_(o.invoice) : '', lines: lines, samples: o.items.filter(i => i.sample).map(i => i.detail || ''), toMake: lines.reduce((a, l) => a + l.toMake, 0) };
  });
}
/* Confirm straight from the Orders page: opens the delivery for the order (if not yet) and confirms it */
function orderReady(tok, invoice) {
  FRESH_ = true; const u = user_(tok); if (!isMgr_(u) && !/checker/.test(String(u.role || ''))) throw new Error('Managers only.');
  const o = orders_().find(x => x.invoice === invoice); if (!o) throw new Error('Order ' + invoice + ' not found.');
  if (!isMgr_(u) && !o.check) throw new Error('This invoice does not need checking.');
  if (!o.draft && !o.check) throw new Error('This invoice is not a draft any more.');
  if (!/^INV-\d+/i.test(invoice)) throw new Error('Only Bukku invoices (INV-…) can be marked Ready.');
  notify_('ready', invoice, o.customer, 'Mark invoice ' + invoice + ' as Ready in Bukku (stock checked and confirmed in the packing app by ' + u.name + ').');
  log_(u.name, 'ready queued', invoice, invoice);
  return { ok: true, at: stamp_().slice(0, 16) };
}
function orderConfirm(tok, key) {
  const dr = orders_().find(x => x.invoice === key || (x.web && x.web === key)); if (dr && dr.draft) throw new Error('This invoice is still a draft in Bukku. A manager confirms it with Mark Ready.');
  const d = deliveryFromOrder(tok, key); deliveryConfirm(tok, d.id);
  const plan = planAll_(rows_('Deliveries'), rows_('Cartons'), bmap_()).per[d.id] || [];
  return { id: d.id, toMake: plan.reduce((a, p) => a + (+p.toMake || 0), 0), fromStock: plan.reduce((a, p) => a + (+p.fromStock || 0) + (+p.picked || 0), 0) };
}
function deliveryConfirm(tok, id) {
  FRESH_ = true;
  const u = user_(tok), lock = wlock_(); lock.waitLock(20000);
  try {
    const d = rows_('Deliveries').find(x => x.id === id); if (!d) throw new Error('Delivery not found.');
    if (d.status !== 'open') throw new Error('This delivery is already ' + d.status + '.');
    if (d.confirmedAt) return deliveryGet(tok, id);
    d.confirmedBy = u.name; d.confirmedAt = stamp_(); if (!d.dateOk && isoOf_(d.deliveryDate)) d.dateOk = 'auto ' + stamp_(); setRow_('Deliveries', d._row, d);
    const cs = rows_('Cartons'), bs = bmap_(), plan = (planAll_(rows_('Deliveries'), cs, bs).per[id]) || [];
    d.plan = JSON.stringify(plan); setRow_('Deliveries', d._row, d);
    const info = deliveryInfo_(d, cs, bs);
    const text = ['✅ *ORDER CONFIRMED* – ' + (d.invoice || d.ref || id), 'Customer: *' + d.customer + '*' + (info.ddDmy ? '\nDelivery date: ' + info.ddDmy : ''), '']
      .concat(plan.map(p => '• ' + tc_(p.name) + ' × ' + p.need + ' ctn' + (p.toMake ? ' — ' + (p.fromStock + p.picked) + ' from stock, *' + p.toMake + ' to make*' : ' — from stock')))
      .concat(info.samples.map(x => '• Sample box (4 pcs)' + (x.detail ? ': ' + x.detail : '')))
      .concat(['', 'Confirmed by ' + tc_(u.name) + ' · ' + stamp_().slice(0, 16)]).join('\n');
    notify_('confirm', d.invoice || d.ref || id, d.customer, text, '', '');
    log_(u.name, 'confirm order', id, d.invoice || d.ref || '');
    return deliveryInfo_(d, cs, bs);
  } finally { lock.releaseLock(); }
}
/* all needed cartons scanned for the first time → Kind packed (once per delivery) */
function maybePacked_(d, u) {
  if (d.packedAt || !d.need) return;
  const info = deliveryInfo_(d, rows_('Cartons'), bmap_());
  if (!info.need.length || !info.complete) return;
  d.packedAt = stamp_(); setRow_('Deliveries', d._row, d);
  const text = ['📦 *ORDER PACKED* – ' + (d.invoice || d.ref || d.id), 'Customer: *' + d.customer + '*' + (info.ddDmy ? '\nDelivery date: ' + info.ddDmy : ''), '']
    .concat(info.lines.map(l => '• ' + tc_(l.name) + ' × ' + l.n + ' ' + l.ctype)).concat(info.samples.map(x => '• Sample box (4 pcs)'))
    .concat(['', 'Ready to dispatch · ' + tc_(u.name) + ' · ' + stamp_().slice(0, 16)]).join('\n');
  notify_('packed', d.invoice || d.ref || d.id, d.customer, text, info.lines.map(l => l.cartons.map(c => c.carton).join(' ')).join(' '), '');
}
function deliveryDelivered(tok, id, note) {
  FRESH_ = true;
  const u = user_(tok), lock = wlock_(); lock.waitLock(20000);
  try {
    const d = rows_('Deliveries').find(x => x.id === id); if (!d) throw new Error('Delivery not found.');
    if (d.status !== 'sent') throw new Error('Mark it sent first.');
    if (d.deliveredAt) return deliveryGet(tok, id);
    d.deliveredBy = u.name; d.deliveredAt = stamp_(); d.deliveredNote = clean_(note || '', 300); setRow_('Deliveries', d._row, d);
    const text = ['🏁 *DELIVERED* – ' + (d.invoice || d.ref || id), 'Customer: *' + d.customer + '*', 'Delivered by ' + tc_(u.name) + ' · ' + stamp_().slice(0, 16)].concat(d.deliveredNote ? ['Note: ' + d.deliveredNote] : []).join('\n');
    notify_('delivered', d.invoice || d.ref || id, d.customer, text, '', '', '', '', d.group || '');
    log_(u.name, 'delivered', id, d.deliveredNote);
    return deliveryGet(tok, id);
  } finally { lock.releaseLock(); }
}
/* manager only: the order already left (e.g. from HQ) and nobody scanned it. Takes the cartons FIFO from stock (HQ first), marks sent + delivered, no customer message. */
function deliveryManual(tok, id, note) {
  FRESH_ = true; const u = user_(tok); if (!isMgr_(u)) throw new Error('Managers only.');
  const lock = wlock_(); lock.waitLock(20000);
  try {
    const d = rows_('Deliveries').find(x => x.id === id); if (!d) throw new Error('Delivery not found.');
    if (d.status !== 'open') throw new Error('This delivery is already ' + d.status + '.');
    if (d.bulk === 'split') throw new Error('This order is split into parts. Open each part (L1, L2...) and mark it.');
    let need = []; try { need = JSON.parse(d.need || '[]').filter(i => !i.sample); } catch (e) {}
    let smp = false; try { smp = JSON.parse(d.need || '[]').some(i => i.sample); } catch (e) {}
    if (!need.length && !smp) throw new Error('Nothing to take from stock on this order.');   // 11 Dec (Alfred): a sample-only order is marked done with no stock taken
    const bs = bmap_(), cs = rows_('Cartons').filter(c => c.status === 'packed' && bs[c.batch] && bs[c.batch].status !== 'cancelled');
    const got = [], short = [], asd = aside_(d);
    need.forEach(i => {
      const wf = (d.source === 'wh' || d.releasedAt) ? -1 : 1; const pool = cs.filter(c => bs[c.batch].sku === i.sku && got.indexOf(c) < 0).sort((a, b) => ((asd[b.carton] ? 1 : 0) - (asd[a.carton] ? 1 : 0)) || wf * ((isWh_(locName_(a.location)) ? 1 : 0) - (isWh_(locName_(b.location)) ? 1 : 0)) || String(bs[a.batch].made).localeCompare(String(bs[b.batch].made)) || String(a.carton).localeCompare(String(b.carton)));
      const take = pool.slice(0, +i.n || 0); take.forEach(c => got.push(c)); if (take.length < (+i.n || 0)) short.push(tc_(i.name) + ' short ' + ((+i.n || 0) - take.length));
    });
    const at = stamp_();
    got.forEach(c => { c.status = 'sent'; c.delivery = id; c.location = d.customer; c.updatedAt = at; setRow_('Cartons', c._row, c); });
    d.status = 'sent'; d.sentBy = u.name; d.sentAt = at; d.deliveredBy = u.name; d.deliveredAt = at; d.packedAt = d.packedAt || at; d.cartons = got.length;
    d.deliveredNote = clean_((note || 'Delivered, not scanned. Marked by manager.') + (short.length ? ' · Stock short: ' + short.join(', ') : ''), 300); setRow_('Deliveries', d._row, d);
    log_(u.name, 'delivered (manual)', id, got.map(c => c.carton).join(' ') + (short.length ? ' · ' + short.join(', ') : ''));
    return { id: id, cartons: got.map(c => c.carton), short: short };
  } finally { lock.releaseLock(); }
}
/* V109 (Alfred 12 Dec: "food fresh new inv is a amended one from the previous, so no action needed no delivery needed"):
   an amended invoice replaces one that was already delivered. Its delivery closes as delivered with nothing taken from stock and no message sent. */
function deliveryAmended(tok, id, oldInv) {
  FRESH_ = true; const u = user_(tok); if (!isMgr_(u)) throw new Error('Managers only.');
  oldInv = clean_(oldInv, 40).toUpperCase().replace(/\s+/g, '');
  if (!/^INV-\d+$/.test(oldInv)) throw new Error('Type the earlier invoice no., e.g. INV-2611028.');
  const lock = wlock_(); lock.waitLock(20000);
  try {
    const all = rows_('Deliveries'), d = all.find(x => x.id === id); if (!d) throw new Error('Delivery not found.');
    if (d.status !== 'open') throw new Error('This delivery is already ' + d.status + '.');
    if (d.parent || d.bulk) throw new Error('Not for split orders.');
    if (d.releasedAt) throw new Error('This order was already released to PowerPro. Take the release back first.');
    const inv = String(d.invoice || d.ref); if (inv.toUpperCase() === oldInv) throw new Error('That is this invoice. Type the earlier one.');
    if (rows_('Cartons').some(c => c.delivery === id && (c.status === 'picked' || c.status === 'sent'))) throw new Error('Cartons are scanned on this delivery. Remove them first.');
    const o = all.find(x => x.status === 'sent' && String(x.invoice || x.ref).toUpperCase() === oldInv); if (!o) throw new Error(oldInv + ' has no delivery that was sent. Check the number.');
    if (String(o.customer).trim().toUpperCase() !== String(d.customer).trim().toUpperCase()) throw new Error(oldInv + ' is for ' + o.customer + ', not ' + d.customer + '.');
    const at = stamp_();
    d.status = 'sent'; d.sentBy = u.name; d.sentAt = at; d.deliveredBy = u.name; d.deliveredAt = o.deliveredAt || o.sentAt || at; d.cartons = 0;
    d.deliveredNote = clean_('Amended invoice of ' + oldInv + ' (delivered with ' + o.id + '). Nothing delivered again, no stock taken.', 300);
    setRow_('Deliveries', d._row, d);
    log_(u.name, 'amended invoice closed', id, inv + ' replaces ' + oldInv + ' (' + o.id + ')');
    return { id: id, old: oldInv, with: o.id };
  } finally { lock.releaseLock(); }
}
/* V132 (Alfred 18 Dec: "12027 is a order that already out, is the cartons that we opened earlier"): an order sold from cartons that were
   already opened (loose pieces) closes as delivered with nothing taken from stock and no message sent. Managers only. */
function noStock_(id, who, why) {
  const lock = wlock_(); lock.waitLock(20000);
  try {
    delete MEMO_.Deliveries; const all = rows_('Deliveries'), d = all.find(x => x.id === id); if (!d) throw new Error('Delivery not found.');
    if (d.status !== 'open') throw new Error('This delivery is already ' + d.status + '.');
    if (d.parent || d.bulk) throw new Error('Not for split orders.');
    if (d.releasedAt) throw new Error('This order was already released to PowerPro. Take the release back first.');
    if (rows_('Cartons').some(c => c.delivery === id && (c.status === 'picked' || c.status === 'sent'))) throw new Error('Cartons are scanned on this delivery. Remove them first.');
    const at = stamp_();
    d.status = 'sent'; d.sentBy = who; d.sentAt = at; d.deliveredBy = who; d.deliveredAt = at; d.cartons = 0;
    d.deliveredNote = clean_('Already out: ' + (why || 'sold from cartons opened earlier') + '. No stock taken.', 300);
    setRow_('Deliveries', d._row, d);
    log_(who, 'closed no stock', id, String(d.invoice || d.ref) + ' · ' + (why || 'sold from cartons opened earlier'));
    return { id: id };
  } finally { lock.releaseLock(); }
}
function deliveryNoStock(tok, id, why) {
  FRESH_ = true; const u = user_(tok); if (!isMgr_(u)) throw new Error('Managers only.');
  return noStock_(clean_(id, 30), u.name, clean_(why || '', 120));
}
/* editor one-off (18 Dec, V135, Alfred's card): Fascination INV-2611021 L1 (D261215-03, due 23 Dec) was closed by the 18 Dec photo of L2 by mistake.
   Back to released, its 10 cartons back to packed at PowerPro, the proof row marked so it is not read again. */
function undoL11218() {
  FRESH_ = true; const lock = wlock_(); lock.waitLock(20000); const out = [];
  try {
    delete MEMO_.Deliveries; delete MEMO_.Cartons;
    const d = rows_('Deliveries').find(x => x.id === 'D261215-03'); if (!d || d.status !== 'sent' || d.sentBy !== 'PowerPro') { Logger.log('UNDO skipped ' + (d ? d.status + ' ' + d.sentBy : 'none')); return; }
    const at = stamp_();
    rows_('Cartons').filter(c => c.delivery === 'D261215-03' && c.status === 'sent').forEach(c => { c.status = 'packed'; c.delivery = ''; c.location = 'PowerPro Warehouse'; c.updatedAt = at; setRow_('Cartons', c._row, c); out.push(c.carton); });
    const pa = String(d.packedAt || ''); d.status = 'open'; d.sentBy = ''; d.sentAt = ''; d.deliveredBy = ''; d.deliveredAt = ''; d.deliveredNote = ''; d.proof = ''; d.cartons = 0; if (pa.slice(0, 16) === '2026-12-18 17:17') d.packedAt = '';
    setRow_('Deliveries', d._row, d);
    log_('ALFRED (via Claude)', 'delivery undone', d.id, 'INV-2611021 L1 was closed by the L2 photo (handwritten plan on the invoice); ' + out.length + ' cartons back at PowerPro: ' + out.join(' '));
    try { const sh = SpreadsheetApp.openById(BOT_SS_ID).getSheetByName('PowerPro proofs'), v = sh.getDataRange().getValues(), h = v[0].map(x => String(x).toLowerCase()), ci = h.findIndex(x => /invoice/.test(x)), cp = h.findIndex(x => /processed/.test(x));
      for (let r = 1; r < v.length; r++) if (String(v[r][ci]).trim().toUpperCase() === 'INV-2611021 L1' && /^done/.test(String(v[r][cp]))) sh.getRange(r + 1, cp + 1).setValue('undone 18 Dec: L1 not delivered (photo was L2; handwritten plan)'); } catch (e) { out.push('proof row: ' + e.message); }
  } finally { lock.releaseLock(); }
  try { sbSync(); } catch (e) {}
  Logger.log('UNDO ' + JSON.stringify(out));
}
/* editor one-off (18 Dec, V133): IMIAOU INV-2612023 (D261215-01) was closed from PowerPro's photo by taking the oldest cartons on record, but PowerPro had set
   aside other cartons of the same products (not counted at SC261217-01 the night before). Swap the records so they name the cartons that really left. */
function fixAside1218() {
  FRESH_ = true; const P = [['PG119-261204-A-04', 'PG119-261204-A-10'], ['PG125-261208-A-05', 'PG125-261208-A-08'], ['PG129-261130-A-01', 'PG129-261130-A-13'], ['PG127-261204-A-03', 'PG127-261204-A-10']];
  const lock = wlock_(); lock.waitLock(20000); const done = [];
  try {
    delete MEMO_.Cartons; const cs = rows_('Cartons');
    P.forEach(([wrong, real]) => { const a = cs.find(c => c.carton === wrong), b = cs.find(c => c.carton === real);
      if (!a || !b || a.status !== 'sent' || a.delivery !== 'D261215-01' || b.status !== 'packed' || !isWh_(locName_(b.location))) { done.push(wrong + ' skipped'); return; }
      const at = stamp_();
      b.status = 'sent'; b.delivery = a.delivery; b.location = a.location; b.updatedAt = at; setRow_('Cartons', b._row, b);
      a.status = 'packed'; a.delivery = ''; a.location = 'PowerPro Warehouse'; a.updatedAt = at; setRow_('Cartons', a._row, a);
      log_('Claude (audit)', 'carton record fix', 'D261215-01', real + ' went to the customer (set aside, not counted at SC261217-01); ' + wrong + ' is still at PowerPro (counted)'); done.push(real + ' <- ' + wrong); });
  } finally { lock.releaseLock(); }
  try { sbSync(); } catch (e) {}
  Logger.log('FIXASIDE ' + JSON.stringify(done)); return done;
}
/* editor one-off (18 Dec): Cash Sales INV-2612027 */
function noStock1218() { FRESH_ = true; const r = noStock_('D261217-01', 'ALFRED (via Claude)', 'sold from cartons opened earlier (Alfred 18 Dec)'); try { sbSync(); } catch (e) {} Logger.log('NOSTOCK ' + JSON.stringify(r)); return r; }
/* editor one-off (29 Dec, V143): Otto INV-2612036 (D261221-07) and INV-2612037 (D261221-08) were sent from HQ by PUTRI NINA (22 Dec 11:48, 25 Dec 10:13,
   dispatch photo + 1 carton each, cartons already 'sent'), but the photo copy put the delivery rows back to open. Mark them sent as they were. */
function fixSent1229() {
  FRESH_ = true; const lock = wlock_(); lock.waitLock(20000); const out = [];
  try {
    delete MEMO_.Deliveries; const cs = rows_('Cartons');
    [['D261221-07', '2026-12-22 11:48:06'], ['D261221-08', '2026-12-25 10:13:10']].forEach(([id, at]) => {
      const d = rows_('Deliveries').find(x => x.id === id), sent = cs.filter(c => c.delivery === id && c.status === 'sent');
      if (!d || d.status !== 'open' || !sent.length) { out.push(id + ' skipped ' + (d ? d.status : 'none') + ' ' + sent.length); return; }
      d.status = 'sent'; d.cartons = sent.length; d.sentBy = 'PUTRI NINA'; d.sentAt = at; if (!d.packedAt) d.packedAt = at; setRow_('Deliveries', d._row, d);
      log_('Claude (fix)', 'delivery send restored', id, String(d.invoice || d.ref) + ' · sent ' + at + ' by PUTRI NINA (' + sent.map(c => c.carton).join(' ') + '); the photo copy had put it back to open'); out.push(id + ' sent');
    });
  } finally { lock.releaseLock(); }
  try { sbSync(); } catch (e) {}
  Logger.log('FIXSENT ' + JSON.stringify(out)); return out;
}
/* editor one-off (26 Dec, V142): Fo Guang Shan INV-2612042 (D261226-01, due Sun 27 Dec) was closed at 8:27 PM from Alfred's own picture in the PowerPro group
   ("这个 我自己送去"), not a PowerPro delivery photo. Back to open and still released, proof / sent / delivered cleared, its cartons back to packed at PowerPro.
   No message to PowerPro (the revised list goes from the order thread). */
function undoFgs1226() {
  FRESH_ = true; const lock = wlock_(); lock.waitLock(20000); const out = [];
  try {
    delete MEMO_.Deliveries; delete MEMO_.Cartons;
    const d = rows_('Deliveries').find(x => x.id === 'D261226-01'); if (!d || d.status !== 'sent' || d.sentBy !== 'PowerPro' || !d.releasedAt) { Logger.log('UNDO skipped ' + (d ? d.status + ' ' + d.sentBy : 'none')); return; }
    const at = stamp_();
    rows_('Cartons').filter(c => c.delivery === 'D261226-01' && c.status === 'sent').forEach(c => { c.status = 'packed'; c.delivery = ''; c.location = 'PowerPro Warehouse'; c.updatedAt = at; setRow_('Cartons', c._row, c); out.push(c.carton); });
    d.status = 'open'; d.sentBy = ''; d.sentAt = ''; d.deliveredBy = ''; d.deliveredAt = ''; d.deliveredNote = ''; d.proof = ''; d.cartons = 0;
    setRow_('Deliveries', d._row, d);
    log_('Claude (fix)', 'delivery undone', d.id, 'INV-2612042 was closed from Alfred\'s own picture in the PowerPro group (he delivers the cake himself), due 27 Dec; ' + out.length + ' cartons back at PowerPro');
    try { const sh = SpreadsheetApp.openById(BOT_SS_ID).getSheetByName('PowerPro proofs'), v = sh.getDataRange().getValues(), h = v[0].map(x => String(x).toLowerCase()), ci = h.findIndex(x => /invoice/.test(x)), cp = h.findIndex(x => /processed/.test(x));
      for (let r = 1; r < v.length; r++) if (String(v[r][ci]).trim().toUpperCase() === 'INV-2612042' && /^done/.test(String(v[r][cp]))) sh.getRange(r + 1, cp + 1).setValue('undone 26 Dec: Alfred\'s own picture, not a PowerPro delivery (due 27 Dec)'); } catch (e) { out.push('proof row: ' + e.message); }
  } finally { lock.releaseLock(); }
  try { delete MEMO_.orders; CacheService.getScriptCache().remove('orders_v1'); CacheService.getScriptCache().remove('dsync'); syncDeliveries_(); } catch (e) {}
  try { sbSync(); } catch (e) {}
  Logger.log('UNDO ' + out.length + ' ' + JSON.stringify(out));
}
/* editor one-off (26 Dec, V142): Cash Sales INV-2612034 (CK) = 4 PCS Santa + 4 PCS Star, counted as 4 cartons each. CK already has them
   (Alfred 26 Dec: "ck already get, and i already unpacked"); the pieces came from PG124-261217-A-02 and PG126-261217-A-06, unpacked as sold loose on 21 Dec 12:31. */
function noStock1226() { FRESH_ = true; const r = noStock_('D261221-04', 'ALFRED (via Claude)', 'CK got 4 pcs Santa + 4 pcs Star, sold loose from PG124-261217-A-02 and PG126-261217-A-06 unpacked 21 Dec (Alfred 26 Dec)'); try { sbSync(); } catch (e) {} Logger.log('NOSTOCK ' + JSON.stringify(r)); return r; }
/* ---------- in-app helper: answers how-to questions from the Help tab, read-only. Key is in Script properties OPENAI_KEY (never in the page). ---------- */
const HELP_VER = 'V115', HELP_DAY_CAP = 300;
/* V105 (Alfred 11 Dec 8:18 PM): the helper's knowledge is the repo file beku/help.md (updated in the same PR as every app change),
   read live from GitHub Pages and cached 10 min. Falls back to the Help tab. The page now sends the chat so far (hist) for follow-ups. */
function helpDoc_() {
  const ch = CacheService.getScriptCache(), c = ch.get('helpmd2'); if (c) return c;
  try {
    const r = UrlFetchApp.fetch('https://chaleurpatisserie-ops.github.io/chaleur-app/beku/help.md?t=' + Math.floor(Date.now() / 600000), { muteHttpExceptions: true });
    if (r.getResponseCode() === 200) { const t = r.getContentText().split(/\n# FAQ\b/)[0]; if (t.length > 500) { ch.put('helpmd2', t.slice(0, 90000), 600); return t; } }
  } catch (e) {}
  return '';
}
function helpAsk(tok, question, ctx, report, hist) {
  const u = user_(tok); question = clean_(question, 400); if (!question) throw new Error('Type your question.');
  const ssh = ss_(), hq = ssh.getSheetByName('Help questions'); const now = stamp_();
  const page = clean_(ctx && ctx.page || '', 120), note = clean_(ctx && ctx.note || '', 400);
  const log = a => { try { if (hq) hq.appendRow([now, u.name, page, question, clean_(a, 900), a === 'REPORT' ? 'report' : (/^I am not sure/i.test(a) ? 'no' : 'yes')]); } catch (e) {} };
  if (report) { log('REPORT'); try { log_(u.name, 'help report', page, question); } catch (e) {} return { reported: true }; }
  const ckey = props_().getProperty('ANTHROPIC_KEY'), key = props_().getProperty('OPENAI_KEY'); if (!ckey && !key) { log('no key'); return { answer: 'The helper is not switched on yet. Ask a manager, or tap Report a problem.', off: true }; }
  const ch = CacheService.getScriptCache(), dk = 'help' + todayIso_(), n = +(ch.get(dk) || 0); if (n >= HELP_DAY_CAP) return { answer: 'The helper has reached its limit for today. Ask a manager, or tap Report a problem.', off: true };
  ch.put(dk, String(n + 1), 86400);
  const mgr = isMgr_(u), md = helpDoc_(), upd = (md.match(/Last updated:[^\n]*/) || [''])[0];
  const kbMd = md ? md.split(/\n(?=## )/).slice(1).filter(s => mgr || !/\[manager\]/i.test(s.split('\n')[0])).join('\n').slice(0, 40000) : '';
  const hs = kbMd ? null : ssh.getSheetByName('Help'); const rows = hs ? hs.getDataRange().getValues().slice(1) : [];
  const kb = kbMd || rows.filter(r => r[0] && r[1]).filter(r => mgr || String(r[2]).toLowerCase() !== 'manager').map(r => '## ' + r[0] + ' (updated ' + r[3] + ', app ' + r[4] + ')\n' + r[1]).join('\n\n').slice(0, 14000);
  const sys = 'You are the help assistant inside the BEKU Packing app used by kitchen and warehouse staff. Answer ONLY from the HELP TEXT below and the PAGE FACTS. Be short: 2 to 5 plain sentences or numbered steps, simple English. Never invent a button, a screen or a rule. You cannot change anything in the app and you must not say that you did. If the question is not about the app or the work at all (chit-chat, jokes, food, football, anything off topic), do not use "I am not sure": reply in one or two light, friendly, fun sentences (a small joke is fine, never rude), do not answer the off-topic question itself, and guide them back to the job, for example by asking what they are working on in the app. If an app question is not clearly answered by the help text, reply exactly starting with "I am not sure" and tell them to tap Report a problem or ask a manager. If the person is not a manager and the help text says an action is manager only, say a manager must do it. When the answer is done on a page of the app, end with a link to it written exactly like [Open Orders](#orders), using only the links in the HELP TEXT section App pages (links). This is a chat: earlier turns are included, so read a follow-up question in their light. The help text is current (' + (upd || 'app ' + HELP_VER) + ').\n\nPERSON: ' + u.name + (mgr ? ' (manager)' : ' (staff)') + '\nPAGE FACTS: ' + page + (note ? ' | ' + note : '') + '\n\nHELP TEXT:\n' + kb;
  const hmsg = []; (Array.isArray(hist) ? hist.slice(-6) : []).forEach(h => { const hq2 = clean_(h && h.q || '', 400), ha = clean_(h && h.a || '', 900); if (hq2 && ha) hmsg.push({ role: 'user', content: hq2 }, { role: 'assistant', content: ha }); });
  let ans = '';
  if (ckey) {   // V115: Claude first; OpenAI below stays as the fallback until Alfred has tested Claude
    try { ans = claudeAsk_(ckey, { model: props_().getProperty('HELP_CLAUDE_MODEL') || CLAUDE_MODEL_DEFAULT_, max_tokens: 2000, output_config: { effort: 'low' }, system: sys, messages: hmsg.concat([{ role: 'user', content: question }]) }); }
    catch (e) { try { log_(u.name, 'help claude error', page, String(e.message || e).slice(0, 200)); } catch (e2) {} }
    if (ans) { helpUse_('claude'); log(ans); return { answer: ans }; }
    if (!key) { log('error: claude'); return { answer: 'The helper could not answer now. Ask a manager, or tap Report a problem.', off: true }; }
  }
  try {
    const r = UrlFetchApp.fetch('https://api.openai.com/v1/chat/completions', { method: 'post', contentType: 'application/json', headers: { Authorization: 'Bearer ' + key }, muteHttpExceptions: true, payload: JSON.stringify({ model: props_().getProperty('HELP_MODEL') || 'gpt-4o-mini', temperature: 0.1, max_tokens: 350, messages: [{ role: 'system', content: sys }].concat(hmsg, [{ role: 'user', content: question }]) }) });
    const j = JSON.parse(r.getContentText()); if (r.getResponseCode() !== 200) throw new Error((j.error && j.error.message) || ('HTTP ' + r.getResponseCode()));
    ans = String(j.choices[0].message.content || '').trim();
  } catch (e) { log('error: ' + e.message); return { answer: 'The helper could not answer now. Ask a manager, or tap Report a problem.', off: true }; }
  helpUse_('openai'); log(ans); return { answer: ans };
}
/* V115: which AI answered the help chat last (shown on the Settings page so Alfred can see the switch worked) */
function helpUse_(w) { try { props_().setProperty('HELP_LAST_AI', w + ' ' + stamp_()); } catch (e) {} }
function helpUses_() { return props_().getProperty('HELP_LAST_AI') || ''; }
function toMake(tok) {
  user_(tok);
  const p = planAll_(rows_('Deliveries'), rows_('Cartons'), bmap_());
  return { make: p.make.map(m => ({ sku: m.sku, name: m.name, n: m.n, first: m.orders[0].date || '', orders: m.orders.map(o => ({ customer: o.customer, key: o.key, id: o.id, date: o.date, dmy: o.date ? dmy_(o.date) : '', n: o.n })) })),
    samples: p.samples.map(s => ({ customer: s.customer, key: s.key, id: s.id, dmy: s.date ? dmy_(s.date) : '', detail: s.detail })), cartons: p.make.reduce((a, m) => a + m.n, 0) };
}
function deliveryHistory(tok, from, to, customer, q) {
  user_(tok);
  const cs = rows_('Cartons'), bs = bmap_(), ds = rows_('Deliveries');
  to = isoOf_(to) || todayIso_(); from = isoOf_(from) || addDays_(to, -30);
  customer = String(customer || '').trim().toUpperCase(); q = String(q || '').trim().toUpperCase();
  const list = ds.filter(d => d.status === 'sent').filter(d => { const day = String(d.sentAt).slice(0, 10); return day >= from && day <= to; })
    .filter(d => !customer || String(d.customer).toUpperCase() === customer)
    .map(d => deliveryInfo_(d, cs, bs))
    .filter(i => !q || [i.customer, i.invoice, i.ref, i.id].concat(...i.lines.map(l => l.cartons.map(c => c.carton + ' ' + c.batch))).join(' ').toUpperCase().indexOf(q) >= 0)
    .sort((a, b) => String(b.sentAt).localeCompare(String(a.sentAt)));
  const cust = {}; ds.forEach(d => { if (d.status === 'sent' && d.customer) cust[String(d.customer)] = 1; });
  return { from: from, to: to, list: list.slice(0, 300), more: list.length > 300, deliveries: list.length, cartons: list.reduce((a, i) => a + i.count, 0), customers: Object.keys(cust).sort() };
}
function deliveryNew(tok, customer, ref) {
  FRESH_ = true;
  const u = user_(tok); customer = clean_(customer, 80); ref = clean_(ref, 60);
  if (!customer) throw new Error('Type the customer name.');
  const lock = wlock_(); lock.waitLock(20000);
  try {
    const id = newDelId_();
    dropRows_('Deliveries');
    sheet_('Deliveries').appendRow([id, customer, ref, 'open', 0, u.name, stamp_(), '', '', '']);
    log_(u.name, 'new delivery', id, customer);
    return deliveryGet(tok, id);
  } finally { lock.releaseLock(); }
}
function deliveryGet(tok, id) {
  const uu = user_(tok); syncDeliveries_();
  const d = rows_('Deliveries').find(x => x.id === id); if (!d) throw new Error('Delivery not found.');
  const cs = rows_('Cartons'), bs = bmap_(), info = deliveryInfo_(d, cs, bs);
  info.proof = proofIds_(d.proof).length || (d.proof ? 1 : 0);   // V91: number of photos
  if (isMgr_(uu) && d.status === 'open' && d.need && d.confirmedAt && d.bulk !== 'split') info.man = 1;
  if (isMgr_(uu) && d.status === 'open' && d.need && d.confirmedAt && !d.parent && !d.releasedAt && /^INV-\d+/i.test(String(d.invoice || d.ref || ''))) info.ready = { at: readyAt_(id) };
  if (isMgr_(uu) && d.status === 'open' && d.need && !d.parent && !d.releasedAt && d.bulk !== 'split') info.bulkd = d.bulk ? bulkInfo_(d, rows_('Deliveries')) : { off: true };
  if (isMgr_(uu)) { const pk = String(d.parent ? ((rows_('Deliveries').find(p => p.id === d.parent) || {}).invoice || '') : (d.invoice || d.ref || '')), po = orders_().find(x => x.invoice === pk || (x.web && x.web === pk)); if (po) info.pay = /^paid/i.test(String(po.paid || '')) ? 'paid' : /^(cancel|refund)/i.test(String(po.paid || '')) ? 'void' : 'unpaid'; }
  if (d.status === 'open' && d.need) {
    if (d.confirmedAt) info.plan = planAll_(rows_('Deliveries'), cs, bs).per[id] || [];
    else { const ds = rows_('Deliveries').map(x => x.id === id ? Object.assign({}, x, { confirmedAt: '9999' }) : x); info.plan = planAll_(ds, cs, bs).per[id] || []; }
  }
  /* PowerPro box on the order page: can it go from PowerPro now, split option, customer release rule */
  if (d.status === 'open' && d.need && d.confirmedAt && !d.bulk && d.releasedAt) {
    info.wh = { released: true, src: 'wh', at: String(d.releasedAt).slice(0, 16), draft: relDraft_(id), live: dispatchLive_(), mgr: isMgr_(uu) };
  }
  if (d.status === 'open' && d.need && d.confirmedAt && !d.bulk && !d.releasedAt) {
    try {
      const pl = whPlan_(), all = rows_('Deliveries'), p = pl.per[id] || {}, sp = splitPlan_(d, pl), par = d.parent ? all.find(x => x.id === d.parent) : null;
      info.wh = { src: p.source || '', ready: !!p.whReady, why: relTry_(d, pl, false, true, all, orders_(), false), rule: custRule_(d.customer), rules: RULE_NAMES, split: par && par.bulk === 'split' ? par.id : '', hqPart: !!(par && par.bulk === 'split' && p.source === 'hq'), canSplit: !!sp.ok, splitText: sp.ok ? 'PowerPro: ' + sp.wh.map(i => i.n + '× ' + i.name).join(', ') + ' · HQ: ' + sp.hq.map(i => i.n + '× ' + i.name).join(', ') : sp.why || '' };
    } catch (e) {}
  }
  return info;
}
function deliveryEdit(tok, id, customer, ref) {
  FRESH_ = true;
  const u = user_(tok), d = rows_('Deliveries').find(x => x.id === id); if (!d) throw new Error('Delivery not found.');
  if (customer != null) d.customer = clean_(customer, 80) || d.customer;
  if (ref != null) d.ref = clean_(ref, 60);
  setRow_('Deliveries', d._row, d); log_(u.name, 'edit delivery', id, d.customer + ' ' + d.ref);
  return deliveryGet(tok, id);
}
/* scan a carton into a delivery. Oldest best-before first: a newer carton needs force=true. Expired = blocked. */
function pick(tok, id, cid, force) {
  FRESH_ = true;
  const u = user_(tok); cid = clean_(cid, 40).toUpperCase();
  const lock = wlock_(); lock.waitLock(20000);
  try {
    const d = rows_('Deliveries').find(x => x.id === id); if (!d) throw new Error('Delivery not found.');
    if (d.status !== 'open') throw new Error('This delivery is already ' + d.status + '.');
    if (d.need && !d.confirmedAt) throw new Error('Confirm the order first.');
    const cs = rows_('Cartons'), bs = bmap_();
    const c = cs.find(x => x.carton === cid); if (!c) throw new Error('Carton not found: ' + cid);
    const b = bs[c.batch];
    if (c.status === 'void') throw new Error(cid + ' is void. Do not send it.');
    if (c.delivery === id && c.status === 'picked') return { already: true, info: deliveryInfo_(d, cs, bs) };
    if (c.status === 'picked') throw new Error(cid + ' is already in delivery ' + c.delivery + '.');
    if (c.status === 'sent') throw new Error(cid + ' was already sent (' + c.delivery + ').');
    if (c.status !== 'packed') throw new Error(cid + ' has no packing photos yet. Finish packing first.');
    if (String(b.bestBefore) < todayIso_()) throw new Error(cid + ' is past its best-before date (' + dmy_(String(b.bestBefore)) + '). Do not send.');
    if (!force && d.need) {
      let need = []; try { need = JSON.parse(d.need); } catch (e) {}
      const it = need.find(i => i.sku === b.sku);
      if (need.length && !it) return { warn: tc_(b.name) + ' is NOT in order ' + (d.invoice || d.ref) + '. Add it anyway?', carton: cid };
      if (it) { const got = cs.filter(x => x.delivery === id && x.status === 'picked' && bs[x.batch] && bs[x.batch].sku === b.sku).length; if (got >= +it.n) return { warn: 'Order ' + (d.invoice || d.ref) + ' needs only ' + it.n + ' carton(s) of ' + tc_(b.name) + ' and you already have ' + got + '. Add one more anyway?', carton: cid }; }
    }
    if (!force) {
      const older = cs.filter(x => x.status === 'packed' && x.carton !== cid && bs[x.batch] && bs[x.batch].sku === b.sku && bs[x.batch].ctype === b.ctype && String(bs[x.batch].bestBefore) < String(b.bestBefore) && String(bs[x.batch].bestBefore) >= todayIso_());
      if (older.length) {
        const ob = bs[older[0].batch];
        return { warn: 'Older stock first: ' + older.length + ' carton(s) of ' + tc_(b.name) + ' have an earlier best-before (' + dmy_(String(ob.bestBefore)) + ', batch ' + ob.batch + '). Send those first?', carton: cid };
      }
    }
    c.status = 'picked'; c.delivery = id; c.updatedAt = stamp_(); setRow_('Cartons', c._row, c);
    log_(u.name, 'pick', id, cid + (force ? ' (newer first, confirmed)' : ''));
    try { dropRows_('Cartons'); maybePacked_(d, u); } catch (e) {}
    return { picked: cid, name: tc_(b.name), info: deliveryGet(tok, id) };
  } finally { lock.releaseLock(); }
}
function unpick(tok, id, cid) {
  FRESH_ = true;
  const u = user_(tok); cid = clean_(cid, 40).toUpperCase();
  const d = rows_('Deliveries').find(x => x.id === id); if (!d || d.status !== 'open') throw new Error('This delivery cannot be changed.');
  const c = rows_('Cartons').find(x => x.carton === cid && x.delivery === id && x.status === 'picked'); if (!c) throw new Error('Carton not in this delivery.');
  c.status = 'packed'; c.delivery = ''; c.updatedAt = stamp_(); setRow_('Cartons', c._row, c); log_(u.name, 'unpick', id, cid);
  return deliveryGet(tok, id);
}
function deliveryCancel(tok, id) {
  FRESH_ = true;
  const u = user_(tok), d = rows_('Deliveries').find(x => x.id === id); if (!d || d.status !== 'open') throw new Error('Only an open delivery can be cancelled.');
  rows_('Cartons').filter(c => c.delivery === id && c.status === 'picked').forEach(c => { c.status = 'packed'; c.delivery = ''; c.updatedAt = stamp_(); setRow_('Cartons', c._row, c); });
  d.status = 'cancelled'; d.sentBy = u.name; d.sentAt = stamp_(); setRow_('Deliveries', d._row, d); log_(u.name, 'cancel delivery', id, '');
  return { cancelled: true };
}
/* dispatch photo for a delivery (required before Mark sent). Shared by link so the WhatsApp bot can post it. */
function deliveryPhoto(tok, id, data) {
  FRESH_ = true;
  const u = user_(tok);
  const m = /^data:image\/(jpeg|png|webp);base64,(.+)$/.exec(String(data || '')); if (!m) throw new Error('Photo missing.');
  if (m[2].length > 2.5e6) throw new Error('Photo too big.');
  const lock = wlock_(); lock.waitLock(20000);
  try {
    const d = rows_('Deliveries').find(x => x.id === id); if (!d) throw new Error('Delivery not found.');
    if (d.status !== 'open') throw new Error('This delivery is already ' + d.status + '.');
    const root = DriveApp.getFolderById(props_().getProperty('ROOT_ID')), it = root.getFoldersByName('Deliveries'), fo = it.hasNext() ? it.next() : root.createFolder('Deliveries');
    const f = fo.createFile(Utilities.newBlob(Utilities.base64Decode(m[2]), 'image/' + m[1], id + '_' + clean_(d.invoice || d.ref || '', 30) + '_dispatch.jpg'));
    try { f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) {}
    d.photo = f.getUrl(); d.photoBy = u.name; d.photoAt = stamp_(); setRow_('Deliveries', d._row, d);
    log_(u.name, 'dispatch photo', id, '');
    return deliveryGet(tok, id);
  } finally { lock.releaseLock(); }
}
function deliveryPhotoData(tok, id) {
  user_(tok);
  const d = rows_('Deliveries').find(x => x.id === id); if (!d || !d.photo) throw new Error('No photo yet.');
  const mm = /\/d\/([\w-]{10,})/.exec(String(d.photo)); if (!mm) throw new Error('Photo link not readable.');
  const b = DriveApp.getFileById(mm[1]).getBlob();
  return { data: 'data:' + (b.getContentType() || 'image/jpeg') + ';base64,' + Utilities.base64Encode(b.getBytes()) };
}
function deliverySend(tok, id, force) {
  FRESH_ = true;
  const u = user_(tok);
  const lock = wlock_(); lock.waitLock(20000);
  try {
    const d = rows_('Deliveries').find(x => x.id === id); if (!d) throw new Error('Delivery not found.');
    if (d.status !== 'open') throw new Error('This delivery is already ' + d.status + '.');
    { const p0 = d.parent ? rows_('Deliveries').find(x => x.id === d.parent) : null, k0 = String(p0 ? p0.invoice || '' : d.invoice || d.ref), o0 = orders_().find(x => x.invoice === k0 || (x.web && x.web === k0)); if (o0 && o0.custHold) throw new Error('On hold: the customer asked to wait. It does not go out until the hold is taken off in the bot.'); }   // V137
    const cs = rows_('Cartons').filter(c => c.delivery === id && c.status === 'picked');
    const hasSample = String(d.need || '').indexOf('"sample":true') >= 0;
    if (!cs.length && !hasSample) throw new Error('No cartons scanned yet.');
    if (!d.photo) throw new Error('Take the dispatch photo first.');
    if (d.need && !d.confirmedAt) throw new Error('Confirm the order first.');
    const pre = deliveryInfo_(d, rows_('Cartons'), bmap_());
    if (!pre.complete && !force) return { short: pre.need.filter(i => i.got !== i.n).map(i => tc_(i.name) + ': ' + i.got + ' of ' + i.n).concat(pre.extra.length ? [pre.extra.length + ' carton(s) not in the order'] : []) };
    if (!d.packedAt) d.packedAt = stamp_();
    cs.forEach(c => { c.status = 'sent'; c.location = d.customer; c.updatedAt = stamp_(); setRow_('Cartons', c._row, c); });
    d.status = 'sent'; d.cartons = cs.length; d.sentBy = u.name; d.sentAt = stamp_(); setRow_('Deliveries', d._row, d);
    const info = deliveryGet(tok, id);
    const bl = {}; info.lines.forEach(l => l.cartons.forEach(c => { bl[c.batch] = c.bestBefore; }));
    const uniq = a => a.filter((x, i) => a.indexOf(x) === i);
    const text = ['📦 *ORDER PACKED & SENT* – ' + (d.invoice || d.ref || id), 'Customer: *' + d.customer + '*' + (info.ddDmy ? '\nDelivery date: ' + info.ddDmy : '')]
      .concat([''], info.lines.map(l => '• *' + tc_(l.name) + '* × ' + l.n + ' ' + l.ctype + uniq(l.cartons.map(c => c.batch)).map(bt => { const cc = l.cartons.filter(c => c.batch === bt); return '\n   batch ' + bt + ' (BB ' + cc[0].bestBefore + ') – carton ' + cc.map(c => c.carton.split('-').pop()).join(', '); }).join('')))
      .concat(info.samples.map(x => '• *Sample box* (4 pcs)' + (x.detail ? ': ' + x.detail : '')))
      .concat(info.need.length && !info.complete ? ['', '⚠️ Not matching the order: ' + info.need.filter(i => i.got !== i.n).map(i => tc_(i.name) + ' ' + i.got + '/' + i.n).concat(info.extra.length ? [info.extra.length + ' extra carton(s)'] : []).join(', ')] : [])
      .concat(['', (cs.length ? 'Total ' + cs.length + ' carton' + (cs.length > 1 ? 's' : '') : 'Sample box only') + ' · by ' + tc_(u.name) + ' · ' + stamp_().slice(0, 16), 'Ref ' + id]).join('\n');
    const cust = ['Hi! Your beku° order' + (d.invoice || d.ref ? ' *' + (d.invoice || d.ref) + '*' : '') + ' is on the way 🚚', '']
      .concat(info.lines.map(l => '• ' + tc_(l.name) + ' × ' + l.n + ' ' + l.ctype))
      .concat(info.samples.map(x => '• Sample box' + (x.detail ? ': ' + x.detail : '')))
      .concat(['', (info.ddDmy ? 'Delivery date: ' + info.ddDmy + '\n' : '') + 'Photo: your cartons at dispatch' + (info.lines.length && info.lines.every(l => (CATALOG.find(x => x.name === l.name) || {}).ambient) ? ' (store in a cool, dry place).' : ' (keep frozen at -18°C on arrival).'), 'Thank you! – beku°']).join('\n');
    const queued = notify_('delivery', d.invoice || d.ref || id, d.customer, text, cs.map(c => c.carton).join(' '), Object.keys(bl).join(' '), d.photo, d.group ? cust : '', d.group || '');
    log_(u.name, 'send delivery', id, cs.length + ' cartons');
    return { sent: true, info: info, report: text, queued: queued, wa: 'https://wa.me/?text=' + encodeURIComponent(text) };
  } finally { lock.releaseLock(); }
}

/* ---------- Supabase copy (step 1, 8 Dec 2026). The app still runs on the sheet; this only copies rows to Supabase.
   Keys: Script Properties SB_URL and SB_KEY (entered by Alfred). Runs from warmUp every 5 minutes; only changed rows are sent. A failure never blocks the app. ---------- */
const SB_TABLES_ = {
  Batches: { t: 'batches', k: 'batch', num: ['pcs', 'cartons'], cols: ['batch', 'sku', 'code', 'name', 'ctype', 'pcs', 'cartons', 'made', 'bestBefore', 'run', 'status', 'createdBy', 'createdAt', 'closedBy', 'closedAt', 'packed', 'voided', 'madeChanged'] },
  Cartons: { t: 'cartons', k: 'carton', num: ['n', 'of'], cols: ['carton', 'batch', 'n', 'of', 'status', 'photo1', 'photo2', 'photoBy', 'photoAt', 'location', 'updatedAt', 'delivery', 'sticker'] },
  Deliveries: { t: 'deliveries', k: 'id', num: ['cartons'], cols: ['id', 'customer', 'ref', 'status', 'cartons', 'createdBy', 'createdAt', 'sentBy', 'sentAt', 'note', 'invoice', 'deliveryDate', 'address', 'group', 'need', 'photo', 'photoBy', 'photoAt', 'confirmedBy', 'confirmedAt', 'plan', 'packedAt', 'deliveredBy', 'deliveredAt', 'deliveredNote', 'source', 'releasedAt', 'proof', 'dateOk', 'bulk', 'parent'] },
  Transfers: { t: 'transfers', k: 'id', num: [], cols: ['id', 'from', 'to', 'status', 'createdBy', 'createdAt', 'sentBy', 'sentAt', 'receivedBy', 'receivedAt', 'missing', 'note', 'pdf', 'photo', 'photoBy', 'photoAt', 'stockPhoto', 'stockPhotoBy', 'stockPhotoAt'] },
  Checks: { t: 'checks', k: 'id', num: [], cols: ['id', 'status', 'location', 'startedBy', 'startedAt', 'expected', 'doneBy', 'doneAt', 'report', 'note', 'resolved'] },
  CheckScans: { t: 'checkscans', k: 'sheet_row', num: [], cols: ['check', 'carton', 'by', 'at', 'verdict'] },
  Prints: { t: 'prints', k: 'sheet_row', num: ['count'], cols: ['at', 'who', 'batch', 'name', 'kind', 'count', 'cartons'] },
  Log: { t: 'log', k: 'sheet_row', num: [], cols: ['at', 'who', 'action', 'ref', 'detail'] },
  Speed: { t: 'speed', k: 'sheet_row', num: ['ms'], cols: ['at', 'call', 'ms', 'result'] }
};
function sbConf_() { const p = props_(), u = p.getProperty('SB_URL'), k = p.getProperty('SB_KEY'); return u && k ? { url: String(u).replace(/\/+$/, ''), key: String(k).trim() } : null; }
function sbRow_(m, r) {
  const o = {}; m.cols.forEach(c => { let v = r[c]; if (v === undefined || v === null) v = ''; o[c] = m.num.indexOf(c) >= 0 ? (v === '' || isNaN(+v) ? null : +v) : String(v); });
  o.sheet_row = r._row; o.synced_at = new Date().toISOString(); return o;   // 2b: every table keeps the sheet row, so Supabase reads list rows in sheet order
}
function sbHash_(m, row) { return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, JSON.stringify(m.cols.map(c => row[c])), Utilities.Charset.UTF_8)).slice(0, 22); }
/* step 2a: every save goes through sb_push(tab, key, rows, v), which keeps the newer copy (v = ms when the rows were read) */
function sbRpc_(cf, table, key, rows, v) {
  for (let i = 0; i < rows.length; i += 500) {
    const res = UrlFetchApp.fetch(cf.url + '/rest/v1/rpc/sb_push', { method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      headers: { apikey: cf.key, Authorization: 'Bearer ' + cf.key }, payload: JSON.stringify({ tab: table, key: key, rows: rows.slice(i, i + 500), v: v }) });
    const c = res.getResponseCode(); if (c >= 300) throw new Error(table + ' ' + c + ' ' + res.getContentText().slice(0, 200));
  }
}
/* step 3 (8 Dec): saves made in Supabase first (table outbox) are copied into the sheet here: by a ping right after each such save,
   before transfer send / cancel / close, and in the 5-minute warm-up. A row waiting in the outbox can't be overwritten from the sheet (sb_push). */
const SB_BACK_ = { cartons: 'Cartons', transfers: 'Transfers', checks: 'Checks', batches: 'Batches', deliveries: 'Deliveries' };
function sbCall_(cf, fn, body) {
  const res = UrlFetchApp.fetch(cf.url + '/rest/v1/rpc/' + fn, { method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { apikey: cf.key, Authorization: 'Bearer ' + cf.key }, payload: JSON.stringify(body || {}) });
  const c = res.getResponseCode(); if (c >= 300) throw new Error(fn + ' ' + c + ' ' + res.getContentText().slice(0, 200));
  const tx = res.getContentText(); return tx ? JSON.parse(tx) : null;
}
/* V133: a block of new rows written below the last row needs the sheet to have that many rows (tabs were made with 1000-3000 rows) */
function room_(sh, n) { try { const last = sh.getLastRow(), max = sh.getMaxRows(); if (last + n > max) sh.insertRowsAfter(max, n + 500); } catch (e) {} }
function sbPull_() {
  if (!sbPushOn_()) return 'off';
  const cf = sbConf_(); if (!cf) return 'no keys';
  let items = sbCall_(cf, 'sb_outbox', {}); if (!items || !items.length) return 0;
  const lock = wlock_(); if (!lock.tryLock(20000)) return 'busy';
  const was = SBQ_; SBQ_ = null; const jobs = []; let res;
  try {
    items = sbCall_(cf, 'sb_outbox', {}) || []; if (!items.length) return 0;   // another pull may have copied them while this one waited
    const ids = [], lm = {}, app = {};
    items.forEach(it => {
      const r = it.row || {};
      if (it.tab === 'log') {
        const sh = sheet_('Log'); memoHot_('Log');
        const arr = [r.at || stamp_(), r.who || '', r.action || '', r.ref || '', r.detail == null ? '' : String(r.detail)];
        sh.appendRow(arr); let real;
        if (MEMO_.Log) { real = MEMO_.Log.length + 2; MEMO_.Log.push({ _row: real, at: arr[0], who: arr[1], action: arr[2], ref: arr[3], detail: arr[4] }); touch_('Log'); }
        else { dropRows_('Log'); real = sh.getLastRow(); }
        lm[String(it.key)] = real;
      } else if (it.tab === 'job') { jobs.push(r);   /* V96: run after the copy, outside the lock */
      } else if (it.tab === 'checkscans') {   /* V94 (11 Dec): stock check scans saved in Supabase first; the real sheet row goes back as 'cs:<tmp>' */
        const sh = sheet_('CheckScans'); dropRows_('CheckScans');
        sh.appendRow([r.check || '', r.carton || '', r.by || '', r.at || stamp_(), r.verdict || '']); dropRows_('CheckScans');
        lm['cs:' + String(it.key)] = sh.getLastRow();
      } else {
        const name = SB_BACK_[it.tab];
        if (name) {   /* V95: new rows are collected and written together at the end (a new batch can bring 200 cartons) */
          const P = app[name] || (app[name] = {}), key = String(it.key);
          if (P[key]) Object.assign(P[key], r);
          else { const kc = SB_TABLES_[name].k, cur = rows_(name).find(x => String(x[kc]) === key); if (cur) setRow_(name, cur._row, Object.assign({}, cur, r)); else P[key] = Object.assign({}, r); }
        }
      }
      ids.push(it.id);
    });
    Object.keys(app).forEach(n => { const a = Object.keys(app[n]).map(k => HEAD[n].map(h => app[n][k][h] == null ? '' : app[n][k][h])); if (!a.length) return; const sh = sheet_(n); room_(sh, a.length); sh.getRange(sh.getLastRow() + 1, 1, a.length, a[0].length).setValues(a); dropRows_(n); });
    sbCall_(cf, 'sb_pulled', { ids: ids, logmap: lm });
    res = ids.length;
  } finally { SBQ_ = was; lock.releaseLock(); }
  jobs.forEach(j => { try { sbJob_(j); } catch (e) { try { log_('system', 'job failed', String(j.job), String(e && e.message || e)); } catch (x) {} } });
  /* V136: a payment or Ready marked in the app releases a waiting order to PowerPro in the same minute, not at the next 5-minute run */
  if (!SBREL_ && jobs.some(j => j.job === 'notify' && /^(paid|ready)$/.test(String((j.a || [])[0])))) { try { CacheService.getScriptCache().remove('rel'); SBREL_ = true; release_(); } catch (e) {} }
  return res;
}
/* V96 (11 Dec): WhatsApp reports and the transfer PDF for saves made in Supabase first (outbox 'job' rows) */
let SBREL_ = false;
function sbJob_(j) {
  const isPk = c => c.status === 'packed' || c.status === 'picked' || c.status === 'sent' || c.status === 'transit';
  /* V97 (11 Dec): order / delivery buttons saved in Supabase first. notify = notify_ with the arguments the Supabase function built (same texts as here); release = PowerPro release (once per pull). */
  /* V98 (11 Dec): photos saved in Supabase Storage first. photoCopy puts the file in the same Drive folder as before and writes the Drive link back
     (sheet + Supabase); transferPhotoPdf makes the transfer PDF again when the signed list comes after receiving. */
  if (j.job === 'photoCopy') {
    const blob = UrlFetchApp.fetch(j.url).getBlob().setName(j.name || 'photo.jpg'); let fo;
    if (j.tab === 'Cartons') fo = folderFor_(j.folder);
    else { let root; try { root = DriveApp.getFolderById(props_().getProperty('ROOT_ID')); } catch (er) { root = DriveApp.getRootFolder(); } const it = root.getFoldersByName(j.folder); fo = it.hasNext() ? it.next() : root.createFolder(j.folder); }
    const f = fo.createFile(blob); if (j.share) { try { f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (er) {} }
    const url = f.getUrl(); CacheService.getScriptCache().put('sbp_' + j.path, url, 21600);
    const lk = wlock_(); lk.waitLock(20000);
    try {
      FRESH_ = true; const m = SB_TABLES_[j.tab], row = rows_(j.tab).find(x => String(x[m.k]) === String(j.key));
      /* V143 (29 Dec, Otto D261221-07 / -08 stayed open after "Mark sent"): this copy runs a few seconds after the photo, and writing the whole row
         (status 'open' as read here) with a new version put the delivery back to open after the send. Now only the photo cell changes, and in
         Supabase only while it still holds the sb: path. */
      if (row && String(row[j.col]) === 'sb:' + j.path) {
        const ci = HEAD[j.tab].indexOf(j.col); if (ci >= 0) { sheet_(j.tab).getRange(row._row, ci + 1).setValue(url); row[j.col] = url; touch_(j.tab); }
        try { const cf = sbConf_(); if (cf) UrlFetchApp.fetch(cf.url + '/rest/v1/' + m.t + '?' + m.k + '=eq.' + encodeURIComponent(String(j.key)) + '&' + j.col + '=eq.' + encodeURIComponent('sb:' + j.path),
          { method: 'patch', contentType: 'application/json', muteHttpExceptions: true, headers: { apikey: cf.key, Authorization: 'Bearer ' + cf.key, Prefer: 'return=minimal' }, payload: JSON.stringify({ [j.col]: url }) }); } catch (er) {}
      }
    } finally { lk.releaseLock(); }
    return;
  }
  if (j.job === 'transferPhotoPdf') {
    FRESH_ = true; const t = rows_('Transfers').find(x => x.id === j.id); if (!t || t.status !== 'received') return;
    const pdfUrl = transferPdf_(t); const lk = wlock_(); lk.waitLock(20000);
    try { FRESH_ = true; const t2 = rows_('Transfers').find(x => x.id === j.id); if (t2) { t2.pdf = pdfUrl; setRow_('Transfers', t2._row, t2); } } finally { lk.releaseLock(); }
    if (!j.stock) notify_('transfer signed', j.id, t.to, xferBody_(t, '✅ *TRANSFER COMPLETE* – ' + j.id, String(t.missing || '').split(' ').filter(Boolean), ['PDF (stock + carton IDs + signed list): ' + pdfUrl]), '', '');
    return;
  }
  if (j.job === 'notify') { const a = (j.a || []).slice(0, 12).map(x => typeof x === 'string' && x.indexOf('sb:') === 0 ? (CacheService.getScriptCache().get('sbp_' + x.slice(3)) || x) : x); if (!notify_.apply(null, a)) throw new Error('notify failed ' + a[0]); return; }
  if (j.job === 'release' || j.job === 'relcache') { CacheService.getScriptCache().remove('rel'); if (j.job === 'release' && !SBREL_) { SBREL_ = true; release_(); } return; }
  if (j.job === 'batchClosed') {
    const b = rows_('Batches').find(x => x.batch === j.batch); if (!b) return;
    batchNotify_(b, rows_('Cartons').filter(c => c.batch === j.batch), j.by);
  } else if (j.job === 'transferSent') {
    const t = rows_('Transfers').find(x => x.id === j.id); if (!t) return;
    const text = xferBody_(t, '🚚 *STOCK TRANSFER* – ' + t.id, [], ['Loaded by ' + tc_(j.by) + ' · ' + stamp_().slice(0, 16), 'Receiver: scan every carton in at ' + t.to + '.']);
    notify_('transfer', t.id, t.to, text, rows_('Cartons').filter(c => c.delivery === t.id).map(c => c.carton).join(' '), '');
  } else if (j.job === 'transferClosed') {
    const t = rows_('Transfers').find(x => x.id === j.id); if (!t) return;
    const mids = String(t.missing || '').split(/\s+/).filter(Boolean);
    const text = xferBody_(t, (mids.length ? '⚠️' : '✅') + ' *TRANSFER RECEIVED* – ' + t.id, mids, (mids.length ? ['', '❌ *Missing (' + mids.length + ')* – still in transit:'].concat(mids.map(x => '• ' + x)) : []).concat(t.note ? ['Note: ' + t.note] : []));
    let pdfUrl = ''; try { pdfUrl = transferPdf_(t); t.pdf = pdfUrl; setRow_('Transfers', t._row, t); } catch (er) { log_('system', 'transfer pdf failed', t.id, String(er && er.message || er)); }
    if (mids.length) notify_('transfer', t.id, t.to, text + (pdfUrl ? '\n\nPDF (stock + carton IDs' + (t.photo ? ' + signed list' : '') + '): ' + pdfUrl : ''), mids.join(' '), '');
    else if (t.photo && pdfUrl) notify_('transfer signed', t.id, t.to, xferBody_(t, '✅ *TRANSFER COMPLETE* – ' + t.id, [], ['PDF (stock + carton IDs + signed list): ' + pdfUrl]), '', '');
    try { CacheService.getScriptCache().remove('rel'); release_(); } catch (er) {}
  }
}
/* 8 Dec (Alfred): one photo per carton. Cartons that have the cake photo but still say 'photo' (waiting for the old label photo) become packed. */
function onePhotoFix_() {
  if (!rows_('Cartons').some(c => c.status === 'photo' && c.photo1)) return 0;
  const lock = wlock_(); if (!lock.tryLock(20000)) return 0;
  let n = 0;
  try { FRESH_ = true; rows_('Cartons').forEach(c => { if (c.status === 'photo' && c.photo1) { c.status = 'packed'; c.updatedAt = stamp_(); setRow_('Cartons', c._row, c); n++; } }); if (n) log_('SYSTEM', 'one photo: packed', String(n), ''); }
  finally { lock.releaseLock(); }
  return n;
}
function sbPullQ_() { try { sbPull_(); } catch (e) { try { console.log('sbPull ' + (e && e.message || e)); } catch (x) {} } }
function pull() { const t = Date.now(); let r; try { r = sbPull_(); } catch (e) { r = 'error ' + (e && e.message || e); } return { pulled: r, ms: Date.now() - t }; }
function sbHmacKey_() { const p = props_(); let k = p.getProperty('SB_HMAC'); if (!k) { k = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''); p.setProperty('SB_HMAC', k); } return k; }
/* 11 Dec: shared key for the bot's ppPromise call to the Supabase function (config 'ppkey'); also written to the bot sheet 'Key setup'!B5 so the bot can send it. Never shown in the app. */
function ppKey_() { const p = props_(); let k = p.getProperty('PP_KEY'); if (!k) { k = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''); p.setProperty('PP_KEY', k); }
  const ch = CacheService.getScriptCache(); if (ch.get('ppk_ok2') !== k.slice(0, 8)) { try { const sh = SpreadsheetApp.openById(BOT_SS_ID).getSheetByName('Key setup'); if (sh) { if (String(sh.getRange('B5').getValue() || '') !== k) sh.getRange('A5:B5').setValues([['Packing app key (auto, for ppPromise; do not share)', k]]); ch.put('ppk_ok2', k.slice(0, 8), 21600); } } catch (e) {} }
  return k; }
function sbSign_(s) { return Utilities.computeHmacSha256Signature(s, sbHmacKey_(), Utilities.Charset.UTF_8).map(b => ('0' + ((b + 256) % 256).toString(16)).slice(-2)).join(''); }
function sbPushOn_() { try { return props_().getProperty('SB_PUSH') === '1'; } catch (e) { return false; } }
/* the change packet for this call: rows of the tabs it wrote that differ from the last 5-minute copy, plus new Log rows and sign-ins. The page forwards it to the Supabase function 'beku', which checks the signature. */
function sbPack_() {
  const v = Date.now(), t = [];
  Object.keys(DIRTY_).forEach(tab => {
    const m = SB_TABLES_[tab]; if (!m || tab === 'Log') return;
    const cg = CHG_[tab]; if (cg && cg !== 'all' && MEMO_[tab]) { const s2 = MEMO_[tab].filter(r => cg[r._row]).map(r => sbRow_(m, r)); if (s2.length) t.push({ t: m.t, k: m.k, r: sbUniq_(tab, m, s2) }); return; }   // V82: only the rows this call changed
    let rows; try { rows = rows_(tab); } catch (e) { return; }
    let old = {}; try { old = JSON.parse(cacheGet_('sbh_' + tab) || '{}'); } catch (e) {}
    const send = []; rows.forEach(r => { const key = m.k === 'sheet_row' ? String(r._row) : String(r[m.k] || ''); if (!key) return; const row = sbRow_(m, r); if (old[key] !== sbHash_(m, row)) send.push(row); });
    if (send.length) t.push({ t: m.t, k: m.k, r: sbUniq_(tab, m, send) });
  });
  if (SBQ_.log.length) t.push({ t: 'log', k: 'sheet_row', r: SBQ_.log });
  if (SBQ_.ses.length) t.push({ t: 'sessions', k: 'h', r: SBQ_.ses });
  if (MEMO_.orders) try {   // 2b: bot order list read in this call, sent when it changed
    const oj = JSON.stringify(MEMO_.orders), oh = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, oj, Utilities.Charset.UTF_8)), ch = CacheService.getScriptCache();
    if (ch.get('sb_ord_h') !== oh) { t.push({ t: 'config', k: 'k', r: [{ k: 'orders', v: oj }] }); ch.put('sb_ord_h', oh, 21600); }
  } catch (e) {}
  if (REL_CHG_) try { t.push({ t: 'config', k: 'k', r: [{ k: 'rel', v: relJson_() }] }); } catch (e) {}   // V92
  try { const pj = JSON.stringify(ppCost_()), ph = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, pj, Utilities.Charset.UTF_8)), ch = CacheService.getScriptCache();   // V139
    if (ch.get('sb_ppc_h') !== ph) { t.push({ t: 'config', k: 'k', r: [{ k: 'ppcost', v: pj }] }); ch.put('sb_ppc_h', ph, 21600); } } catch (e) {}
  try { const xj = JSON.stringify(bekuPrices_()), xh = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, xj, Utilities.Charset.UTF_8)), ch = CacheService.getScriptCache();   // V140
    if (xj !== '[]' && ch.get('sb_prc_h') !== xh) { t.push({ t: 'config', k: 'k', r: [{ k: 'prices', v: xj }] }); ch.put('sb_prc_h', xh, 21600); } } catch (e) {}
  if (!t.length) return null;
  const p = JSON.stringify({ v: v, t: t });
  return { p: p, s: sbSign_(p) };
}
/* sign-ins (name and role only; a sign-in whose person left or changed PIN is sent as ended) and the packet key, for the Supabase function */
function sbExtra_() {
  const out = [], p = props_(), all = p.getProperties(), now = Date.now(), ses = [], team = teamRows_();
  Object.keys(all).forEach(k => {
    if (k.indexOf('ses_') !== 0) return; let s; try { s = JSON.parse(all[k]); } catch (e) { return; }
    const m = team.filter(r => r.active && normName_(r.name) === normName_(s.n) && (r.phone || '') === (s.p || '') && pinHash_(r.name, r.pin) === s.h);
    ses.push(+s.x > now && m.length === 1 ? { h: k, name: m[0].name, role: m[0].role || '', exp: +s.x } : { h: k, name: '', role: '', exp: 0 });
  });
  const ch = CacheService.getScriptCache(); let was = []; try { was = JSON.parse(ch.get('sb_ses_keys') || '[]'); } catch (e) {}
  const have = {}; ses.forEach(x => { have[x.h] = 1; }); was.forEach(h => { if (!have[h]) ses.push({ h: h, name: '', role: '', exp: 0 }); });
  out.push({ t: 'sessions', k: 'h', r: ses, after: () => ch.put('sb_ses_keys', JSON.stringify(Object.keys(have)), 21600) });
  let ord = []; try { ord = orders_(); } catch (e) {}
  out.push({ t: 'config', k: 'k', r: [{ k: 'hmac', v: sbHmacKey_() }, { k: 'catalog', v: JSON.stringify(CATALOG) }, { k: 'orders', v: JSON.stringify(ord) }, { k: 'rel', v: relJson_() }, { k: 'ppkey', v: JSON.stringify(ppKey_()) }, { k: 'ppcost', v: JSON.stringify(ppCost_()) }, { k: 'prices', v: JSON.stringify(bekuPrices_()) }] });  // 2b: the Supabase reads use the same catalog and bot order list
  return out;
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
  sbPullQ_();   // step 3: Supabase-first saves into the sheet before copying
  const ch = CacheService.getScriptCache(), out = {}, was = FRESH_, v = Date.now(); FRESH_ = true;
  try {
    Object.keys(SB_TABLES_).forEach(tab => {
      const m = SB_TABLES_[tab]; let rows = [];
      try { rows = rows_(tab); } catch (e) { out[tab] = 'no tab'; return; }
      const hk = 'sbh_' + tab; let old = {}; if (full !== true) { try { old = JSON.parse(cacheGet_(hk) || '{}'); } catch (e) { old = {}; } }
      const nu = {}, send = [];
      rows.forEach(r => { const key = m.k === 'sheet_row' ? String(r._row) : String(r[m.k] || ''); if (!key || key in nu) return; const row = sbRow_(m, r); nu[key] = sbHash_(m, row); if (old[key] !== nu[key]) send.push(row); });
      try { if (send.length) sbRpc_(cf, m.t, m.k, sbUniq_(tab, m, send), v); cachePut_(hk, JSON.stringify(nu), 21600); out[tab] = send.length + '/' + rows.length; }
      catch (e) { out[tab] = 'ERROR ' + (e && e.message || e); }
    });
    try {
      sbExtra_().forEach(x => {
        const hk = 'sbh_x_' + x.t, sig = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, JSON.stringify(x.r), Utilities.Charset.UTF_8));
        if (full !== true && cacheGet_(hk) === sig) { out[x.t] = '0/' + x.r.length; return; }
        try { if (x.r.length) sbRpc_(cf, x.t, x.k, x.r, v); ch.put(hk, sig, 21600); if (x.after) x.after(); out[x.t] = x.r.length + '/' + x.r.length; } catch (e) { out[x.t] = 'ERROR ' + (e && e.message || e); }
      });
    } catch (e) { out.extra = 'ERROR ' + (e && e.message || e); }
  } finally { FRESH_ = was; }
  props_().setProperty('SB_LAST', JSON.stringify({ at: stamp_(), full: full === true, tabs: out }));
  try { const bad = Object.keys(out).filter(k => /^ERROR/.test(String(out[k]))); sbHealth_('sync', !bad.length, bad.map(k => k + ': ' + String(out[k]).slice(6, 160)).join(' · ')); } catch (e) {}
  return out;
}
/* V133 (18 Dec): the Deliveries copy to the app failed for 16 hours (17-18 Dec) and the 2 AM check saw it, but only wrote it to tab Speed.
   Problems now go to Supabase config 'health'; the app shows managers a red card on the home page until it is fixed. */
function sbHealth_(kind, ok, detail) {
  const p = props_(); let h = {}; try { h = JSON.parse(p.getProperty('SB_HEALTH') || '{}'); } catch (e) {}
  const was = h[kind] || {}, now = stamp_();
  const nu = ok ? { ok: true, at: now } : { ok: false, at: now, since: was.ok === false ? (was.since || now) : now, detail: String(detail || '').slice(0, 600) };
  const changed = !!was.ok !== !!nu.ok || (!ok && was.detail !== nu.detail) || String(was.sent || '') < addMin_(now, -60);   // V134: also once an hour while fine (heartbeat)
  nu.sent = changed ? now : was.sent; h[kind] = nu; p.setProperty('SB_HEALTH', JSON.stringify(h));
  if (!changed && was.at) return;
  const cf = sbConf_(); if (!cf) return; try { sbRpc_(cf, 'config', 'k', [{ k: 'health', v: JSON.stringify(h) }], Date.now()); } catch (e) {}
}
function addMin_(st, m) { const d = new Date(Date.parse(String(st).replace(' ', 'T') + '+08:00') + m * 60000); return Utilities.formatDate(d, TZ, 'yyyy-MM-dd HH:mm:ss'); }
/* run once from the editor after the keys are in: copies everything */
function sbSyncAll() { return JSON.stringify(sbSync(true)); }
/* step 2a switch, run from the editor: packets in replies on / off */
function sbPushStart() { props_().setProperty('SB_PUSH', '1'); return 'push on'; }
function sbPushStop() { props_().deleteProperty('SB_PUSH'); return 'push off'; }
/* step 2a test, run from the editor: signs a packet with the first carton row and sends it to the Supabase function; result in tab Speed */
function sbPushTest() {
  const m = SB_TABLES_.Cartons, r = rows_('Cartons')[0], p = JSON.stringify({ v: Date.now(), t: [{ t: m.t, k: m.k, r: [sbRow_(m, r)] }] });
  const t = Date.now(), res = UrlFetchApp.fetch('https://wjmxczrwkmgvyjapwkqc.supabase.co/functions/v1/beku', { method: 'post', contentType: 'text/plain', muteHttpExceptions: true, payload: JSON.stringify({ fn: 'push', p: p, s: sbSign_(p) }) });
  const bad = UrlFetchApp.fetch('https://wjmxczrwkmgvyjapwkqc.supabase.co/functions/v1/beku', { method: 'post', contentType: 'text/plain', muteHttpExceptions: true, payload: JSON.stringify({ fn: 'push', p: p, s: sbSign_(p + 'x') }) });
  const out = 'good: ' + res.getContentText().slice(0, 200) + ' | wrong signature: ' + bad.getContentText().slice(0, 120);
  try { ss_().getSheetByName('Speed').appendRow([stamp_(), 'sbPushTest', Date.now() - t, out]); } catch (e) {}
  return out;
}
/* 8 Dec: times Supabase calls from Apps Script (step 2a sizing); result in tab Speed */
function sbPing() {
  const cf = sbConf_(); if (!cf) return 'no keys';
  const h = { apikey: cf.key, Authorization: 'Bearer ' + cf.key }, out = [];
  for (let i = 0; i < 3; i++) { const t = Date.now(); UrlFetchApp.fetch(cf.url + '/rest/v1/checks?select=id&limit=1', { headers: h, muteHttpExceptions: true }); out.push('get ' + (Date.now() - t)); }
  for (let i = 0; i < 2; i++) { const t = Date.now(); const r = rows_('Log').slice(-1).map(x => sbRow_(SB_TABLES_.Log, x)); sbPost_(cf, 'log', 'sheet_row', r); out.push('post ' + (Date.now() - t)); }
  const t2 = Date.now(); UrlFetchApp.fetchAll([0, 1, 2].map(() => ({ url: cf.url + '/rest/v1/checks?select=id&limit=1', headers: h, muteHttpExceptions: true }))); out.push('3 parallel ' + (Date.now() - t2));
  const t3 = Date.now(); rows_('Cartons'); out.push('sheet read cartons ' + (Date.now() - t3));
  try { ss_().getSheetByName('Speed').appendRow([stamp_(), 'sbPing', 0, out.join(', ')]); } catch (e) {}
  return out.join(', ');
}
/* nightly check (step 1, 8 Dec): every row in the sheet vs Supabase, per tab. Differences are re-sent at once; the result goes to tab Speed (call 'sbCheck') and property SB_CHECK. */
function sbGetAll_(cf, m) {
  const out = []; let off = 0;
  for (;;) {
    const res = UrlFetchApp.fetch(cf.url + '/rest/v1/' + m.t + '?select=*&order=' + encodeURIComponent(m.k) + '&limit=1000&offset=' + off, { muteHttpExceptions: true, headers: { apikey: cf.key, Authorization: 'Bearer ' + cf.key } });
    if (res.getResponseCode() >= 300) throw new Error(m.t + ' ' + res.getResponseCode() + ' ' + res.getContentText().slice(0, 200));
    const a = JSON.parse(res.getContentText()); out.push.apply(out, a); if (a.length < 1000) return out; off += 1000;
  }
}
function sbSig_(m, o) { return JSON.stringify(m.cols.map(c => { const v = o[c]; if (m.num.indexOf(c) >= 0) return v === null || v === undefined || v === '' ? null : +v; return v === null || v === undefined ? '' : String(v); })); }
function sbCheck() {
  const cf = sbConf_(); if (!cf) return 'no keys';
  sbPullQ_();   // step 3: Supabase-first saves into the sheet before comparing
  const t = Date.now(), v = t, res = {}, was = FRESH_; FRESH_ = true; let bad = 0;
  try {
    Object.keys(SB_TABLES_).forEach(tab => {
      const m = SB_TABLES_[tab]; let rows;
      try { rows = rows_(tab); } catch (e) { res[tab] = 'no tab'; return; }
      try {
        const db = {}; sbGetAll_(cf, m).forEach(o => { db[String(o[m.k])] = sbSig_(m, o); });
        let miss = 0, diff = 0; const fix = [], seen = {};
        rows.forEach(r => { const key = m.k === 'sheet_row' ? String(r._row) : String(r[m.k] || ''); if (!key || seen[key]) return; seen[key] = 1; const row = sbRow_(m, r);
          if (!(key in db)) { miss++; fix.push(row); } else if (db[key] !== sbSig_(m, row)) { diff++; fix.push(row); } });
        const extra = Object.keys(db).filter(k => !seen[k]).length;
        if (fix.length) sbRpc_(cf, m.t, m.k, fix, v);
        bad += miss + diff + extra;
        res[tab] = (miss + diff + extra) ? (rows.length + ' rows: ' + miss + ' missing, ' + diff + ' different (re-sent), ' + extra + ' only in Supabase') : 'ok ' + rows.length;
      } catch (e) { bad++; res[tab] = 'ERROR ' + (e && e.message || e); }
    });
  } finally { FRESH_ = was; }
  const sum = (bad ? 'DIFF ' : 'MATCH ') + Object.keys(res).map(k => k + ' ' + res[k]).join(' · ');
  props_().setProperty('SB_CHECK', JSON.stringify({ at: stamp_(), ok: !bad, tabs: res }));
  try { sbHealth_('check', !bad, Object.keys(res).filter(k => !/^ok /.test(String(res[k]))).map(k => k + ': ' + String(res[k]).slice(0, 160)).join(' · ')); } catch (e) {}
  try { const sh = ss_().getSheetByName('Speed'); if (sh) sh.appendRow([stamp_(), 'sbCheck', Date.now() - t, sum.slice(0, 45000)]); } catch (e) {}
  return sum;
}
/* warmUp runs this once a night, in the 2 AM (Malaysia) run */
function sbNightly_() {
  const now = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH'), day = now.slice(0, 10), p = props_();
  if (now.slice(11) !== '02' || p.getProperty('SB_CHECK_DAY') === day) return;
  p.setProperty('SB_CHECK_DAY', day); sbCheck();
}
/* managers paste service keys from the app's Keys page (beku.html#keys). Values are stored in Script properties and never returned. */
const KEY_NAMES_ = ['SB_URL', 'SB_KEY', 'ANTHROPIC_KEY', 'PLACES_KEY', 'OPENAI_KEY'];
/* 13 Dec (Alfred: check a lead is a real food business before the priced catalogue): Google Places API key, pasted here, goes to bot sheet
   'Key setup' row 7 (B7); the bot's importPlacesKey_ moves it into GOOGLE_PLACES_KEY and writes the result in C7. Rows 5 (ppPromise) and 6 (Claude) are taken. */
function botPlacesQueue_(v) { const sh = SpreadsheetApp.openById(BOT_SS_ID).getSheetByName('Key setup'); if (!sh) throw new Error('Bot sheet tab "Key setup" not found.');
  sh.getRange('A7:B7').setValues([['GOOGLE_PLACES_KEY (Google Places API key, sent here by the packing app Settings page; moved into the bot within 5 minutes and this cell cleared)', v]]); }
function botPlacesStatus_() { try { const sh = SpreadsheetApp.openById(BOT_SS_ID).getSheetByName('Key setup'); return sh ? { pending: !!String(sh.getRange('B7').getValue() || ''), status: String(sh.getRange('C7').getDisplayValue() || '') } : null; } catch (e) { return null; } }
/* V115 (Alfred 12 Dec: switch every AI call from OpenAI to Claude). One Claude key pasted here (ANTHROPIC_KEY) is also queued to the bot sheet
   'Key setup'!B6; the bot (v66 importAnthropicKey_, every 5 min) moves it into its ANTHROPIC_API_KEY, clears B6 and writes the result in C6. */
const CLAUDE_MODEL_DEFAULT_ = 'claude-opus-5-5';
function claudeAsk_(key, body) {   // raw Messages API call (Apps Script has no SDK). Returns the reply text; throws on error or refusal.
  body.fallbacks = 'default';
  const r = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', { method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-beta': 'server-side-fallback-2026-07-01' }, payload: JSON.stringify(body) });
  const j = JSON.parse(r.getContentText()); if (r.getResponseCode() !== 200) throw new Error((j.error && j.error.message) || ('HTTP ' + r.getResponseCode()));
  if (j.stop_reason === 'refusal') throw new Error('refused');
  return (j.content || []).filter(b => b.type === 'text').map(b => b.text).join('').trim();
}
/* V116: row 6, not row 5 (row 5 is the ppPromise key written by ppKey_; V115 overwrote it by mistake, ppk_ok2 below makes ppKey_ write it back). */
function botClaudeQueue_(v) { const sh = SpreadsheetApp.openById(BOT_SS_ID).getSheetByName('Key setup'); if (!sh) throw new Error('Bot sheet tab "Key setup" not found.');
  sh.getRange('A6:B6').setValues([['ANTHROPIC_API_KEY (Claude key, sent here by the packing app Settings page; moved into the bot within 5 minutes and this cell cleared)', v]]); }
function botClaudeStatus_() { try { const sh = SpreadsheetApp.openById(BOT_SS_ID).getSheetByName('Key setup'); return sh ? { pending: !!String(sh.getRange('B6').getValue() || ''), status: String(sh.getRange('C6').getDisplayValue() || '') } : null; } catch (e) { return null; } }
/* V93 (11 Dec, bot thread + Alfred): put an OpenAI key into the WhatsApp bot without opening its script. The key goes into bot sheet
   'Key setup'!B4; the bot's importOpenAIKey_ (every 5 min) moves it into its OPENAI_API_KEY, clears B4 and writes the result in C4. Never sent back. */
function botKey(tok, value) {
  const u = user_(tok); if (!isMgr_(u)) throw new Error('Managers only.');
  const sh = SpreadsheetApp.openById(BOT_SS_ID).getSheetByName('Key setup'); if (!sh) throw new Error('Bot sheet tab "Key setup" not found.');
  let v = String(value == null ? '' : value).trim(); const pasted = !!v;
  if (!v) { v = props_().getProperty('OPENAI_KEY') || ''; if (!v) throw new Error('No OpenAI key saved in the packing app yet. Paste one first.'); }
  if (!/^sk-/.test(v) || v.length > 400) throw new Error('That is not an OpenAI key (it starts with sk-).');
  sh.getRange('B4').setValue(v); log_(u.name, 'bot key queued', 'OPENAI_API_KEY', pasted ? 'pasted' : 'copied from packing');
  return { queued: true, bot: botKeyStatus_() };
}
function botKeyStatus_() { try { const sh = SpreadsheetApp.openById(BOT_SS_ID).getSheetByName('Key setup'); return sh ? { pending: !!String(sh.getRange('B4').getValue() || ''), status: String(sh.getRange('C4').getDisplayValue() || '') } : null; } catch (e) { return null; } }
function keyStatus(tok) {
  const u = user_(tok); if (!isMgr_(u)) throw new Error('Managers only.');
  const p = props_(); let last = null; try { last = JSON.parse(p.getProperty('SB_LAST') || 'null'); } catch (e) {}
  let chk = null; try { chk = JSON.parse(p.getProperty('SB_CHECK') || 'null'); } catch (e) {}
  return { keys: KEY_NAMES_.map(n => ({ name: n, set: !!p.getProperty(n) })), sbLast: last, sbCheck: chk, bot: botKeyStatus_(), botClaude: botClaudeStatus_(), botPlaces: botPlacesStatus_(), helpUses: helpUses_() };
}
function keySet(tok, name, value) {
  const u = user_(tok); if (!isMgr_(u)) throw new Error('Managers only.');
  if (KEY_NAMES_.indexOf(name) < 0) throw new Error('Unknown key.');
  value = String(value == null ? '' : value).trim(); if (!value || value.length > 400) throw new Error('Paste the whole key.');
  if (name === 'SB_URL' && !/^https:\/\/[a-z0-9]+\.supabase\.co\/?$/.test(value)) throw new Error('That is not a Supabase project URL (https://….supabase.co).');
  if (name === 'SB_KEY' && !/^sb_secret_/.test(value)) throw new Error('Use the SECRET key (it starts with sb_secret_), not the publishable one.');
  if (name === 'ANTHROPIC_KEY' && !/^sk-ant-[\w-]{20,}$/.test(value)) throw new Error('That is not a Claude key (it starts with sk-ant-).');
  if (name === 'PLACES_KEY' && !/^AIza[\w-]{30,}$/.test(value)) throw new Error('That is not a Google API key (it starts with AIza).');
  props_().setProperty(name, value); log_(u.name, 'key set', name, '');
  if (name === 'PLACES_KEY') { try { botPlacesQueue_(value); log_(u.name, 'bot key queued', 'GOOGLE_PLACES_KEY', 'copied from packing'); } catch (e) { log_(u.name, 'bot key queue failed', 'GOOGLE_PLACES_KEY', String(e.message || e)); } }
  if (name === 'ANTHROPIC_KEY') { try { botClaudeQueue_(value); log_(u.name, 'bot key queued', 'ANTHROPIC_API_KEY', 'copied from packing'); } catch (e) { log_(u.name, 'bot key queue failed', 'ANTHROPIC_API_KEY', String(e.message || e)); } }
  let sync = null; if (/^SB_/.test(name) && sbConf_()) { try { sync = sbSync(true); } catch (e) { sync = 'ERROR ' + (e && e.message || e); } }
  return { name: name, set: true, sync: sync };
}
/* ---------- web app ---------- */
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
    m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(s); if (m) { let a = +m[1], b = +m[2]; if (a > 12) { const t = a; a = b; b = t; } return m[3] + '-' + ('0' + a).slice(-2) + '-' + ('0' + b).slice(-2); }
    m = /^(\d{1,2})\s+([A-Za-z]{3})[a-z]*\s+(\d{4})/.exec(s); if (m) { const mo = 'janfebmaraprmayjunjulaugsepoctnovdec'.indexOf(m[2].toLowerCase()) / 3 + 1; if (mo >= 1) return m[3] + '-' + ('0' + mo).slice(-2) + '-' + ('0' + m[1]).slice(-2); } return ''; };   // '3 Jan 2027' (Samples tracker)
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
  const bc = tab('Bukku customers'); let hasB = false, hasZ = false;
  if (bc.ok) {
    const c = (re, not) => col(bc, re, not), x8 = (re, not) => bc.h.findIndex((x, i) => i >= 8 && re.test(x) && !(not && not.test(x)));   // I–Y: the bot's nightly Bukku totals (beku invoices only)
    const L = c(/^legal/), D = c(/^display/), C = c(/^code/), P = c(/^phone/), St = c(/^status/), G0 = c(/^last inv/), H = c(/^invoices$/), I = x8(/contact|bukku\s*id/), J = x8(/currenc/), K = x8(/first/),
      L2 = x8(/last/), M = x8(/invoiced|invoice total|total invoiced/, /90|last|first/), N = x8(/credit note|\bcn\b/), O = x8(/outstanding/), Pd = x8(/overdue/), Q = x8(/unused|unapplied|credit left|available credit/), R = x8(/carton|ctn/),
      Sq = x8(/pack|other/), Tf = x8(/free|foc/), U = x8(/90/, /rm|amount|myr|value|invoiced|total/), Vv = x8(/90/, /^invoices? last/), X = x8(/whatsapp/), Y = x8(/beku inv/), Z = x8(/group|categor/), G = L2 >= 0 ? L2 : G0;
    hasB = M >= 0 || Q >= 0; hasZ = Z >= 0;
    bc.rows.forEach(r => {
      const name = cell(r, D) || cell(r, L); if (!name || /^cash\s*sales?$/i.test(name)) return;   // Bukku's walk-in contact, not a shop
      const e = ent(name); e.lg = cell(r, L) !== name ? cell(r, L) : ''; e.code = cell(r, C); e.cid = cell(r, I); e.src.bukku = 1; e.inactive = /inactive/i.test(cell(r, St)); e.bgrp = cell(r, Z); e.beku = /beku|singapore|malaysia|food service|distributor|wholesale/i.test(e.bgrp);   // Bukku groups of BEKU customers (13 Dec: Malaysia Food Service, Singapore, Singapore Food Service, Singapore Distributor)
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
      const items = parseItems_(cell(r, oI)).filter(x => !x.sample && !x.loose), d = day(r, oD), inv = cell(r, oInv);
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
  /* Alfred 13 Dec 4:30 PM: "all beku customer are being cat in bukku as beku … the rest is not". A Bukku contact counts only when its Bukku group (col Z, from the bot)
     says BEKU; with col Z missing, a Bukku contact shows only when it also has BEKU activity here (order, group, sample, details, chat). */
  const bekuOk = e => !e.code ? true : hasZ ? (e.beku || !!e.src.sample || !!e.src.details) : Object.keys(e.src).some(k => k !== 'bukku');   // sample / details: still a BEKU lead, flagged nogrp
  const rows = E.filter(e => (e.n || e.ph.length) && bekuOk(e)).map(e => {
    const orders = Math.max(e.inv, e.on), last = [e.blast, e.olast].sort().pop() || '';
    const sampleOnly = e.s && e.on === 0 && e.inv <= 1;
    const tag = e.inv > 0 && !sampleOnly || e.on > 0 ? 'Customer' : e.s ? 'Sample' : e.lead || e.chat || e.fc ? 'Lead' : e.pr ? 'Prospect' : 'Account';
    const s = e.s ? Object.assign({}, e.s, { open: (/unused|^active/i.test(e.s.st) || (!!(e.s.paid || e.s.free) && !/^used|expired|waiting|not applicable/i.test(e.s.st))) && (!e.s.exp || e.s.exp >= today) }) : null;   // tracker K: Credit unused / Used INV-x / Expired / Waiting payment
    const noOrderAfterSample = !!(e.s && e.s.d && !(e.olast > e.s.d) && !(e.blast > addDays_(e.s.d, 1)));
    const fu = !!(e.chat && e.chat.o && (!e.chat.i || e.chat.i < e.chat.o) && e.chat.o < old2);
    const wa = e.link || (e.ph[0] ? 'https://wa.me/' + e.ph[0] : '');
    const keys = e.ph.map(p => 'P:' + p).concat(e.code ? ['B:' + e.code] : [], e.grp ? ['G:' + e.grp] : [], custNk_(e.n).length >= 3 ? ['N:' + custNk_(e.n)] : []);
    return { nogrp: !!(hasZ && e.code && !e.beku), k: keys[0] || 'N:' + e.n, ks: keys, n: e.n || '+' + e.ph[0], lg: e.lg, tag: tag, area: e.area, type: e.type, ph: e.ph[0] || '', grp: !!e.grp, wa: wa, code: e.code, inactive: e.inactive,
      ord: orders, ctn: e.bctn || e.octn, qty: e.bqty, amt: Math.round(((e.bamt ? e.bamt - e.bcn : e.oamt)) * 100) / 100, amtSrc: e.bamt ? 'bukku' : 'orders', last: last, first: e.first || e.ofirst,
      credit: e.credit, out: e.out, od: e.od, unpaid: e.unpaid, i90: e.i90, a90: e.a90, cur: e.cur, foc: !!(e.foc || e.fc || (e.s && e.s.free)), s: s, sNo: noOrderAfterSample,
      lead: e.lead, pr: e.pr, chat: e.chat, fu: fu, quiet: tag === 'Customer' && !!last && last < ago(30), src: Object.keys(e.src), r: e.r.sort((a, b) => (b.d || '').localeCompare(a.d || '')).slice(0, 6) };
  });
  return { rows: rows, at: stamp_().slice(0, 16), hasBukku: hasB, hasGroups: hasZ, hasChat: hasC, ms: Date.now() - T0 };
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
/* V122 (bot v74 ask, 13 Dec): when a sample-box delivery is delivered in this app, write the date into the bot's Samples tab col I (match col F = Bukku invoice),
   only where I is still empty. The bot's 5-minute sweep then sets J (credit expires) and K (credit status). Runs in the 5-minute warm-up. */
function sampleDelivered_() {
  const sh = SpreadsheetApp.openById(BOT_SS_ID).getSheetByName('Samples'); if (!sh || sh.getLastRow() < 2) return 0;
  const v = sh.getRange(2, 1, sh.getLastRow() - 1, 9).getValues(), want = {};
  v.forEach((r, i) => { const inv = String(r[5] || '').trim().toUpperCase(); if (/^INV-/.test(inv) && !String(r[8] || '').trim()) want[inv] = i + 2; });
  if (!Object.keys(want).length) return 0;
  let n = 0;
  rows_('Deliveries').forEach(d => { const inv = String(d.invoice || '').trim().toUpperCase(), row = want[inv]; if (!row || !d.deliveredAt || d.status === 'cancelled') return;
    const dt = new Date(String(d.deliveredAt).slice(0, 10) + 'T12:00:00+08:00'); if (isNaN(dt)) return;
    sh.getRange(row, 9).setNumberFormat('@').setValue(Utilities.formatDate(dt, TZ, 'd MMM yyyy')); delete want[inv]; n++; });
  return n;
}
function customersList(tok, fresh) {
  const u = custUser_(tok);
  let base = fresh ? null : bigGet_('cust_v2');
  if (!base) { base = custBuild_(); bigPut_('cust_v2', base, 600); }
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
/* ---------- V126 (Alfred 17 Dec): batch photo check for managers only; staff are never stopped.
   "each batch, staff will click n confirm the picture is real. and before that, the api will check all photo ... flag out circle it immediately
   if got, show it in my app. no need to show staff, staff can still proceed ... red or orange card ... all ok or send to team or repack."
   Done packing: staff tick "every photo is its own carton" and close as usual. The page then calls photoConfirm, which sends every carton photo
   of the batch to Claude in one go: red = two cartons look like the same carton (any angle: layout, wrinkles, tape, marks), orange = smaller
   things (torn or open wrap, damaged cake, count looks off, something that shouldn't be there, lid closed, blurry). Each flag has a box
   (0-1000 of the photo) that the app circles. One row per check on tab 'Photo checks'; managers see red/orange cards on the home page and
   choose All OK, Send to team or Repack (= batchRetake). warmUp checks any closed batch the page missed. Model: PHOTO_CLAUDE_MODEL. ---------- */
const PC_TAB_ = 'Photo checks', PC_HEAD_ = ['at', 'carton', 'batch', 'who', 'verdict', 'same as', 'reason', 'by', 'hash', 'ms'], PF_FROM_ = '2026-12-17';
function pcSheet_() {
  const ss = ss_(); let sh = ss.getSheetByName(PC_TAB_);
  if (!sh) { sh = ss.insertSheet(PC_TAB_); sh.appendRow(PC_HEAD_); sh.setFrozenRows(1); sh.getRange(1, 1, 1, PC_HEAD_.length).setFontWeight('bold'); sh.getRange(1, 1, 3000, PC_HEAD_.length).setNumberFormat('@'); }
  return sh;
}
function pcRows_() { const sh = pcSheet_(), n = sh.getLastRow(); return n < 2 ? [] : sh.getRange(2, 1, n - 1, PC_HEAD_.length).getDisplayValues(); }
function pcAdd_(row) { const sh = pcSheet_(), lock = wlock_(); lock.waitLock(20000); try { sh.appendRow(row); } finally { lock.releaseLock(); } }
/* latest state per batch: { verdict: ok|flag-red|flag-orange|error|resolved|reset|confirmed, flags, at, who, action } */
function pfState_() { const o = {}; pcRows_().forEach(r => { const b = r[2]; if (!b) return; const v = r[4];
  if (/^(ok|flag-red|flag-orange|error)$/.test(v)) { let f = []; try { f = JSON.parse(r[6] || '[]'); } catch (e) {} o[b] = { verdict: v, flags: f, at: r[0], who: r[3], same: r[5] }; }
  else if (v === 'resolved' && o[b]) { o[b].verdict = 'resolved'; o[b].action = r[5]; o[b].by = r[3]; }
  else if (v === 'reset') o[b] = { verdict: 'reset', at: r[0] };
  else if (v === 'confirmed' && !o[b]) o[b] = { verdict: 'confirmed', at: r[0], who: r[3] }; }); return o; }
function pfBytes_(c) {   // the carton's own photo 1: Drive link, else the Drive copy by name, else Supabase Storage
  const p = String(c.photo1 || ''), m = /\/d\/([\w-]{20,})/.exec(p);
  if (m) try { return DriveApp.getFileById(m[1]).getBlob().getBytes(); } catch (e) {}
  try { const it = folderFor_(c.batch).getFilesByName(c.carton + '_1.jpg'); let f = null; while (it.hasNext()) { const x = it.next(); if (!f || x.getDateCreated() > f.getDateCreated()) f = x; } if (f) return f.getBlob().getBytes(); } catch (e) {}
  if (/^sb:/.test(p)) { const cf = sbConf_(); if (cf) { const r = UrlFetchApp.fetch(cf.url + '/storage/v1/object/photos/' + p.slice(3), { muteHttpExceptions: true, headers: { apikey: cf.key, Authorization: 'Bearer ' + cf.key } }); if (r.getResponseCode() < 300) return r.getBlob().getBytes(); } }
  return null;
}
/* V128 (Alfred 17 Dec 1:13 PM after the 15-batch backcheck: "so far those check they are still consider ok. too much flag.")
   Only real problems are flagged now: no glare, angle, framing, small marks, tilt or decoration notes. Red needs one-off details. */
const PF_RED_ = 'Cartons of the same product always look alike: the cakes are mould-made, decorations and toppings sit in the same spots, and staff pack every carton in the same layout. ' +
  'So matching cake decorations, topping positions, pack layout or tray layout are NOT evidence. Flag red ONLY when you are sure: at least three one-off details that cannot repeat on another carton match ' +
  '(the same creases or folds in a wrap or bubble wrap, the same tape or sticker position, the same dent, tear, stain or mark on the box or flap, the same objects around the box). If in doubt, do not flag red. ';
const PF_ORANGE_ = 'ORANGE only for a REAL problem the manager would act on: a missing pack or piece (count clearly lower than the stated pieces per carton, an empty slot or filler where a pack should be); ' +
  'something that should not be in the carton (foreign object, empty tray, loose filler); a cake that is clearly smashed, broken in pieces or melted; a wrong or different product mixed in; a wrap clearly torn or open; ' +
  'or a photo where the cakes cannot be checked at all (lid closed, mostly out of frame, black or fully blurred). ' +
  'NEVER flag: glare or reflections, camera angle, a cut-off edge, dim light, a cake slightly tilted or off-centre, a topping or decoration slightly shifted or different, small crumbs, specks or marks, forks, box wear or corners, lid creases. ' +
  'If in doubt, do not flag. Most photos have no flags. At most 2 flags per photo. ';
function pfRun_(batch, who) {
  const t0 = Date.now(); sbPullQ_(); FRESH_ = true;
  const b = rows_('Batches').find(x => x.batch === batch); if (!b) throw new Error('Batch not found.');
  const cs = rows_('Cartons').filter(c => c.batch === batch && ['packed', 'picked', 'sent', 'transit'].indexOf(c.status) >= 0).sort((x, y) => (+x.n) - (+y.n)).slice(0, 60);
  const key = props_().getProperty('ANTHROPIC_KEY');
  let verdict = 'ok', flags = [], why = '';
  try {
    if (!key) throw new Error('no Claude key');
    const content = [], got = [];
    cs.forEach(c => { const by = pfBytes_(c); if (!by) return; got.push(c.carton); content.push({ type: 'text', text: 'Carton ' + c.carton + ' (number ' + String(c.n).padStart(2, '0') + '):' }, { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: Utilities.base64Encode(by) } }); });
    if (!got.length) throw new Error('no photos found');
    content.push({ type: 'text', text: 'Batch ' + batch + ': ' + b.name + ', ' + b.ctype + ', ' + (b.pcs || '?') + ' pieces per carton, ' + got.length + ' carton photos above. Reply with the JSON only.' });
    const sys = 'You check packing photos for BEKU, a frozen cake maker, so a manager can catch problems. Every carton of a batch must have its OWN photo, taken from above with the lid open so all the cakes inside show. ' +
      'The app writes the carton code on a dark band in the bottom-left corner of each photo: ignore that band.\n' +
      'RED (serious): two photos that show the SAME physical carton (one carton photographed twice, or one photo used again), filed under two carton codes. The second shot may be from another angle, distance, rotation, crop or light, so never judge by framing. ' +
      'Judge by details that belong to one physical carton: the exact layout and count of the packs, the folds, creases and wrinkles of each wrap and where they sit, gaps and tilts between packs, tape, stickers, marks, stains, dents and tears on the box and flaps, and what is around the box. ' +
      PF_RED_ + 'Flag BOTH photos of the pair (same_as = the other carton).\n' + PF_ORANGE_ +
      'For each flag give a box around the exact spot to circle, as [x0, y0, x1, y1] in 0-1000 of that photo\'s width and height (for red, the matching details).\n' +
      'Reply with JSON only: {"flags": [{"carton": "<carton code>", "level": "red|orange", "same_as": "<other carton code for red, else empty>", "issue": "<max 20 words, plain English>", "box": [x0, y0, x1, y1]}]}. No problems: {"flags": []}.';
    const txt = claudeAsk_(key, { model: props_().getProperty('PHOTO_CLAUDE_MODEL') || CLAUDE_MODEL_DEFAULT_, max_tokens: 16000, output_config: { effort: 'high' }, system: sys, messages: [{ role: 'user', content: content }] });
    const m = txt.match(/\{[\s\S]*\}/); if (!m) throw new Error('no JSON in the reply');
    const okC = {}; got.forEach(c => okC[c] = 1);
    const fix = c => { c = String(c || '').toUpperCase().trim(); if (okC[c]) return c; const h = got.find(g => g.slice(-c.length) === c && c.length >= 2); return h || ''; };
    flags = (JSON.parse(m[0]).flags || []).map(f => ({ carton: fix(f.carton), level: f.level === 'red' ? 'red' : 'orange', same: fix(f.same_as), issue: clean_(f.issue, 200),
      box: Array.isArray(f.box) && f.box.length === 4 ? f.box.map(v => Math.max(0, Math.min(1000, Math.round(+v || 0)))) : null })).filter(f => f.carton)
      .filter((f, i, a) => f.level === 'red' || a.slice(0, i).filter(g => g.carton === f.carton && g.level !== 'red').length < 2);   // V128: max 2 orange per photo
    verdict = flags.some(f => f.level === 'red') ? 'flag-red' : flags.length ? 'flag-orange' : 'ok';
    why = got.length + ' photo(s) checked';
  } catch (e) { verdict = 'error'; why = String(e.message || e).slice(0, 200); }
  pcAdd_([stamp_(), batch, batch, who || 'SYSTEM', verdict, flags.filter(f => f.level === 'red').map(f => f.carton).join(' '), verdict === 'error' ? why : JSON.stringify(flags).slice(0, 45000), 'claude', why, String(Date.now() - t0)]);
  if (verdict === 'flag-red' || verdict === 'flag-orange') try { log_(who || 'SYSTEM', 'photo flag', batch, flags.length + ' flag(s), ' + verdict); } catch (e) {}
  return { verdict: verdict, n: flags.length };
}
/* V127 (Alfred 17 Dec 1 PM: "claude should look at them and compare it the moment the uploaded, not until all"). Each carton photo is checked
   as soon as it is taken: the page sends it with the batch's other carton photos (up to 20 nearest numbers, small copies) and Claude
   compares at once. The result is merged into the batch's flags (same red / orange numbers and manager cards); staff see nothing else. */
function photoUpCheck(tok, cid, img, refs) {
  const u = user_(tok), t0 = Date.now(); cid = clean_(cid, 40).toUpperCase(); const batch = cid.replace(/-\d+$/, '');
  if (!/^[A-Z][A-Z0-9]*-\d{6}-[A-Z]-\d{2,3}$/.test(cid)) throw new Error('Unknown carton.');
  if (!/^data:image\/jpeg;base64,/.test(String(img || ''))) throw new Error('No photo.');
  refs = (Array.isArray(refs) ? refs : []).filter(r => r && /^data:image\/jpeg;base64,/.test(String(r.data || '')) && String(r.carton || '').toUpperCase() !== cid).slice(0, 20);
  const key = props_().getProperty('ANTHROPIC_KEY'); if (!key) return { verdict: 'skip' };
  const b = rows_('Batches').find(x => x.batch === batch) || {};
  const b64 = d => String(d).replace(/^data:image\/jpeg;base64,/, ''), im = d => ({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: b64(d) } });
  const content = [{ type: 'text', text: 'NEW photo, carton ' + cid + ':' }, im(img)];
  refs.forEach(r => content.push({ type: 'text', text: 'Earlier photo, carton ' + clean_(r.carton, 40).toUpperCase() + ':' }, im(r.data)));
  content.push({ type: 'text', text: 'Batch ' + batch + ': ' + (b.name || '') + ', ' + (b.ctype || '') + ', ' + (b.pcs || '?') + ' pieces per carton. ' + (refs.length ? 'Compare the NEW photo with every earlier photo, then check the NEW photo itself.' : 'No earlier photos: only check the NEW photo itself.') + ' Reply with the JSON only.' });
  const sys = 'You check packing photos for BEKU, a frozen cake maker, so a manager can catch problems. Every carton of a batch must have its OWN photo, taken from above with the lid open so all the cakes inside show. ' +
    'The app writes the carton code on a dark band in the bottom-left corner of each photo: ignore that band.\n' +
    'RED (serious): the NEW photo shows the SAME physical carton as an earlier photo (one carton photographed twice, or a photo used again). The shot may be from another angle, distance, rotation, crop or light, so never judge by framing. ' +
    'Judge by details that belong to one physical carton: the exact layout and count of the packs, the folds, creases and wrinkles of each wrap and where they sit, gaps and tilts between packs, tape, stickers, marks, stains, dents and tears on the box and flaps, and what is around the box. ' +
    PF_RED_ + '\n' + PF_ORANGE_ + '(ORANGE is about the NEW photo only.)\n' +
    'Boxes are [x0, y0, x1, y1] in 0-1000 of that photo\'s width and height, around the exact spot to circle.\n' +
    'Reply with JSON only: {"flags": [{"level": "red|orange", "same_as": "<earlier carton code for red, else empty>", "issue": "<max 20 words, plain English>", "box": [x0, y0, x1, y1], "same_box": [x0, y0, x1, y1] or null (red only: the matching spot on the earlier photo)}]}. No problems: {"flags": []}.';
  let flags = [], verdict = 'ok';
  try {
    const txt = claudeAsk_(key, { model: props_().getProperty('PHOTO_CLAUDE_MODEL') || CLAUDE_MODEL_DEFAULT_, max_tokens: 8000, output_config: { effort: 'medium' }, system: sys, messages: [{ role: 'user', content: content }] });
    const m = txt.match(/\{[\s\S]*\}/); if (!m) throw new Error('no JSON in the reply');
    const rc = refs.map(r => String(r.carton).toUpperCase()), fix = c => { c = String(c || '').toUpperCase().trim(); return rc.indexOf(c) >= 0 ? c : (rc.find(g => c.length >= 2 && g.slice(-c.length) === c) || ''); };
    const bx = v => Array.isArray(v) && v.length === 4 ? v.map(x => Math.max(0, Math.min(1000, Math.round(+x || 0)))) : null;
    (JSON.parse(m[0]).flags || []).forEach(f => {
      const red = f.level === 'red', same = red ? fix(f.same_as) : '';
      if (red && !same) return;
      if (!red && flags.filter(g => g.carton === cid && g.level === 'orange').length >= 2) return;   // V128: max 2 orange per photo
      flags.push({ carton: cid, level: red ? 'red' : 'orange', same: same, issue: clean_(f.issue, 200), box: bx(f.box) });
      if (red) flags.push({ carton: same, level: 'red', same: cid, issue: 'Looks like the same carton as ' + cid.split('-').pop() + ': ' + clean_(f.issue, 160), box: bx(f.same_box) });
    });
  } catch (e) { try { log_(u.name, 'photo check error', cid, String(e.message || e).slice(0, 150)); } catch (x) {} return { verdict: 'skip' }; }
  const lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    const st = pfState_()[batch]; let all = st && /^(ok|flag-)/.test(st.verdict) ? (st.flags || []) : [];
    all = all.filter(f => f.carton !== cid && f.same !== cid).concat(flags);
    verdict = all.some(f => f.level === 'red') ? 'flag-red' : all.length ? 'flag-orange' : 'ok';
    pcAdd_([stamp_(), cid, batch, u.name, verdict, all.filter(f => f.level === 'red').map(f => f.carton).join(' '), JSON.stringify(all).slice(0, 45000), 'claude-upload', refs.length + ' earlier photo(s)', String(Date.now() - t0)]);
  } finally { lock.releaseLock(); }
  return { verdict: verdict, n: flags.length };
}
/* staff tapped Done packing with the tick: record who confirmed, then check the batch (the page doesn't wait for the answer) */
function photoConfirm(tok, batch) {
  const u = user_(tok); batch = clean_(batch, 40).toUpperCase(); if (!/^[A-Z][A-Z0-9]*-\d{6}-[A-Z]$/.test(batch)) throw new Error('Unknown batch.');
  const had = pfState_()[batch];   // V127: photos are checked on upload; the whole batch is checked here only if none was
  pcAdd_([stamp_(), batch, batch, u.name, 'confirmed', '', 'Staff confirmed every photo is its own carton', 'staff', '', '0']);
  if (had && /^(ok|flag-|resolved)/.test(had.verdict)) return { verdict: had.verdict, upload: true };
  return pfRun_(batch, u.name);
}
function pfOpen_() {   // batches with a red/orange check not yet dealt with
  const st = pfState_(), B = {}; rows_('Batches').forEach(b => B[b.batch] = b);
  return Object.keys(st).filter(k => /^flag-/.test(st[k].verdict)).map(k => ({ batch: k, level: st[k].verdict === 'flag-red' ? 'red' : 'orange', at: st[k].at, who: st[k].who, flags: st[k].flags,
    name: B[k] ? B[k].name : '', ctype: B[k] ? B[k].ctype : '', status: B[k] ? B[k].status : '' })).sort((a, b) => (a.level === b.level ? (a.at < b.at ? 1 : -1) : a.level === 'red' ? -1 : 1));
}
function photoFlags(tok) { const u = user_(tok); if (!isMgr_(u)) return []; return pfOpen_(); }
/* one batch's latest check, for the batch grid (red / orange carton numbers) */
function photoFlagBatch(tok, batch) { user_(tok);   // Alfred 17 Dec: red numbers in the staff view too (nothing is blocked)
  const s = pfState_()[clean_(batch, 40).toUpperCase()]; return s || null; }
function photoResolve(tok, batch, action, note) {
  const u = user_(tok); if (!isMgr_(u)) throw new Error('Managers only.');
  batch = clean_(batch, 40).toUpperCase(); action = /^(ok|team|repack)$/.test(action) ? action : 'ok'; note = clean_(note, 300);
  let r = null; if (action === 'repack') r = batchRetake_(u, batch, 'Repack after photo check' + (note ? ': ' + note : ''));
  pcAdd_([stamp_(), batch, batch, u.name, 'resolved', action, note || (action === 'ok' ? 'All OK' : action === 'team' ? 'Sent to team' : 'Repack'), 'manager', '', '0']);
  log_(u.name, 'photo check ' + action, batch, note);
  return { done: true, retake: r };
}
/* warmUp: a closed batch (since PF_FROM_) with no check yet gets one (one batch per run) */
function pfSweep_() {
  const st = pfState_(), from = PF_FROM_;
  const b = rows_('Batches').filter(x => x.status === 'closed' && String(x.closedAt || '') >= from && (!st[x.batch] || st[x.batch].verdict === 'confirmed' || st[x.batch].verdict === 'reset')).sort((x, y) => String(x.closedAt) < String(y.closedAt) ? -1 : 1)[0];
  if (!b) return ''; const r = pfRun_(b.batch, 'SYSTEM'); return b.batch + ' ' + r.verdict;
}
/* editor (Alfred 17 Dec: "check 15 previous batch"): runs the whole-batch check on the 15 most recent closed batches with photos that have no
   check yet, writing normal 'Photo checks' rows (who BACKCHECK), so flagged ones show as cards. Stops after ~4.5 min; run again to continue. */
function pfBack() {
  const t0 = Date.now(), st = pfState_(), C = rows_('Cartons'), has = {}; C.forEach(c => { if (c.photo1 && ['packed', 'picked', 'sent', 'transit'].indexOf(c.status) >= 0) has[c.batch] = (has[c.batch] || 0) + 1; });
  const list = rows_('Batches').filter(b => b.status === 'closed' && has[b.batch]).sort((x, y) => String(x.closedAt) < String(y.closedAt) ? 1 : -1).slice(0, 15);
  list.forEach(b => { if (st[b.batch] && st[b.batch].verdict !== 'confirmed') { Logger.log(b.batch + ' already: ' + st[b.batch].verdict); return; }
    if (Date.now() - t0 > 270000) { Logger.log(b.batch + ' later (time)'); return; }
    const t = Date.now(); let r; try { r = pfRun_(b.batch, 'BACKCHECK'); } catch (e) { r = { verdict: 'error ' + e.message }; }
    Logger.log(b.batch + ' ' + has[b.batch] + ' photos ' + Math.round((Date.now() - t) / 1000) + ' s: ' + JSON.stringify(r)); });
}
/* V128 editor: check every open red/orange card again with the stricter rules (who RECHECK); an ok result clears the card */
function pfRecheck() {
  const t0 = Date.now();
  pfOpen_().forEach(o => { if (Date.now() - t0 > 270000) { Logger.log(o.batch + ' later (time)'); return; }
    const t = Date.now(); let r; try { r = pfRun_(o.batch, 'RECHECK'); } catch (e) { r = { verdict: 'error ' + e.message }; }
    Logger.log(o.batch + ' was ' + o.level + ', now ' + Math.round((Date.now() - t) / 1000) + ' s: ' + JSON.stringify(r)); });
}
/* editor test (writes nothing): Claude check of batch PF_TRY_BATCH, result in the log */
const PF_TRY_BATCH = 'PG126-261217-A';
function photoFlagTry() { const add = pcAdd_; let row = null; pcAdd_ = r => { row = r; }; try { Logger.log(JSON.stringify(pfRun_(PF_TRY_BATCH, 'TEST'))); Logger.log(JSON.stringify(row)); } finally { pcAdd_ = add; } }
/* V124 (Alfred 17 Dec on SSB202-261216-A: "Remove all the pic for this batch"). A manager asks for new photos of a whole batch:
   only while every packed carton is still at HQ (not picked, sent or moved). The batch opens again, each packed carton goes back to
   'printed' with its photos cleared (out of stock until its new photo is in), the old Drive photos go to the Drive trash (30 days),
   and staff retake them; Done packing closes it again. Sheet first, then the same rows are pushed to Supabase. */
function batchRetake(tok, id, why) { const u = user_(tok); if (!isMgr_(u)) throw new Error('Managers only.'); return batchRetake_(u, id, why); }
/* editor: same as the manager button, for the batch in RETAKE_EDITOR (logged as ALFRED (via Claude)) */
const RETAKE_EDITOR = { batch: 'SSB202-261216-A', why: 'Same cartons photographed twice (01/02, 03/04); Alfred 17 Dec: remove all the pic for this batch' };
function batchRetakeEditor() { Logger.log(JSON.stringify(batchRetake_({ name: 'ALFRED (via Claude)', role: 'manager' }, RETAKE_EDITOR.batch, RETAKE_EDITOR.why))); }
function batchRetake_(u, id, why) {
  id = clean_(id, 40).toUpperCase(); why = clean_(why, 200);
  sbPullQ_(); FRESH_ = true;
  const lock = wlock_(); lock.waitLock(20000); let b, cs, trashed = 0;
  try {
    b = rows_('Batches').find(x => x.batch === id); if (!b) throw new Error('Batch not found.');
    cs = rows_('Cartons').filter(c => c.batch === id);
    const moved = cs.filter(c => ['picked', 'sent', 'transit'].indexOf(c.status) >= 0 || (c.status !== 'void' && c.location && c.location !== 'HQ Freezer'));
    if (moved.length) throw new Error('Carton ' + moved.map(c => c.n).join(', ') + ' already left HQ or is picked for a delivery. Retake photos one carton at a time instead.');
    const at = stamp_(), ids = [];
    cs.forEach(c => { if (c.status !== 'packed' && c.status !== 'photo') return;
      [c.photo1, c.photo2].forEach(p => { const m = /\/d\/([\w-]{20,})/.exec(String(p || '')); if (m) ids.push(m[1]); });
      c.status = 'printed'; c.photo1 = ''; c.photo2 = ''; c.photoBy = ''; c.photoAt = ''; c.updatedAt = at; setRow_('Cartons', c._row, c); });
    b.status = 'open'; b.closedBy = ''; b.closedAt = ''; b.packed = ''; setRow_('Batches', b._row, b);
    ids.forEach(f => { try { DriveApp.getFileById(f).setTrashed(true); trashed++; } catch (e) {} });
    log_(u.name, 'batch retake', id, (why ? why + ' · ' : '') + ids.length + ' photo(s) removed');
  } finally { lock.releaseLock(); }
  try { const cf = sbConf_(); if (cf) { const v = Date.now(), mb = SB_TABLES_.Batches, mc = SB_TABLES_.Cartons;
    sbRpc_(cf, mb.t, mb.k, [sbRow_(mb, b)], v); sbRpc_(cf, mc.t, mc.k, cs.map(c => sbRow_(mc, c)), v); } } catch (e) { try { log_(u.name, 'batch retake sb', id, String(e.message || e).slice(0, 150)); } catch (x) {} }
  try { pcAdd_([stamp_(), id, id, u.name, 'reset', '', 'All photos removed by a manager: ' + why, 'manager', '', '0']); } catch (e) {}
  return { open: true, cartons: cs.filter(c => c.status === 'printed').length, trashed: trashed };
}
const API_FNS = { batchHistory: batchHistory, batchRetake: batchRetake, photoUpCheck: photoUpCheck, photoConfirm: photoConfirm, photoFlags: photoFlags, photoFlagBatch: photoFlagBatch, photoResolve: photoResolve, customersList: customersList, customerNote: customerNote, consignHome: consignHome, consignOutlet: consignOutlet, consignOutletSave: consignOutletSave, consignSend: consignSend, consignRecord: consignRecord, consignBill: consignBill, consignJobs: consignJobs, helpAsk: helpAsk, deliveryManual: deliveryManual, deliveryAmended: deliveryAmended, deliveryNoStock: deliveryNoStock, sendFromWh: sendFromWh, orderSplit: orderSplit, orderUnsplit: orderUnsplit, ruleSet: ruleSet, login: login, logout: logout, me: me, catalog: catalog, newBatch: newBatch, batchGet: batchGet, batches: batches, carton: carton, photo: photo, photoData: photoData, voidCartons: voidCartons, repackCarton: repackCarton, cartonUnpack: cartonUnpack, keyStatus: keyStatus, keySet: keySet, botKey: botKey, reopenCarton: reopenCarton, closeBatch: closeBatch, printLog: printLog, prints: prints, cancelBatch: cancelBatch, loginCA: loginCA, stock: stock, deliveries: deliveries, deliveryNew: deliveryNew, deliveryGet: deliveryGet, deliveryEdit: deliveryEdit, pick: pick, unpick: unpick, deliveryCancel: deliveryCancel, deliverySend: deliverySend, ordersToPack: ordersToPack, deliveryFromOrder: deliveryFromOrder, deliveryPhoto: deliveryPhoto, deliveryPhotoData: deliveryPhotoData, checkStatus: checkStatus, checkStart: checkStart, checkMove: checkMove, checkGet: checkGet, checkScan: checkScan, checkUnscan: checkUnscan, checkFinish: checkFinish, checkCancel: checkCancel, checkResolve: checkResolve, deliveryHistory: deliveryHistory, deliveryConfirm: deliveryConfirm, deliveryDelivered: deliveryDelivered, toMake: toMake, ordersNew: ordersNew, orderConfirm: orderConfirm, monthReport: monthReport, transfers: transfers, transferNew: transferNew, transferGet: transferGet, transferScan: transferScan, scanMany: scanMany, pull: pull, speedProbe: speedProbe, cacheCheck: cacheCheck, transferUnscan: transferUnscan, transferSend: transferSend, transferClose: transferClose, transferPdf: transferPdf, transferPhoto: transferPhoto, transferPhotoData: transferPhotoData, transferCancel: transferCancel, stockPdf: stockPdf, setDispatchLive: setDispatchLive, bulkSet: bulkSet, lotAdd: lotAdd, lotCancel: lotCancel, dateConfirm: dateConfirm, dateSet: dateSet, resendRelease: resendRelease, proofData: proofData, releaseUndo: releaseUndo, readyQueue: readyQueue, orderReady: orderReady, orderSource: orderSource, stickerList: stickerList, stickerDone: stickerDone, whOverview: whOverview };
function doPost(e) {
  let out;
  try {
    const req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const fn = API_FNS[req.fn]; if (!fn) throw new Error('Unknown action.');
    T0_ = Date.now(); PROF_ = []; CHG_ = {}; FN_ = req.fn; DIRTY_ = {}; SBQ_ = sbPushOn_() ? { log: [], ses: [] } : null;
    out = { ok: true, result: fn.apply(null, Array.isArray(req.args) ? req.args : []) };
    const t1 = Date.now();
    try { verSettle_(false); } catch (e) {}   // tabs changed outside the lock: new stamps only
    if (SBQ_) try { const pk = sbPack_(); if (pk) out.sb = pk; } catch (e) {}
    pm_('pack');
    out.t = [t1 - T0_, Date.now() - t1]; out.p = PROF_.slice(0, 80);   // ms: the call itself, building the Supabase packet
  } catch (err) { out = { ok: false, error: (err && err.message) || String(err) }; }
  perfNote_(out.ok);
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}
function doGet() { return ContentService.createTextOutput('BEKU packing backend is running.'); }

/* ---------- speed (8 Dec): time every call, warm-up every 5 minutes ---------- */
let T0_ = 0, FN_ = '';
function perfNote_(ok) {
  if (!T0_ || FN_ === 'photo' || FN_ === 'photoData') return;
  try {
    const ch = CacheService.getScriptCache(), line = stamp_() + '|' + FN_ + '|' + (Date.now() - T0_) + '|' + (ok ? 'ok' : 'error');
    const v = ch.get('perf_log') || ''; if (v.length < 80000) ch.put('perf_log', v + line + '\n', 21600);
  } catch (e) {}
}
/* run by a 5-minute timer: does the background order jobs here instead of inside a staff tap, loads the big tabs into the cache, and writes the call times to tab Speed. */
/* V89 (Alfred 8 Dec: bot order changes should reach packing live, not at the 5-minute warm-up).
   Every minute: read the bot's Orders tab; only when it changed, run the order sync now (update deliveries, confirm new invoices so stock
   is kept for them, PowerPro release) and copy to Supabase. Nothing in the bot changes. */
let SYS_TOK_ = '';
/* V123 (Alfred 15 Dec: "Only have 1 order, but 2 delivery"). The bot writes 'BEKU packing' rows Kind 'schedule' (C = invoice, E = JSON
   {inv, lots:[{lot, date 'yyyy-mm-dd' or '' (TBC), lines:[{sku, qty}]}], why, text}) when a customer splits one order over several delivery dates.
   Each row is booked here as a split order: the order is marked split (bulk) and each dated part becomes a lot ("INV-… L1", "… L2") with its date and lines,
   the same as staff do on the delivery page. Parts with no date (TBC) are left for staff. Result goes in col I: "OK …" or "FAILED: …". Checked every minute. */
function scheduleJobs_() {
  const sh = SpreadsheetApp.openById(BOT_SS_ID).getSheetByName(BOT_TAB); const n = sh ? sh.getLastRow() : 0; if (n < 2) return 0;
  const from = Math.max(2, n - 300), v = sh.getRange(from, 1, n - from + 1, 9).getValues(); let done = 0;
  v.forEach((r, i) => { if (String(r[1]).trim() !== 'schedule' || String(r[8] || '').trim()) return;
    let res; try { res = 'OK ' + scheduleOne_(String(r[2] || '').trim().toUpperCase(), JSON.parse(String(r[4] || '{}'))); } catch (e) { res = 'FAILED: ' + ((e && e.message) || e); }
    sh.getRange(from + i, 9).setValue(String(res).slice(0, 480)); done++; });
  return done;
}
function scheduleOne_(inv, j) {
  inv = String(j.inv || inv || '').trim().toUpperCase(); if (!/^INV-/.test(inv)) throw new Error('No invoice number.');
  const lots = (j.lots || []).map(l => ({ lot: String(l.lot || ''), date: isoOf_(l.date || ''), lines: (l.lines || []).map(x => ({ sku: String(x.sku || '').trim().toUpperCase(), n: Math.floor(+x.qty || +x.n || 0) })).filter(x => x.sku && x.n > 0) })).filter(l => l.lines.length);
  if (lots.length < 1) throw new Error('No delivery parts with lines.');
  const tbc = lots.filter(l => !l.date), dated = lots.filter(l => l.date);
  const sig = l => l.date + '|' + l.lines.map(x => x.sku + 'x' + x.n).sort().join(',');
  SYS_TOK_ = 'sys.' + Utilities.getUuid();
  try {
    FRESH_ = true; let par = rows_('Deliveries').find(d => !d.parent && d.status !== 'cancelled' && String(d.invoice || d.ref).toUpperCase() === inv);
    if (!par) { const g = deliveryFromOrder(SYS_TOK_, inv); FRESH_ = true; par = rows_('Deliveries').find(d => d.id === (g && g.id)); }
    if (!par) throw new Error(inv + ' has no delivery in the packing app.');
    if (par.status === 'sent') throw new Error(inv + ' is already delivered.');
    const have = rows_('Deliveries').filter(l => l.parent === par.id && l.status !== 'cancelled');
    if (have.length) {
      const hs = have.map(l => sig({ date: isoOf_(l.deliveryDate), lines: needOf_(l).map(x => ({ sku: x.sku, n: +x.n || 0 })) }));
      if (dated.every(l => hs.indexOf(sig(l)) >= 0)) return 'already booked: ' + have.map(l => l.ref + ' ' + dmy_(isoOf_(l.deliveryDate))).join(', ') + (tbc.length ? '; ' + tbc.length + ' part(s) still TBC' : '');
      throw new Error(inv + ' is already split differently (' + have.map(l => l.ref).join(', ') + '). Change it on the delivery page.');
    }
    if (!dated.length) return 'nothing booked: all parts are TBC';
    if (!par.bulk) bulkSet(SYS_TOK_, par.id, true);
    const made = dated.map(l => { const r = lotAdd(SYS_TOK_, par.id, l.date, l.lines); return r.ref + ' ' + dmy_(l.date) + ' (' + l.lines.map(x => x.sku + ' x' + x.n).join(', ') + ')'; });
    log_('SYSTEM', 'schedule from bot', par.id, inv + ': ' + made.join('; '));
    return 'booked ' + made.join('; ') + (tbc.length ? '; not booked (date TBC): ' + tbc.map(l => l.lot || '?').join(', ') : '');
  } finally { SYS_TOK_ = ''; }
}
function orderWatch() {
  const ch = CacheService.getScriptCache();
  try { scheduleJobs_(); } catch (e) {}   // V123: split deliveries the bot asks for
  let sig = '';
  try { const bs = SpreadsheetApp.openById(BOT_SS_ID), v = bs.getSheetByName('Orders').getDataRange().getValues();
    let v2 = ''; try { const pz = bs.getSheetByName('Receipt prefill'), n = pz ? pz.getLastRow() : 0; if (n >= 1) { const f = Math.max(1, n - 30); v2 = JSON.stringify(pz.getRange(f, 1, n - f + 1, 15).getValues()); } } catch (e) {}   // V108: a new pre-filled receipt also refreshes the app
    sig = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, JSON.stringify(v) + v2, Utilities.Charset.UTF_8)); } catch (e) { return 'no sheet'; }
  if (ch.get('owatch') === sig) return 'same';
  ['orders_v1', 'dsync', 'aconf', 'rel'].forEach(k => ch.remove(k)); delete MEMO_.orders;
  const done = [];
  SYS_TOK_ = 'sys.' + Utilities.getUuid();
  try {
    try { syncDeliveries_(); done.push('sync'); } catch (e) {}
    try { autoConfirm_(SYS_TOK_); done.push('confirm'); } catch (e) {}
    try { release_(); done.push('release'); } catch (e) {}
  } finally { SYS_TOK_ = ''; }
  ch.put('owatch', sig, 21600);
  try { sbSync(); done.push('sb'); } catch (e) {}
  return done.join(',');
}
function orderWatchInstall_() {
  if (ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'orderWatch')) return;
  ScriptApp.newTrigger('orderWatch').timeBased().everyMinutes(1).create();
}
function warmUp() {
  try { orderWatchInstall_(); } catch (e) {}
  const t = Date.now(), ch = CacheService.getScriptCache(), done = [];
  sbPullQ_();
  try { onePhotoFix_(); } catch (e) {}
  ['dsync', 'proofs', 'rel'].forEach(k => ch.remove(k));
  try { syncDeliveries_(); done.push('sync'); } catch (e) {}
  try { release_(); done.push('release'); } catch (e) {}
  try { proofs_(); done.push('proofs'); } catch (e) {}
  try { if (sampleDelivered_()) done.push('sampleDel'); } catch (e) {}
  try { const p = pfSweep_(); if (p) done.push('photo ' + p); } catch (e) {}   // V126: batch photo check the page missed
  try { const x = xferAutoClose_(); if (x) done.push('xfer ' + x); } catch (e) {}   // V133
  try { daily_(); } catch (e) {}   // V144: expiry alerts + monthly report no longer wait for someone to open a stock check
  ch.putAll({ dsync: '1', proofs: '1', rel: '1' }, 330);  // staff taps skip these jobs until the next warm-up; any change a person makes still runs release_ at once
  ROWS_TTL_ = 360; FRESH_ = false;
  try { verSettle_(false); } catch (e) {}
  ['Batches', 'Cartons', 'Deliveries', 'Transfers', 'Prints'].forEach(n => { try { delete MEMO_[n]; verBump_(n); rows_(n); } catch (e) {} });   // fresh copy under a new stamp
  try { teamRows_(true); } catch (e) {}
  try { flushPerf_(); } catch (e) {}
  try { sbSync(); } catch (e) {}   // Supabase copy (step 1)
  try { sbNightly_(); } catch (e) {}   // nightly sheet vs Supabase check
  try { verSettle_(false); } catch (e) {}
  console.log('warm ' + (Date.now() - t) + ' ms ' + done.join(','));
}
/* V133 (18 Dec): T261217-01 had all 29 cartons scanned in at PowerPro but was never closed, so it stayed "on the way" and its received report never went.
   A sent transfer with nothing left in transit and at least one carton scanned in closes by itself 30 minutes after the last carton was scanned in. */
function xferAutoClose_() {
  const T = rows_('Transfers').filter(t => t.status === 'sent' && tsS_(t.sentAt) && tsS_(t.sentAt) < addMin_(stamp_(), -30)); if (!T.length) return 0;
  const cs = rows_('Cartons'), L = rows_('Log'); let n = 0;
  T.forEach(t => {
    if (cs.some(c => c.delivery === t.id && c.status === 'transit')) return;
    const rec = L.filter(l => l.action === 'transfer receive' && l.ref === t.id); if (!rec.length) return;
    if (!(tsS_(rec[rec.length - 1].at) < addMin_(stamp_(), -30))) return;   // V134: 30 minutes after the last scan, so the receiver can still add the signed list and a note
    const lock = wlock_(); if (!lock.tryLock(10000)) return;
    try {
      delete MEMO_.Transfers; const x = rows_('Transfers').find(y => y.id === t.id); if (!x || x.status !== 'sent') return;
      const last = rec[rec.length - 1];
      x.status = 'received'; x.receivedBy = String(last.who || 'auto'); x.receivedAt = stamp_(); x.missing = ''; x.note = clean_((x.note ? x.note + ' · ' : '') + 'Closed by the app: every carton was scanned in.', 300); setRow_('Transfers', x._row, x);
      log_('system', 'transfer close (all received)', x.id, '0 missing'); n++;
    } finally { lock.releaseLock(); }
    try { sbJob_({ job: 'transferClosed', id: t.id, by: 'system' }); } catch (e) {}
  });
  return n;
}
function flushPerf_() {
  const ch = CacheService.getScriptCache(), v = ch.get('perf_log'); if (!v) return;
  ch.remove('perf_log');
  const rows = v.split('\n').filter(Boolean).map(l => l.split('|')); if (!rows.length) return;
  const ss = ss_(); let sh = ss.getSheetByName('Speed');
  if (!sh) { sh = ss.insertSheet('Speed'); sh.appendRow(['at', 'call', 'ms', 'result']); sh.setFrozenRows(1); }
  const last = sh.getLastRow(); if (sh.getMaxRows() < last + rows.length) sh.insertRowsAfter(sh.getMaxRows(), rows.length + 500);   // V89: the tab was full (1030 rows), timings were being lost
  sh.getRange(last + 1, 1, rows.length, 4).setValues(rows.map(r => [r[0], r[1], +r[2] || 0, r[3] || '']));
}
/* run once from the editor: sets the 5-minute warm-up timer (removes any older copy first) */
function installWarm() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'warmUp').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('warmUp').timeBased().everyMinutes(5).create();
  warmUp();
  return 'warm-up timer set';
}
/* 19 Dec (Alfred: "should be released to powerpro for delivery already", Vintage Coffee INV-2612032, customer rule Manual only): released once from the
   editor, logged as ALFRED (via Claude). No date on the order, so V136 sets the next working day. */
function relVintage1219() {
  FRESH_ = true; const id = 'D261219-01', d = rows_('Deliveries').find(x => x.id === id);
  if (!d || d.releasedAt || d.status !== 'open') { Logger.log('skip ' + (d ? d.status + ' ' + d.releasedAt : 'none')); return; }
  const q = whPlan_().per[id]; if (!(q && q.whReady)) { Logger.log('PowerPro does not hold it all'); return; }
  if (d.source !== 'wh') { d.source = 'wh'; setRow_('Deliveries', d._row, d); }
  const lock = wlock_(); lock.waitLock(20000); let why = 'not run';
  try { user_name_ = 'ALFRED (via Claude)'; relMgr_ = true; const all = rows_('Deliveries'), dd = all.find(x => x.id === id); why = relTry_(dd, whPlan_(), dispatchLive_(), true, all, orders_(), true); Logger.log('why=[' + why + '] live=' + dispatchLive_() + ' date=' + dd.deliveryDate + ' released=' + dd.releasedAt); }
  finally { user_name_ = 'system'; relMgr_ = false; lock.releaseLock(); }
  Logger.log('sync ' + JSON.stringify(sbSync()).slice(0, 300));
}
/* 19 Dec 7:19 PM (Alfred's card: "Switch to Paid first"): Vintage Coffee release rule Manual only -> Paid first, logged as ALFRED (via Claude) */
function ruleVintage1219() {
  const R = rules_(), k = 'VINTAGE COFFEE'; Logger.log('before ' + JSON.stringify(R));
  delete R[k]; props_().setProperty('REL_RULES', JSON.stringify(R)); REL_CHG_ = true;
  log_('ALFRED (via Claude)', 'release rule', k, 'paid'); CacheService.getScriptCache().remove('rel');
  Logger.log('after ' + JSON.stringify(rules_()) + ' rule=' + custRule_(k)); Logger.log('sync ' + JSON.stringify(sbSync()).slice(0, 300));
}
/* 21 Dec (Alfred: "vintage coffee marked as delivered, but the img is incomplete" + "add remark in the delivery too. powerpro took wrong and replace and collected back by alfred").
   PowerPro's 10:01 drop was not matched (two releases open, the invoice no. only on Alfred's 13:31 photos), so only 2 photos were filed. Add all of the day's Vintage photos + the remark. */
function vintageProof1221() {
  FRESH_ = true; const lock = wlock_(); lock.waitLock(20000);
  try {
    delete MEMO_.Deliveries; const d = rows_('Deliveries').find(x => x.id === 'D261219-01'); if (!d || d.status !== 'sent') { Logger.log('skip ' + (d ? d.status : 'none')); return; }
    const ids = ['1KzMYLR7PHCmI2dHn4vqCfOekTwk1R75j', '1w6INeb-RXKplhpe0KOYzZsfDwsCDjVZ3', '11XnKgLtDpZ5YDJESunOcJ3dWKO597X5s', '1QiwjcPKQEt_fLJFD0aoVWW36fvVogmNk', '1hD1IQWMTvU_8CmZLfZldlzcMLetInBvg', '1uOh9mO2fmclxlETky_rOBjCXYcv4Utph', '1JsTDbxOVcfUNnp_SFBnP7eAi1Y69kqfd', '1YclMHmvZS0saLEiJIURKZmmFKeZO8wGi', '1s-3AHrsW3UQUaX_DyRO1nWmGgPAf9q0V', '1iIwb5pUi0txO1V6_7iqSgRcFoUI3WuvT'];
    const before = String(d.proof || '').split(/\s+/).filter(Boolean).length;
    d.proof = ids.map(i => 'https://drive.google.com/file/d/' + i + '/view').join(' ');
    const rm = 'Remark 21 Dec: PowerPro first took a wrong carton (BK-PG-109 Gingerbread Man Black Forest, carton of 12) instead of BK-PG-125 (individual) and replaced it with the right one. The wrong carton was collected back by Alfred.';
    if (String(d.deliveredNote || '').indexOf('Remark 21 Dec') < 0) d.deliveredNote = String(d.deliveredNote || '') + ' · ' + rm;
    setRow_('Deliveries', d._row, d);
    log_('ALFRED (via Claude)', 'delivery remark', d.id, rm);
    log_('ALFRED (via Claude)', 'delivery photos added', d.id, 'INV-2612032: ' + before + ' -> ' + ids.length + ' photos (PowerPro 10:01 drop, wrong carton 11:25, replacement 13:31)');
    Logger.log('photos ' + before + ' -> ' + ids.length);
  } finally { lock.releaseLock(); }
  Logger.log('sync ' + JSON.stringify(sbSync()).slice(0, 300));
}

/* V139 (21 Dec, Alfred: "include the cost too everytime when powerpro sent in invoice, so u ned to also monitor powerpro group" / "add in the cost, anything off need to flag"):
   PowerPro's transport invoices, one row per invoice line, in this data sheet's tab 'PowerPro charges'. The bot reads each invoice PowerPro posts in their group
   and appends the lines (contract: /mnt/project-files/beku-packing/pp-charges-contract-2026-12-21.md). Copied to Supabase config 'ppcost' for the monthly report. */
const PPC_TAB = 'PowerPro charges', PPC_HEAD = ['Received at', 'PowerPro invoice', 'Invoice date', 'Our invoice', 'Line', 'Qty', 'Unit', 'Rate', 'Amount', 'File', 'Status', 'Note', 'Sender'];
function ppcSheet_() {
  const ss = ss_(); let sh = ss.getSheetByName(PPC_TAB);
  if (!sh) { sh = ss.insertSheet(PPC_TAB); sh.appendRow(PPC_HEAD); sh.setFrozenRows(1); sh.getRange(1, 1, 1, PPC_HEAD.length).setFontWeight('bold'); sh.getRange(1, 1, 1000, PPC_HEAD.length).setNumberFormat('@'); }
  return sh;
}
function ppCost_() {
  const ch = CacheService.getScriptCache(), hit = ch.get('ppc_v1'); if (hit) return JSON.parse(hit);
  let out = [];
  try { const ss = ss_(), sh = ss.getSheetByName(PPC_TAB); if (sh && sh.getLastRow() >= 2) {
    const st = x => String(x == null ? '' : x).trim(), num = x => Number(st(x).replace(/[^\d.-]/g, '')) || 0, d = x => x instanceof Date ? Utilities.formatDate(x, TZ, 'yyyy-MM-dd') : st(x).slice(0, 20);
    out = sh.getRange(2, 1, sh.getLastRow() - 1, PPC_HEAD.length).getValues().filter(r => st(r[1]) || st(r[4])).map(r => ({ at: r[0] instanceof Date ? Utilities.formatDate(r[0], TZ, 'yyyy-MM-dd HH:mm') : st(r[0]).slice(0, 16),
      pp: st(r[1]).toUpperCase().slice(0, 30), date: d(r[2]), inv: (/INV-\d{6,}/i.exec(st(r[3])) || [''])[0].toUpperCase(), line: st(r[4]).slice(0, 300), qty: num(r[5]), unit: st(r[6]).toUpperCase().slice(0, 10),
      rate: num(r[7]), amt: num(r[8]), file: st(r[9]).slice(0, 300), status: st(r[10]).slice(0, 40), note: st(r[11]).slice(0, 200) })); } } catch (e) { out = []; }
  ch.put('ppc_v1', JSON.stringify(out), 60);
  return out;
}
/* V140 (21 Dec, Alfred: "showing me the current stock value. cost... if i sell all of them my est profit is how much"):
   read-only copy of the master costing sheet's tab 'BEKU Prices' (the ONLY price source, Alfred 8 Dec), Malaysia rows only, to Supabase config 'prices'
   for the Stock value page. Read every 10 minutes at most; nothing is ever written to the master sheet. */
const MASTER_ID = '19PG-fGVIqNJoTwydB7vrX1iNDFzi10VsQ3ZQgNNj-CY', MASTER_PRICES = 'BEKU Prices';
function bekuPrices_() {
  const ch = CacheService.getScriptCache(), hit = ch.get('prc_v1'); if (hit) return JSON.parse(hit);
  let out = [];
  try { const sh = SpreadsheetApp.openById(MASTER_ID).getSheetByName(MASTER_PRICES); if (sh && sh.getLastRow() >= 2) {
    const v = sh.getDataRange().getValues(), h = v[0].map(x => String(x).trim()), ix = k => h.indexOf(k), st = x => String(x == null ? '' : x).trim(), num = x => { const t = st(x); return t === '' ? null : (Number(t.replace(/[^\d.-]/g, '')) || 0); };
    const I = { id: ix('product_id'), name: ix('name'), market: ix('market'), spec: ix('spec'), tier: ix('tier'), ppc: ix('price_per_pc'), pcs: ix('pcs_per_carton'), cake: ix('cake_RM_pc'), pkg: ix('packaging_RM_pc'), inc: ix('cost_incomplete'), at: ix('saved_at') };
    if (Object.keys(I).every(k => I[k] >= 0)) out = v.slice(1).filter(r => st(r[I.market]).toUpperCase() === 'MY' && st(r[I.id])).map(r => ({ id: st(r[I.id]), name: st(r[I.name]), spec: st(r[I.spec]).toUpperCase(), tier: st(r[I.tier]).toLowerCase(),
      ppc: num(r[I.ppc]), pcs: num(r[I.pcs]), cake: num(r[I.cake]), pkg: num(r[I.pkg]), inc: st(r[I.inc]) !== '' && st(r[I.inc]) !== '0', at: r[I.at] instanceof Date ? Utilities.formatDate(r[I.at], TZ, 'yyyy-MM-dd HH:mm') : st(r[I.at]).slice(0, 16) })); } } catch (e) { out = []; }
  ch.put('prc_v1', JSON.stringify(out), 600);
  return out;
}
function pricesTry1221() { CacheService.getScriptCache().remove('prc_v1'); const p = bekuPrices_(); Logger.log(p.length + ' rows; first ' + JSON.stringify(p[0])); Logger.log('sync ' + JSON.stringify(sbSync()).slice(0, 300)); }
/* editor one-off (21 Dec): PowerPro INV-2612075 (11 Dec 2026, RM643), lines as printed on their PDF (Drive 1oMHRlHYVjulwUu8JtZyU4CuyLXEqiUQH) */
function ppBackfill1221() {
  const sh = ppcSheet_(), v = sh.getDataRange().getValues(); if (v.some(r => String(r[1]).toUpperCase() === 'INV-2612075')) { Logger.log('already there'); return; }
  const at = stamp_(), f = 'https://drive.google.com/file/d/1oMHRlHYVjulwUu8JtZyU4CuyLXEqiUQH/view', who = 'Claude (backfill)';
  const L = [['INV-2611034', 'TRANSPORT FEE - IMIAOU CATFE ENTERPRISE (NO.INV-2611034)', 2, 'CTNS', 16, 32], ['INV-2612005', 'TRANSPORT FEE - AURORE BAKES SDN BHD (NO.INV-2612005)', 6, 'CTNS', 16, 96],
    ['INV-2612011', 'TRANSPORT FEE - IMIAOU CATFE ENTERPRISE (NO.INV-2612011)', 3, 'CTNS', 16, 48], ['INV-2612016', 'TRANSPORT FEE - NEIGHBOURHOOD CAFE (NO.INV-2612016)', 2, 'CTNS', 16, 32],
    ['INV-2611028', 'TRANSPORT FEE - FOOD FRESH PTE LTD (NO.INV-2611028 - 11CTNS)', 1, 'LOT', 270, 270], ['', 'SG GST', 1, 'LOT', 165, 165]];
  sh.getRange(sh.getLastRow() + 1, 1, L.length, PPC_HEAD.length).setValues(L.map(l => [at, 'INV-2612075', '2026-12-11', l[0], l[1], String(l[2]), l[3], String(l[4]), String(l[5]), f, 'NEW', '', who]));
  CacheService.getScriptCache().remove('ppc_v1'); log_('Claude (backfill)', 'powerpro charges', 'INV-2612075', L.length + ' lines, RM643');
  Logger.log('sync ' + JSON.stringify(sbSync()).slice(0, 300));
}
