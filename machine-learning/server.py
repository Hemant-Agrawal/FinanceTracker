"""Finds text in pictures, with the open PaddleOCR models. RicheButler works without it.

It knows nothing about money or people: a picture comes in, words with their place go out. Nothing is stored or logged.
There is no login, so only the app may reach it. See docker-compose.yml.
"""

import json
import os
import signal
import sys
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import cv2
import numpy as np
from rapidocr import RapidOCR

PORT = 3003
MAX_BYTES = 8_000_000
THREADS = int(os.environ.get("ML_THREADS", "0")) or min(4, os.cpu_count() or 1)

engine = RapidOCR(
    params={
        "Global.log_level": "error",
        "EngineConfig.onnxruntime.intra_op_num_threads": THREADS,
    }
)
# One picture at a time. Two at once would need twice the memory and take as long.
turn = threading.Lock()


def read_text(data: bytes) -> dict | None:
    # The app always sends a JPEG. With nothing else, only one of the many decoders ever sees what people upload.
    if not data.startswith(b"\xff\xd8\xff"):
        return None
    picture = cv2.imdecode(np.frombuffer(data, np.uint8), cv2.IMREAD_COLOR)
    if picture is None:
        return None
    height, width = picture.shape[:2]
    with turn:
        found = engine(picture)
    words = []
    if found.txts is not None:
        for text, box, score in zip(found.txts, found.boxes, found.scores):
            corners = [[round(float(x), 1), round(float(y), 1)] for x, y in box]
            words.append({"text": text, "box": corners, "score": round(float(score), 3)})
    return {"width": width, "height": height, "words": words}


class Handler(BaseHTTPRequestHandler):
    # A connection that sends nothing must not hold a thread for ever.
    timeout = 30

    def answer(self, status: int, body: dict) -> None:
        data = json.dumps(body, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self) -> None:
        if self.path == "/ping":
            self.answer(200, {"name": "richebutler-ml"})
        else:
            self.answer(404, {"message": "Not found"})

    def do_POST(self) -> None:
        if self.path != "/read-text":
            return self.answer(404, {"message": "Not found"})
        length = self.headers.get("Content-Length", "")
        if not length.isdigit() or not 0 < int(length) <= MAX_BYTES:
            self.close_connection = True
            return self.answer(413, {"message": "Send a picture of up to 8 MB"})
        data = self.rfile.read(int(length))
        try:
            result = read_text(data)
        except cv2.error:
            result = None
        except Exception as error:  # The name only. The message could hold what was read.
            print(f"A picture could not be read: {type(error).__name__}", file=sys.stderr, flush=True)
            return self.answer(500, {"message": "The picture could not be read"})
        if result is None:
            return self.answer(400, {"message": "This is not a picture"})
        self.answer(200, result)

    def log_message(self, *_: object) -> None:
        pass


if __name__ == "__main__":
    server = ThreadingHTTPServer(("0.0.0.0", PORT), Handler)
    server.daemon_threads = True
    # Docker asks with this signal. Without it, every stop would take ten seconds.
    signal.signal(signal.SIGTERM, lambda *_: threading.Thread(target=server.shutdown).start())
    # Loads the models into memory, so the first person does not wait for them.
    engine(np.full((64, 256, 3), 255, np.uint8))
    print(f"Ready, with {THREADS} threads", flush=True)
    server.serve_forever()
