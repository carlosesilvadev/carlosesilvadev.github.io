// Meu Dia - service worker de notificacoes push
// Insistencia: aviso de refeicao/academia repete (servidor) ate tocar aqui
// ou abrir o app (ack). iOS nao deixa vibrar sem parar por web push;
// no Android o padrao de vibracao + requireInteraction seguram o aviso.
var API = "https://carlosesilvadev.sytes.net/meudia-push";

self.addEventListener("install", function (event) {
  self.skipWaiting();
});

self.addEventListener("activate", function (event) {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", function (event) {
  var data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) {}
  var title = data.title || "Meu Dia";
  var options = {
    body: data.body || "Hora da proxima tarefa da sua rotina.",
    icon: data.icon || "icon-192.png",
    badge: "icon-192.png",
    tag: data.tag || "meu-dia",
    data: { url: data.url || "./", ack: data.ack || null }
  };
  if (data.insist) {
    options.vibrate = data.vibrate || [500, 200, 500, 200, 900];
    options.requireInteraction = true;
    options.renotify = true;
  }
  event.waitUntil(self.registration.showNotification(title, options));
});

function confirmarVisto(ack) {
  if (!ack) return Promise.resolve();
  return self.registration.pushManager.getSubscription().then(function (sub) {
    return fetch(API + "/ack", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ack: ack, endpoint: sub ? sub.endpoint : "" }),
      keepalive: true
    });
  }).catch(function () {});
}

self.addEventListener("notificationclick", function (event) {
  event.notification.close();
  var data = event.notification.data || {};
  var url = data.url || "./";
  event.waitUntil(
    confirmarVisto(data.ack).then(function () {
      return self.clients.matchAll({ type: "window", includeUncontrolled: true });
    }).then(function (list) {
      for (var i = 0; i < list.length; i++) {
        if ("focus" in list[i]) return list[i].focus();
      }
      if (self.clients.openWindow) return self.clients.openWindow(url);
    })
  );
});
