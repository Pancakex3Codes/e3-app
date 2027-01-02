// Asks for the data straight away, without waiting for Telegram's own file to download. app.js picks up the reply.
(function () {
  'use strict';
  const initData = new URLSearchParams(location.hash.slice(1)).get('tgWebAppData');
  if (!initData || !window.E3_API_URL) return;
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 45000);
  const reply = fetch(window.E3_API_URL, {
    method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ initData, action: 'load', lite: true }), signal: stop.signal,
  }).then((res) => res.json())
    .catch(() => ({ ok: false, code: 'network', message: 'Could not connect. Check your internet and try again.' }))
    .finally(() => clearTimeout(timer));
  window.E3_EARLY = { initData, reply };
})();
