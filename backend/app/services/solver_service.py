from app.models.solution import SolutionModel
from app.ai.llm_client import generate_json, generate_stream, MODEL_HEAVY, MODEL_LIGHT
from app.ai.prompts.solver import CLASSIFY_SYSTEM, CLASSIFY_USER, SOLVE_PROMPTS


def classify_problem(problem_text: str) -> str:
    """Classify text into math/code/logic/general."""
    prompt = CLASSIFY_USER.format(problem=problem_text[:2000])
    try:
        result = generate_json(CLASSIFY_SYSTEM, prompt, model=MODEL_LIGHT)
        ptype = result.get("type", "general")
        return ptype if ptype in SOLVE_PROMPTS else "general"
    except Exception:
        return "general"


async def solve_stream(problem_text: str, user_id: str):
    """Classify problem, then stream the solution. Yields (type, chunks)."""
    problem_type = classify_problem(problem_text)

    system_prompt, user_template = SOLVE_PROMPTS[problem_type]
    user_prompt = user_template.format(problem=problem_text)

    # Create the solution record first
    solution = SolutionModel(
        user_id=user_id,
        problem_text=problem_text,
        problem_type=problem_type,
    )
    await solution.insert()

    collected = []
    async for chunk in generate_stream(system_prompt, user_prompt, model=MODEL_HEAVY):
        collected.append(chunk)
        yield chunk

    # Save the complete solution
    solution.solution_content = "".join(collected)
    await solution.save()


async def get_history(user_id: str) -> list[SolutionModel]:
    """Get solution history for a user."""
    return await SolutionModel.find(
        SolutionModel.user_id == user_id,
    ).sort("-created_at").to_list(length=50)


async def get_solution(solution_id: str, user_id: str) -> SolutionModel | None:
    """Get a single solution."""
    sol = await SolutionModel.get(solution_id)
    if not sol or sol.user_id != user_id:
        return None
    return sol
