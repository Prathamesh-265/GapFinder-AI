from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session

from database import QuizAttempt, User, now_utc, get_db
from diagnostic import generate_quiz, iso, serialize_attempt, submit_attempt
from models import QuizGenerateIn, QuizSubmitIn
from plan_sync import refresh_plan_if_any
from rag_engine import LLMError
from security import get_current_user, limiter

router = APIRouter(prefix="/api/quizzes", tags=["quiz"])


def own_attempt(db: Session, user: User, attempt_id: int) -> QuizAttempt:
    attempt = db.query(QuizAttempt).filter(QuizAttempt.id == attempt_id, QuizAttempt.user_id == user.id).first()
    if not attempt:
        raise HTTPException(404, "Quiz not found")
    return attempt


@router.get("")
def list_attempts(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = (db.query(QuizAttempt).filter(QuizAttempt.user_id == user.id, QuizAttempt.status == "completed")
            .order_by(QuizAttempt.attempt_no).all())
    return [{"id": a.id, "attempt_no": a.attempt_no, "score_pct": a.score_pct,
             "completed_at": iso(a.completed_at)} for a in rows]


@router.get("/active")
def active_quiz(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    attempt = (db.query(QuizAttempt).filter(QuizAttempt.user_id == user.id, QuizAttempt.status == "in_progress")
               .order_by(QuizAttempt.id.desc()).first())
    return {"quiz": serialize_attempt(db, attempt) if attempt else None}


@router.post("", status_code=201)
@limiter.limit("15/hour")
def create_quiz(request: Request, body: QuizGenerateIn, user: User = Depends(get_current_user),
                db: Session = Depends(get_db)):
    try:
        attempt, skipped = generate_quiz(db, user.id, body.topic_ids)
    except ValueError as exc:
        raise HTTPException(422, str(exc))
    except LLMError as exc:
        db.rollback()
        raise HTTPException(502, str(exc))
    return {"quiz": serialize_attempt(db, attempt), "skipped_topics": skipped}


@router.get("/{attempt_id}")
def get_quiz(attempt_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return serialize_attempt(db, own_attempt(db, user, attempt_id))


@router.post("/{attempt_id}/submit")
@limiter.limit("20/hour")
def submit_quiz(request: Request, attempt_id: int, body: QuizSubmitIn, user: User = Depends(get_current_user),
                db: Session = Depends(get_db)):
    attempt = own_attempt(db, user, attempt_id)
    if attempt.status == "completed":
        raise HTTPException(409, "This quiz was already submitted")
    valid_ids = {q.id for q in attempt.questions}
    answers = {qid: a for qid, a in body.answers.items() if qid in valid_ids}
    try:
        submit_attempt(db, attempt, answers)
    except LLMError as exc:
        db.rollback()
        raise HTTPException(502, str(exc))
    plan_updated = refresh_plan_if_any(db, user.id)    # the plan shrinks as topics improve
    return {"quiz": serialize_attempt(db, attempt), "plan_updated": plan_updated}
