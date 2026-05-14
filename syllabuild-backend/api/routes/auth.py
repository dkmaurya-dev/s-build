from fastapi import APIRouter, Depends, HTTPException, status, Request, Query
from sqlalchemy.orm import Session
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import jwt, JWTError
from datetime import datetime, timedelta
from pydantic import BaseModel, EmailStr
import secrets

from core.security import verify_password, create_access_token, get_password_hash, verify_token
from core.config import settings
from db.session import get_db

from db_config.models import User, University, Courses, Permission, Section, AuditLog, UserCourseLog
from db.schemas.user import Token, LoginRequest, UserProfileUpdate
from db.schemas.permission import UserWithPermissionsResponse
from services.audit_log import record_audit_log
from services.email_service import send_password_reset_email

router = APIRouter()
security = HTTPBearer()


# ── Pydantic schemas for password reset ──
class ForgotPasswordRequest(BaseModel):
    email: str

class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str

# =========================
# LOGIN
# =========================

@router.post("/login", response_model=Token)
def login(request: LoginRequest, req: Request, db: Session = Depends(get_db)):
    query = db.query(User).filter(User.email == request.email)
    
    # If university_id is provided, check if user belongs to that institution
    if request.university_id:
        query = query.filter(User.university_id == request.university_id)
        
    user = query.first()

    if not user or not verify_password(request.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials or institution selection"
        )
    
    # if not user.is_active or user.is_archived:
    #     raise HTTPException(
    #         status_code=status.HTTP_403_FORBIDDEN,
    #         detail="Account is deactivated or archived. Please contact your administrator."
    #     )

    # ── Check Institution Subscription ──
    # Skip check for Super Admins (Role 1) and Publisher Admins (Role 4)
    if user.university_id and user.role_id not in [1, 4]:
        university = db.query(University).filter(University.id == user.university_id).first()
        if university:
            if university.is_archived:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="This institution has been deactivated. Please contact support."
                )
            
            if university.validity and university.validity < datetime.now().date():
                 raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Institution subscription has expired. Please contact your administrator to renew."
                )
    # ──────────────────────────────────────

    access_token = create_access_token(data={
        "sub": str(user.id),
        "university_id": user.university_id,
        "role_id": user.role_id
    })

    # Audit Log
    record_audit_log(db, user.id, "LOGIN", "users", user.id, request=req)

    return {
        "access_token": access_token,
        "token_type": "bearer"
    }


# =========================
# CURRENT USER + PERMISSIONS
# =========================

@router.get("/users/me", response_model=UserWithPermissionsResponse)
def get_current_user(
    db: Session = Depends(get_db),
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    token = credentials.credentials

    try:
        payload = jwt.decode(
            token,
            settings.SECRET_KEY,
            algorithms=[settings.ALGORITHM]
        )
        user_id = payload.get("sub")
        is_impersonated = payload.get("is_impersonated", False)
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token")
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

    user = db.query(User).filter(User.id == int(user_id)).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    # ── Check Institution Subscription for active sessions ──
    # Skip check for Super Admins (Role 1) and Publisher Admins (Role 4)
    if user.university_id and user.role_id not in [1, 4]:
        if user.university:
            if user.university.is_archived:
                 raise HTTPException(status_code=403, detail="Institution is deactivated. Access denied.")
            if user.university.validity and user.university.validity < datetime.now().date():
                 raise HTTPException(status_code=403, detail="Institution subscription has expired. Access denied.")
    # ─────────────────────────────────────────────────────────

    # If user has no role → return empty permissions
    permissions_data = []

    if user.role_id:
        role_permissions = (
            db.query(Permission, Section)
            .join(Section, Permission.section_id == Section.id)
            .filter(Permission.role_id == user.role_id)
            .all()
        )

        permissions_data = [
            {
                "id": perm.id,
                "role_id": perm.role_id,
                "section": {
                    "id": section.id,
                    "name": section.name,
                    "key": section.key
                },
                "can_create": False if is_impersonated else perm.can_create,
                "can_view": perm.can_view,
                "can_edit": False if is_impersonated else perm.can_edit,
                "can_delete": False if is_impersonated else perm.can_delete
            }
            for perm, section in role_permissions
        ]

    return {
        "user": {
            "id": user.id,
            "name": user.name,
            "email": user.email,
            "role_id": user.role_id,
            "assigned_credits": user.assigned_credits,

            "role_name": user.role.name if user.role else "N/A",
            "profile_picture": user.profile_picture or "",
            "designation": user.designation or "",
            "department": user.department or "",
            "university_id": user.university_id,
            "institution_name": user.university.institution_name if user.university else "N/A",
            "client_category": user.university.client_category if user.university else "Existing Client",
            "subscription_expiry": user.university.validity.isoformat() if user.university and user.university.validity else None,
            "is_school_admin": user.is_school_admin,
            "user_permissions": {
                "user_mgmt_view": bool(user.user_permissions.user_mgmt_view),
                "user_mgmt_create": False if is_impersonated else bool(user.user_permissions.user_mgmt_create),
                "user_mgmt_edit": False if is_impersonated else bool(user.user_permissions.user_mgmt_edit),
                "user_mgmt_delete": False if is_impersonated else bool(user.user_permissions.user_mgmt_delete),
                "user_mgmt_archive": False if is_impersonated else bool(user.user_permissions.user_mgmt_archive),
                "instructor_access_view": bool(user.user_permissions.instructor_access_view),
                "instructor_access_create": False if is_impersonated else bool(user.user_permissions.instructor_access_create),
                "instructor_access_edit": False if is_impersonated else bool(user.user_permissions.instructor_access_edit),
                "instructor_access_delete": False if is_impersonated else bool(user.user_permissions.instructor_access_delete),
                "instructor_access_archive": False if is_impersonated else bool(user.user_permissions.instructor_access_archive),
                "reports_analytics_view": bool(user.user_permissions.reports_analytics_view),
                "reports_analytics_create": False if is_impersonated else bool(user.user_permissions.reports_analytics_create),
                "reports_analytics_edit": False if is_impersonated else bool(user.user_permissions.reports_analytics_edit),
                "reports_analytics_delete": False if is_impersonated else bool(user.user_permissions.reports_analytics_delete),
                "reports_analytics_archive": False if is_impersonated else bool(user.user_permissions.reports_analytics_archive),
                "course_mgmt_view": bool(user.user_permissions.course_mgmt_view),
                "course_mgmt_create": False if is_impersonated else bool(user.user_permissions.course_mgmt_create),
                "course_mgmt_edit": False if is_impersonated else bool(user.user_permissions.course_mgmt_edit),
                "course_mgmt_delete": False if is_impersonated else bool(user.user_permissions.course_mgmt_delete),
                "course_mgmt_archive": False if is_impersonated else bool(user.user_permissions.course_mgmt_archive),
                "institution_mgmt_view": bool(user.user_permissions.institution_mgmt_view),
                "institution_mgmt_create": False if is_impersonated else bool(user.user_permissions.institution_mgmt_create),
                "institution_mgmt_edit": False if is_impersonated else bool(user.user_permissions.institution_mgmt_edit),
                "institution_mgmt_delete": False if is_impersonated else bool(user.user_permissions.institution_mgmt_delete),
                "staff_mgmt_view": bool(user.user_permissions.staff_mgmt_view),
                "staff_mgmt_create": False if is_impersonated else bool(user.user_permissions.staff_mgmt_create),
                "staff_mgmt_edit": False if is_impersonated else bool(user.user_permissions.staff_mgmt_edit),
                "staff_mgmt_delete": False if is_impersonated else bool(user.user_permissions.staff_mgmt_delete),
                "activity_logs_view": bool(user.user_permissions.activity_logs_view),
                "activity_logs_create": False if is_impersonated else bool(user.user_permissions.activity_logs_create),
                "activity_logs_edit": False if is_impersonated else bool(user.user_permissions.activity_logs_edit),
                "activity_logs_delete": False if is_impersonated else bool(user.user_permissions.activity_logs_delete),
                "reboot_view": bool(user.user_permissions.reboot_view),
                "reboot_create": False if is_impersonated else bool(user.user_permissions.reboot_create),
                "reboot_edit": False if is_impersonated else bool(user.user_permissions.reboot_edit),
                "reboot_delete": False if is_impersonated else bool(user.user_permissions.reboot_delete),
            } if user.user_permissions else None
        },
        "permissions": permissions_data
    }


# =========================
# UPDATE PROFILE
# =========================

@router.put("/profile", response_model=UserWithPermissionsResponse)
def update_profile(
    request: UserProfileUpdate,
    req: Request,
    db: Session = Depends(get_db),
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    token = credentials.credentials

    try:
        payload = jwt.decode(
            token,
            settings.SECRET_KEY,
            algorithms=[settings.ALGORITHM]
        )
        user_id = payload.get("sub")
        is_impersonated = payload.get("is_impersonated", False)
        
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token")
            
        if is_impersonated:
            raise HTTPException(status_code=403, detail="Impersonated users cannot modify profile settings.")
            
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

    user = db.query(User).filter(User.id == int(user_id)).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    changes = {}
    if request.designation is not None:
        if user.designation != request.designation:
            changes["designation"] = {"old": user.designation, "new": request.designation}
            user.designation = request.designation

    if request.department is not None:
        if user.department != request.department:
            changes["department"] = {"old": user.department, "new": request.department}
            user.department = request.department

    if request.password:
        user.password_hash = get_password_hash(request.password)
        changes["password"] = "changed"

    if changes:
        db.commit()
        db.refresh(user)
        # Record Audit Log
        record_audit_log(
            db, 
            user.id, 
            "UPDATE_PROFILE", 
            "users", 
            user.id, 
            changes=changes, 
            request=req,
            university_id=user.university_id
        )
    else:
        db.commit()
        db.refresh(user)

    # Return same structure as /users/me
    return get_current_user(db, credentials)


@router.get("/dashboard")
def dashboard(
    db: Session = Depends(get_db),
    search: str | None = Query(None),
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1),
    sort_by: str = Query("remaining_days"),
    sort_order: str = Query("asc"),
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    token = credentials.credentials
    user_id = verify_token(token)
    if not user_id:
        raise HTTPException(status_code=401, detail="Unauthorized")
        
    user = db.query(User).filter(User.id == int(user_id)).first()
    if not user:
        raise HTTPException(status_code=401, detail="User not found")

    # Restricted roles check
    university_id = None
    if user.role_id in [2, 3]:
        university_id = user.university_id

    # University stats
    if university_id:
        total_universities = 1
        active_universities = 1 if not user.university.is_archived else 0
        deactivated_universities = 1 if user.university.is_archived else 0
    else:
        total_universities = db.query(University).count()
        active_universities = db.query(University).filter(University.is_archived == False).count()
        deactivated_universities = db.query(University).filter(University.is_archived == True).count()

    # Trend data (Last 12 months)
    now = datetime.now()
    twelve_months_ago = now - timedelta(days=365)

    # User activity trend (Logins)
    activity_query = db.query(AuditLog.created_at).filter(
        AuditLog.created_at >= twelve_months_ago,
        AuditLog.action == "LOGIN"
    )
    
    course_query = db.query(Courses.created_at).filter(
        Courses.created_at >= twelve_months_ago,
        Courses.is_deleted == False
    )
    
    if university_id:
        activity_query = activity_query.join(User, AuditLog.user_id == User.id).filter(User.university_id == university_id)
        course_query = course_query.join(User, Courses.user_id == User.id).filter(User.university_id == university_id)
        
    activity_trends = activity_query.all()
    course_trends = course_query.all()

    # Map month names
    month_names = {
        "01": "January", "02": "February", "03": "March", "04": "April",
        "05": "May", "06": "June", "07": "July", "08": "August",
        "09": "September", "10": "October", "11": "November", "12": "December"
    }

    trends_map = {}
    for i in range(12):
        month_date = now - timedelta(days=30 * i)
        month_year = month_date.strftime("%Y-%m")
        month_name = month_names[month_date.strftime("%m")]
        trends_map[month_year] = {
            "month": month_name,
            "usage": 0,
            "reviewed": 0,
            "sort_key": month_year
        }

    for log in activity_trends:
        month_year = log.created_at.strftime("%Y-%m")
        if month_year in trends_map:
            trends_map[month_year]["usage"] += 1

    for course in course_trends:
        month_year = course.created_at.strftime("%Y-%m")
        if month_year in trends_map:
            trends_map[month_year]["reviewed"] += 1

    # Sort trends chronologically
    sorted_trends = [trends_map[k] for k in sorted(trends_map.keys())]

    # Expiration Alerts (Upcoming in 90 days)
    expirations = []
    from sqlalchemy import case, func, or_
    
    # Base query for active universities
    uni_query = db.query(University).filter(
        University.is_deleted == False,
        University.is_archived == False
    )

    # Apply search filter
    if search:
        uni_query = uni_query.filter(
            University.institution_name.ilike(f"%{search}%")
        )

    all_active_unis = uni_query.all()

    # Get all credit stats for active universities
    uni_ids = [u.id for u in all_active_unis]
    credit_stats = {}
    if uni_ids:
        stats_query = db.query(
            UserCourseLog.university_id,
            func.coalesce(
                func.sum(case((UserCourseLog.type == "Credit", UserCourseLog.number_of_course), else_=0)), 0
            ).label("total"),
            func.coalesce(
                func.sum(case((UserCourseLog.type == "Debit", UserCourseLog.number_of_course), else_=0)), 0
            ).label("consumed"),
        ).filter(
            UserCourseLog.university_id.in_(uni_ids)
        ).group_by(UserCourseLog.university_id).all()

        for uid, total, consumed in stats_query:
            credit_stats[uid] = {"available": int(total - consumed)}

    for uni in all_active_unis:
        remaining_days = None
        if uni.validity:
            delta = uni.validity - now.date()
            remaining_days = delta.days
        
        stats = credit_stats.get(uni.id, {"available": 0})
        available_credits = stats["available"]

        # Only include if remaining days <= 890 (Requirement updated by user)
        if remaining_days is not None and remaining_days <= 890:
            expirations.append({
                "id": uni.id,
                "school": uni.institution_name,
                "start_date": uni.subscription_date.strftime("%m/%d/%Y") if uni.subscription_date else "N/A",
                "end_date": uni.validity.strftime("%m/%d/%Y") if uni.validity else "N/A",
                "remaining_days": remaining_days,
                "credits": available_credits,
                "client_category": uni.client_category
            })

    # Sort expirations
    reverse = (sort_order == "desc")
    if sort_by in ["remaining_days", "credits", "school", "start_date", "end_date"]:
        expirations.sort(key=lambda x: x[sort_by], reverse=reverse)
    else:
        expirations.sort(key=lambda x: x["remaining_days"], reverse=reverse)

    # Manual Pagination for the list
    total_expirations = len(expirations)
    start_idx = (page - 1) * limit
    end_idx = start_idx + limit
    paginated_expirations = expirations[start_idx:end_idx]

    return {
        "count": {
            "user": db.query(User).filter(User.university_id == university_id).count() if university_id else db.query(User).count(),
            "university": total_universities,
            "active_university": active_universities,
            "deactivated_university": deactivated_universities,
            "course": db.query(Courses).join(User, Courses.user_id == User.id).filter(User.university_id == university_id).count() if university_id else db.query(Courses).count(),
        },
        "trends": sorted_trends,
        "expirations": {
            "data": paginated_expirations,
            "total": total_expirations,
            "page": page,
            "limit": limit,
            "total_pages": (total_expirations + limit - 1) // limit if limit > 0 else 1
        },
        "message": "Dashboard retrieved successfully"
    }


# =========================
# FORGOT PASSWORD
# =========================

@router.post("/forgot-password")
def forgot_password(
    payload: ForgotPasswordRequest,
    db: Session = Depends(get_db)
):
    """
    Accepts an email address, generates a password-reset token,
    stores it on the user record, and sends a reset link via AWS SES.
    Always returns a generic success to prevent user enumeration.
    """
    email = payload.email.strip().lower()
    user = db.query(User).filter(User.email == email).first()

    if user:
        # Generate a cryptographically secure token (URL-safe, 64 chars)
        raw_token = secrets.token_urlsafe(48)

        user.reset_token = raw_token
        user.reset_token_expires = datetime.utcnow() + timedelta(hours=1)
        db.commit()

        # Send email — still return success even if SES fails
        send_password_reset_email(
            recipient_email=user.email,
            reset_token=raw_token,
            user_name=user.name or user.email
        )

    return {
        "message": "If an account with that email exists, a password reset link has been sent.",
        "status_code": 200
    }


# =========================
# RESET PASSWORD
# =========================

@router.post("/reset-password")
def reset_password(
    payload: ResetPasswordRequest,
    db: Session = Depends(get_db)
):
    """
    Validates the reset token and updates the user's password.
    """
    token = payload.token.strip()
    new_password = payload.new_password.strip()

    if not token:
        raise HTTPException(status_code=400, detail="Reset token is required")
    if not new_password or len(new_password) < 8:
        raise HTTPException(status_code=400, detail="Password must be at least 8 characters")

    # Look up user by raw token
    user = db.query(User).filter(User.reset_token == token).first()

    if not user:
        raise HTTPException(status_code=400, detail="Invalid or expired reset token")

    if not user.reset_token_expires or datetime.utcnow() > user.reset_token_expires:
        user.reset_token = None
        user.reset_token_expires = None
        db.commit()
        raise HTTPException(status_code=400, detail="Reset token has expired. Please request a new one.")

    # Update password and clear token
    user.password_hash = get_password_hash(new_password)
    user.reset_token = None
    user.reset_token_expires = None
    user.updated_at = datetime.utcnow()
    db.commit()

    return {
        "message": "Password has been reset successfully. You can now log in with your new password.",
        "status_code": 200
    }