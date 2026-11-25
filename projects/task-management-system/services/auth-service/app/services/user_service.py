from sqlalchemy.orm import Session

from app.models.user import User
from app.schemas.user import UserCreate
from app.core.security import hash_password

from app.core.jwt import create_access_token
from app.core.security import verify_password


def register_user(user_data: UserCreate, db: Session):
    # Check whether the email already exists
    existing_user = (
        db.query(User)
        .filter(User.email == user_data.email)
        .first()
    )

    if existing_user:
        raise ValueError("Email is already registered")

    # Hash the password before saving
    hashed_password = hash_password(user_data.password)

    # Create a new user
    new_user = User(
        full_name=user_data.full_name,
        email=user_data.email,
        hashed_password=hashed_password,
        role="developer",
        is_active=True
    )

    # Save user to PostgreSQL
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    return new_user


def authenticate_user(email: str, password: str, db: Session):
    # Find user by email
    user = db.query(User).filter(User.email == email).first()

    # Check user existence and password
    if not user or not verify_password(password, user.hashed_password):
        return None

    # Check whether account is active
    if not user.is_active:
        return None

    # Generate JWT access token
    access_token = create_access_token(
        data={
            "sub": str(user.id),
            "role": user.role
        }
    )

    return {
        "access_token": access_token,
        "token_type": "bearer"
    }
