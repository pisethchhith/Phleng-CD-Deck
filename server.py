"""Local server for the CD deck: serves the page, looks up a YouTube video's public details, and plays the deck's sound."""
import base64, collections, ctypes, hashlib, http.server, json, os, re, struct, sys, threading, time, urllib.request, webbrowser

PORT = 8257
URL = f"http://localhost:{PORT}/"
IDLE = 3 * 3600  # seconds without an open deck before it stops by itself
PAGES = re.compile(r"/|/(?:[\w-]+/){0,2}[\w-]+\.(?:html|js|css|mp3|jpg)")  # the deck's own files; new ones work without a restart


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


def finds(o, key):  # every value under this name, however deep
    if isinstance(o, dict):
        for k, v in o.items():
            if k == key:
                yield v
            yield from finds(v, key)
    elif isinstance(o, list):
        for v in o:
            yield from finds(v, key)


def playlist(pid):  # shortcut: YouTube's first page, 100 videos; follow its "continuation" if anyone needs a longer CD
    req = urllib.request.Request(f"https://www.youtube.com/playlist?list={pid}&hl=en",
                                 headers={"User-Agent": "Mozilla/5.0", "Accept-Language": "en"})
    page = urllib.request.urlopen(req, timeout=12).read().decode("utf-8", "replace")
    start = re.search(r"ytInitialData\s*=\s*(?=\{)", page)
    data = json.JSONDecoder().raw_decode(page, start.end())[0] if start else {}
    songs = []
    for v in finds(data, "lockupViewModel"):
        time_ = next((t for b in finds(v, "thumbnailBadgeViewModel") if re.fullmatch(r"[\d:]+", t := b.get("text", ""))), "")
        if v.get("contentType") != "LOCKUP_CONTENT_TYPE_VIDEO" or not time_:  # deleted and private videos have no length
            continue
        seconds = 0
        for part in time_.split(":"):
            seconds = seconds * 60 + int(part)
        by = next((x["text"]["content"] for r in finds(v, "metadataParts") for x in r if x.get("text")), "")
        songs.append({"v": v["contentId"], "title": v["metadata"]["lockupMetadataViewModel"]["title"]["content"], "author": by, "len": seconds})
    if not songs:
        raise ValueError("YouTube sent no videos for this playlist")
    head = next(finds(data, "playlistMetadataRenderer"), {})
    by = next((x["text"]["content"] for r in finds(data.get("header", {}), "metadataParts") for x in r if x.get("avatarStack") is None and x.get("text")), "")
    owner = next((s["avatarStackViewModel"]["text"]["content"] for s in finds(data.get("header", {}), "avatarStack") if "text" in s.get("avatarStackViewModel", {})), by)
    return {"title": head.get("title", ""), "author": re.sub(r"^by ", "", owner), "songs": songs}


class Speaker:
    """Windows' own sound output. A browser tab that shares its sound is silent, so the deck sends what its amplifier puts out here."""
    LATE = 14  # pieces of 20 ms waiting to be heard; more would only add delay

    class Header(ctypes.Structure):
        _fields_ = [("data", ctypes.c_void_p), ("length", ctypes.c_uint32), ("recorded", ctypes.c_uint32), ("user", ctypes.c_void_p),
                    ("flags", ctypes.c_uint32), ("loops", ctypes.c_uint32), ("next", ctypes.c_void_p), ("reserved", ctypes.c_void_p)]

    def __init__(self, rate):
        self.rate, self.out, self.queue = rate, None, collections.deque()
        self.mm = ctypes.WinDLL("winmm")
        self.start()

    def start(self):
        form, out = struct.pack("<HHIIHHH", 1, 2, self.rate, self.rate * 4, 4, 16, 0), ctypes.c_void_p()  # 16-bit stereo
        if self.mm.waveOutOpen(ctypes.byref(out), ctypes.c_uint(0xFFFFFFFF), form, None, None, 0):
            raise OSError("Windows has no sound output")
        self.out = out
        self.write(bytes(self.rate // 50 * 4 * 5))  # 100 ms of silence first, so that a late piece leaves no gap

    def write(self, pcm):
        head = self.Header()
        head.buffer = ctypes.create_string_buffer(pcm, len(pcm))
        head.data, head.length = ctypes.addressof(head.buffer), len(pcm)
        size = ctypes.sizeof(head)
        bad = self.mm.waveOutPrepareHeader(self.out, ctypes.byref(head), size) or self.mm.waveOutWrite(self.out, ctypes.byref(head), size)
        self.queue.append(head)
        return not bad

    def play(self, pcm):
        while self.queue and self.queue[0].flags & 1:  # heard
            self.mm.waveOutUnprepareHeader(self.out, ctypes.byref(self.queue[0]), ctypes.sizeof(self.Header))
            self.queue.popleft()
        if not self.queue:  # it ran dry: build up a little reserve again
            self.write(bytes(self.rate // 50 * 4 * 3))
        if len(self.queue) < self.LATE and not self.write(pcm):  # headphones pulled out, for instance
            self.close()
            self.start()

    def close(self):
        self.mm.waveOutReset(self.out)
        for head in self.queue:
            self.mm.waveOutUnprepareHeader(self.out, ctypes.byref(head), ctypes.sizeof(head))
        self.queue.clear()
        self.mm.waveOutClose(self.out)


class Server(http.server.ThreadingHTTPServer):
    allow_reuse_address = False  # on Windows, reuse would hide a second copy


class Handler(http.server.SimpleHTTPRequestHandler):
    seen = time.time()

    def do_GET(self):
        Handler.seen = time.time()
        path = self.path.split("?")[0]
        m = re.fullmatch(r"/api/yt\?(?:id=([\w-]{11})|list=([\w-]{12,64}))", self.path)
        if m:
            try:
                info, code = lookup(m[1]) if m[1] else playlist(m[2]), 200
            except Exception as e:
                info, code = {"error": str(e)}, 502
            body = json.dumps(info).encode()
            self.send_response(code)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
        elif path == "/api/speaker":
            self.speaker()
        elif path == "/api/ping":
            self.send_response(204)
            self.end_headers()
        elif PAGES.fullmatch(path):
            super().do_GET()
        else:
            self.send_error(404)

    def speaker(self):
        """The deck's sound comes in over a WebSocket and goes to Windows. Only the deck's own page may use it."""
        key, rate = self.headers.get("Sec-WebSocket-Key"), re.search(r"[?&]rate=(\d{4,6})$", self.path)
        if not key or not rate or sys.platform != "win32":
            self.send_response(426 if sys.platform == "win32" else 501)  # how the page finds out that this is possible here
            self.send_header("Content-Length", "0")
            self.end_headers()
            return
        port = self.server.server_address[1]
        if self.headers.get("Origin") not in (f"http://localhost:{port}", f"http://127.0.0.1:{port}"):
            self.send_error(403)
            return
        try:
            out = Speaker(int(rate.group(1)))
        except OSError:
            self.send_error(503)
            return
        accept = base64.b64encode(hashlib.sha1((key + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").encode()).digest()).decode()
        self.wfile.write(f"HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: {accept}\r\n\r\n".encode())
        self.close_connection = True
        try:
            while True:
                head = self.rfile.read(2)
                if len(head) < 2 or head[0] & 15 == 8 or not head[1] & 128:  # gone, closing, or not a browser
                    return
                size = head[1] & 127
                if size > 125:
                    size = int.from_bytes(self.rfile.read(2 if size == 126 else 8), "big")
                if size > 65536:
                    return
                mask, data = self.rfile.read(4), self.rfile.read(size)
                if len(data) < size:
                    return
                Handler.seen = time.time()
                if head[0] & 15 == 2 and size and size % 4 == 0:
                    whole = int.from_bytes(data, "little") ^ int.from_bytes(mask * (size // 4), "little")
                    out.play(whole.to_bytes(size, "little"))
        except OSError:
            pass
        finally:
            out.close()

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
