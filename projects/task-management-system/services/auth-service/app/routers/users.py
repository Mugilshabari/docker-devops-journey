from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.user import UserCreate, UserResponse
from app.services.user_service import register_user

from app.schemas.user import UserLogin
from app.services.user_service import authenticate_user
from app.core.security import get_current_user

from app.models.user import User

from app.core.security import require_roles
from app.core.roles import UserRole

from app.schemas.user import UserRoleUpdate

router = APIRouter(
    prefix="/users",
    tags=["Users"]
)


@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED
)
def create_user(
    user_data: UserCreate,
    db: Session = Depends(get_db)
):
    try:
        return register_user(user_data, db)

    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(error)
        )

@router.post("/login")
def login_user(
    login_data: UserLogin,
    db: Session = Depends(get_db)
):
    result = authenticate_user(
        email=login_data.email,
        password=login_data.password,
        db=db
    )

    if not result:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
            headers={"WWW-Authenticate": "Bearer"}
        )

    return result

@router.get("/me", response_model=UserResponse)
def get_my_profile(
    current_user: User = Depends(get_current_user)
):
    return current_user


@router.get("", response_model=list[UserResponse])
def get_users(
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles(UserRole.ADMIN)
    )
):
    return (
        db.query(User)
        .order_by(User.id)
        .all()
    )



@router.get("/admin-test")
def admin_test(
    current_user: User = Depends(
        require_roles(UserRole.ADMIN)
    )
):
    return {
        "message": "Welcome Admin! Access granted.",
        "user": current_user.full_name,
        "role": current_user.role
    }



@router.patch("/{user_id}/role")
def update_user_role(
    user_id: int,
    role_data: UserRoleUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles(UserRole.ADMIN)
    )
):
    user = db.query(User).filter(User.id == user_id).first()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )

    # Prevent an Admin from removing their own Admin role
    if (
        user.id == current_user.id
        and role_data.role != UserRole.ADMIN
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot remove your own admin role"
        )

    # Prevent demoting the last remaining Admin
    if (
        user.role == UserRole.ADMIN.value
        and role_data.role != UserRole.ADMIN
    ):
        admin_users = (
            db.query(User)
            .filter(User.role == UserRole.ADMIN.value)
            .with_for_update()
            .all()
        )

        admin_count = len(admin_users)

        if admin_count <= 1:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot demote the last remaining Admin"
            )

    user.role = role_data.role.value

    db.commit()
    db.refresh(user)

    return {
        "message": "User role updated successfully",
        "user_id": user.id,
        "full_name": user.full_name,
        "role": user.role
    }
