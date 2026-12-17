from dataclasses import dataclass
from typing import Literal, Protocol, Sequence

AssessmentLevel = Literal["domain", "subdomain", "skill"]
MAX_QUESTIONS = 10
TARGET_QUESTIONS_PER_SKILL = 50

@dataclass(frozen=True)
class MasteryEvidence:
    skill: str
    score: float
    evidence_count: int

class QuestionSelector(Protocol):
    def select(self, level: AssessmentLevel, scope: str, history: Sequence[MasteryEvidence],
               limit: int = MAX_QUESTIONS) -> Sequence[int]: ...

@dataclass(frozen=True)
class Evaluation:
    score: float
    feedback: str

class EvaluationProvider(Protocol):
    async def grade(self, prompt: str, answer: str, rubric: str) -> Evaluation: ...
    async def tutor(self, approved_context: str, question: str) -> str: ...
