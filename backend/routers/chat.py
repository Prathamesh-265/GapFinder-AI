from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session

from database import Topic, User, get_db
from models import ChatIn
from rag_engine import LLMError, answer_from_context, retrieve_topic_context
from security import get_current_user, limiter

router = APIRouter(prefix="/api/chat", tags=["chat"])


@router.post("")
@limiter.limit("30/minute")
def chat(request: Request, body: ChatIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    topic_name = ""
    if body.topic_id is not None:
        topic = db.query(Topic).filter(Topic.id == body.topic_id, Topic.user_id == user.id).first()
        if not topic:
            raise HTTPException(404, "Topic not found")
        topic_name = topic.name
    # Stage A: search the student's own notes. Stage B: answer from those chunks only.
    blocks = retrieve_topic_context(user.id, f"{topic_name} {body.message}".strip(), top_k=4)
    try:
        answer = answer_from_context(body.message, blocks, [t.model_dump() for t in body.history])
    except LLMError as exc:
        raise HTTPException(502, str(exc))
    return {"answer": answer,
            "sources": [{"citation": b["citation"], "section": b["section"]} for b in blocks]}
