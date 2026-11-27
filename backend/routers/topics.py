from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session

from database import QuizAttempt, User, get_db
from rag_engine import LLMError
from security import get_current_user, limiter
from topic_map import build_topic_map, topic_tree

router = APIRouter(prefix="/api/topics", tags=["topics"])


@router.get("")
def get_topics(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    has_attempts = db.query(QuizAttempt).filter(QuizAttempt.user_id == user.id,
                                                QuizAttempt.status == "completed").count() > 0
    return {"topics": topic_tree(db, user.id), "has_attempts": has_attempts}


@router.post("/build")
@limiter.limit("10/hour")
def build(request: Request, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    try:
        build_topic_map(db, user.id)
    except ValueError as exc:
        db.rollback()
        raise HTTPException(422, str(exc))
    except LLMError as exc:
        db.rollback()
        raise HTTPException(502, str(exc))
    return {"topics": topic_tree(db, user.id), "has_attempts": False}
