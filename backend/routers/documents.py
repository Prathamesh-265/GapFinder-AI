import re
import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, File, Form, HTTPException, Request, UploadFile
from sqlalchemy.orm import Session

from config import MAX_UPLOAD_BYTES, UPLOAD_DIR
from database import Document, User, get_db
from ingestion import extract_chunks_with_metadata
from rag_engine import LLMError, add_chunks, delete_document_chunks
from security import get_current_user, limiter

router = APIRouter(prefix="/api/documents", tags=["documents"])

DOC_TYPES = {"syllabus", "study_material", "past_paper"}
ALLOWED_EXT = {".pdf", ".txt"}
MAX_DOCS_PER_USER = 30


def clean_filename(name: str) -> str:
    name = Path(name or "upload").name
    name = re.sub(r"[^\w.\- ]", "_", name).strip(". ")
    return (name or "upload")[:100]


def doc_dict(d: Document) -> dict:
    return {"id": d.id, "filename": d.filename, "doc_type": d.doc_type, "page_count": d.page_count,
            "chunk_count": d.chunk_count, "created_at": d.created_at.isoformat() + "Z"}


@router.get("")
def list_documents(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    docs = db.query(Document).filter(Document.user_id == user.id).order_by(Document.created_at.desc()).all()
    return [doc_dict(d) for d in docs]


@router.post("", status_code=201)
@limiter.limit("30/hour")
def upload_document(request: Request, doc_type: str = Form(...), file: UploadFile = File(...),
                    user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if doc_type not in DOC_TYPES:
        raise HTTPException(422, "Choose syllabus, study material or past paper")
    ext = Path(file.filename or "").suffix.lower()
    if ext not in ALLOWED_EXT:
        raise HTTPException(415, "Only PDF and .txt files are accepted")
    if db.query(Document).filter(Document.user_id == user.id).count() >= MAX_DOCS_PER_USER:
        raise HTTPException(409, "Upload limit reached. Delete a file first.")

    data = file.file.read(MAX_UPLOAD_BYTES + 1)
    if len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(413, f"File is larger than {MAX_UPLOAD_BYTES // (1024 * 1024)} MB")
    if not data.strip():
        raise HTTPException(422, "That file is empty")
    # don't trust the extension alone
    if ext == ".pdf" and not data.startswith(b"%PDF"):
        raise HTTPException(415, "That file is not a real PDF")
    if ext == ".txt" and b"\x00" in data:
        raise HTTPException(415, "That file is not plain text")

    stored_name = uuid.uuid4().hex + ext
    path = UPLOAD_DIR / stored_name
    path.write_bytes(data)
    display_name = clean_filename(file.filename)
    try:
        chunks, pages = extract_chunks_with_metadata(path, display_name, doc_type)
        if not chunks:
            raise ValueError("No readable text found. Scanned PDFs need OCR first.")
        doc = Document(user_id=user.id, filename=display_name, stored_name=stored_name, doc_type=doc_type,
                       page_count=pages, chunk_count=len(chunks))
        db.add(doc)
        db.flush()
        try:
            add_chunks(user.id, doc.id, chunks)
        except Exception:
            delete_document_chunks(user.id, doc.id)
            raise
        db.commit()
    except ValueError as exc:
        db.rollback()
        path.unlink(missing_ok=True)
        raise HTTPException(422, str(exc))
    except LLMError as exc:
        db.rollback()
        path.unlink(missing_ok=True)
        raise HTTPException(502, str(exc))
    except Exception:
        db.rollback()
        path.unlink(missing_ok=True)
        raise
    return doc_dict(doc)


@router.delete("/{doc_id}", status_code=204)
def delete_document(doc_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    doc = db.query(Document).filter(Document.id == doc_id, Document.user_id == user.id).first()
    if not doc:
        raise HTTPException(404, "File not found")
    delete_document_chunks(user.id, doc.id)
    (UPLOAD_DIR / doc.stored_name).unlink(missing_ok=True)
    db.delete(doc)
    db.commit()
