from fastapi import FastAPI

from app.routers.users import router as users_router


# Initialize FastAPI application
app = FastAPI(
    title="Task Management Authentication Service",
    description="Authentication microservice for our task management system",
    version="1.0.0"
)


# Register API routers
app.include_router(users_router)


# Root endpoint
@app.get("/")
def root():
    return {
        "message": "Welcome to Task Management Authentication Service",
        "service": "auth-service",
        "status": "running"
    }


# Health check endpoint
@app.get("/health")
def health_check():
    return {
        "service": "auth-service",
        "status": "healthy"
    }
