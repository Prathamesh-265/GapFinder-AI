"""Turn an uploaded PDF/txt into small overlapping chunks that remember where they came from."""
import re
from pathlib import Path

import pymupdf  # PyMuPDF (older guides call it "fitz")

CHUNK_SIZE = 700
CHUNK_OVERLAP = 100
TXT_PAGE_CHARS = 2500      # .txt files have no pages, so we make our own
MAX_PDF_PAGES = 400

HEADING_START = re.compile(r"^(chapter|unit|module|section|topic)\s+\w+|^\d+(\.\d+)*[.)]?\s+\S", re.I)


def looks_like_heading(line: str) -> bool:
    line = line.strip().lstrip("#").strip()
    if not line or len(line) > 80 or line.endswith((".", ",", ";", "?")):
        return False
    if HEADING_START.match(line):
        return True
    letters = [c for c in line if c.isalpha()]
    if len(letters) >= 4 and line.isupper():
        return True
    words = line.split()
    return 2 <= len(words) <= 8 and line.istitle()


def read_pdf(path: Path) -> list[tuple[int, str]]:
    try:
        with pymupdf.open(path) as doc:
            if doc.page_count > MAX_PDF_PAGES:
                raise ValueError(f"PDF has too many pages (limit is {MAX_PDF_PAGES})")
            return [(i + 1, page.get_text("text")) for i, page in enumerate(doc)]
    except ValueError:
        raise
    except Exception:
        raise ValueError("That PDF could not be read. It may be damaged or password protected.")


def read_txt(path: Path) -> list[tuple[int, str]]:
    text = path.read_bytes().decode("utf-8", errors="replace")
    pages, buf = [], ""
    for para in re.split(r"\n\s*\n", text):
        if buf and len(buf) + len(para) > TXT_PAGE_CHARS:
            pages.append(buf)
            buf = ""
        buf += para + "\n\n"
    if buf.strip():
        pages.append(buf)
    return [(i + 1, p) for i, p in enumerate(pages)]


def split_text(text: str, size: int = CHUNK_SIZE, overlap: int = CHUNK_OVERLAP) -> list[tuple[int, str]]:
    """Returns (start_offset, chunk). Tries to end chunks on a sentence or line break."""
    chunks, start = [], 0
    while start < len(text):
        end = min(start + size, len(text))
        if end < len(text):
            cut = max(text.rfind(". ", start, end), text.rfind("\n", start, end))
            if cut > start + size * 0.6:
                end = cut + 1
        piece = text[start:end].strip()
        if len(piece) >= 30:
            chunks.append((start, piece))
        if end >= len(text):
            break
        start = max(end - overlap, start + 1)
    return chunks


def heading_positions(text: str) -> list[tuple[int, str]]:
    found, pos = [], 0
    for line in text.split("\n"):
        if looks_like_heading(line):
            found.append((pos, line.strip().lstrip("#").strip()))
        pos += len(line) + 1
    return found


def extract_chunks_with_metadata(path: Path, filename: str, doc_type: str):
    is_pdf = path.suffix.lower() == ".pdf"
    pages = read_pdf(path) if is_pdf else read_txt(path)
    unit = "Page" if is_pdf else "Part"

    chunks, current_heading = [], ""
    for page_number, raw in pages:
        text = re.sub(r"[ \t]+", " ", raw).strip()
        if not text:
            continue
        headings = heading_positions(text)
        for start, piece in split_text(text):
            for pos, title in headings:
                if pos <= start:
                    current_heading = title
            chunks.append({
                "text": piece,
                "metadata": {
                    "filename": filename,
                    "doc_type": doc_type,
                    "page": page_number,
                    "unit": unit,
                    "section_heading": current_heading,
                },
            })
    return chunks, len(pages)
