from sqlalchemy.orm import Session
from datetime import datetime, timedelta
from db_config.models import University, Notification, User
from sqlalchemy import func

def check_and_generate_notifications(db: Session, user_id: int):
    """
    Checks for conditions that should trigger notifications for the current admin/user.
    """
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        return

    notifications = []

    # Urgent Alert Trigger: Remaining Days <= 30 AND Available Credits <= 30
    # Also keep separate notifications for convenience? 
    # The note says "An alert will be triggered when... AND..."
    
    # Get all active universities
    all_unis = db.query(University).filter(
        University.status == 'active',
        University.is_deleted == False
    ).all()

    from sqlalchemy import case, func
    from db_config.models import UserCourseLog

    for uni in all_unis:
        # Calculate available credits
        stats = db.query(
            func.coalesce(
                func.sum(case((UserCourseLog.type == "Credit", UserCourseLog.number_of_course), else_=0)), 
                0
            ).label("total"),
            func.coalesce(
                func.sum(case((UserCourseLog.type == "Debit", UserCourseLog.number_of_course), else_=0)), 
                0
            ).label("consumed"),
        ).filter(
            UserCourseLog.university_id == uni.id
        ).first()

        total = int(stats.total) if stats else 0
        consumed = int(stats.consumed) if stats else 0
        available = total - consumed

        # Calculate remaining days
        remaining_days = None
        if uni.validity:
            delta = uni.validity - datetime.now().date()
            remaining_days = delta.days

        # Trigger "Urgent Alert" if BOTH conditions are met
        if remaining_days is not None and remaining_days <= 30 and available <= 30:
            msg = f"URGENT: {uni.institution_name} has only {remaining_days} days and {available} credits left!"
            
            exists = db.query(Notification).filter(
                Notification.university_id == uni.id,
                Notification.type == 'subscription',
                Notification.message.like("URGENT%"),
                Notification.created_at >= datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)
            ).first()

            if not exists:
                new_notif = Notification(
                    user_id=user_id,
                    university_id=uni.id,
                    type='subscription',
                    message=msg
                )
                db.add(new_notif)
                notifications.append(new_notif)
        
        # also handle separate ones if needed, but let's stick to the prompt's specific note for now.

    if notifications:
        db.commit()

def get_user_notifications(db: Session, user_id: int):
    # First generate if needed (on-demand for the current session)
    check_and_generate_notifications(db, user_id)
    
    return db.query(Notification).filter(
        Notification.user_id == user_id
    ).order_by(Notification.created_at.desc()).limit(20).all()

def addNotification(db: Session, user_id: int, university_id: int, message: str, type: str):
    new_notif = Notification(
        user_id=user_id,
        university_id=university_id,
        message=message,
        type=type
    )
    db.add(new_notif)
    db.commit()
    db.refresh(new_notif)

    return new_notif