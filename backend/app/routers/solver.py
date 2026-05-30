from fastapi import APIRouter, Depends, HTTPException
from app.middleware.auth import get_current_user
from app.models.user import User
from app.schemas.solver import SolveRequest, SolutionResponse, SolutionListItem
from app.services import solver_service
from app.utils.sse import create_sse_response

router = APIRouter(prefix="/api/solver", tags=["solver"])


@router.post("/solve")
async def solve(
    req: SolveRequest,
    current_user: User = Depends(get_current_user),
):
    stream = solver_service.solve_stream(req.problem_text, str(current_user.id))
    return await create_sse_response(stream)


@router.get("/history", response_model=list[SolutionListItem])
async def get_history(
    current_user: User = Depends(get_current_user),
):
    solutions = await solver_service.get_history(str(current_user.id))
    return [SolutionListItem.from_doc(s) for s in solutions]


@router.get("/{solution_id}", response_model=SolutionResponse)
async def get_solution(
    solution_id: str,
    current_user: User = Depends(get_current_user),
):
    sol = await solver_service.get_solution(solution_id, str(current_user.id))
    if not sol:
        raise HTTPException(status_code=404, detail="Solution not found")
    return SolutionResponse.from_doc(sol)
