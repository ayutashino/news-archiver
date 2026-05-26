// シンプルなオフラインキャッシュ
// アプリのシェル（HTML/JS/CSS/アイコン）をキャッシュしておく
// API呼び出しはネットワーク必須なのでキャッシュしない

const CACHE_NAME = "news-archiver-v1";
const APP_SHELL = [
  "/",
  "/index.html",
  "/manifest.json",
  "/icon-192.png",
  "/icon-512.png",
  "/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((names) =>
      Promise.all(names.filter((n) => n !== CACHE_NAME).map((n) => caches.delete(n)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);

  // API呼び出しは絶対にキャッシュしない（常にネットワーク）
  if (url.hostname === "api.anthropic.com" || url.pathname.startsWith("/api/")) {
    return;
  }

  // それ以外: ネットワーク優先、失敗したらキャッシュ
  event.respondWith(
    fetch(event.request)
      .then((res) => {
        // 成功したらキャッシュも更新（同オリジンのGETのみ）
        if (event.request.method === "GET" && url.origin === self.location.origin && res.ok) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return res;
      })
      .catch(() => caches.match(event.request).then((r) => r || caches.match("/")))
  );
});
