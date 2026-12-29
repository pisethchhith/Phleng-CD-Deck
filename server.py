"""Local server for the CD deck: serves the page and looks up a YouTube video's public details."""
import http.server, json, os, re, sys, threading, time, urllib.request, webbrowser

PORT = 8257
URL = f"http://localhost:{PORT}/"
IDLE = 3 * 3600  # seconds without an open deck before it stops by itself
PAGES = re.compile(r"/|/[\w-]+\.(?:html|js|mp3)")  # the deck's own files; new ones work without a restart


def lookup(vid):
    req = urllib.request.Request(f"https://www.youtube.com/watch?v={vid}",
                                 headers={"User-Agent": "Mozilla/5.0", "Accept-Language": "en"})
    for attempt in range(3):  # YouTube sometimes answers with a page that has no details
        page = urllib.request.urlopen(req, timeout=12).read().decode("utf-8", "replace")
        start = re.search(r"ytInitialPlayerResponse\s*=\s*(?=\{)", page)
        data = json.JSONDecoder().raw_decode(page, start.end())[0] if start else {}
        v = data.get("videoDetails", {})
        if v.get("title"):
            break
        time.sleep(0.6)
    else:
        raise ValueError("YouTube sent no details for this video")
    date = re.search(r'"publishDate":"([^"]+)"', page)
    return {"title": v.get("title", ""), "author": v.get("author", ""), "length": int(v.get("lengthSeconds", 0)),
            "description": v.get("shortDescription", ""), "date": date.group(1)[:10] if date else ""}


class Server(http.server.ThreadingHTTPServer):
    allow_reuse_address = False  # on Windows, reuse would hide a second copy


class Handler(http.server.SimpleHTTPRequestHandler):
    seen = time.time()

    def do_GET(self):
        Handler.seen = time.time()
        path = self.path.split("?")[0]
        m = re.fullmatch(r"/api/yt\?id=([\w-]{11})", self.path)
        if m:
            try:
                info, code = lookup(m.group(1)), 200
            except Exception as e:
                info, code = {"error": str(e)}, 502
            body = json.dumps(info).encode()
            self.send_response(code)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
        elif path == "/api/ping":
            self.send_response(204)
            self.end_headers()
        elif PAGES.fullmatch(path):
            super().do_GET()
        else:
            self.send_error(404)

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def log_message(self, *a):
        pass


def show():
    """Open the deck in its own window when the default browser can do that, else in a normal tab."""
    try:
        import subprocess, winreg
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER, r"Software\Microsoft\Windows\Shell\Associations\UrlAssociations\http\UserChoice") as k:
            prog = winreg.QueryValueEx(k, "ProgId")[0]
        with winreg.OpenKey(winreg.HKEY_CLASSES_ROOT, prog + r"\shell\open\command") as k:
            exe = re.match(r'"([^"]+)"', winreg.QueryValueEx(k, "")[0]).group(1)
        if os.path.basename(exe).lower() in ("brave.exe", "chrome.exe", "msedge.exe", "vivaldi.exe"):
            subprocess.Popen([exe, f"--app={URL}"])
            return
    except Exception:
        pass
    webbrowser.open(URL)


def stop_when_unused(server):
    while time.time() - Handler.seen < IDLE:
        time.sleep(60)
    server.shutdown()


if __name__ == "__main__":
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    try:
        server = Server(("127.0.0.1", PORT), Handler)
    except OSError:
        server = None  # already running: just show it
    if "--no-browser" not in sys.argv:
        show()
    if server:
        threading.Thread(target=stop_when_unused, args=(server,), daemon=True).start()
        server.serve_forever()
