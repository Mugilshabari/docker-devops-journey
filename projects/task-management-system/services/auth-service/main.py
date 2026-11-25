from fastapi import FastAPI

from app.core.database import Base, engine
from app.models.user import User
from app.routers.users import router as users_router


# Create database tables
Base.metadata.create_all(bind=engine)


# Initialize FastAPI application
app = FastAPI(
    title="Task Management Authentication Service",
    description="Authentication microservice for our task management system",
    version="1.0.0"
)


# Register API routers
app.include_router(users_router)


@app.get("/")
def root():
    return {
        "message": "Welcome to Task Management Authentication Service",
        "service": "auth-service",
        "status": "running"
    }


@app.get("/health")
def health_check():
    return {
        "service": "auth-service",
        "status": "healthy"
    }