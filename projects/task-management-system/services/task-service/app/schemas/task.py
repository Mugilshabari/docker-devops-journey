from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field


TaskStatus = Literal["todo", "in_progress", "completed"]

TaskPriority = Literal["low", "medium", "high", "urgent"]


class TaskCreate(BaseModel):
    title: str = Field(min_length=3, max_length=200)

    description: Optional[str] = None

    priority: TaskPriority = "medium"

    assigned_to: Optional[int] = None

    due_date: Optional[datetime] = None


class TaskUpdate(BaseModel):
    title: Optional[str] = Field(
        default=None,
        min_length=3,
        max_length=200
    )

    description: Optional[str] = None

    status: Optional[TaskStatus] = None

    priority: Optional[TaskPriority] = None

    assigned_to: Optional[int] = None

    due_date: Optional[datetime] = None

    def model_post_init(self, __context):
        for field in self.model_fields_set:
            if getattr(self, field) is None and field not in {
                "description",
                "assigned_to",
                "due_date"
            }:
                raise ValueError(
                    f"{field} cannot be null"
                )


class TaskResponse(BaseModel):
    id: int
    title: str
    description: Optional[str]
    status: TaskStatus
    priority: TaskPriority
    assigned_to: Optional[int]
    created_by: int
    due_date: Optional[datetime]
    created_at: Optional[datetime]
    updated_at: Optional[datetime]

    model_config = ConfigDict(from_attributes=True)
