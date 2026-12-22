const CACHE_NAME = "bhogal-auto-v4";
const CACHE_PREFIX = "bhogal-auto-";

const SHELL_ROUTES = [
  "/",
  "/dashboard",
  "/dashboard/sale",
  "/dashboard/inventory",
  "/dashboard/login",
  "/shop",
];

const STATIC_ASSETS = [
  "/manifest.json",
  "/manifest-dashboard.json",
  "/icon.png",
  "/logo.png",
  "/logo-new.png",
];

const PRECACHE_URLS = [...SHELL_ROUTES, ...STATIC_ASSETS];

function offlineFallbackResponse(pathname) {
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Offline — Page Unavailable</title>
  <style>
    body { font-family: system-ui, sans-serif; background: #09090b; color: #f4f4f5; display: flex; min-height: 100vh; align-items: center; justify-content: center; margin: 0; padding: 24px; }
    .card { max-width: 420px; border: 1px solid #27272a; border-radius: 10px; padding: 24px; background: #18181b; }
    h1 { font-size: 18px; margin: 0 0 8px; }
    p { font-size: 14px; color: #a1a1aa; margin: 0 0 16px; line-height: 1.5; }
    a { display: inline-block; padding: 8px 14px; border-radius: 8px; background: #ea580c; color: #fff; text-decoration: none; font-size: 13px; font-weight: 600; }
  </style>
</head>
<body>
  <div class="card">
    <h1>You are offline</h1>
    <p><code>${pathname.replace(/[<>&"']/g, "")}</code> has not been cached for offline use.</p>
    <a href="/dashboard/sale">Open Quick Sale Shell</a>
  </div>
</body>
</html>`;
  return new Response(html, {
    status: 503,
    statusText: "Service Unavailable",
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await Promise.all(
        PRECACHE_URLS.map(async (url) => {
          try {
            const res = await fetch(url, { cache: "reload" });
            if (res && res.ok && res.type === "basic") {
              await cache.put(url, res);
            }
          } catch {
            // Skip transient errors without aborting install of remaining verified shells
          }
        })
      );
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.map((key) => {
          if (key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME) {
            return caches.delete(key);
          }
          return Promise.resolve(false);
        })
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  // Never cache API responses, RSC payloads, or dev HMR requests
  if (
    url.pathname.startsWith("/api/") ||
    url.searchParams.has("_rsc") ||
    url.pathname.includes("_next/webpack-hmr")
  ) {
    return;
  }

  // Navigation requests: Network-first only for explicitly allowlisted static shells
  if (event.request.mode === "navigate") {
    const isAllowlistedShell = SHELL_ROUTES.includes(url.pathname);
    event.respondWith(
      fetch(event.request)
        .then((networkResponse) => {
          if (isAllowlistedShell && networkResponse && networkResponse.status === 200 && networkResponse.type === "basic") {
            const copy = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(url.pathname, copy));
          }
          return networkResponse;
        })
        .catch(async () => {
          if (isAllowlistedShell) {
            const cache = await caches.open(CACHE_NAME);
            const cachedShell = await cache.match(url.pathname, { ignoreSearch: true });
            if (cachedShell) return cachedShell;
          }
          return offlineFallbackResponse(url.pathname);
        })
    );
    return;
  }

  // Content-hashed build chunks (Vite /assets/* & legacy /_next/static/*): Strict cache-first (no background revalidation)
  const isImmutableNextAsset =
    url.pathname.startsWith("/assets/") || url.pathname.startsWith("/_next/static/");
  if (isImmutableNextAsset) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(event.request);
        if (cached) {
          return cached;
        }
        try {
          const res = await fetch(event.request);
          if (res && res.status === 200 && res.type === "basic") {
            cache.put(event.request, res.clone());
          }
          return res;
        } catch {
          return new Response("Offline asset unavailable", { status: 503 });
        }
      })
    );
    return;
  }

  // Verified public manifest/icons (non-hashed): Cache-first + background refresh
  const isAllowlistedStatic = STATIC_ASSETS.includes(url.pathname);
  if (isAllowlistedStatic) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(event.request);
        const networkPromise = fetch(event.request)
          .then((res) => {
            if (res && res.status === 200 && res.type === "basic") {
              cache.put(event.request, res.clone());
            }
            return res;
          })
          .catch(() => null);

        if (cached) {
          event.waitUntil(networkPromise);
          return cached;
        }
        const net = await networkPromise;
        return net || new Response("Offline asset unavailable", { status: 503 });
      })
    );
  }
});
