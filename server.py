#!/usr/bin/env python3
import json
import os
import time
import uuid
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
PUBLIC_DIR = os.path.join(BASE_DIR, "public")
DATA_DIR = os.path.join(BASE_DIR, "data")
DESIGNS_FILE = os.path.join(DATA_DIR, "designs.json")
PORT = int(os.environ.get("PORT", "8082"))

os.makedirs(DATA_DIR, exist_ok=True)


def load_designs():
    if not os.path.exists(DESIGNS_FILE):
        return []
    try:
        with open(DESIGNS_FILE, "r", encoding="utf-8") as f:
            data = json.load(f)
            return data if isinstance(data, list) else []
    except Exception:
        return []


def save_designs(designs):
    tmp = DESIGNS_FILE + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(designs, f, indent=2)
    os.replace(tmp, DESIGNS_FILE)


class SiliconLoomHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=PUBLIC_DIR, **kwargs)

    def log_message(self, format, *args):
        pass

    def _send_json(self, payload, status=200):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path == "/api/health":
            return self._send_json({
                "status": "ok",
                "app": "Silicon Loom",
                "port": PORT,
                "timestamp": int(time.time()),
            })
        if parsed.path == "/api/designs":
            return self._send_json({"designs": load_designs()})
        return super().do_GET()

    def do_POST(self):
        parsed = urlparse(self.path)
        if parsed.path == "/api/designs":
            length = int(self.headers.get("Content-Length", "0"))
            if length <= 0 or length > 500_000:
                return self._send_json({"error": "Invalid payload size"}, status=400)
            try:
                raw = self.rfile.read(length).decode("utf-8")
                body = json.loads(raw)
            except Exception:
                return self._send_json({"error": "Invalid JSON"}, status=400)

            name = str(body.get("name", "")).strip()[:80]
            if not name:
                return self._send_json({"error": "Design name is required"}, status=400)

            designs = load_designs()
            design = {
                "id": str(uuid.uuid4())[:8],
                "name": name,
                "createdAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
                "config": body.get("config", {}),
            }
            designs.insert(0, design)
            designs = designs[:40]
            save_designs(designs)
            return self._send_json({"design": design, "designs": designs}, status=201)
        return self._send_json({"error": "Not found"}, status=404)

    def do_DELETE(self):
        parsed = urlparse(self.path)
        if parsed.path.startswith("/api/designs/"):
            target_id = parsed.path.split("/api/designs/", 1)[1].strip()
            designs = load_designs()
            filtered = [d for d in designs if d.get("id") != target_id]
            if len(filtered) == len(designs):
                return self._send_json({"error": "Design not found"}, status=404)
            save_designs(filtered)
            return self._send_json({"deleted": target_id, "designs": filtered})
        return self._send_json({"error": "Not found"}, status=404)


if __name__ == "__main__":
    server = ThreadingHTTPServer(("127.0.0.1", PORT), SiliconLoomHandler)
    print(f"Silicon Loom serving on http://127.0.0.1:{PORT}", flush=True)
    server.serve_forever()
