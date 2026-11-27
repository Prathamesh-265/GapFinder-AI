from sqlalchemy.orm import Session

from database import RevisionPlan
from diagnostic import build_plan


def refresh_plan_if_any(db: Session, user_id: int) -> bool:
    """After a quiz, rebuild the existing plan with the same time budget."""
    current = db.query(RevisionPlan).filter(RevisionPlan.user_id == user_id).first()
    if not current:
        return False
    try:
        build_plan(db, user_id, current.days, current.hours_per_day)
        return True
    except Exception:
        db.rollback()      # the quiz result is already saved, a failed re-plan shouldn't undo it
        return False
