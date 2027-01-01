/* (v838) على ko-sport.pages.dev بس، ومداه /go.html بس: كبسة «الكاشير» من التطبيق بتتحوّل على ko-sport.online من الجهاز فوراً، بلا ما تستنّى النت (شوف go.html) */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url); if (e.request.mode !== "navigate" || u.pathname !== "/go.html") return;
  const to = u.searchParams.get("to") || "", ok = /^\/branch(\/([qm](\/(tags|print|design))?|test))?$/.test(to);
  e.respondWith(Response.redirect("https://ko-sport.online/ar" + (ok ? to + "?t=" + encodeURIComponent(u.searchParams.get("t") || "") : "/account"), 302));
});
