/* Service Worker锛氬彧缂撳瓨鈥滈〉闈㈡湰韬€濓紝涓嶇绱犳潗锛堢礌鏉愬湪 IndexedDB锛岀敱椤甸潰鑷繁绠★級銆?   椤甸潰鏇存柊绛栫暐锛氭墦寮€椤甸潰鏃朵紭鍏堣蛋缃戠粶锛堟嬁鍒版渶鏂扮増锛夛紝鏂綉鏃跺洖閫€鍒扮紦瀛橈紱
   鍥炬爣绛夐潤鎬佽祫婧愯蛋缂撳瓨浼樺厛銆傛敼浜嗛〉闈㈠唴瀹瑰悗锛屾妸涓嬮潰鐨?VERSION 鍔?1銆?*/
var VERSION = "v5";
var CACHE = "rgp-" + VERSION;
var ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icons/icon-180.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png"
];

self.addEventListener("install", function (ev) {
  ev.waitUntil(
    caches.open(CACHE).then(function (c) { return c.addAll(ASSETS); }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener("activate", function (ev) {
  ev.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) {
        return caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (ev) {
  var req = ev.request;
  if (req.method !== "GET") return;
  var url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;
  if (url.pathname.indexOf("/api/") >= 0) return;

  /* 鎵撳紑椤甸潰锛氱綉缁滀紭鍏堬紙鎷垮埌鏈€鏂扮増灏辨洿鏂扮紦瀛橈級锛屾柇缃戞椂鍥為€€缂撳瓨 */
  if (req.mode === "navigate") {
    ev.respondWith(
      fetch(req).then(function (res) {
        if (res && res.status === 200) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put("./index.html", copy); });
        }
        return res;
      }).catch(function () { return caches.match("./index.html"); })
    );
    return;
  }

  ev.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        if (res && res.status === 200 && res.type === "basic") {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () {
        /* 鏂綉鏃讹細椤甸潰璇锋眰涓€寰嬪洖鍒伴椤碉紝鍏跺畠璧勬簮澶辫触灏卞け璐?*/
        if (req.mode === "navigate") return caches.match("./index.html");
        return new Response("", { status: 504, statusText: "offline" });
      });
    })
  );
});
