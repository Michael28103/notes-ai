# notes.ai

A note-taking app where you write by hand on a canvas and convert it to typed text.

I wanted something like a digital notebook that could clean up my handwriting, so I built a React drawing app and a small Python server that runs handwriting recognition locally. No paid APIs, and nothing leaves your machine.

![Handwritten note on the canvas](docs/handwriting.png)

After clicking **Convert to text**:

![The same note converted to text](docs/converted.png)

## Features

- Draw with a pen or eraser, with adjustable size and colour
- Convert handwriting to text, and revert back to the drawing if the result is wrong
- Multiple notes, which you can rename by double-clicking
- Autosaves to localStorage, so notes survive a page refresh
- Light and dark mode (follows your system setting by default)

## Tech stack

**Frontend:** React 19, Vite, Tailwind CSS, Canvas API

**Backend:** Python, Flask

**OCR:** PyTorch, Hugging Face Transformers (TrOCR), EasyOCR, OpenCV

## How the OCR works

When you click convert, the canvas is exported as a PNG and sent to `POST /ocr` on the Flask server. From there:

1. **Clean up the image.** OpenCV converts it to black ink on a white background, crops to the writing, scales it, and thickens the strokes. The polarity check matters because dark mode sends white ink on a dark background, which broke recognition at first.
2. **Find the lines of text.** EasyOCR's detector draws boxes around the writing, and I merge them into one box per line.
3. **Read each line.** The line crops go to Microsoft's TrOCR model (`trocr-base-handwritten`) in a single batch.
4. **Send it back.** Lines are joined in reading order and drawn onto the canvas.

I started with EasyOCR for everything, but its recognizer is trained mostly on printed text and did poorly on handwriting. TrOCR is much better at handwriting but can only read one line at a time, so I ended up using EasyOCR to find the lines and TrOCR to read them.

The model runs on the Apple Silicon GPU (MPS) or CUDA if available, and falls back to CPU otherwise.

## Project structure

```
notes.ai/
├── ocr_server.py          # Flask API and OCR pipeline
├── requirements.txt
└── src/
    ├── App.jsx            # Notes state, persistence, theme
    ├── components/
    │   ├── DrawingCanvas.jsx
    │   ├── Sidebar.jsx
    │   └── Toolbar.jsx
    └── hooks/
        ├── useCanvas.js   # Drawing and rendering
        ├── useOCR.js      # Calls the OCR server
        └── useTheme.js
```

## Running it locally

You'll need Node.js 18+ and Python 3.9+.

Start the OCR server:

```bash
pip install -r requirements.txt
python3 ocr_server.py
```

The first run downloads the model (about 1.3 GB). It's ready once it prints `TrOCR ready`.

In another terminal, start the frontend:

```bash
npm install
npm run dev
```

Then open http://localhost:5173.

You can swap in a smaller or larger model with an environment variable, for example `TROCR_MODEL=microsoft/trocr-large-handwritten python3 ocr_server.py` for better accuracy.

## Author

Michael Doshim · [GitHub](https://github.com/Michael28103)
