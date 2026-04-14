import os
from datetime import date, datetime
from typing import Literal
from uuid import UUID

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, field_validator
from supabase import Client, create_client
from api import router as ai_router
import logging

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY")

if not SUPABASE_URL or not SUPABASE_SERVICE_ROLE_KEY:
    raise RuntimeError("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment")

supabase: Client = create_client(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

cors_origins = [
    origin.strip()
    for origin in os.getenv("CORS_ORIGINS", "http://localhost:3000").split(",")
    if origin.strip()
]

cors_origin_regex = r"https://.*\.vercel\.app"

app = FastAPI(title="Collab Todos API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_origin_regex=cors_origin_regex,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(ai_router)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class TodoBase(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=2000)
    priority: Literal["high", "medium", "low"] = "medium"
    due_date: datetime | None = None
    user_id: UUID | None = None
    goal_id: UUID | None = None
    goal_part_id: UUID | None = None

    @field_validator("title")
    @classmethod
    def validate_title(cls, value: str) -> str:
        title = value.strip()
        if not title:
            raise ValueError("title cannot be empty")
        return title

    @field_validator("description")
    @classmethod
    def normalize_description(cls, value: str | None) -> str | None:
        if value is None:
            return None
        text = value.strip()
        return text or None


class TodoCreate(TodoBase):
    completed: bool = False


class TodoUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=2000)
    priority: Literal["high", "medium", "low"] | None = None
    completed: bool | None = None
    due_date: datetime | None = None
    user_id: UUID | None = None
    goal_id: UUID | None = None
    goal_part_id: UUID | None = None

    @field_validator("title")
    @classmethod
    def validate_title(cls, value: str | None) -> str | None:
        if value is None:
            return None
        text = value.strip()
        if not text:
            raise ValueError("title cannot be empty")
        return text

    @field_validator("description")
    @classmethod
    def normalize_description(cls, value: str | None) -> str | None:
        if value is None:
            return None
        text = value.strip()
        return text or None


class TodoOut(BaseModel):
    id: UUID
    title: str
    description: str | None
    priority: Literal["high", "medium", "low"]
    completed: bool
    due_date: datetime | None = None
    completed_at: datetime | None = None
    user_id: UUID | None = None
    goal_id: UUID | None
    goal_part_id: UUID | None
    created_at: datetime
    updated_at: datetime


class GoalBase(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=2000)
    deadline: date | None = None
    user_id: UUID | None = None

    @field_validator("title")
    @classmethod
    def validate_title(cls, value: str) -> str:
        title = value.strip()
        if not title:
            raise ValueError("title cannot be empty")
        return title

    @field_validator("description")
    @classmethod
    def normalize_description(cls, value: str | None) -> str | None:
        if value is None:
            return None
        text = value.strip()
        return text or None


class GoalCreate(GoalBase):
    status: Literal["active", "paused", "completed"] = "active"


class GoalUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=2000)
    deadline: date | None = None
    status: Literal["active", "paused", "completed"] | None = None
    user_id: UUID | None = None

    @field_validator("title")
    @classmethod
    def validate_title(cls, value: str | None) -> str | None:
        if value is None:
            return None
        text = value.strip()
        if not text:
            raise ValueError("title cannot be empty")
        return text

    @field_validator("description")
    @classmethod
    def normalize_description(cls, value: str | None) -> str | None:
        if value is None:
            return None
        text = value.strip()
        return text or None


class GoalPartBase(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=2000)

    @field_validator("title")
    @classmethod
    def validate_title(cls, value: str) -> str:
        title = value.strip()
        if not title:
            raise ValueError("title cannot be empty")
        return title

    @field_validator("description")
    @classmethod
    def normalize_description(cls, value: str | None) -> str | None:
        if value is None:
            return None
        text = value.strip()
        return text or None


class GoalPartCreate(GoalPartBase):
    status: Literal["active", "paused", "completed"] = "active"
    sort_order: int | None = None


class GoalPartUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=2000)
    status: Literal["active", "paused", "completed"] | None = None
    sort_order: int | None = None

    @field_validator("title")
    @classmethod
    def validate_title(cls, value: str | None) -> str | None:
        if value is None:
            return None
        text = value.strip()
        if not text:
            raise ValueError("title cannot be empty")
        return text

    @field_validator("description")
    @classmethod
    def normalize_description(cls, value: str | None) -> str | None:
        if value is None:
            return None
        text = value.strip()
        return text or None


class GoalPartOut(BaseModel):
    id: UUID
    goal_id: UUID
    title: str
    description: str | None
    status: Literal["active", "paused", "completed"]
    sort_order: int
    progress: int
    task_count: int
    completed_task_count: int
    todos: list[TodoOut]
    created_at: datetime
    updated_at: datetime


class GoalOut(BaseModel):
    id: UUID
    title: str
    description: str | None
    deadline: date | None
    status: Literal["active", "paused", "completed"]
    user_id: UUID | None = None
    progress: int
    part_count: int
    completed_part_count: int
    task_count: int
    completed_task_count: int
    parts: list[GoalPartOut]
    created_at: datetime
    updated_at: datetime


def _progress(completed: int, total: int) -> int:
    if total <= 0:
        return 0
    return round((completed / total) * 100)


def _goal_payloads(goal_rows: list[dict], part_rows: list[dict], todo_rows: list[dict]) -> list[dict]:
    todos_by_part: dict[str, list[dict]] = {}
    for todo in todo_rows:
        part_id = todo.get("goal_part_id")
        if not part_id:
            continue
        todos_by_part.setdefault(part_id, []).append(todo)

    parts_by_goal: dict[str, list[dict]] = {}
    for part in part_rows:
        goal_id = part.get("goal_id")
        if not goal_id:
            continue

        part_todos = todos_by_part.get(part["id"], [])
        part_total = len(part_todos)
        part_completed = sum(1 for todo in part_todos if todo.get("completed"))

        parts_by_goal.setdefault(goal_id, []).append(
            {
                **part,
                "progress": _progress(part_completed, part_total),
                "task_count": part_total,
                "completed_task_count": part_completed,
                "todos": part_todos,
            }
        )

    output: list[dict] = []
    for goal in goal_rows:
        goal_parts = sorted(parts_by_goal.get(goal["id"], []), key=lambda part: part.get("sort_order", 0))

        part_count = len(goal_parts)
        completed_part_count = sum(1 for part in goal_parts if part.get("progress", 0) >= 100)
        task_count = sum(part.get("task_count", 0) for part in goal_parts)
        completed_task_count = sum(part.get("completed_task_count", 0) for part in goal_parts)

        output.append(
            {
                **goal,
                "progress": _progress(completed_task_count, task_count),
                "part_count": part_count,
                "completed_part_count": completed_part_count,
                "task_count": task_count,
                "completed_task_count": completed_task_count,
                "parts": goal_parts,
            }
        )

    return output


@app.get("/health")
def healthcheck() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/todos", response_model=list[TodoOut])
def get_todos(user_id: UUID | None = None) -> list[TodoOut]:
    query = supabase.table("todos").select("*")
    if user_id is not None:
        query = query.eq("user_id", str(user_id))
    result = query.order("created_at", desc=True).execute()
    rows = result.data or []
    return rows


@app.post("/todos", response_model=TodoOut, status_code=201)
def create_todo(payload: TodoCreate) -> TodoOut:
    todo_data = payload.model_dump(mode='json')

    if todo_data.get("goal_part_id") and not todo_data.get("goal_id"):
        part = (
            supabase.table("goal_parts")
            .select("goal_id")
            .eq("id", str(todo_data["goal_part_id"]))
            .limit(1)
            .execute()
        )
        if not part.data:
            raise HTTPException(status_code=400, detail="Goal part not found")
        todo_data["goal_id"] = part.data[0]["goal_id"]

    result = supabase.table("todos").insert(todo_data).execute()
    rows = result.data or []
    if not rows:
        raise HTTPException(status_code=500, detail="Failed to create todo")
    return rows[0]


@app.put("/todos/{todo_id}", response_model=TodoOut)
def update_todo(todo_id: UUID, payload: TodoUpdate) -> TodoOut:
    updates = payload.model_dump(mode='json', exclude_unset=True)
    if not updates:
        raise HTTPException(status_code=400, detail="No fields provided to update")

    if updates.get("goal_part_id") and not updates.get("goal_id"):
        part = (
            supabase.table("goal_parts")
            .select("goal_id")
            .eq("id", str(updates["goal_part_id"]))
            .limit(1)
            .execute()
        )
        if not part.data:
            raise HTTPException(status_code=400, detail="Goal part not found")
        updates["goal_id"] = part.data[0]["goal_id"]

    result = supabase.table("todos").update(updates).eq("id", str(todo_id)).execute()
    rows = result.data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Todo not found")
    return rows[0]


@app.delete("/todos/{todo_id}", status_code=204)
def delete_todo(todo_id: UUID) -> None:
    existing = supabase.table("todos").select("id").eq("id", str(todo_id)).limit(1).execute()
    if not existing.data:
        raise HTTPException(status_code=404, detail="Todo not found")

    supabase.table("todos").delete().eq("id", str(todo_id)).execute()
    return None


@app.get("/goals", response_model=list[GoalOut])
def get_goals(user_id: UUID | None = None) -> list[GoalOut]:
    goals_query = supabase.table("goals").select("*")
    if user_id is not None:
        goals_query = goals_query.eq("user_id", str(user_id))
    goals_result = goals_query.order("created_at", desc=True).execute()
    goal_rows = goals_result.data or []
    if not goal_rows:
        return []

    goal_ids = [goal["id"] for goal in goal_rows]
    parts_result = (
        supabase.table("goal_parts")
        .select("*")
        .in_("goal_id", goal_ids)
        .order("sort_order", desc=False)
        .execute()
    )
    part_rows = parts_result.data or []

    todos_result = (
        supabase.table("todos")
        .select("*")
        .in_("goal_id", goal_ids)
        .order("created_at", desc=False)
        .execute()
    )
    todo_rows = todos_result.data or []

    return _goal_payloads(goal_rows, part_rows, todo_rows)


@app.post("/goals", response_model=GoalOut, status_code=201)
def create_goal(payload: GoalCreate) -> GoalOut:
    result = supabase.table("goals").insert(payload.model_dump(mode='json')).execute()
    rows = result.data or []
    if not rows:
        raise HTTPException(status_code=500, detail="Failed to create goal")

    created = rows[0]
    return {
        **created,
        "progress": 0,
        "part_count": 0,
        "completed_part_count": 0,
        "task_count": 0,
        "completed_task_count": 0,
        "parts": [],
    }


@app.put("/goals/{goal_id}", response_model=GoalOut)
def update_goal(goal_id: UUID, payload: GoalUpdate) -> GoalOut:
    updates = payload.model_dump(mode='json', exclude_unset=True)
    if not updates:
        raise HTTPException(status_code=400, detail="No fields provided to update")

    result = supabase.table("goals").update(updates).eq("id", str(goal_id)).execute()
    rows = result.data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Goal not found")

    goals_result = supabase.table("goals").select("*").eq("id", str(goal_id)).limit(1).execute()
    goal_rows = goals_result.data or []

    parts_result = supabase.table("goal_parts").select("*").eq("goal_id", str(goal_id)).execute()
    part_rows = parts_result.data or []

    todos_result = supabase.table("todos").select("*").eq("goal_id", str(goal_id)).execute()
    todo_rows = todos_result.data or []

    return _goal_payloads(goal_rows, part_rows, todo_rows)[0]


@app.post("/goals/{goal_id}/parts", response_model=GoalPartOut, status_code=201)
def create_goal_part(goal_id: UUID, payload: GoalPartCreate) -> GoalPartOut:
    goal = supabase.table("goals").select("id").eq("id", str(goal_id)).limit(1).execute()
    if not goal.data:
        raise HTTPException(status_code=404, detail="Goal not found")

    part_data = payload.model_dump(mode='json')
    part_data["goal_id"] = str(goal_id)

    if part_data.get("sort_order") is None:
        count_result = supabase.table("goal_parts").select("id", count="exact").eq("goal_id", str(goal_id)).execute()
        part_data["sort_order"] = count_result.count or 0

    result = supabase.table("goal_parts").insert(part_data).execute()
    rows = result.data or []
    if not rows:
        raise HTTPException(status_code=500, detail="Failed to create goal part")

    created = rows[0]
    return {
        **created,
        "progress": 0,
        "task_count": 0,
        "completed_task_count": 0,
        "todos": [],
    }


@app.put("/goal-parts/{part_id}", response_model=GoalPartOut)
def update_goal_part(part_id: UUID, payload: GoalPartUpdate) -> GoalPartOut:
    updates = payload.model_dump(mode='json', exclude_unset=True)
    if not updates:
        raise HTTPException(status_code=400, detail="No fields provided to update")

    result = supabase.table("goal_parts").update(updates).eq("id", str(part_id)).execute()
    rows = result.data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Goal part not found")

    part = rows[0]
    todos_result = supabase.table("todos").select("*").eq("goal_part_id", str(part_id)).execute()
    todos = todos_result.data or []
    total = len(todos)
    completed = sum(1 for todo in todos if todo.get("completed"))

    return {
        **part,
        "progress": _progress(completed, total),
        "task_count": total,
        "completed_task_count": completed,
        "todos": todos,
    }


if __name__ == "__main__":
    import uvicorn

    port = int(os.getenv("PORT", "8000"))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=True)
