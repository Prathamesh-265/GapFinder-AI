"""Pydantic schemas: request bodies and the shapes we expect back from the LLM."""
from typing import Literal, Optional

from pydantic import BaseModel, EmailStr, Field, field_validator, model_validator


class LoginIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=72)   # bcrypt ignores anything past 72 bytes


class RegisterIn(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    email: EmailStr
    password: str = Field(min_length=8, max_length=72)

    @field_validator("name")
    @classmethod
    def clean_name(cls, v):
        return v.strip()


class QuizGenerateIn(BaseModel):
    topic_ids: Optional[list[int]] = Field(default=None, max_length=30)


class QuizSubmitIn(BaseModel):
    answers: dict[int, str] = Field(default_factory=dict)

    @field_validator("answers")
    @classmethod
    def limit_answer_size(cls, v):
        if len(v) > 60:
            raise ValueError("Too many answers")
        return {k: a[:2000] for k, a in v.items()}


class PlanIn(BaseModel):
    days: int = Field(ge=1, le=60)
    hours_per_day: float = Field(gt=0, le=16)


class ChatTurn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(max_length=4000)


class ChatIn(BaseModel):
    message: str = Field(min_length=1, max_length=1000)
    topic_id: Optional[int] = None
    history: list[ChatTurn] = Field(default_factory=list, max_length=10)


# ---- what we ask the LLM to return (validated before we trust it) ----

class TopicDraft(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    subtopics: list[str] = Field(default_factory=list)


class TopicMapDraft(BaseModel):
    topics: list[TopicDraft]


class GeneratedQuestion(BaseModel):
    type: Literal["mcq", "short"]
    question: str = Field(min_length=5)
    options: Optional[list[str]] = None
    correct_index: Optional[int] = None
    model_answer: Optional[str] = None
    explanation: str = ""
    source_id: int

    @model_validator(mode="after")
    def check_shape(self):
        if self.type == "mcq":
            if not self.options or len(self.options) != 4:
                raise ValueError("mcq needs exactly 4 options")
            if self.correct_index is None or not 0 <= self.correct_index <= 3:
                raise ValueError("mcq needs correct_index 0-3")
        elif not self.model_answer:
            raise ValueError("short question needs model_answer")
        return self


class EvalResult(BaseModel):
    is_correct: bool
    feedback: str


class GapReason(BaseModel):
    reason: str
