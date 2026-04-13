import os
from datetime import datetime
from typing import Literal
from uuid import UUID

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, field_validator
from supabase import Client, create_client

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

app = FastAPI(title="Collab Todos API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class TodoBase(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=2000)
    priority: Literal["high", "medium", "low"] = "medium"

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
    created_at: datetime


@app.get("/health")
def healthcheck() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/todos", response_model=list[TodoOut])
def get_todos() -> list[TodoOut]:
    result = supabase.table("todos").select("*").order("created_at", desc=True).execute()
    rows = result.data or []
    return rows


@app.post("/todos", response_model=TodoOut, status_code=201)
def create_todo(payload: TodoCreate) -> TodoOut:
    result = supabase.table("todos").insert(payload.model_dump()).execute()
    rows = result.data or []
    if not rows:
        raise HTTPException(status_code=500, detail="Failed to create todo")
    return rows[0]


@app.put("/todos/{todo_id}", response_model=TodoOut)
def update_todo(todo_id: UUID, payload: TodoUpdate) -> TodoOut:
    updates = payload.model_dump(exclude_unset=True)
    if not updates:
        raise HTTPException(status_code=400, detail="No fields provided to update")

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


if __name__ == "__main__":
    import uvicorn

    port = int(os.getenv("PORT", "8000"))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=True)
