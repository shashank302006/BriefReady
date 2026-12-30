
from pydantic import BaseModel
from typing import Literal


class AnalyzeRequest(BaseModel):
    request_text: str


class Point(BaseModel):
    id: str
    label: Literal["confirmed", "unclear", "missing"]
    category: Literal[
        "feature",
        "deliverable",
        "deadline",
        "budget",
        "content",
        "design",
        "technical",
        "other"
    ]
    text: str
    quote: str | None = None
    reason: str | None = None


class Deliverable(BaseModel):
    id: str
    text: str
    point_id: str


class Question(BaseModel):
    id: str
    text: str
    point_id: str


class AnalyzeResponse(BaseModel):
    summary: str
    points: list[Point]
    deliverables: list[Deliverable]
    questions: list[Question]
