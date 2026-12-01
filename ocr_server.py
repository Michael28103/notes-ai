from flask import Flask, request, jsonify
from flask_cors import CORS
import easyocr
import cv2
import numpy as np
import base64
import os
import re
import torch
from PIL import Image
from transformers import TrOCRProcessor, VisionEncoderDecoderModel

app = Flask(__name__)
CORS(app)

# EasyOCR is only used to FIND text lines; TrOCR reads them
reader = easyocr.Reader(['en'])

# Options: microsoft/trocr-small-handwritten, -base-handwritten, -large-handwritten
TROCR_MODEL = os.environ.get("TROCR_MODEL", "microsoft/trocr-base-handwritten")
device = "mps" if torch.backends.mps.is_available() else "cuda" if torch.cuda.is_available() else "cpu"
print(f"Loading {TROCR_MODEL} on {device}...")
processor = TrOCRProcessor.from_pretrained(TROCR_MODEL, use_fast=True)
model = VisionEncoderDecoderModel.from_pretrained(TROCR_MODEL).to(device).eval()
print("TrOCR ready")

def preprocess(image_bytes):
    np_arr = np.frombuffer(image_bytes, np.uint8)
    img = cv2.imdecode(np_arr, cv2.IMREAD_UNCHANGED)
    if img is None:
        return None

    # Flatten transparency onto white so transparent pixels don't decode as black
    if img.ndim == 3 and img.shape[2] == 4:
        alpha = img[:, :, 3:4].astype(np.float32) / 255.0
        img = (img[:, :, :3] * alpha + 255 * (1 - alpha)).astype(np.uint8)

    cv2.imwrite("debug_original.png", img)

    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY) if img.ndim == 3 else img

    # Normalize polarity: always dark ink on a light background.
    # The background is whatever value dominates (works for light and dark themes).
    if np.median(gray) < 128:
        gray = cv2.bitwise_not(gray)

    # Otsu picks the threshold automatically (handles any pen colour)
    _, binary = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)

    # Crop to the ink (ink = black pixels, so invert for findNonZero)
    coords = cv2.findNonZero(cv2.bitwise_not(binary))
    if coords is None:
        return None  # empty canvas
    x, y, w, h = cv2.boundingRect(coords)
    pad = 20
    x0, y0 = max(0, x - pad), max(0, y - pad)
    x1, y1 = min(binary.shape[1], x + w + pad), min(binary.shape[0], y + h + pad)
    binary = binary[y0:y1, x0:x1]

    # Scale so the content is a sensible size for EasyOCR (~text height 64-ish px)
    target_h = 200
    scale = target_h / binary.shape[0] if binary.shape[0] < target_h else 1.0
    if scale != 1.0:
        binary = cv2.resize(binary, None, fx=scale, fy=scale, interpolation=cv2.INTER_CUBIC)
        _, binary = cv2.threshold(binary, 127, 255, cv2.THRESH_BINARY)

    # Thicken thin pen strokes (erode = grow black ink on white)
    stroke_px = max(2, int(round(binary.shape[0] / 100)))
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (stroke_px, stroke_px))
    binary = cv2.erode(binary, kernel, iterations=1)

    cv2.imwrite("debug_processed.png", binary)
    return binary

@app.route("/ocr", methods=["POST"])
def ocr():
    data = request.get_json()
    image_bytes = base64.b64decode(data["image"].split(",")[1])

    processed = preprocess(image_bytes)
    if processed is None:
        return jsonify({"text": "No text detected."})

    lines = detect_lines(processed)
    crops = [processed[y0:y1, x0:x1] for (x0, x1, y0, y1) in lines]
    texts = recognize(crops)
    text = "\n".join(t for t in texts if t)

    print(f"Detected text: '{text}'")
    return jsonify({"text": text.strip() or "No text detected."})


def detect_lines(img):
    """Find text lines with EasyOCR's detector. Returns boxes (x0, x1, y0, y1) in reading order."""
    h, w = img.shape[:2]
    # width_ths merges nearby words into one box, so we get whole lines for TrOCR
    horizontal, _ = reader.detect(img, width_ths=1.5, height_ths=0.7, add_margin=0.15, min_size=10)
    boxes = horizontal[0] if horizontal else []
    boxes = [(max(0, int(x0)), min(w, int(x1)), max(0, int(y0)), min(h, int(y1)))
             for x0, x1, y0, y1 in boxes]
    boxes = [b for b in boxes if b[1] - b[0] > 5 and b[3] - b[2] > 5]
    if not boxes:
        return [(0, w, 0, h)]  # detector missed it: read the whole (already cropped) image

    # Group boxes into lines by vertical overlap, then merge each line into one box
    boxes.sort(key=lambda b: (b[2] + b[3]) / 2)
    lines = []
    for b in boxes:
        cy = (b[2] + b[3]) / 2
        if lines and lines[-1][2] <= cy <= lines[-1][3]:
            l = lines[-1]
            lines[-1] = (min(l[0], b[0]), max(l[1], b[1]), min(l[2], b[2]), max(l[3], b[3]))
        else:
            lines.append(b)

    # The detector sometimes misses a word at the edge of a line, so widen each
    # line box to cover all ink in its vertical band.
    ink = img < 128
    widened = []
    for x0, x1, y0, y1 in lines:
        cols = np.where(ink[y0:y1].any(axis=0))[0]
        if cols.size:
            x0, x1 = min(x0, max(0, cols[0] - 10)), max(x1, min(w, cols[-1] + 11))
        widened.append((x0, x1, y0, y1))
    return widened


@torch.inference_mode()
def recognize(crops):
    """Run TrOCR on a batch of single-line crops."""
    if not crops:
        return []
    images = []
    for c in crops:
        c = cv2.copyMakeBorder(c, 10, 10, 10, 10, cv2.BORDER_CONSTANT, value=255)
        images.append(Image.fromarray(c).convert("RGB"))
    pixel_values = processor(images=images, return_tensors="pt").pixel_values.to(device)
    ids = model.generate(pixel_values, max_new_tokens=64, num_beams=4)
    texts = processor.batch_decode(ids, skip_special_tokens=True)
    # The handwritten model was trained on IAM, which often ends lines with " ." — drop that
    return [re.sub(r"\s+[.,]$", "", t).strip() for t in texts]


if __name__ == "__main__":
    app.run(port=5001)