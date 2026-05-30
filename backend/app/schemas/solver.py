from pydantic import BaseModel


class SolveRequest(BaseModel):
    problem_text: str


class SolutionResponse(BaseModel):
    id: str
    problem_text: str
    problem_type: str
    solution_content: str
    created_at: str

    @classmethod
    def from_doc(cls, doc):
        return cls(
            id=str(doc.id),
            problem_text=doc.problem_text,
            problem_type=doc.problem_type,
            solution_content=doc.solution_content,
            created_at=doc.created_at.isoformat(),
        )


class SolutionListItem(BaseModel):
    id: str
    problem_text: str
    problem_type: str
    created_at: str

    @classmethod
    def from_doc(cls, doc):
        return cls(
            id=str(doc.id),
            problem_text=doc.problem_text[:100],
            problem_type=doc.problem_type,
            created_at=doc.created_at.isoformat(),
        )
