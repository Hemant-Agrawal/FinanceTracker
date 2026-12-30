# Text recognition

Finds words and their place in a picture, for scans and photos of statements. Optional: RicheButler works without it. How to use it is in the [guide](https://hemant-agrawal.github.io/RicheButler/docs/money/read-scans/).

| Request                       | Answer                                                     |
| ----------------------------- | ---------------------------------------------------------- |
| `GET /ping`                   | `{"name": "richebutler-ml"}`                               |
| `POST /read-text` with a JPEG | `{"width", "height", "words": [{"text", "box", "score"}]}` |

`box` holds the four corners in pixels, from the top left one clockwise.

There is no login. Only the app may reach it.

## Work on it

```bash
docker build -t richebutler-ml machine-learning
```

```bash
docker run --rm -p 127.0.0.1:3003:3003 richebutler-ml
```

`npm run dev` starts the published one by itself when Docker runs. Start your own first, or name it with `ML_IMAGE`. To run the tests:

```bash
docker run --rm --network none richebutler-ml python -m unittest -v test_server
```

- `requirements.in` names the libraries. After a change, run `./lock.sh`, which needs [uv](https://docs.astral.sh/uv/).
- `drop_video.py` takes FFmpeg out of OpenCV during the build.

The models are from [PaddleOCR](https://github.com/PaddlePaddle/PaddleOCR) and come with [RapidOCR](https://github.com/RapidAI/RapidOCR), both under Apache 2.0.
