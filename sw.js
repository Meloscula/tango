// オフライン用: 一度開いたら、単語帳をまるごとこの端末に保存しておく
const CACHE = "tango-f0a57cb595ac";
const RUNTIME = "tango-runtime"; // 文字のフォントなど、外から読むもの
const CORE = ["./", "icon-180.png", "icon-512.png", "index.html", "lists/adjs1.json", "lists/index.json", "lists/nouns1.json", "lists/nouns2.json", "lists/verbs1.json", "lists/verbs2.json", "manifest.webmanifest"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(CORE.map(u => new Request(u, { cache: "reload" }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith("tango-") && k !== CACHE && k !== RUNTIME).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// 保存してあるものをすぐ出し、電波があれば裏で新しいものに入れ替える
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.hostname === "api.github.com") return; // 記録の同期は保存せず、いつも GitHub に聞く
  const same = url.origin === self.location.origin;
  e.respondWith((async () => {
    const c = await caches.open(same ? CACHE : RUNTIME);
    const hit = await c.match(req, { ignoreSearch: true });
    const net = fetch(req).then(res => {
      if (res && (res.ok || res.type === "opaque")) c.put(req, res.clone());
      return res;
    }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    const res = await net;
    if (res) return res;
    if (req.mode === "navigate") return (await c.match("./")) || (await c.match("index.html")) || Response.error();
    return Response.error();
  })());
});
