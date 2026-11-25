from app.core.database import Base, engine
from app.models import Task

# Create all registered database tables
Base.metadata.create_all(bind=engine)

print("Task database tables created successfully!")
