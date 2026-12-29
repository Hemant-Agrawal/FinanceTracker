"""Run inside the image, see the Check workflow. Draws a made-up line and reads it back."""

import json
import threading
import unittest
from http.client import HTTPConnection
from http.server import ThreadingHTTPServer

import cv2
import numpy as np

import server


class ServerTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.http = ThreadingHTTPServer(("127.0.0.1", 0), server.Handler)
        threading.Thread(target=cls.http.serve_forever, daemon=True).start()

    @classmethod
    def tearDownClass(cls) -> None:
        cls.http.shutdown()

    def ask(self, method: str, path: str, body: bytes | None = None, headers: dict | None = None):
        connection = HTTPConnection(*self.http.server_address, timeout=60)
        connection.request(method, path, body, headers or {})
        response = connection.getresponse()
        return response.status, json.loads(response.read())

    def test_reads_a_line_and_says_where_it_is(self) -> None:
        picture = np.full((200, 900, 3), 255, np.uint8)
        cv2.putText(picture, "05/11/2026", (20, 110), cv2.FONT_HERSHEY_SIMPLEX, 1.2, (0, 0, 0), 2)
        cv2.putText(picture, "1,234.50", (620, 110), cv2.FONT_HERSHEY_SIMPLEX, 1.2, (0, 0, 0), 2)
        status, found = self.ask("POST", "/read-text", cv2.imencode(".jpg", picture)[1].tobytes())
        self.assertEqual((status, found["width"], found["height"]), (200, 900, 200))
        words = {word["text"]: word["box"] for word in found["words"]}
        self.assertEqual(set(words), {"05/11/2026", "1,234.50"})
        self.assertLess(words["05/11/2026"][0][0], 60)
        self.assertGreater(words["1,234.50"][0][0], 580)

    def test_an_empty_page_has_no_words(self) -> None:
        blank = cv2.imencode(".jpg", np.full((300, 300, 3), 255, np.uint8))[1].tobytes()
        self.assertEqual(self.ask("POST", "/read-text", blank), (200, {"width": 300, "height": 300, "words": []}))

    def test_refuses_what_is_no_picture_or_too_large(self) -> None:
        self.assertEqual(self.ask("POST", "/read-text", b"not a picture")[0], 400)
        self.assertEqual(self.ask("POST", "/read-text", b"")[0], 413)
        self.assertEqual(self.ask("POST", "/read-text", headers={"Content-Length": "999999999"})[0], 413)
        # Small as a file, but 36 million points once it is open.
        huge = cv2.imencode(".jpg", np.zeros((6000, 6000), np.uint8))[1].tobytes()
        self.assertEqual(self.ask("POST", "/read-text", huge)[0], 400)
        # Only JPEG, which is all the app sends.
        png = cv2.imencode(".png", np.zeros((50, 50), np.uint8))[1].tobytes()
        self.assertEqual(self.ask("POST", "/read-text", png)[0], 400)

    def test_answers_when_asked_if_it_is_there(self) -> None:
        self.assertEqual(self.ask("GET", "/ping"), (200, {"name": "richebutler-ml"}))
        self.assertEqual(self.ask("GET", "/")[0], 404)


if __name__ == "__main__":
    unittest.main()
