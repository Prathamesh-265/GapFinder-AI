from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session

from database import QuizAttempt, RevisionPlan, Topic, TopicResult, User, get_db
from diagnostic import build_plan, gap_rows, gap_summary, iso
from models import PlanIn
from rag_engine import LLMError
from security import get_current_user, limiter

router = APIRouter(prefix="/api", tags=["reports"])


@router.get("/gap-report")
def gap_report(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = gap_rows(db, user.id)
    return {"summary": gap_summary(rows), "topics": rows}


@router.get("/plan")
def get_plan(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    row = db.query(RevisionPlan).filter(RevisionPlan.user_id == user.id).first()
    return {"plan": row.plan if row else None}


@router.post("/plan")
@limiter.limit("20/hour")
def create_plan(request: Request, body: PlanIn, user: User = Depends(get_current_user),
                db: Session = Depends(get_db)):
    try:
        return {"plan": build_plan(db, user.id, body.days, body.hours_per_day)}
    except ValueError as exc:
        raise HTTPException(422, str(exc))
    except LLMError as exc:
        db.rollback()
        raise HTTPException(502, str(exc))


@router.get("/progress")
def progress(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    attempts = (db.query(QuizAttempt).filter(QuizAttempt.user_id == user.id, QuizAttempt.status == "completed")
                .order_by(QuizAttempt.attempt_no).all())
    names = {t.id: t.name for t in db.query(Topic).filter(Topic.user_id == user.id)}
    out = []
    for a in attempts:
        per_topic = {}
        for r in db.query(TopicResult).filter(TopicResult.attempt_id == a.id):
            if r.total:
                per_topic[names.get(r.topic_id, "?")] = round(100 * r.correct / r.total, 1)
        out.append({"id": a.id, "attempt_no": a.attempt_no, "score_pct": a.score_pct,
                    "date": iso(a.completed_at), "topics": per_topic})
    rows = gap_rows(db, user.id)
    scores = [a["score_pct"] for a in out]
    return {
        "attempts": out,
        "topic_names": [r["name"] for r in rows],
        "stats": {"attempts": len(out), "latest": scores[-1] if scores else None,
                  "improvement": round(scores[-1] - scores[0], 1) if len(scores) > 1 else None,
                  **{k: v for k, v in gap_summary(rows).items() if k != "overall_pct"}},
    }
