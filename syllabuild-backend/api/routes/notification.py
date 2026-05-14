from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from core.security import verify_token
from db.session import get_db
from db_config.models import Notification, User
from db.schemas.notification import NotificationResponse, NotificationUpdate
from services.notification_service import get_user_notifications
from typing import List
from datetime import datetime
from sqlalchemy import func

router = APIRouter()
security = HTTPBearer()

@router.get("", response_model=List[NotificationResponse])
def fetch_notifications(
    db: Session = Depends(get_db),
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    token = credentials.credentials
    user_id = verify_token(token)
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid token")

    return get_user_notifications(db, int(user_id))

@router.put("/{notification_id}/read", response_model=NotificationResponse)
def mark_as_read(
    notification_id: int,
    db: Session = Depends(get_db),
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    token = credentials.credentials
    user_id = verify_token(token)
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid token")

    notification = db.query(Notification).filter(
        Notification.id == notification_id,
        Notification.user_id == int(user_id)
    ).first()

    if not notification:
        raise HTTPException(status_code=404, detail="Notification not found")

    notification.is_read = True
    db.commit()
    db.refresh(notification)
    return notification

@router.post("/request-credits")
def request_credits(
    db: Session = Depends(get_db),
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    token = credentials.credentials
    user_id = verify_token(token)
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid token")

    user = db.query(User).filter(User.id == int(user_id)).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    # Rate limit: once per day
    today = datetime.utcnow().date()
    existing_request = db.query(Notification).filter(
        Notification.university_id == user.university_id,
        Notification.type == 'credit',
        Notification.message.contains(f"ID: {user.id}"),
        func.date(Notification.created_at) == today
    ).first()

    if existing_request:
        raise HTTPException(status_code=429, detail="You can only notify your administrator once per day.")

    # Find School Admins (Role 2)
    school_admins = db.query(User).filter(
        User.university_id == user.university_id,
        User.role_id == 2,
        User.is_active == True
    ).all()

    # Find Publisher Admins (Role 4)
    publisher_admins = db.query(User).filter(
        User.role_id == 4,
        User.is_active == True
    ).all()

    all_admins = school_admins + publisher_admins
    
    if not all_admins:
        # Fallback to Super Admin (Role 1)
        super_admins = db.query(User).filter(User.role_id == 1, User.is_active == True).all()
        all_admins = super_admins

    if not all_admins:
        raise HTTPException(status_code=404, detail="No administrators found to notify.")

    message = f"Educator {user.name} (ID: {user.id}) has requested additional credits for course creation."
    
    for admin in all_admins:
        new_notif = Notification(
            user_id=admin.id,
            university_id=user.university_id,
            type='credit',
            message=message
        )
        db.add(new_notif)
    
    db.commit()
    return {"message": "Notification sent successfully."}
