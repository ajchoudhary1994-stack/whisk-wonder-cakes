// Behaviour tests for functions/api/rewards.js (Cloudflare Pages Function). No network, no Cloudflare account needed:
// D1 is replaced by in-memory SQLite. Run: npm test (needs Node 22 or newer)
const assert = require("assert");
const crypto = require("crypto");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { pathToFileURL } = require("url");
const { DatabaseSync } = require("node:sqlite");

// The function stores everything in Cloudflare D1. Here a real in-memory SQLite database stands in for D1:
// the same SQL runs, so the atomic etag checks are tested for real.
const sqlite = new DatabaseSync(":memory:");
const d1 = {
  prepare(sql) {
    const st = sqlite.prepare(sql);
    let args = [];
    const o = {
      bind(...a) { args = a; return o; },
      async run() { const r = st.run(...args); return { success: true, meta: { changes: Number(r.changes) } }; },
      async first() { return st.get(...args) || null; },
    };
    return o;
  },
};
const SECRET = "test-secret-0123456789012345678901234567890123";
// Real limits are per client per hour. The tests make many calls from one (unknown) client, so raise them here.
// The rate-limit behaviour itself is tested directly below with allowRequest().
const ENVV = { REWARDS_SECRET: SECRET, RATE_LIMIT_ORDERS: "1000", RATE_LIMIT_OTHER: "1000", RATE_LIMIT_GLOBAL: "10000", DB: d1 };
let mod, handler, _pricing, _security;
const call = (ev) => handler(ev, ENVV);

const sign = (kind, id) => crypto.createHmac("sha256", SECRET).update(kind + ":" + id).digest("hex").slice(0, 24);
const post = (body) => call({ httpMethod: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
const parse = (r) => JSON.parse(r.body);
const get = (qs) => call({ httpMethod: "GET", queryStringParameters: qs });
const form = (f) => call({ httpMethod: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(f).toString() });
const stored = (k) => JSON.parse(sqlite.prepare("SELECT v FROM kv WHERE k = ?").get(k).v);
const exists = (k) => !!sqlite.prepare("SELECT 1 AS x FROM kv WHERE k = ?").get(k);

// Cart used by most tests: Red Velvet 1 lb (575) + Pineapple 2 lb (750) = 1325 for cakes
const CART = [
  { id: "red-velvet", size: "1 lb (500 g)", qty: 1 },
  { id: "pineapple", size: "2 lb (1 kg)", qty: 1 },
];
const seedCode = (code, orderId, amount = 50) =>
  sqlite.prepare("INSERT INTO kv (k, v, etag, t) VALUES (?, ?, 1, ?)").run("code:" + code, JSON.stringify({ status: "unused", orderId, amount }), Date.now());

let pass = 0;
const ok = (name) => { pass++; console.log("PASS", name); };

(async () => {
  const tmp = path.join(os.tmpdir(), "rewards-under-test-" + process.pid + ".mjs");
  fs.writeFileSync(tmp, fs.readFileSync(path.join(__dirname, "..", "functions", "api", "rewards.js"), "utf8"));
  mod = await import(pathToFileURL(tmp).href);
  ({ handler, _pricing, _security } = mod);
  fs.unlinkSync(tmp);
  await post({ action: "check", code: "RWD-ZZZZZZ" }); // creates the table, like the first real request does

  // ---- Pricing sync with the site catalog ----
  // The catalog lives in the site's external JS (inline scripts were moved out for the strict CSP)
  const html = fs.readdirSync(path.join(__dirname, "..", "site", "js"))
    .filter((f) => f.endsWith(".js"))
    .map((f) => fs.readFileSync(path.join(__dirname, "..", "site", "js", f), "utf8"))
    .find((t) => t.indexOf("var CATALOG = {") !== -1);
  const st = html.indexOf("var CATALOG = {") + "var CATALOG = ".length;
  const catalog = JSON.parse(html.slice(st, html.indexOf("\n};", st) + 2));
  for (const p of catalog.products) {
    if (p.kind === "cake") {
      assert.strictEqual(_pricing.CAKE_PER_LB[p.id], p.perLb, "rate mismatch for " + p.id);
      assert.strictEqual(_pricing.CAKE_NAMES[p.id], p.name, "name mismatch for " + p.id);
    } else {
      assert.deepStrictEqual(_pricing.QUOTE_ITEMS[p.id], Object.keys(p.sizes), "sizes mismatch for " + p.id);
    }
  }
  assert.strictEqual(Object.keys(_pricing.CAKE_PER_LB).length, catalog.products.filter((p) => p.kind === "cake").length);
  ok("server price list matches the site catalog (rates, names, party and bundle sizes)");

  // ---- Valid order: server prices the cart ----
  seedCode("RWD-AAAAAA", "ORD-SEED00");
  let r = parse(await post({ action: "createOrder", orderId: "ORD-AAAAAA", phone: "9459755408", name: "Test", items: CART, delivery: 50, total: 1325, rewardCode: "RWD-AAAAAA", payment: "50%" }));
  assert.strictEqual(r.ok, true, r.message);
  assert.strictEqual(r.discount, 50);
  assert.strictEqual(r.total, 1325);
  assert.strictEqual(stored("order:ORD-AAAAAA").total, 1325);
  assert.strictEqual(stored("code:RWD-AAAAAA").status, "used");
  ok("valid cart: server computes 575 + 750 - 50 reward + 20 delivery = 1325, code burned once");

  // ---- Browser total is checked, not trusted ----
  r = parse(await post({ action: "createOrder", orderId: "ORD-BBBBBB", phone: "9459755408", items: CART, delivery: 50, total: 10 }));
  assert.strictEqual(r.ok, false);
  assert.strictEqual(exists("order:ORD-BBBBBB"), false);
  ok("wrong total from the browser is rejected, no order saved");

  // ---- Client cannot send prices: extra price fields are ignored ----
  r = parse(await post({ action: "createOrder", orderId: "ORD-CCCCCC", phone: "9459755408", items: [{ id: "red-velvet", size: "1 lb (500 g)", qty: 1, amount: 1, perLb: 1 }], delivery: 0, total: 575 }));
  assert.strictEqual(r.ok, true, r.message);
  assert.strictEqual(stored("order:ORD-CCCCCC").total, 575);
  ok("price fields sent by the browser are ignored (line priced 575, not 1)");

  // ---- Tampered quantity and weight are rejected ----
  r = parse(await post({ action: "createOrder", orderId: "ORD-DDDDDD", phone: "9459755408", items: [{ id: "red-velvet", size: "1 lb (500 g)", qty: 0 }], delivery: 0, total: 0 }));
  assert.strictEqual(r.ok, false);
  r = parse(await post({ action: "createOrder", orderId: "ORD-DDDDDD", phone: "9459755408", items: [{ id: "red-velvet", size: "1 lb (500 g)", qty: 21 }], delivery: 0, total: 0 }));
  assert.strictEqual(r.ok, false);
  r = parse(await post({ action: "createOrder", orderId: "ORD-DDDDDD", phone: "9459755408", items: [{ id: "red-velvet", size: "1 lb (500 g)", qty: 1.5 }], delivery: 0, total: 0 }));
  assert.strictEqual(r.ok, false);
  r = parse(await post({ action: "createOrder", orderId: "ORD-DDDDDD", phone: "9459755408", items: [{ id: "red-velvet", size: "4 lb (1 kg)", qty: 1 }], delivery: 0, total: 0 }));
  assert.strictEqual(r.ok, false, "wrong grams for the weight must be rejected");
  r = parse(await post({ action: "createOrder", orderId: "ORD-DDDDDD", phone: "9459755408", items: [{ id: "red-velvet", size: "11 lb (5.5 kg)", qty: 1 }], delivery: 0, total: 0 }));
  assert.strictEqual(r.ok, false, "above 10 lb must be rejected");
  assert.strictEqual(exists("order:ORD-DDDDDD"), false);
  ok("quantity 0, 21, 1.5, wrong grams and 11 lb are all rejected");

  // ---- Unknown product is rejected ----
  r = parse(await post({ action: "createOrder", orderId: "ORD-EEEEEE", phone: "9459755408", items: [{ id: "free-cake", size: "1 lb (500 g)", qty: 1 }], delivery: 0, total: 0 }));
  assert.strictEqual(r.ok, false);
  ok("unknown product id is rejected");

  // ---- 4 lb and 10 lb priced by the + button rule ----
  r = parse(await post({ action: "createOrder", orderId: "ORD-FFFFFF", phone: "9459755408", items: [{ id: "red-velvet", size: "4 lb (2 kg)", qty: 1 }], delivery: 0, total: 2300 }));
  assert.strictEqual(r.ok, true, r.message);
  r = parse(await post({ action: "createOrder", orderId: "ORD-GGGGGG", phone: "9459755408", items: [{ id: "vanilla", size: "10 lb (5 kg)", qty: 2 }], delivery: 0, total: 7500 }));
  assert.strictEqual(r.ok, true, r.message);
  ok("4 lb Red Velvet = 2300; 10 lb Vanilla x2 = 7500 (375 per lb)");

  // ---- Quote items (party and bundles) add 0 and are kept as text ----
  r = parse(await post({ action: "createOrder", orderId: "ORD-HHHHHH", phone: "9459755408", items: [{ id: "red-velvet", size: "1 lb (500 g)", qty: 1 }, { id: "candles", size: "Pack of 12", qty: 2, opt: "" }], delivery: 0, total: 575 }));
  assert.strictEqual(r.ok, true, r.message);
  assert.match(stored("order:ORD-HHHHHH").extras, /Candles \(Pack of 12\) x2/);
  ok("party item priced on WhatsApp: adds 0 to the payable total, shows in the order text");

  // ---- Delivery range ----
  r = parse(await post({ action: "createOrder", orderId: "ORD-IIIIII", phone: "9459755408", items: CART, delivery: 500, total: 1825 }));
  assert.strictEqual(r.ok, false);
  r = parse(await post({ action: "createOrder", orderId: "ORD-IIIIII", phone: "9459755408", items: CART, delivery: -5, total: 1320 }));
  assert.strictEqual(r.ok, false);
  ok("delivery outside the price list or negative is rejected");

  // ---- Cart empty or too large ----
  r = parse(await post({ action: "createOrder", orderId: "ORD-JJJJJJ", phone: "9459755408", items: [], delivery: 0, total: 0 }));
  assert.strictEqual(r.ok, false);
  ok("empty cart is rejected");

  // Server-side order cap must be enforced even when the browser sends a matching total.
  r = parse(await post({ action: "createOrder", orderId: "ORD-CAPAAA", phone: "9459755408", items: [
    { id: "red-velvet", size: "10 lb (5 kg)", qty: 20 },
    { id: "red-velvet", size: "10 lb (5 kg)", qty: 20 },
  ], delivery: 0, total: 230000 }));
  assert.strictEqual(r.ok, false);
  assert.strictEqual(exists("order:ORD-CAPAAA"), false);
  ok("server rejects payable totals above MAX_TOTAL even when the client total matches");

  // ---- Reward rules ----
  seedCode("RWD-BBBBBB", "ORD-SEED01");
  r = parse(await post({ action: "createOrder", orderId: "ORD-KKKKKK", phone: "9459755408", items: CART, delivery: 0, total: 1275, rewardCode: "RWD-BBBBBB" }));
  assert.strictEqual(r.ok, true, r.message);
  r = parse(await post({ action: "createOrder", orderId: "ORD-LLLLLL", phone: "9459755408", items: CART, delivery: 0, total: 1275, rewardCode: "RWD-BBBBBB" }));
  assert.strictEqual(r.ok, false, "reused code must fail");
  assert.strictEqual(exists("order:ORD-LLLLLL"), false);
  ok("a reward code works once; the second order with it is rejected");

  seedCode("RWD-CCCCCC", "ORD-SEED02", 500);
  r = parse(await post({ action: "createOrder", orderId: "ORD-MMMMMM", phone: "9459755408", items: [{ id: "vanilla", size: "1 lb (500 g)", qty: 1 }], delivery: 0, total: 345, rewardCode: "RWD-CCCCCC" }));
  assert.strictEqual(r.ok, true, r.message);
  assert.strictEqual(r.discount, 30);
  assert.strictEqual(r.total, 345);
  assert.strictEqual(stored("code:RWD-CCCCCC").status, "used");
  ok("a 1 lb cake gets Rs 30 off (payable 345)");

  seedCode("RWD-DDDDDD", "ORD-SEED03");
  r = parse(await post({ action: "createOrder", orderId: "ORD-PPPPPP", phone: "9459755408", items: [{ id: "red-velvet", size: "1 lb (500 g)", qty: 1 }], delivery: 0, total: 545, rewardCode: "RWD-DDDDDD" }));
  assert.strictEqual(r.ok, true, r.message);
  assert.strictEqual(r.discount, 30);
  ok("Red Velvet 1 lb with a code gets Rs 30 off");

  const SLAB={1:30,2:50,3:50,4:75,5:75,6:100,7:100,10:100};
  let k=0;
  for (const [lb,off] of Object.entries(SLAB)) {
    const c="RWD-SLAB"+"AB"[0]+"CDEFGHJK"[k], full=575*lb, size=_pricing.lbKey(+lb);
    seedCode(c,"ORD-SEED9"+k);
    const rr=parse(await post({ action:"createOrder", orderId:"ORD-SLAB"+"CDEFGHJK"[k]+"A", phone:"9459755408", items:[{id:"red-velvet",size,qty:1}], delivery:120, total:full-off+120, rewardCode:c }));
    assert.strictEqual(rr.ok,true,lb+" lb: "+rr.message); assert.strictEqual(rr.discount,off); k++;
  }
  ok("reward slabs 1 to 10 lb are correct");

  // Tampered total with a code: code must NOT be burned
  seedCode("RWD-EEEEEE", "ORD-SEED04");
  r = parse(await post({ action: "createOrder", orderId: "ORD-OOOOOO", phone: "9459755408", items: CART, delivery: 0, total: 999, rewardCode: "RWD-EEEEEE" }));
  assert.strictEqual(r.ok, false);
  assert.strictEqual(stored("code:RWD-EEEEEE").status, "unused");
  ok("a rejected order does not burn the reward code");

  // Retry of an order that already saved: same order id returns ok
  r = parse(await post({ action: "createOrder", orderId: "ORD-AAAAAA", phone: "9459755408", items: CART, delivery: 50, total: 1325, rewardCode: "RWD-AAAAAA" }));
  assert.strictEqual(r.ok, true);
  ok("retry of a saved order returns ok without a second burn");

  // ---- Owner confirm: GET shows, only POST marks paid ----
  const id = "ORD-AAAAAA";
  const q = { action: "confirm", id, s: sign("confirm", id) };
  let res = await get(q);
  assert.strictEqual(res.statusCode, 200);
  assert.strictEqual(stored("order:" + id).status, "pending");
  assert.ok(res.body.includes('name="do" value="confirm"'));
  assert.ok(!res.body.includes("wa.me"));
  ok("GET confirm link shows the order and changes nothing");

  res = await form({ do: "confirm", id, s: "deadbeef" });
  assert.strictEqual(res.statusCode, 403);
  assert.strictEqual(stored("order:" + id).status, "pending");
  ok("POST with a forged token is rejected");

  res = await form({ do: "confirm", id, s: sign("confirm", id) });
  assert.strictEqual(res.statusCode, 200);
  assert.strictEqual(stored("order:" + id).status, "paid");
  assert.ok(res.body.includes("wa.me/919459755408"));
  assert.ok(res.body.includes(encodeURIComponent("https://www.whiskandwondercakes.in/?feedback=" + id + "&t=" + sign("feedback", id))), "WhatsApp message must carry the real signed feedback link");
  ok("owner button marks the order paid and shows the feedback WhatsApp link");
  assert.strictEqual(res.headers["Referrer-Policy"], "no-referrer");
  assert.ok(res.headers["Content-Security-Policy"].includes("frame-ancestors 'none'"));

  // Concurrent owner clicks must only transition pending -> paid once.
  await (await _security.store()).setJSON("order:ORD-PAYRAC", { id: "ORD-PAYRAC", status: "pending", name: "Race", phone: "9459755408", total: 575 });
  const payRace = await Promise.all([
    form({ do: "confirm", id: "ORD-PAYRAC", s: sign("confirm", "ORD-PAYRAC") }),
    form({ do: "confirm", id: "ORD-PAYRAC", s: sign("confirm", "ORD-PAYRAC") }),
  ]);
  assert.ok(payRace.every((x) => x.statusCode === 200));
  assert.strictEqual(stored("order:ORD-PAYRAC").status, "paid");
  ok("two simultaneous owner confirmations result in one atomic payment-state transition");

  // ---- Feedback: one code per paid order ----
  const fbT = sign("feedback", id);
  r = parse(await post({ action: "feedbackInfo", orderId: id, token: fbT }));
  assert.strictEqual(r.ok, true);
  r = parse(await post({ action: "feedbackSubmit", orderId: id, token: fbT, rating: 5, feedback: "Great cake" }));
  assert.strictEqual(r.ok, true);
  assert.match(r.code, /^RWD-[A-Z2-9]{6}$/);
  r = parse(await post({ action: "feedbackSubmit", orderId: id, token: fbT, rating: 5 }));
  assert.strictEqual(r.existing, true);
  ok("feedback issues exactly one reward code per paid order");

  // Concurrent feedback submissions must not issue two reward codes for one paid order.
  await (await _security.store()).setJSON("order:ORD-FBRACE", { id: "ORD-FBRACE", status: "paid", name: "Race", phone: "9459755408" });
  const fbRace = await Promise.all([
    post({ action: "feedbackSubmit", orderId: "ORD-FBRACE", token: sign("feedback", "ORD-FBRACE"), rating: 5, feedback: "First" }),
    post({ action: "feedbackSubmit", orderId: "ORD-FBRACE", token: sign("feedback", "ORD-FBRACE"), rating: 4, feedback: "Second" }),
  ]);
  const fbResults = fbRace.map(parse);
  assert.ok(fbResults.every((x) => x.ok), JSON.stringify(fbResults));
  assert.strictEqual(fbResults[0].code, fbResults[1].code, "both requests must return the same winning code");
  assert.strictEqual(sqlite.prepare("SELECT COUNT(*) AS n FROM kv WHERE k LIKE 'code:RWD-%' AND json_extract(v, '$.orderId') = 'ORD-FBRACE'").get().n, 1);
  ok("two simultaneous feedback submissions for one paid order issue exactly one reward code");

  // ---- Email validation: bad addresses are stored without an email, so nothing is sent ----
  assert.strictEqual(_security.cleanEmail("a@b.co"), "a@b.co");
  assert.strictEqual(_security.cleanEmail("victim@x"), "");
  assert.strictEqual(_security.cleanEmail("a@b.c\r\nBcc: spam@evil.com"), "");
  assert.strictEqual(_security.cleanEmail("x".repeat(130) + "@a.com"), "");
  r = parse(await post({ action: "createOrder", orderId: "ORD-QQQQQQ", phone: "9459755408", email: "not an email", items: [{ id: "red-velvet", size: "1 lb (500 g)", qty: 1 }], delivery: 0, total: 575 }));
  assert.strictEqual(r.ok, true, r.message);
  assert.strictEqual(stored("order:ORD-QQQQQQ").email, "");
  ok("invalid or header-injection email is not stored, so no email is sent");

  // ---- Rate limit: allowRequest stops after the limit, per client; client ids are hashed ----
  _security.configure(ENVV);
  const ipA = await _security.clientKey({ headers: { "cf-connecting-ip": "203.0.113.7" } });
  const ipB = await _security.clientKey({ headers: { "cf-connecting-ip": "198.51.100.9" } });
  assert.strictEqual(ipA.length, 32);
  assert.ok(!ipA.includes("203.0.113.7"), "raw IP must not appear in the key");
  assert.notStrictEqual(ipA, ipB);
  const db = await _security.store();
  assert.strictEqual(await _security.allowRequest(db, "test", 2, ipA), true);
  assert.strictEqual(await _security.allowRequest(db, "test", 2, ipA), true);
  assert.strictEqual(await _security.allowRequest(db, "test", 2, ipA), false, "third request in the window must be refused");
  assert.strictEqual(await _security.allowRequest(db, "test", 2, ipB), true, "another client is not affected");
  ok("rate limit refuses the 3rd request from one client; other clients are unaffected; raw IP is never stored");

  // ---- Attacker-style inputs: nothing crashes, nothing leaks a stack trace ----
  const weird = [
    "null", "[]", "42", '"text"', "{}",
    JSON.stringify({ action: ["createOrder"] }),
    JSON.stringify({ action: "createOrder", orderId: ["ORD-AAAAAA"], phone: { x: 1 }, items: "not-a-list", total: "abc" }),
    JSON.stringify({ action: "createOrder", orderId: "ORD-ZZZZZZ", phone: "9459755408", items: [{ id: "__proto__", size: "constructor", qty: 1 }], total: 0 }),
    JSON.stringify({ action: "createOrder", orderId: "ORD-ZZZZZZ", phone: "9459755408", items: [{ id: "red-velvet", size: "1 lb (500 g)", qty: 1e308 }], total: 0 }),
    JSON.stringify({ action: "check", code: { toString() { return "x"; } } }),
    JSON.stringify({ action: "feedbackSubmit", orderId: "ORD-ZZZZZZ", token: "x", rating: "5<script>" }),
    JSON.stringify({ action: "createOrder", orderId: "ORD-YYYYYY", phone: "9459755408", name: "<img src=x onerror=alert(1)>\u0000\u0007", items: [{ id: "red-velvet", size: "1 lb (500 g)", qty: 1 }], delivery: 0, total: 575 }),
  ];
  for (const body of weird) {
    const res = await call({ httpMethod: "POST", headers: { "content-type": "application/json" }, body });
    assert.ok(res.statusCode < 500, "server error for input: " + body.slice(0, 60) + " -> " + res.statusCode);
    assert.ok(!/at .*\.js:\d+|Error:|stack/i.test(res.body), "stack trace leaked for: " + body.slice(0, 60));
  }
  const stripped = stored("order:ORD-YYYYYY").name;
  assert.ok(!/[\u0000-\u001f]/.test(stripped), "control characters must be removed from names");
  ok("8 hostile inputs (wrong types, prototype keys, huge numbers, HTML, control chars) return clean errors");

  // ---- Unknown action and wrong method ----
  assert.strictEqual((await call({ httpMethod: "PUT", body: "{}" })).statusCode, 405);
  assert.notStrictEqual(parse(await post({ action: "nope" })).ok, true);
  ok("unknown action and wrong method are handled");

  // redeem no longer changes any code (it had no proof of ownership)
  assert.notStrictEqual(parse(await post({ action: "redeem", code: "RWD-ABCDEF", orderId: "X" })).ok, true);
  ok("redeem is disabled");

  // ---- New for Cloudflare: two orders racing for one reward code, only one can win ----
  seedCode("RWD-FFFFFF", "ORD-SEED05");
  const mk = (oid) => post({ action: "createOrder", orderId: oid, phone: "9459755408", items: CART, delivery: 0, total: 1275, rewardCode: "RWD-FFFFFF" });
  const race = (await Promise.all([mk("ORD-RACEAA"), mk("ORD-RACEBB")])).map(parse);
  assert.strictEqual(race.filter((x) => x.ok).length, 1, "exactly one of two simultaneous orders may use the code: " + JSON.stringify(race));
  ok("two simultaneous orders with one reward code: exactly one wins (atomic etag check)");

  // ---- Address, slot, message and notes are saved (they used to go to Netlify Forms) ----
  r = parse(await post({ action: "createOrder", orderId: "ORD-RRRRRR", phone: "9459755408", items: [{ id: "red-velvet", size: "1 lb (500 g)", qty: 1 }], delivery: 0, total: 575, address: "Near Concrete Plant Arla", slot: "4 PM to 8 PM", message: "Happy Birthday Mummy", notes: "Ring the bell" }));
  assert.strictEqual(r.ok, true, r.message);
  const so = stored("order:ORD-RRRRRR");
  assert.strictEqual(so.address, "Near Concrete Plant Arla");
  assert.strictEqual(so.message, "Happy Birthday Mummy");
  ok("address, time slot, cake message and notes are stored with the order");

  // ---- Owner alerts: ntfy and email carry the signed confirm link ----
  const calls = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, opts) => { calls.push({ url: String(url), opts }); return { ok: true, status: 200 }; };
  const ENVN = { ...ENVV, OWNER_EMAIL: "owner@example.in", BREVO_API_KEY: "k", BREVO_SENDER_EMAIL: "s@example.in", NTFY_TOPIC: "topic-123", NTFY_TOKEN: "tk_test" };
  try {
    r = parse(await handler({ httpMethod: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "createOrder", orderId: "ORD-SSSSSS", phone: "9459755408", name: "Asha", items: [{ id: "vanilla", size: "1 lb (500 g)", qty: 1 }], delivery: 0, total: 375, address: "Arla Palampur" }) }, ENVN));
  } finally { globalThis.fetch = realFetch; }
  assert.strictEqual(r.ok, true, r.message);
  const link = "https://www.whiskandwondercakes.in/api/rewards?action=confirm&id=ORD-SSSSSS&s=" + sign("confirm", "ORD-SSSSSS");
  const nt = calls.find((c) => c.url.includes("ntfy.sh"));
  assert.ok(nt && nt.opts.headers.Click === link, "ntfy alert must open the signed confirm link");
  const em = calls.find((c) => c.url.includes("brevo"));
  assert.ok(em && em.opts.body.includes("api/rewards?action=confirm") && em.opts.body.includes("Arla Palampur"), "owner email has the link and the address");
  assert.strictEqual(nt.opts.headers.Authorization, "Bearer tk_test");
  ok("owner gets an ntfy alert and an email with the signed confirm link and the delivery address");

  // ---- Telegram alert ----
  {
    const tc = [];
    const rf3 = globalThis.fetch;
    let fail = false;
    globalThis.fetch = async (url, opts) => { tc.push({ url: String(url), opts }); return { ok: !fail, status: fail ? 401 : 200 }; };
    try {
      for (const [oid, bad] of [["ORD-TGRMAA", false], ["ORD-TGRMBB", true]]) {
        fail = bad;
        const res = parse(await handler({ httpMethod: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "createOrder", orderId: oid, phone: "9459755408", name: "Asha", items: [{ id: "vanilla", size: "1 lb (500 g)", qty: 1 }], delivery: 0, total: 375 }) }, { ...ENVV, TELEGRAM_BOT_TOKEN: "123:abc", TELEGRAM_CHAT_ID: "42" }));
        assert.strictEqual(res.ok, true, res.message);
      }
    } finally { globalThis.fetch = rf3; }
    const tg = tc.find((c) => c.url === "https://api.telegram.org/bot123:abc/sendMessage");
    const body = JSON.parse(tg.opts.body);
    assert.strictEqual(body.chat_id, "42");
    assert.ok(body.text.includes("ORD-TGRMAA") && !body.text.includes("Asha") && !body.text.includes("9459755408"));
    assert.ok(body.reply_markup.inline_keyboard[0][0].url.includes("action=confirm&id=ORD-TGRMAA"));
    ok("Telegram alert has the confirm button, no name or phone, and a failure never blocks the order");
  }

  // ---- ntfy topic WITHOUT a token: the bearer confirm link must not be published to the topic ----
  {
    const nc = [];
    const rf2 = globalThis.fetch;
    globalThis.fetch = async (url, opts) => { nc.push({ url: String(url), opts }); return { ok: true, status: 200 }; };
    try {
      const res = parse(await handler({ httpMethod: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "createOrder", orderId: "ORD-NTFYAA", phone: "9459755408", items: [{ id: "vanilla", size: "1 lb (500 g)", qty: 1 }], delivery: 0, total: 375 }) }, { ...ENVV, NTFY_TOPIC: "topic-123" }));
      assert.strictEqual(res.ok, true, res.message);
    } finally { globalThis.fetch = rf2; }
    const n2 = nc.find((c) => c.url.includes("ntfy.sh"));
    assert.ok(n2, "alert is still sent");
    assert.ok(!n2.opts.headers.Click && !String(n2.opts.body).includes("s="), "no confirm link without NTFY_TOKEN");
    ok("ntfy without NTFY_TOKEN: alert is sent but the signed confirm link is left out");
  }

  // ---- Customer emails are capped per address, so the form cannot be used to mail-bomb someone ----
  {
    const mailCalls = [];
    const rf = globalThis.fetch;
    globalThis.fetch = async (url, opts) => { mailCalls.push({ url: String(url), opts }); return { ok: true, status: 200 }; };
    const ENVM = { ...ENVV, BREVO_API_KEY: "k", BREVO_SENDER_EMAIL: "s@example.in" };
    try {
      for (const oid of ["ORD-MAILA2", "ORD-MAILB2", "ORD-MAILC2", "ORD-MAILD2", "ORD-MAILE2"]) {
        const res = parse(await handler({ httpMethod: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "createOrder", orderId: oid, phone: "9459755408", name: "Victim Test", email: "victim@example.in", items: [{ id: "vanilla", size: "1 lb (500 g)", qty: 1 }], delivery: 0, total: 375 }) }, ENVM));
        assert.strictEqual(res.ok, true, res.message);
        assert.strictEqual(exists("order:" + oid), true, "the order is still saved when the email is skipped");
      }
    } finally { globalThis.fetch = rf; }
    const toVictim = mailCalls.filter((c) => c.opts && String(c.opts.body).includes("victim@example.in"));
    assert.strictEqual(toVictim.length, 3, "only 3 emails per address per hour: got " + toVictim.length);
    ok("order emails to one address are capped at 3 per hour; the orders themselves are still saved");
  }

  // ---- A hung email/alert service must not hold up an order: timeout, one retry, order still saved ----
  {
    const rf3 = globalThis.fetch;
    let hung = 0;
    globalThis.fetch = (url, opts) => new Promise((_, reject) => {
      hung++;
      opts.signal.addEventListener("abort", () => reject(Object.assign(new Error("aborted"), { name: "AbortError" })));
    });
    const started = Date.now();
    let res;
    try {
      res = parse(await handler({ httpMethod: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "createOrder", orderId: "ORD-HUNGAA", phone: "9459755408", items: [{ id: "vanilla", size: "1 lb (500 g)", qty: 1 }], delivery: 0, total: 375 }) }, { ...ENVV, NTFY_TOPIC: "t", NTFY_TOKEN: "k", BREVO_API_KEY: "k", BREVO_SENDER_EMAIL: "s@example.in", OWNER_EMAIL: "o@example.in", FETCH_TIMEOUT_MS: "60" }));
    } finally { globalThis.fetch = rf3; }
    assert.strictEqual(res.ok, true, res.message);
    assert.ok(Date.now() - started < 3000, "order must return quickly even if third parties hang");
    assert.ok(hung >= 2, "each outbound call is retried once: " + hung);
    assert.strictEqual(exists("order:ORD-HUNGAA"), true, "the order is saved");
    ok("hung ntfy/Brevo calls time out and retry once; the order is still saved and returned quickly");
  }

  // ---- Cloudflare entry point: real Request and Response objects ----
  const viaCf = async (method, body, env = ENVV) => mod.onRequest({ request: new Request("https://example.in/api/rewards", { method, body, headers: { "content-type": "application/json" } }), env });
  let cf = await viaCf("POST", JSON.stringify({ action: "check", code: "RWD-NOPE22" }));
  assert.strictEqual(cf.status, 200);
  assert.strictEqual((await cf.json()).valid, false);
  cf = await viaCf("POST", "x".repeat(70000));
  assert.strictEqual(cf.status, 413, "oversized body must be refused");
  cf = await mod.onRequest({ request: new Request("https://example.in/api/rewards"), env: ENVV });
  assert.strictEqual(cf.status, 404);
  cf = await viaCf("POST", JSON.stringify({ action: "check", code: "RWD-AAAAAA" }), { REWARDS_SECRET: SECRET });
  assert.strictEqual(cf.status, 500);
  const msg = await cf.text();
  assert.ok(/Something went wrong/.test(msg) && !/DB binding|at .*\.js/.test(msg), "missing database gives a clean message, no internals");
  cf = await viaCf("POST", JSON.stringify({ action: "check", code: "RWD-AAAAAA" }), { DB: d1 });
  assert.strictEqual(cf.status, 500, "missing REWARDS_SECRET is refused");
  const wrongType = await mod.onRequest({ request: new Request("https://example.com/api/rewards", { method: "POST", headers: { "content-type": "text/plain" }, body: "{}" }), env: ENVV });
  assert.strictEqual(wrongType.status, 415);
  const unicodeTooLarge = await mod.onRequest({ request: new Request("https://example.com/api/rewards", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ x: "क".repeat(30000) }) }), env: ENVV });
  assert.strictEqual(unicodeTooLarge.status, 413);
  ok("Cloudflare entry point: normal call, byte-based 413, content-type enforcement, 404 for bare GET, clean 500 for missing DB or secret");

  // ---- Cross-site POSTs are refused; same-site and no-Origin calls still work ----
  {
    const post = (origin) => mod.onRequest({ request: new Request("https://shop.example.in/api/rewards", { method: "POST", body: JSON.stringify({ action: "check", code: "RWD-NOPE22" }), headers: Object.assign({ "content-type": "application/json" }, origin ? { origin } : {}) }), env: ENVV });
    assert.strictEqual((await post("https://evil.example.com")).status, 403, "other site must be refused");
    assert.strictEqual((await post("null")).status, 403, "opaque origin must be refused");
    assert.strictEqual((await post("https://shop.example.in")).status, 200, "same origin works");
    assert.strictEqual((await post(undefined)).status, 200, "calls without Origin (server tools) still work");
    const res = await post(undefined);
    assert.ok(/noindex/.test(res.headers.get("x-robots-tag") || ""), "API responses are noindex");
    ok("cross-site and opaque-origin POSTs get 403; same-origin and no-Origin work; API is noindex");
  }

  // ---- Unpaid orders: the owner confirm link expires after 30 days ----
  {
    const id = "ORD-OLDAAA";
    const r = parse(await handler({ httpMethod: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "createOrder", orderId: id, phone: "9459755408", items: [{ id: "vanilla", size: "1 lb (500 g)", qty: 1 }], delivery: 0, total: 375 }) }, ENVV));
    assert.strictEqual(r.ok, true, r.message);
    const getc = (q) => handler({ httpMethod: "GET", headers: {}, queryStringParameters: q }, ENVV);
    assert.strictEqual((await getc({ action: "confirm", id, s: sign("confirm", id) })).statusCode, 200, "fresh link works");
    const o = stored("order:" + id); assert.strictEqual(typeof o.createdAt, "string", "stored createdAt is an ISO string"); o.createdAt = new Date(Date.now() - 31 * 86400000).toISOString();
    sqlite.prepare("UPDATE kv SET v = ? WHERE k = ?").run(JSON.stringify(o), "order:" + id);
    assert.strictEqual((await getc({ action: "confirm", id, s: sign("confirm", id) })).statusCode, 410, "31-day-old unpaid link is expired (page)");
    const post = await handler({ httpMethod: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ do: "confirm", id, s: sign("confirm", id) }).toString() }, ENVV);
    assert.strictEqual(post.statusCode, 410, "expired link cannot confirm payment");
    assert.strictEqual(stored("order:" + id).status === "paid", false, "order stays unpaid");
    ok("owner confirm links expire after 30 days for unpaid orders (page and button)");
  }

  // ---- v17 hardening ----
  {
    const order = (extra = {}) => ({ action: "createOrder", orderId: "ORD-" + crypto.randomBytes(4).toString("hex").toUpperCase().replace(/[01OI]/g, "A").slice(0, 6), phone: "9459755408", name: "Test", items: [{ id: "vanilla", size: "1 lb (500 g)", qty: 1 }], delivery: 0, total: 375, ...extra });
    const run = (env, body) => handler({ httpMethod: "POST", headers: { "content-type": "application/json", "cf-connecting-ip": "7.7.7.7" }, body: JSON.stringify(body) }, env).then(parse);

    // Names cannot carry links into emails
    assert.strictEqual(_security.cleanName("Claim prize at evil.com now"), "Claim prize at now");
    assert.ok(!/https?:|www\.|@|<|>/.test(_security.cleanName("see www.bad.com or http://x.y <script>")), "no links, @ or tags survive");
    assert.strictEqual(_security.cleanName("Aarav Sharma"), "Aarav Sharma");
    ok("customer names are stripped of links, domains, @ and tags");

    // Turnstile: required when TURNSTILE_SECRET is set, verified with Cloudflare, token missing or rejected = no order
    const realFetch = globalThis.fetch;
    let verifyCalls = 0, verdict = true;
    globalThis.fetch = async (u, o) => { if (String(u).includes("turnstile")) { verifyCalls++; return new Response(JSON.stringify({ success: verdict }), { status: 200 }); } return new Response("{}", { status: 200 }); };
    const tsEnv = { ...ENVV, TURNSTILE_SECRET: "0x4AAAAAAA-test" };
    let r = await run(tsEnv, order());
    assert.strictEqual(r.ok, false, "no token: refused"); assert.strictEqual(verifyCalls, 0, "no token: Cloudflare not even called");
    verdict = false; r = await run(tsEnv, order({ turnstileToken: "bad" }));
    assert.strictEqual(r.ok, false, "rejected token: refused"); assert.strictEqual(verifyCalls, 1);
    verdict = true; const good = order({ turnstileToken: "good" }); r = await run(tsEnv, good);
    assert.strictEqual(r.ok, true, r.message); assert.ok(exists("order:" + good.orderId), "order saved after a passed check");
    globalThis.fetch = realFetch;
    ok("Turnstile: orders need a valid token when TURNSTILE_SECRET is set");

    // Global hourly cap across all visitors
    const capEnv = { ...ENVV, RATE_LIMIT_GLOBAL: "2" };
    const a = await handler({ httpMethod: "POST", headers: { "content-type": "application/json", "cf-connecting-ip": "1.1.1.1" }, body: JSON.stringify(order()) }, capEnv);
    const b2 = await handler({ httpMethod: "POST", headers: { "content-type": "application/json", "cf-connecting-ip": "2.2.2.2" }, body: JSON.stringify(order()) }, capEnv);
    const c = await handler({ httpMethod: "POST", headers: { "content-type": "application/json", "cf-connecting-ip": "3.3.3.3" }, body: JSON.stringify(order()) }, capEnv);
    sqlite.prepare("DELETE FROM kv WHERE k LIKE 'rl:orders-all:%'").run();
    assert.strictEqual(c.statusCode, 429, "third order in the hour from a different IP is held back by the global cap");
    ok("global order cap blocks IP-rotating bots");

    // Reward codes belong to the phone they were earned on
    seedCode("RWD-PHONE2", "ORD-SEEDXX"); const row = JSON.parse(sqlite.prepare("SELECT v FROM kv WHERE k='code:RWD-PHONE2'").get().v); row.phone = "9459755408";
    sqlite.prepare("UPDATE kv SET v=? WHERE k='code:RWD-PHONE2'").run(JSON.stringify(row));
    r = await run(ENVV, order({ phone: "9811122233", rewardCode: "RWD-PHONE2", total: 345 }));
    assert.strictEqual(r.ok, false); assert.ok(/different phone/.test(r.message), r.message);
    assert.strictEqual(stored("code:RWD-PHONE2").status, "unused", "code not burned by the refused order");
    r = await run(ENVV, order({ phone: "94597 55408", rewardCode: "RWD-PHONE2", total: 345 }));
    assert.strictEqual(r.ok, true, r.message);
    ok("reward code only works with the phone number it was issued to");

    // Paid orders: confirm page closes after PAID_LINK_DAYS
    const pid = "ORD-PAIDEX"; await (await _security.store()).setJSON("order:" + pid, { id: pid, status: "paid", name: "Old", phone: "9459755408", total: 375, paidAt: new Date(Date.now() - 15 * 86400000).toISOString(), createdAt: now0() });
    function now0() { return new Date(Date.now() - 16 * 86400000).toISOString(); }
    const gp = await handler({ httpMethod: "GET", headers: {}, queryStringParameters: { action: "confirm", id: pid, s: sign("confirm", pid) } }, ENVV);
    assert.strictEqual(gp.statusCode, 410, "15-day-old paid link is closed");
    assert.ok(!/9459755408|Old/.test(gp.body), "closed page shows no customer details");
    const pid2 = "ORD-PAIDOK"; await (await _security.store()).setJSON("order:" + pid2, { id: pid2, status: "paid", name: "New", phone: "9459755408", total: 375, paidAt: new Date().toISOString(), createdAt: now0() });
    assert.strictEqual((await handler({ httpMethod: "GET", headers: {}, queryStringParameters: { action: "confirm", id: pid2, s: sign("confirm", pid2) } }, ENVV)).statusCode, 200, "recent paid link still works");
    ok("owner confirm page closes 14 days after payment (customer details no longer shown)");
  }

  // ---- Google Sheet: one row per order, updated on payment and feedback; never blocks an order ----
  {
    const sheetCalls = [];
    const rfS = globalThis.fetch;
    let sheetDown = false;
    globalThis.fetch = async (url, opts) => {
      if (String(url).includes("script.google.com")) { sheetCalls.push({ url: String(url), body: JSON.parse(opts.body), headers: opts.headers }); if (sheetDown) throw new Error("down"); }
      return { ok: true, status: 200 };
    };
    const ENVS = { ...ENVV, SHEET_WEBHOOK_URL: "https://script.google.com/macros/s/TEST/exec", SHEET_WEBHOOK_TOKEN: "sheet-token" };
    const hs = (ev) => handler(ev, ENVS);
    const sid = "ORD-SHEETA";
    try {
      let rs = parse(await hs({ httpMethod: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "createOrder", orderId: sid, phone: "9459755408", name: "Sheet Test", items: [{ id: "vanilla", size: "1 lb (500 g)", qty: 1 }], delivery: 0, total: 375, address: "Arla Palampur", date: "2026-12-25", slot: "4 PM" }) }));
      assert.strictEqual(rs.ok, true, rs.message);
      await hs({ httpMethod: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ do: "confirm", id: sid, s: sign("confirm", sid) }).toString() });
      rs = parse(await hs({ httpMethod: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "feedbackSubmit", orderId: sid, token: sign("feedback", sid), rating: 4, feedback: "Soft cake" }) }));
      assert.strictEqual(rs.ok, true, rs.message);
      assert.deepStrictEqual(sheetCalls.map((c) => c.body.event), ["created", "paid", "feedback"]);
      assert.ok(sheetCalls.every((c) => c.body.token === "sheet-token" && c.body.order.orderId === sid), "token and order id on every row update");
      assert.strictEqual(sheetCalls[0].body.order.phone, "9459755408");
      assert.strictEqual(sheetCalls[0].body.order.total, 375);
      assert.strictEqual(sheetCalls[0].body.order.status, "pending");
      assert.strictEqual(sheetCalls[1].body.order.status, "paid");
      assert.strictEqual(sheetCalls[2].body.order.rating, 4);
      assert.match(sheetCalls[2].body.order.rewardCode, /^RWD-[A-Z2-9]{6}$/);
      sheetDown = true;
      const sid2 = "ORD-SHEETB";
      const rs2 = parse(await hs({ httpMethod: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "createOrder", orderId: sid2, phone: "9459755408", name: "Sheet Down", items: [{ id: "vanilla", size: "1 lb (500 g)", qty: 1 }], delivery: 0, total: 375 }) }));
      assert.strictEqual(rs2.ok, true, "order succeeds even when the sheet is down");
      assert.strictEqual(exists("order:" + sid2), true);
      globalThis.fetch = async (url) => { if (String(url).includes("script.google.com")) throw new Error("must not be called"); return { ok: true, status: 200 }; };
      const rs3 = parse(await call({ httpMethod: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "createOrder", orderId: "ORD-SHEETC", phone: "9459755408", name: "No Sheet", items: [{ id: "vanilla", size: "1 lb (500 g)", qty: 1 }], delivery: 0, total: 375 }) }));
      assert.strictEqual(rs3.ok, true, "no SHEET_WEBHOOK_URL means no sheet call");
    } finally { globalThis.fetch = rfS; }
    ok("Google Sheet: one row per order is written on create, paid and feedback; a down sheet never blocks an order; off when not configured");
  }

  // ---- P0 security hardening tests ----
  {
    const mkOrder = (extra = {}) => ({
      action: "createOrder",
      orderId: "ORD-" + crypto.randomBytes(4).toString("hex").toUpperCase().replace(/[01OI]/g, "A").slice(0, 6),
      phone: "9459755408",
      name: "Hardening Test",
      items: [{ id: "vanilla", size: "1 lb (500 g)", qty: 1 }],
      delivery: 0,
      total: 375,
      ...extra,
    });

    // 1. Invalid / failed-Turnstile requests must NOT exhaust the global orders-all rate limit
    sqlite.prepare("DELETE FROM kv WHERE k LIKE 'rl:orders-all:%'").run();
    const realFetch = globalThis.fetch;
    let tsVerdict = false;
    globalThis.fetch = async (u) => {
      if (String(u).includes("turnstile")) return new Response(JSON.stringify({ success: tsVerdict }), { status: 200 });
      return new Response("{}", { status: 200 });
    };
    const dosEnv = { ...ENVV, RATE_LIMIT_GLOBAL: "2", TURNSTILE_SECRET: "0x4AAAAAAA-dos" };
    const reqFrom = (ip, body) => handler({
      httpMethod: "POST",
      headers: { "content-type": "application/json", "cf-connecting-ip": ip },
      body: JSON.stringify(body),
    }, dosEnv);
    try {
      // Invalid orderId, bad phone, bad cart, bad total, missing Turnstile, rejected Turnstile
      assert.strictEqual((await reqFrom("10.0.0.1", mkOrder({ orderId: "BAD-ID" }))).statusCode, 400);
      assert.strictEqual((await reqFrom("10.0.0.2", mkOrder({ phone: "123" }))).statusCode, 400);
      assert.strictEqual(parse(await reqFrom("10.0.0.3", mkOrder({ items: [] }))).ok, false);
      assert.strictEqual(parse(await reqFrom("10.0.0.4", mkOrder({ turnstileToken: "" }))).ok, false);
      tsVerdict = false;
      assert.strictEqual(parse(await reqFrom("10.0.0.5", mkOrder({ turnstileToken: "bad-tok" }))).ok, false);
      tsVerdict = true;
      assert.strictEqual(parse(await reqFrom("10.0.0.6", mkOrder({ turnstileToken: "ok-tok", total: 1 }))).ok, false);

      // Now 2 genuine valid orders must still succeed, and only the 3rd hits 429
      const ok1 = await reqFrom("10.0.1.1", mkOrder({ turnstileToken: "ok-1" }));
      const ok2 = await reqFrom("10.0.1.2", mkOrder({ turnstileToken: "ok-2" }));
      const blocked3 = await reqFrom("10.0.1.3", mkOrder({ turnstileToken: "ok-3" }));
      assert.strictEqual(ok1.statusCode, 200);
      assert.strictEqual(parse(ok1).ok, true, "1st valid order succeeds after invalid/failed-Turnstile spam");
      assert.strictEqual(ok2.statusCode, 200);
      assert.strictEqual(parse(ok2).ok, true, "2nd valid order succeeds after invalid/failed-Turnstile spam");
      assert.strictEqual(blocked3.statusCode, 429, "3rd valid order hits the global hourly cap");
    } finally {
      globalThis.fetch = realFetch;
      sqlite.prepare("DELETE FROM kv WHERE k LIKE 'rl:orders-all:%'").run();
    }
    ok("invalid inputs and failed Turnstile checks do not exhaust the global orders-all rate limit");

    // 2. createOrder TOCTOU race: concurrent requests with the same orderId must never overwrite the first order
    const raceId = "ORD-TOCTOU";
    const raceCalls = [];
    globalThis.fetch = async (url, opts) => { raceCalls.push({ url: String(url), opts }); return { ok: true, status: 200 }; };
    const raceEnv = { ...ENVV, OWNER_EMAIL: "owner@example.in", BREVO_API_KEY: "k", BREVO_SENDER_EMAIL: "s@example.in" };
    try {
      const [r1, r2] = (await Promise.all([
        handler({ httpMethod: "POST", headers: { "content-type": "application/json", "cf-connecting-ip": "10.1.0.1" }, body: JSON.stringify(mkOrder({ orderId: raceId, name: "First Customer", total: 375 })) }, raceEnv),
        handler({ httpMethod: "POST", headers: { "content-type": "application/json", "cf-connecting-ip": "10.1.0.2" }, body: JSON.stringify(mkOrder({ orderId: raceId, name: "Attacker Overwrite", items: [{ id: "red-velvet", size: "1 lb (500 g)", qty: 1 }], total: 575 })) }, raceEnv),
      ])).map(parse);
      assert.strictEqual(r1.ok, true);
      assert.strictEqual(r2.ok, true);
      assert.strictEqual([r1.existing, r2.existing].filter(Boolean).length, 1, "exactly one concurrent request sees existing: true");
      const savedOrder = stored("order:" + raceId);
      assert.strictEqual(r1.total, savedOrder.total);
      assert.strictEqual(r2.total, savedOrder.total);
      const ownerEmails = raceCalls.filter((c) => c.url.includes("brevo"));
      assert.strictEqual(ownerEmails.length, 1, "only the winning order sends an owner email");
    } finally {
      globalThis.fetch = realFetch;
    }
    ok("createOrder uses onlyIfNew so concurrent requests with the same orderId never overwrite the existing order");

    // 3. Formula-injection payloads are neutralised for Google Sheet payloads
    assert.strictEqual(_security.safeSheetCell('=HYPERLINK("https://evil.com","click")'), `'=HYPERLINK("https://evil.com","click")`);
    assert.strictEqual(_security.safeSheetCell("+cmd|' /C calc'!A0"), `'+cmd|' /C calc'!A0`);
    assert.strictEqual(_security.safeSheetCell("-1+1"), "'-1+1");
    assert.strictEqual(_security.safeSheetCell("@SUM(1+1)"), "'@SUM(1+1)");
    assert.strictEqual(_security.safeSheetCell("\t=1+1"), "'\t=1+1");
    assert.strictEqual(_security.safeSheetCell("\r=1+1"), "'\r=1+1");
    assert.strictEqual(_security.safeSheetCell("Normal text"), "Normal text");
    assert.strictEqual(_security.safeSheetCell(375), 375);

    const sheetPayloads = [];
    globalThis.fetch = async (url, opts) => {
      if (String(url).includes("script.google.com")) sheetPayloads.push(JSON.parse(opts.body));
      return { ok: true, status: 200 };
    };
    const sheetEnv = { ...ENVV, SHEET_WEBHOOK_URL: "https://script.google.com/macros/s/TEST/exec", SHEET_WEBHOOK_TOKEN: "tok" };
    try {
      const fid = "ORD-FORMUL";
      const fr = parse(await handler({
        httpMethod: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(mkOrder({
          orderId: fid,
          name: "=HYPERLINK(\"https://evil.com\",\"win\")",
          address: "+cmd|' /C calc'!A0",
          notes: "-2+3",
          message: "@SUM(A1:A2)",
        })),
      }, sheetEnv));
      assert.strictEqual(fr.ok, true, fr.message);
      assert.strictEqual(sheetPayloads.length, 1);
      const o = sheetPayloads[0].order;
      assert.ok(o.name.startsWith("'="), "name formula prefixed with quote: " + o.name);
      assert.ok(o.address.startsWith("'+"), "address formula prefixed with quote: " + o.address);
      assert.ok(o.notes.startsWith("'-"), "notes formula prefixed with quote: " + o.notes);
      assert.strictEqual(o.total, 375, "numeric total stays a number");
    } finally {
      globalThis.fetch = realFetch;
    }
    ok("formula-injection payloads (=, +, -, @, tab, CR) are neutralised in Google Sheet payloads");

    // 4. Phishing URLs/domains in items[].opt, date, slot, message, notes are stripped from Brevo email bodies
    const brevoBodies = [];
    globalThis.fetch = async (url, opts) => {
      if (String(url).includes("brevo")) brevoBodies.push(JSON.parse(opts.body));
      return { ok: true, status: 200 };
    };
    const mailEnv = { ...ENVV, OWNER_EMAIL: "owner@example.in", BREVO_API_KEY: "k", BREVO_SENDER_EMAIL: "s@example.in" };
    try {
      const phishId = "ORD-PHISH2";
      const pr = parse(await handler({
        httpMethod: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(mkOrder({
          orderId: phishId,
          email: "cust@example.in",
          items: [
            { id: "vanilla", size: "1 lb (500 g)", qty: 1 },
            { id: "candles", size: "Pack of 12", qty: 1, opt: "Visit https://evil.com/steal or www.phish.xyz" },
          ],
          date: "2026-12-25 bad.top",
          slot: "4 PM http://phish.in/go",
          message: "Happy Bday claim.click/now",
          notes: "Call www.scam.org <script>",
        })),
      }, mailEnv));
      assert.strictEqual(pr.ok, true, pr.message);
      assert.strictEqual(brevoBodies.length, 2, "owner and customer emails sent");
      for (const mail of brevoBodies) {
        const html = mail.htmlContent;
        assert.ok(!/evil\.com|phish\.xyz|bad\.top|phish\.in|claim\.click|scam\.org/i.test(html), "no phishing URL or domain in email: " + html);
        assert.ok(!/<script>/i.test(html), "no script tag in email");
      }
      const savedPhish = stored("order:" + phishId);
      assert.strictEqual(savedPhish.date, "2026-12-25");
      assert.ok(savedPhish.extras.includes("Candles (Pack of 12) x1 - Visit or"), "non-link option text preserved");
    } finally {
      globalThis.fetch = realFetch;
    }
    ok("phishing URLs and domains in items[].opt, date, slot, message, and notes are stripped from Brevo emails");
  }

  console.log(`\nAll ${pass} checks passed.`);
})().catch((e) => { console.error("FAIL:", e.message); process.exit(1); });

// New slabs: discount by weight, delivery price list
