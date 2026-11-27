from datetime import datetime, timezone

from sqlalchemy import (JSON, Boolean, Column, DateTime, Float, ForeignKey, Integer,
                        String, Text, create_engine, event)
from sqlalchemy.orm import declarative_base, relationship, sessionmaker

from config import DB_PATH

engine = create_engine(f"sqlite:///{DB_PATH}", connect_args={"check_same_thread": False})


@event.listens_for(engine, "connect")
def enable_foreign_keys(dbapi_conn, _record):
    # SQLite ignores ON DELETE CASCADE unless this is switched on per connection
    cur = dbapi_conn.cursor()
    cur.execute("PRAGMA foreign_keys=ON")
    cur.close()


SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)
Base = declarative_base()


def now_utc():
    return datetime.now(timezone.utc).replace(tzinfo=None)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    name = Column(String(100), nullable=False)
    password_hash = Column(String(255), nullable=False)
    created_at = Column(DateTime, default=now_utc)


class Document(Base):
    __tablename__ = "documents"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    filename = Column(String(150), nullable=False)       # name shown to the student
    stored_name = Column(String(80), nullable=False)     # random name on disk
    doc_type = Column(String(20), nullable=False)        # syllabus | study_material | past_paper
    page_count = Column(Integer, default=0)
    chunk_count = Column(Integer, default=0)
    created_at = Column(DateTime, default=now_utc)


class Topic(Base):
    __tablename__ = "topics"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    parent_id = Column(Integer, ForeignKey("topics.id", ondelete="CASCADE"), nullable=True)
    name = Column(String(150), nullable=False)
    position = Column(Integer, default=0)
    past_paper_frequency = Column(Integer, default=0)
    exam_questions = Column(JSON, default=list)
    children = relationship("Topic", order_by="Topic.position", passive_deletes=True)


class QuizAttempt(Base):
    __tablename__ = "quiz_attempts"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    attempt_no = Column(Integer, default=1)
    status = Column(String(15), default="in_progress")   # in_progress | completed
    score_pct = Column(Float, nullable=True)
    created_at = Column(DateTime, default=now_utc)
    completed_at = Column(DateTime, nullable=True)
    questions = relationship("Question", order_by="Question.id", passive_deletes=True)
    results = relationship("TopicResult", passive_deletes=True)


class Question(Base):
    __tablename__ = "questions"
    id = Column(Integer, primary_key=True)
    attempt_id = Column(Integer, ForeignKey("quiz_attempts.id", ondelete="CASCADE"), index=True, nullable=False)
    topic_id = Column(Integer, ForeignKey("topics.id", ondelete="CASCADE"), nullable=False)
    qtype = Column(String(10), nullable=False)           # mcq | short
    text = Column(Text, nullable=False)
    options = Column(JSON, nullable=True)
    correct_answer = Column(Text, nullable=False)        # mcq: option index, short: model answer
    explanation = Column(Text, default="")
    citation = Column(String(250), nullable=False)
    section = Column(String(200), default="")
    source_text = Column(Text, nullable=False)
    user_answer = Column(Text, nullable=True)
    is_correct = Column(Boolean, nullable=True)
    feedback = Column(Text, nullable=True)


class TopicResult(Base):
    __tablename__ = "topic_results"
    id = Column(Integer, primary_key=True)
    attempt_id = Column(Integer, ForeignKey("quiz_attempts.id", ondelete="CASCADE"), index=True, nullable=False)
    topic_id = Column(Integer, ForeignKey("topics.id", ondelete="CASCADE"), index=True, nullable=False)
    correct = Column(Integer, default=0)
    total = Column(Integer, default=0)
    reason = Column(Text, default="")


class RevisionPlan(Base):
    __tablename__ = "revision_plans"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    days = Column(Integer, nullable=False)
    hours_per_day = Column(Float, nullable=False)
    plan = Column(JSON, nullable=False)
    created_at = Column(DateTime, default=now_utc)


def init_db():
    Base.metadata.create_all(bind=engine)
