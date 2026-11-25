
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import text
from sqlalchemy.orm import Session
import json

from app.core.database import get_db
from app.core.security import get_current_user
from app.core.roles import require_roles
from app.core.redis import redis_client

from app.schemas.task import TaskCreate, TaskUpdate, TaskResponse

from app.services.task_service import (
    create_task as create_task_record,
    get_all_tasks,
    get_task_by_id,
    update_task,
    delete_task
)

from fastapi.encoders import jsonable_encoder

router = APIRouter(prefix="/tasks", tags=["Tasks"])


@router.get("/db-test")
def test_database_connection(
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_roles("admin", "developer"))
):
    result = db.execute(text("SELECT 1")).scalar()
    return {
        "message": "Task Service database connection successful",
        "database_result": result
    }


@router.post(
    "",
    response_model=TaskResponse,
    status_code=status.HTTP_201_CREATED
)
def create_new_task(
    task_data: TaskCreate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(
        require_roles("admin", "team_lead", "developer")
    )
):
    task = create_task_record(
        db=db,
        task_data=task_data,
        user_id=current_user["user_id"]
    )
    redis_client.delete("all_tasks")
    return task


@router.get("/auth-test")
def test_authentication(
    current_user: dict = Depends(get_current_user)
):
    return {
        "message": "JWT authentication successful",
        "user_id": current_user["user_id"],
        "role": current_user["role"]
    }


@router.get("", response_model=list[TaskResponse])
def get_tasks(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    cache_key = "all_tasks"

    cached_tasks = redis_client.get(cache_key)

    if cached_tasks:
        return json.loads(cached_tasks)

    tasks = get_all_tasks(db)

    redis_client.setex(
        cache_key,
        60,
        json.dumps(jsonable_encoder(tasks))
    )

    return tasks


@router.get("/{task_id}", response_model=TaskResponse)
def get_task(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    task = get_task_by_id(db, task_id)

    if task is None:
        raise HTTPException(status_code=404, detail="Task not found")

    return task


@router.patch("/{task_id}", response_model=TaskResponse)
def update_existing_task(
    task_id: int,
    task_data: TaskUpdate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    task = get_task_by_id(db, task_id)

    if task is None:
        raise HTTPException(status_code=404, detail="Task not found")

    if not task_data.model_fields_set:
        raise HTTPException(
            status_code=400,
            detail="No fields provided for update"
        )

    if current_user["role"] == "developer":
        if task.assigned_to != current_user["user_id"]:
            raise HTTPException(
                status_code=403,
                detail="You can only update tasks assigned to you"
            )

        if "assigned_to" in task_data.model_fields_set:
            raise HTTPException(
                status_code=403,
                detail="Developers cannot change task assignments"
            )

    updated_task = update_task(
        db=db,
        task=task,
        task_data=task_data
    )

    redis_client.delete("all_tasks")
    return updated_task


@router.delete("/{task_id}")
def delete_existing_task(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(
        require_roles("admin", "team_lead")
    )
):
    task = get_task_by_id(db, task_id)

    if task is None:
        raise HTTPException(status_code=404, detail="Task not found")

    delete_task(db, task)
    redis_client.delete("all_tasks")

    return {
        "message": "Task deleted successfully",
        "task_id": task_id
    }
