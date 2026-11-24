from app.core.database import Base, engine
from app.models.user import User

# Create all registered database tables
Base.metadata.create_all(bind=engine)

print("Database tables created successfully!")
