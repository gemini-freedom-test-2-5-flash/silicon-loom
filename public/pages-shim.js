(function () {
  const STORAGE_KEY = "silicon_loom_designs_v1";
  const SEED_DATA = [
  {
    "id": "ced3d577",
    "name": "NE555 Thin-Film Interlock",
    "createdAt": "2026-12-20T11:38:12Z",
    "config": {
      "chip": "ne555",
      "seed": 1967,
      "palette": "oxide",
      "weave": "interlock",
      "density": 84,
      "slub": 60,
      "speed": 2,
      "split": 30,
      "showLabels": true,
      "layers": {
        "substrate": true,
        "ndiff": true,
        "pbase": true,
        "emitter": true,
        "metal": true,
        "pads": true
      }
    }
  }
];
  const origFetch = window.fetch.bind(window);

  const isLocalServer =
    (window.location.protocol === 'http:' || window.location.protocol === 'https:') &&
    (window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1' ||
      window.location.hostname === '::1');

  function makeId() {
    if (window.crypto && window.crypto.randomUUID) {
      return window.crypto.randomUUID().slice(0, 8);
    }
    return Math.random().toString(16).slice(2, 10);
  }

  function jsonResp(payload, status = 200) {
    return new Response(JSON.stringify(payload), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  function loadItems() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (_) {}
    return JSON.parse(JSON.stringify(SEED_DATA));
  }

  function saveItems(items) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (_) {}
  }

  function handleStaticApi(pathname, method, bodyText) {
    if (pathname === '/api/health' && method === 'GET') {
      return jsonResp({ status: 'ok', app: 'Silicon Loom', mode: 'pages' }, 200);
    }
    if (pathname === '/api/designs' && method === 'GET') {
      return jsonResp({ designs: loadItems() }, 200);
    }
    if (pathname === '/api/designs' && method === 'POST') {
      let body = {};
      try {
        body = bodyText ? JSON.parse(bodyText) : {};
      } catch (_) {
        return jsonResp({ error: 'Invalid JSON' }, 400);
      }
      const items = loadItems();
      const item = (() => {
        const name = String(body.name || '').trim().slice(0, 80);
        if (!name) return null;
        return {
          id: makeId(),
          name,
          createdAt: new Date().toISOString().slice(0, 19) + 'Z',
          config: body.config || {},
        };
      })();
      if (!item) return jsonResp({ error: 'Invalid payload' }, 400);
      items.unshift(item);
      const trimmed = items.slice(0, 40);
      saveItems(trimmed);
      return jsonResp({ design: item, designs: trimmed }, 201);
    }
    if (pathname.startsWith('/api/designs/') && method === 'DELETE') {
      const id = decodeURIComponent(pathname.slice('/api/designs/'.length));
      const items = loadItems().filter((x) => String(x.id) !== id);
      saveItems(items);
      return jsonResp({ deleted: id, designs: items }, 200);
    }
    return null;
  }

  window.fetch = async function (input, init) {
    const rawUrl = typeof input === 'string' ? input : (input && input.url) || '';
    let url;
    try {
      url = new URL(rawUrl, window.location.href);
    } catch (_) {
      return origFetch(input, init);
    }
    const apiIdx = url.pathname.indexOf('/api/');
    if (apiIdx === -1) {
      return origFetch(input, init);
    }
    const apiPath = url.pathname.slice(apiIdx);
    const method = ((init && init.method) || (typeof input !== 'string' && input && input.method) || 'GET').toUpperCase();
    const bodyText = init && typeof init.body === 'string' ? init.body : '';

    if (!isLocalServer) {
      const res = handleStaticApi(apiPath, method, bodyText);
      if (res) return res;
    }

    try {
      const live = await origFetch(input, init);
      if (live.ok || (live.status !== 404 && live.status !== 405 && live.status !== 501)) {
        return live;
      }
    } catch (_) {}

    const fallback = handleStaticApi(apiPath, method, bodyText);
    return fallback || jsonResp({ error: 'Endpoint unavailable in static mode' }, 404);
  };
})();
