from fastapi import FastAPI

from app.core.database import Base, engine
from app.models.task import Task
from app.routers.tasks import router as tasks_router

# Create database tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Task Management API",
    description="API for managing team tasks",
    version="1.0.0"
)

app.include_router(tasks_router)


@app.get("/")
def root():
    return {
        "message": "Welcome to Task Management API",
        "service": "Task Service",
        "status": "running"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "task-service"
    }
