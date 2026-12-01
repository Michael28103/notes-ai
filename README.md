# notes.ai

**A handwriting notes app that turns what you draw into typed text.**

Sketch notes with your mouse or trackpad on a canvas, then hit **Convert to text**. A local Python service runs a transformer-based handwriting recognition model (Microsoft's TrOCR) and the canvas is replaced with the recognized text. Everything runs on your own machine — no paid APIs, no data leaves the device.

<!-- Add a screenshot or GIF here, e.g. ![notes.ai demo](docs/demo.gif) -->

---

## Highlights

- **Full-stack ML feature, end to end** — React frontend, Flask API, and a two-stage computer vision pipeline (text detection + transformer recognition).
- **Handwriting-specific model** — switched from EasyOCR (built for printed text) to TrOCR after EasyOCR struggled with hand-drawn input; EasyOCR is kept only for locating text lines.
- **Robust image preprocessing** — works on both light and dark canvases, any pen colour, and thin strokes, using OpenCV (Otsu thresholding, auto-cropping, scaling, stroke thickening).
- **Hardware-aware inference** — automatically runs on Apple Silicon GPU (MPS), CUDA, or CPU, and batches all lines into one model call.
- **Polished UX** — multiple notes, rename by double-click, debounced autosave to `localStorage`, light/dark theme that follows the system setting, and one-click revert after conversion.

## Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS v4, HTML Canvas 2D API |
| Backend | Python, Flask, Flask-CORS |
| ML / CV | PyTorch, Hugging Face Transformers (TrOCR), EasyOCR (CRAFT detector), OpenCV, NumPy |
| Tooling | ESLint, npm, pip |

## How It Works

```mermaid
flowchart LR
    A[Canvas drawing<br/>React] -->|PNG data URL<br/>POST /ocr| B[Preprocess<br/>OpenCV]
    B --> C[Detect text lines<br/>EasyOCR / CRAFT]
    C --> D[Recognize each line<br/>TrOCR transformer]
    D -->|JSON text| E[Render text<br/>on canvas]
```

1. **Capture** — the canvas is exported as a PNG and sent to the Flask `/ocr` endpoint ([`useOCR.js`](src/hooks/useOCR.js)).
2. **Preprocess** — the image is normalized to dark ink on a light background (so dark mode works), binarized with Otsu's method, cropped to the ink, scaled, and strokes are thickened ([`ocr_server.py`](ocr_server.py)).
3. **Detect** — EasyOCR's detector finds text regions; boxes are grouped into lines and widened to catch words at the edges.
4. **Recognize** — each line is cropped and passed in a single batch to TrOCR (`microsoft/trocr-base-handwritten`), which decodes text with beam search.
5. **Display** — lines are returned in reading order and drawn back onto the canvas. The original drawing is snapshotted so the user can revert.

### Why two models?

TrOCR is very accurate on handwriting but only reads **one line at a time** — it can't locate text on a page. EasyOCR's detector is good at finding text but its recognizer is trained mostly on printed text. Combining them uses each model for what it does best.

## Project Structure

```
notes.ai/
├── ocr_server.py            # Flask API: preprocessing, line detection, TrOCR inference
├── requirements.txt         # Python dependencies
└── src/
    ├── App.jsx              # Notes state, localStorage persistence, theme
    ├── components/
    │   ├── DrawingCanvas.jsx  # Canvas, autosave, convert/revert flow
    │   ├── Sidebar.jsx        # Note list, rename, delete, theme toggle
    │   └── Toolbar.jsx        # Pen/eraser, size, colour, clear, convert
    └── hooks/
        ├── useCanvas.js       # Drawing logic and canvas rendering
        ├── useOCR.js          # Calls the OCR API
        └── useTheme.js        # Light/dark theme with system preference
```

## Running Locally

**Prerequisites:** Node.js 18+ and Python 3.9+

**1. Start the OCR server**

```bash
pip install -r requirements.txt
python3 ocr_server.py
```

The first run downloads the model weights (~1.3 GB). The server is ready when it prints `TrOCR ready` and listens on `http://localhost:5001`.

To trade speed for accuracy, choose a different model size:

```bash
TROCR_MODEL=microsoft/trocr-large-handwritten python3 ocr_server.py   # more accurate
TROCR_MODEL=microsoft/trocr-small-handwritten python3 ocr_server.py   # faster
```

**2. Start the frontend** (in a second terminal)

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`).

## Roadmap

- Touch and stylus support (pointer events) for tablets
- Keep the drawing when switching themes
- Export notes as Markdown or PDF
- Containerize the OCR service with Docker for one-command setup

## Author

**Michael Doshim** — [GitHub](https://github.com/Michael28103)
