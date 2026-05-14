import re
import io
from typing import Optional
from fastapi import APIRouter, Depends, Form, Query,  UploadFile, File, HTTPException, status, Request
from sqlalchemy import distinct, func, case, or_
from sqlalchemy.orm import Session, joinedload
from fastapi.responses import JSONResponse, FileResponse
from fastapi.encoders import jsonable_encoder
from fastapi.security import OAuth2PasswordRequestForm,HTTPBearer, HTTPAuthorizationCredentials
from core.security import verify_password, get_password_hash, create_access_token, verify_token
from datetime import datetime, timezone
from core.config import settings
from db.session import get_db
from db_config.models import User, UserPermission  # Replace with actual import
from db.schemas.user import Token, LoginRequest, UserResponse, UserCreate, UserUpdate  # Replace with actual import
from services.audit_log import record_audit_log
from jose import jwt, JWTError
from fastapi import  File, UploadFile
import os
from db_config.models import UserCourseLog
from db_config.models import Courses
import pandas as pd
import numpy as np

from db_config.models import Role
from db_config.models import University
from services.notification_service import addNotification
from services.email_service import send_welcome_email
import secrets
import string

router = APIRouter()
security = HTTPBearer()

EMAIL_REGEX = r'^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$'

@router.get("/")
async def get_active_users(
    pageNo: int = 1,
    recordsPerPage: int = 10,
    search: Optional[str] = None,
    sort_by: str = "id",
    sort_order: str = "asc",
    role_id: Optional[int] = Query(None),
    role_ids: Optional[str] = Query(None),
    user_status: str = "all",
    university_id: Optional[int] = Query(None),
    platform_id: Optional[int] = Query(None),
    archived: Optional[bool] = Query(None),
    db: Session = Depends(get_db),
    credentials: HTTPAuthorizationCredentials = Depends(security)):
    """
    Retrieve a paginated list of users filtered by university_id/platform_id.
    Each user's total credited/debited courses are aggregated individually.
    """
    #  Verify token
    token = credentials.credentials
    user_id = verify_token(token)
    current_user = db.query(User).filter(User.id == user_id).first()
    if not current_user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid user token")

    # Determine effective institution filter
    # Use university_id if provided, otherwise platform_id (backward compatibility)
    effective_uni_id = None
    try:
        if university_id is not None and int(university_id) > 0:
            effective_uni_id = int(university_id)
        elif platform_id is not None and int(platform_id) > 0:
            effective_uni_id = int(platform_id)
    except (ValueError, TypeError):
        effective_uni_id = None

    # Restricted roles check
    # Only Super Admin (1) and Publisher Admin (4) can filter all institutions.
    # All other roles are restricted to their own university.
    is_global_admin = current_user.role_id in [1, 4]
    if not is_global_admin:
        effective_uni_id = current_user.university_id

    #  Base Query
    db_query = db.query(User).options(
        joinedload(User.role), 
        joinedload(User.university),
        joinedload(User.creator),
        joinedload(User.modifier),
        joinedload(User.user_permissions)
    )

    #  Apply Filters consistently to both queries
    def apply_filters(query):
        # Institution filter
        if effective_uni_id is not None:
            # We filter directly on the Column to avoid join overhead if not needed, 
            # but ensure it's precisely the User's university_id field.
            query = query.filter(User.university_id == effective_uni_id)
        
        # Exclude other admin types if not needed in the main list
        # query = query.filter(User.role_id != 4)

        # User status (Active/Inactive)
        if user_status.lower() == "active":
            query = query.filter(User.is_active == True)
        elif user_status.lower() == "inactive":
            query = query.filter(User.is_active == False)

        # Role filter: Only School Admin (2) and Educator (3) by default
        if role_id is not None:
            query = query.filter(User.role_id == role_id)
        elif role_ids:
            try:
                ids = [int(rid.strip()) for rid in role_ids.split(",") if rid.strip()]
                if ids:
                    query = query.filter(User.role_id.in_(ids))
            except ValueError:
                pass
        else:
            # Default fallback for this endpoint: show roles 2 and 3
            query = query.filter(User.role_id.in_([2, 3]))

        # Search filter
        if search:
            query = query.filter(
                or_(
                    User.name.ilike(f"%{search}%"),
                    User.email.ilike(f"%{search}%"),
                    User.department.ilike(f"%{search}%")
                )
            )

        # Archive filter
        if archived is not None:
            query = query.filter(User.is_archived == archived)
        else:
            # If user_status is "archived", we show archived users
            if user_status.lower() == "archived":
                query = query.filter(User.is_archived == True)
            else:
                # Default: don't show archived users in active/inactive/all lists
                query = query.filter(User.is_archived == False)

        return query

    db_query = apply_filters(db_query)

    #  Total count (with all filters applied)
    total_query = db.query(func.count(User.id)).select_from(User)
    total_query = apply_filters(total_query)
    total_users = total_query.scalar() or 0

    #  Sorting
    sort_mapping = {
        "role": "role_id",
        "user_status": "is_active",
        "id": "id",
        "name": "name",
        "department": "department",
        "last_login": "last_login",
        "email": "email",
        "activation_date": "activation_date"
    }
    
    db_sort_field = sort_mapping.get(sort_by, sort_by)
    sort_column = getattr(User, db_sort_field, None)
    
    if not sort_column:
        # Fallback to ID if invalid sort field
        sort_column = User.id
        
    db_query = db_query.order_by(sort_column.asc() if sort_order == "asc" else sort_column.desc())

    #  Pagination
    offset = (pageNo - 1) * recordsPerPage
    paginated_users = db_query.offset(offset).limit(recordsPerPage).all()

    #  Get individual user course totals ONLY for the paginated users
    users_list = []
    if paginated_users:
        user_ids = [u.id for u in paginated_users]
        #  Get actual course counts from courses table
        course_counts = (
            db.query(Courses.user_id, func.count(Courses.id).label("count"))
            .filter(Courses.user_id.in_([str(uid) for uid in user_ids]))
            .group_by(Courses.user_id)
            .all()
        )
        course_counts_dict = {str(uid): count for uid, count in course_counts}

        user_totals = (
            db.query(
                UserCourseLog.user_id,
                func.sum(case((UserCourseLog.type == "Credit", UserCourseLog.number_of_course), else_=0)).label("total_credited_courses"),
                func.sum(case((UserCourseLog.type == "Debit", UserCourseLog.number_of_course), else_=0)).label("total_debited_courses")
            )
            .filter(UserCourseLog.user_id.in_(user_ids))
            .group_by(UserCourseLog.user_id)
            .all()
        )

        # Convert to dict for easy lookup, initializing for all users to ensure course counts show even without logs
        user_totals_dict = {
            uid: {
                "total_credited_courses": 0,
                "total_debited_courses": course_counts_dict.get(str(uid), 0)
            }
            for uid in user_ids
        }

        for uid, tc, td in user_totals:
            if uid in user_totals_dict:
                user_totals_dict[uid]["total_credited_courses"] = int(tc or 0)

        #  Prepare response list
        for u in paginated_users:
            up = u.user_permissions
            totals = user_totals_dict.get(u.id, {"total_credited_courses": 0, "total_debited_courses": 0})

            user_data = {
                "id": u.id,
                "name": u.name,
                "first_name": u.first_name,
                "last_name": u.last_name,
                "email": u.email,
                "phone_number": u.phone_number,
                "designation": u.designation,
                "department": u.department,
                "role_id": u.role_id,
                "university_id": u.university_id,
                "status": u.status,
                "is_active": u.is_active,
                "is_email_verified": u.is_email_verified,
                "is_phone_verified": u.is_phone_verified,
                "is_school_admin": u.is_school_admin,
                "is_archived": bool(u.is_archived),
                "assigned_credits": u.assigned_credits or 0,
                "educational_degree": u.educational_degree,
                "profile_picture": u.profile_picture,
                "subscription_date": u.subscription_date.isoformat() if u.subscription_date else None,
                "created_by": u.created_by,
                "modified_by": u.modified_by,
                "created_at": u.created_at.isoformat() if u.created_at else None,
                "updated_at": u.updated_at.isoformat() if u.updated_at else None,
                "last_login": u.last_login.strftime("%Y-%m-%d %H:%M:%S") if u.last_login else None,
                "activation_date": u.activation_date.strftime("%Y-%m-%d %H:%M:%S") if u.activation_date else None,
                "total_credited_courses": totals["total_credited_courses"],
                "total_debited_courses": totals["total_debited_courses"],
                "role": {"id": u.role.id, "name": u.role.name} if u.role else None,
                "university": {"id": u.university.id, "name": u.university.institution_name} if u.university else None,
                "creator": {"id": u.creator.id, "name": u.creator.name, "email": u.creator.email} if u.creator else None,
                "modifier": {"id": u.modifier.id, "name": u.modifier.name, "email": u.modifier.email} if u.modifier else None,
                "user_permissions": {
                    "user_mgmt_view": bool(up.user_mgmt_view),
                    "user_mgmt_create": bool(up.user_mgmt_create),
                    "user_mgmt_edit": bool(up.user_mgmt_edit),
                    "user_mgmt_delete": bool(up.user_mgmt_delete),
                    "user_mgmt_archive": bool(up.user_mgmt_archive),
                    "instructor_access_view": bool(up.instructor_access_view),
                    "instructor_access_create": bool(up.instructor_access_create),
                    "instructor_access_edit": bool(up.instructor_access_edit),
                    "instructor_access_delete": bool(up.instructor_access_delete),
                    "instructor_access_archive": bool(up.instructor_access_archive),
                    "reports_analytics_view": bool(up.reports_analytics_view),
                    "reports_analytics_create": bool(up.reports_analytics_create),
                    "reports_analytics_edit": bool(up.reports_analytics_edit),
                    "reports_analytics_delete": bool(up.reports_analytics_delete),
                    "reports_analytics_archive": bool(up.reports_analytics_archive),
                    "course_mgmt_view": bool(up.course_mgmt_view),
                    "course_mgmt_create": bool(up.course_mgmt_create),
                    "course_mgmt_edit": bool(up.course_mgmt_edit),
                    "course_mgmt_delete": bool(up.course_mgmt_delete),
                    "course_mgmt_archive": bool(up.course_mgmt_archive),
                    "institution_mgmt_view": bool(up.institution_mgmt_view),
                    "institution_mgmt_create": bool(up.institution_mgmt_create),
                    "institution_mgmt_edit": bool(up.institution_mgmt_edit),
                    "institution_mgmt_delete": bool(up.institution_mgmt_delete),
                    "staff_mgmt_view": bool(up.staff_mgmt_view),
                    "staff_mgmt_create": bool(up.staff_mgmt_create),
                    "staff_mgmt_edit": bool(up.staff_mgmt_edit),
                    "staff_mgmt_delete": bool(up.staff_mgmt_delete),
                    "activity_logs_view": bool(up.activity_logs_view),
                    "activity_logs_create": bool(up.activity_logs_create),
                    "activity_logs_edit": bool(up.activity_logs_edit),
                    "activity_logs_delete": bool(up.activity_logs_delete),
                    "reboot_view": bool(up.reboot_view),
                    "reboot_create": bool(up.reboot_create),
                    "reboot_edit": bool(up.reboot_edit),
                    "reboot_delete": bool(up.reboot_delete),
                } if up else None,
            }
            users_list.append(user_data)

    #  Response with pagination
    response_data = {
        "users": users_list,
        "total_count": total_users,
        "page_no": pageNo,
        "records_per_page": recordsPerPage,
        "total_pages": (total_users + recordsPerPage - 1) // recordsPerPage if recordsPerPage > 0 else 1,
        "status_code": status.HTTP_200_OK,
        "message": "Users retrieved successfully"
    }

    return JSONResponse(content=response_data, status_code=status.HTTP_200_OK)



@router.post("/create", response_model=UserCreate)
async def create_user(
    user: UserCreate,
    req: Request,
    db: Session = Depends(get_db), 
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """
    Create a new user.
    """
    token = credentials.credentials
    user_id_raw = verify_token(token)
    user_id = int(user_id_raw) if user_id_raw else None

    current_user = db.query(User).filter(User.id == user_id).first()
    if not current_user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid user token")
    
    #  Restricted roles check
    if current_user.role_id in [2, 3]:
        if user.university_id != current_user.university_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN, 
                detail="You can only create users for your own institution"
            )
    try:
        user_data = user.dict()
        
        # ── System Generated Password ──
        generated_password = None
        if not user_data.get('password'):
            # Generate a secure random password (12 characters)
            alphabet = string.ascii_letters + string.digits + "!@#$%^&*"
            generated_password = ''.join(secrets.choice(alphabet) for i in range(12))
            user_data['password'] = generated_password
        # ────────────────────────────────

        required_fields = [
            'name', 'email', 'password', 'role_id','university_id',
            'phone_number', 'department'
        ]

        print(user_data,"=================990sd809f8s0d9f")
        user_data['created_at'] = datetime.now(timezone.utc)
        user_data['updated_at'] = datetime.now(timezone.utc)
        user_data['created_by'] = user_id
        user_data['modified_by'] = user_id
        user_data['password_hash'] = get_password_hash(user_data['password'])
        
        # Institution Code check logic should go here but user didn't request for user code

        if not re.match(EMAIL_REGEX, user_data['email']):
            return JSONResponse(
                status_code=status.HTTP_400_BAD_REQUEST,
                content={
                    "status": status.HTTP_400_BAD_REQUEST,
                    "message": "Email: Invalid value."
                }
            )

        # ✅ Check if email already exists
        email_exists = db.query(User).filter(User.email == user_data['email']).first()
        if email_exists:
            return JSONResponse(
                status_code=status.HTTP_400_BAD_REQUEST,
                content={
                    "status": status.HTTP_400_BAD_REQUEST,
                    "message": "Email already exists. Please use a different email."
                }
            )
            
        for field in required_fields:
            # ✅ Optional for Publisher Admin (Role 4)
            if user_data.get('role_id') == 4 and field in ['university_id', 'department']:
                continue

            if field not in user_data or not user_data[field]:
                filed_name = field.replace('_', ' ').capitalize()
                return JSONResponse(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    content={
                        "status": status.HTTP_400_BAD_REQUEST,
                        "message": f"{filed_name} is required."
                    }
                )
        # Map permissions dict to individual columns
        permissions_raw = user_data.get('permissions')
        up_data = {}
        if permissions_raw:
            # Map userManagement
            if 'userManagement' in permissions_raw:
                p = permissions_raw['userManagement']
                up_data['user_mgmt_create'] = p[0]
                up_data['user_mgmt_edit'] = p[1]
                up_data['user_mgmt_view'] = p[2]
                up_data['user_mgmt_delete'] = p[3]
                if len(p) > 4: up_data['user_mgmt_archive'] = p[4]
            
            # Map viewInstructors
            if 'viewInstructors' in permissions_raw:
                p = permissions_raw['viewInstructors']
                up_data['instructor_access_create'] = p[0]
                up_data['instructor_access_edit'] = p[1]
                up_data['instructor_access_view'] = p[2]
                up_data['instructor_access_delete'] = p[3]
                if len(p) > 4: up_data['instructor_access_archive'] = p[4]

            # Map reportsAnalytics
            if 'reportsAnalytics' in permissions_raw:
                p = permissions_raw['reportsAnalytics']
                up_data['reports_analytics_create'] = p[0]
                up_data['reports_analytics_edit'] = p[1]
                up_data['reports_analytics_view'] = p[2]
                up_data['reports_analytics_delete'] = p[3]
                if len(p) > 4: up_data['reports_analytics_archive'] = p[4]

            # Map courseManagement
            if 'courseManagement' in permissions_raw:
                p = permissions_raw['courseManagement']
                up_data['course_mgmt_create'] = p[0]
                up_data['course_mgmt_edit'] = p[1]
                up_data['course_mgmt_view'] = p[2]
                up_data['course_mgmt_delete'] = p[3]
                if len(p) > 4: up_data['course_mgmt_archive'] = p[4]

            # Map institutionManagement
            if 'institutionManagement' in permissions_raw:
                p = permissions_raw['institutionManagement']
                up_data['institution_mgmt_create'] = p[0]
                up_data['institution_mgmt_edit'] = p[1]
                up_data['institution_mgmt_view'] = p[2]
                up_data['institution_mgmt_delete'] = p[3]

            # Map staffManagement (sync with instructor_access for compatibility)
            if 'staffManagement' in permissions_raw:
                p = permissions_raw['staffManagement']
                up_data['staff_mgmt_create'] = p[0]
                up_data['staff_mgmt_edit'] = p[1]
                up_data['staff_mgmt_view'] = p[2]
                up_data['staff_mgmt_delete'] = p[3]
                # Sync with instructor_access columns
                up_data['instructor_access_create'] = p[0]
                up_data['instructor_access_edit'] = p[1]
                up_data['instructor_access_view'] = p[2]
                up_data['instructor_access_delete'] = p[3]

            # Map activityLogs
            if 'activityLogs' in permissions_raw:
                p = permissions_raw['activityLogs']
                up_data['activity_logs_create'] = p[0]
                up_data['activity_logs_edit'] = p[1]
                up_data['activity_logs_view'] = p[2]
                up_data['activity_logs_delete'] = p[3]

            # Map reboot
            if 'reboot' in permissions_raw:
                p = permissions_raw['reboot']
                up_data['reboot_create'] = p[0]
                up_data['reboot_edit'] = p[1]
                up_data['reboot_view'] = p[2]
                up_data['reboot_delete'] = p[3]

        # Handle subscription_date
        sub_date_str = user_data.get('subscription_date')
        if sub_date_str and sub_date_str != "string":
            try:
                user_data['subscription_date'] = datetime.strptime(sub_date_str, "%Y-%m-%d").date()
            except ValueError:
                user_data['subscription_date'] = None

        del user_data['password']
        if 'permissions' in user_data:
            del user_data['permissions']

        # ✅ Credit Check for School Admin (Role 2) and Instructor (Role 3)
        credits_to_assign = user_data.get('assigned_credits', 0)
        if user_data.get('role_id') in [2, 3]:
            uni_id = user_data.get('university_id')
            if uni_id:
                # Calculate available credits from UserCourseLog table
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
                    UserCourseLog.university_id == uni_id,
                    UserCourseLog.user_id == None
                ).first()

                total_credits = int(stats.total) if stats else 0
                consumed_credits = int(stats.consumed) if stats else 0
                available_in_uni = total_credits - consumed_credits

                if credits_to_assign > 0 and available_in_uni < credits_to_assign:
                    return JSONResponse(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        content={
                            "status": status.HTTP_400_BAD_REQUEST,
                            "message": f"University has not enough credits to assign. Available: {available_in_uni}"
                        }
                    )
        
        new_user = User(**user_data)
        
        # ✅ Publisher Admin (Role 4) is created as active by default
        if new_user.role_id == 4:
            new_user.is_active = True
            new_user.status = "active"
            new_user.activation_date = datetime.now(timezone.utc)
        else:
            new_user.is_active = False
            new_user.status = "inactive"

        if up_data:
            new_user.user_permissions = UserPermission(**up_data)
        db.add(new_user)
        db.commit()
        db.refresh(new_user)

        # ✅ Create Credit Log if credits were assigned
        if credits_to_assign > 0:
            log = UserCourseLog(
                user_id=new_user.id,
                university_id=None,
                number_of_course=credits_to_assign,
                type="Credit",
                reason="Initial assignment on registration"
            )
            db.add(log)
            
            log_uni = UserCourseLog(
                user_id=None,
                university_id=new_user.university_id,
                number_of_course=credits_to_assign,
                type="Debit",
                reason=f"Initial assignment to {new_user.name}"
            )
            db.add(log_uni)
            db.commit()

            # Notifications
            addNotification(db, new_user.id, new_user.university_id, f"Welcome! You have been assigned {credits_to_assign} course credits.", "credit")
            addNotification(db, user_id, new_user.university_id, f"Successfully created user {new_user.name} with {credits_to_assign} credits.", "credit")

        # Audit Log
        record_audit_log(db, user_id, "CREATE_USER", "users", new_user.id, request=req)
        
        # ✅ Send Welcome Email if password was generated
        if generated_password:
            send_welcome_email(
                recipient_email=new_user.email,
                password=generated_password,
                user_name=new_user.name or new_user.email
            )

        return JSONResponse(
            content={
                'user': jsonable_encoder(UserResponse.from_orm(new_user)),
                'status_code': status.HTTP_201_CREATED,
                'message': 'User created successfully'
            }, 
            status_code=status.HTTP_201_CREATED
        )
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Something went wrong: {str(e)}")

@router.get("/view/{user_id}", response_model=UserResponse)
async def get_user_by_id(
    user_id: int,
    db: Session = Depends(get_db), 
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """
    Retrieve a user by ID.
    """
    token = credentials.credentials
    current_user_id_raw = verify_token(token)
    current_user_id = int(current_user_id_raw) if current_user_id_raw else None

    current_user = db.query(User).filter(User.id == current_user_id).first()
    if not current_user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid user token")
    
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    
    # ✅ Restricted roles check
    if current_user.role_id in [2, 3]:
        if user.university_id != current_user.university_id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied to this user's data")
    
    # Manually build response to avoid circular reference
    # (User → University → creator/modifier → User → ...)
    up = user.user_permissions
    user_data = {
        "id": user.id,
        "name": user.name,
        "first_name": user.first_name,
        "last_name": user.last_name,
        "email": user.email,
        "phone_number": user.phone_number,
        "designation": user.designation,
        "department": user.department,
        "role_id": user.role_id,
        "university_id": user.university_id,
        "role": {"id": user.role.id, "name": user.role.name} if user.role else None,
        "university": {"id": user.university.id, "name": user.university.institution_name} if user.university else None,
        "status": user.status,
        "is_active": user.is_active,
        "is_email_verified": user.is_email_verified,
        "is_phone_verified": user.is_phone_verified,
        "is_school_admin": user.is_school_admin,
        "assigned_credits": user.assigned_credits or 0,
        "educational_degree": user.educational_degree,
        "profile_picture": user.profile_picture,
        "subscription_date": user.subscription_date.isoformat() if user.subscription_date else None,
        "user_permissions": {
            "user_mgmt_view": bool(up.user_mgmt_view),
            "user_mgmt_create": bool(up.user_mgmt_create),
            "user_mgmt_edit": bool(up.user_mgmt_edit),
            "user_mgmt_delete": bool(up.user_mgmt_delete),
            "user_mgmt_archive": bool(up.user_mgmt_archive),
            "instructor_access_view": bool(up.instructor_access_view),
            "instructor_access_create": bool(up.instructor_access_create),
            "instructor_access_edit": bool(up.instructor_access_edit),
            "instructor_access_delete": bool(up.instructor_access_delete),
            "instructor_access_archive": bool(up.instructor_access_archive),
            "reports_analytics_view": bool(up.reports_analytics_view),
            "reports_analytics_create": bool(up.reports_analytics_create),
            "reports_analytics_edit": bool(up.reports_analytics_edit),
            "reports_analytics_delete": bool(up.reports_analytics_delete),
            "reports_analytics_archive": bool(up.reports_analytics_archive),
            "course_mgmt_view": bool(up.course_mgmt_view),
            "course_mgmt_create": bool(up.course_mgmt_create),
            "course_mgmt_edit": bool(up.course_mgmt_edit),
            "course_mgmt_delete": bool(up.course_mgmt_delete),
            "course_mgmt_archive": bool(up.course_mgmt_archive),
            "institution_mgmt_view": bool(up.institution_mgmt_view),
            "institution_mgmt_create": bool(up.institution_mgmt_create),
            "institution_mgmt_edit": bool(up.institution_mgmt_edit),
            "institution_mgmt_delete": bool(up.institution_mgmt_delete),
            "staff_mgmt_view": bool(up.staff_mgmt_view),
            "staff_mgmt_create": bool(up.staff_mgmt_create),
            "staff_mgmt_edit": bool(up.staff_mgmt_edit),
            "staff_mgmt_delete": bool(up.staff_mgmt_delete),
            "activity_logs_view": bool(up.activity_logs_view),
            "activity_logs_create": bool(up.activity_logs_create),
            "activity_logs_edit": bool(up.activity_logs_edit),
            "activity_logs_delete": bool(up.activity_logs_delete),
            "reboot_view": bool(up.reboot_view),
            "reboot_create": bool(up.reboot_create),
            "reboot_edit": bool(up.reboot_edit),
            "reboot_delete": bool(up.reboot_delete),
        } if up else None,
        "created_by": user.created_by,
        "modified_by": user.modified_by,
        "creator": {"id": user.creator.id, "name": user.creator.name, "email": user.creator.email} if user.creator else None,
        "modifier": {"id": user.modifier.id, "name": user.modifier.name, "email": user.modifier.email} if user.modifier else None,
        "created_at": user.created_at.isoformat() if user.created_at else None,
        "updated_at": user.updated_at.isoformat() if user.updated_at else None,
        "last_login": user.last_login.isoformat() if user.last_login else None,
    }

    return JSONResponse(
        content={
            'user': user_data,
            'status_code': status.HTTP_200_OK,
            'message': 'User retrieved successfully'
        }, 
        status_code=status.HTTP_200_OK
    )
@router.put("/change-status/{user_id}/{user_status}", response_model=UserResponse)
async def change_user_status(
    user_id: int,
    user_status: str,
    db: Session = Depends(get_db), 
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    token = credentials.credentials
    current_user_id_raw = verify_token(token)
    current_user_id = int(current_user_id_raw) if current_user_id_raw else None

    current_user = db.query(User).filter(User.id == current_user_id).first()
    if not current_user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid user token")
    
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    
    if user_status == "active":
        user.is_active = True
        user.activation_date = datetime.now(timezone.utc)
    elif user_status == "inactive":
        user.is_active = False
        user.activation_date = None
    else:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid status")
    
    # ✅ Restricted roles check
    if current_user.role_id in [2, 3]:
        if user.university_id != current_user.university_id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    
    user.modified_by = current_user_id
    db.commit()
    return JSONResponse(
        content={
            'status_code': status.HTTP_200_OK,
            'message': 'User status updated successfully'
        }, 
        status_code=status.HTTP_200_OK
    )


@router.put("/update/{user_id}", response_model=UserResponse)
async def update_user(
    user_id: int,
    user: UserUpdate,
    db: Session = Depends(get_db), 
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """
    Update a user's details.
    """
    token = credentials.credentials
    current_user_id_raw = verify_token(token)
    current_user_id = int(current_user_id_raw) if current_user_id_raw else None

    current_user = db.query(User).filter(User.id == current_user_id).first()
    if not current_user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid user token")
    
    existing_user = db.query(User).filter(User.id == user_id).first()
    if not existing_user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    
    # ✅ Restricted roles check
    if current_user.role_id in [2, 3]:
        if existing_user.university_id != current_user.university_id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
        # Prevent changing university_id to something else
        if user.university_id and user.university_id != current_user.university_id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You cannot move users to another institution")
    
    try:
        # ✅ Check if email is already taken by another user
        if user.email:
            email_check = db.query(User).filter(User.email == user.email, User.id != user_id).first()
            if email_check:
                return JSONResponse(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    content={
                        "status": status.HTTP_400_BAD_REQUEST,
                        "message": "Email already exists. Please use a different email."
                    }
                )
            existing_user.email = user.email

        if user.name is not None:
             existing_user.name = user.name
        
        if user.designation is not None:
            existing_user.designation = user.designation
            
        if user.university_id is not None:
            existing_user.university_id = user.university_id
        
        if user.password:
            existing_user.password_hash = get_password_hash(user.password)
            
        if user.is_active is not None:
            existing_user.is_active = user.is_active
            
        if user.role_id is not None:
            existing_user.role_id = user.role_id
            
        if user.phone_number is not None:
            existing_user.phone_number = user.phone_number
            
        if user.department is not None:
            existing_user.department = user.department
            
        if user.educational_degree is not None:
            existing_user.educational_degree = user.educational_degree

        if user.subscription_date is not None:
            try:
                existing_user.subscription_date = datetime.strptime(user.subscription_date, "%Y-%m-%d").date()
            except ValueError:
                existing_user.subscription_date = None

        if user.assigned_credits is not None:
            if user.assigned_credits < 0:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Assigned credits cannot be negative.")
            
            old_credits = existing_user.assigned_credits or 0
            existing_user.assigned_credits = user.assigned_credits
            
            if user.assigned_credits != old_credits:
                msg = f"Your assigned credits have been updated from {old_credits} to {user.assigned_credits}."
                addNotification(db, existing_user.id, existing_user.university_id, msg, "credit")

        if user.last_login is not None:
            existing_user.last_login = user.last_login

        if user.is_school_admin is not None:
            existing_user.is_school_admin = user.is_school_admin

        existing_user.updated_at = datetime.now(timezone.utc)
        existing_user.modified_by = current_user_id

        # Map permissions dict to individual columns
        if user.permissions:
            p_raw = user.permissions
            if not existing_user.user_permissions:
                existing_user.user_permissions = UserPermission()
            up = existing_user.user_permissions
            
            if 'userManagement' in p_raw:
                p = p_raw['userManagement']
                if len(p) >= 4:
                    up.user_mgmt_create = p[0]
                    up.user_mgmt_edit = p[1]
                    up.user_mgmt_view = p[2]
                    up.user_mgmt_delete = p[3]
            if 'viewInstructors' in p_raw:
                p = p_raw['viewInstructors']
                if len(p) >= 4:
                    up.instructor_access_create = p[0]
                    up.instructor_access_edit = p[1]
                    up.instructor_access_view = p[2]
                    up.instructor_access_delete = p[3]
            if 'reportsAnalytics' in p_raw:
                p = p_raw['reportsAnalytics']
                if len(p) >= 4:
                    up.reports_analytics_create = p[0]
                    up.reports_analytics_edit = p[1]
                    up.reports_analytics_view = p[2]
                    up.reports_analytics_delete = p[3]
            if 'courseManagement' in p_raw:
                p = p_raw['courseManagement']
                if len(p) >= 4:
                    up.course_mgmt_create = p[0]
                    up.course_mgmt_edit = p[1]
                    up.course_mgmt_view = p[2]
                    up.course_mgmt_delete = p[3]
            if 'institutionManagement' in p_raw:
                p = p_raw['institutionManagement']
                if len(p) >= 4:
                    up.institution_mgmt_create = p[0]
                    up.institution_mgmt_edit = p[1]
                    up.institution_mgmt_view = p[2]
                    up.institution_mgmt_delete = p[3]
            if 'staffManagement' in p_raw:
                p = p_raw['staffManagement']
                if len(p) >= 4:
                    up.staff_mgmt_create = p[0]
                    up.staff_mgmt_edit = p[1]
                    up.staff_mgmt_view = p[2]
                    up.staff_mgmt_delete = p[3]
                    # Compatibility sync
                    up.instructor_access_create = p[0]
                    up.instructor_access_edit = p[1]
                    up.instructor_access_view = p[2]
                    up.instructor_access_delete = p[3]
            if 'activityLogs' in p_raw:
                p = p_raw['activityLogs']
                if len(p) >= 4:
                    up.activity_logs_create = p[0]
                    up.activity_logs_edit = p[1]
                    up.activity_logs_view = p[2]
                    up.activity_logs_delete = p[3]
            if 'reboot' in p_raw:
                p = p_raw['reboot']
                if len(p) >= 4:
                    up.reboot_create = p[0]
                    up.reboot_edit = p[1]
                    up.reboot_view = p[2]
                    up.reboot_delete = p[3]
        db.commit()
        db.refresh(existing_user)
        return JSONResponse(
            content={
                'user': jsonable_encoder(UserResponse.from_orm(existing_user)),
                'status_code': status.HTTP_200_OK,
                'message': 'User updated successfully'
            }, 
            status_code=status.HTTP_200_OK
        )
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Something went wrong: {str(e)}")

@router.delete("/delete/{user_id}", response_model=UserResponse)
async def delete_user(
    user_id: int,
    db: Session = Depends(get_db), 
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """
    Delete a user by ID.
    """
    token = credentials.credentials
    current_user_id_raw = verify_token(token)
    current_user_id = int(current_user_id_raw) if current_user_id_raw else None

    current_user = db.query(User).filter(User.id == current_user_id).first()
    if not current_user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid user token")
    
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    
    db.delete(user)
    db.commit()
    
    return JSONResponse(
        content={
            'status_code': status.HTTP_200_OK,
            'message': 'User deleted successfully'
        }, 
        status_code=status.HTTP_200_OK
    )

@router.put("/switch-role/{new_role_id}")
async def switch_user_role(
    new_role_id: int,
    db: Session = Depends(get_db), 
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """
    Switch the current user's role if they are authorized as school admin.
    """
    token = credentials.credentials
    user_id_raw = verify_token(token)
    user_id = int(user_id_raw) if user_id_raw else None

    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid user token")
    
    # Only allow switching if explicitly authorized
    if not user.is_school_admin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized for school administrative roles")
    
    # Only allow switching between 2 (School Admin) and 3 (Instructor)
    if new_role_id not in [2, 3]:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid role switch target")

    user.role_id = new_role_id
    user.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(user)

    return JSONResponse(
        content={
            "user": {
                "id": user.id,
                "name": user.name,
                "email": user.email,
                "role_id": user.role_id,
                "is_school_admin": user.is_school_admin
            },
            "status_code": status.HTTP_200_OK,
            "message": f"Successfully switched to {user.role.name}"
        },
        status_code=status.HTTP_200_OK
    )

@router.put("/archive/{user_id}")
async def archive_user(
    user_id: int,
    archived: bool,
    req: Request,
    db: Session = Depends(get_db),
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """
    Archive or Restore a user.
    """
    token = credentials.credentials
    current_user_id_raw = verify_token(token)
    current_user_id = int(current_user_id_raw) if current_user_id_raw else None

    current_user = db.query(User).filter(User.id == current_user_id).first()
    if not current_user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid user token")
    
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    
    # Permission check (only admins can archive)
    if current_user.role_id not in [1, 2, 4]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to archive users")

    # If role_id 2 (School Admin), can only archive users in their university
    if current_user.role_id == 2 and user.university_id != current_user.university_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

    user.is_archived = archived
    # When archiving, we might also want to set is_active to False
    if archived:
        user.is_active = False
        user.status = "inactive"
    else:
        # When restoring, we don't automatically activate? 
        # Usually restore means they are available in the main list again.
        user.status = "active"
        user.is_active = True

    user.modified_by = current_user_id
    user.updated_at = datetime.now(timezone.utc)
    
    db.commit()

    # Audit Log
    action = "ARCHIVE_USER" if archived else "RESTORE_USER"
    record_audit_log(db, current_user_id, action, "users", user_id, request=req)

    return JSONResponse(
        content={
            "status_code": status.HTTP_200_OK,
            "message": f"User {'archived' if archived else 'restored'} successfully"
        },
        status_code=status.HTTP_200_OK
    )


@router.post("/upload/")
async def upload_file(
    file: UploadFile = File(...),
    type: str = Form(...)
):
    """
    Uploads a single file and saves it to the local directory with timestamp.
    """
    MAX_FILE_SIZE = 2 * 1024 * 1024  # 2 MB
    ALLOWED_EXTENSIONS = ["jpg", "jpeg", "png", "svg"]

    try:
        # Validate type
        if type not in ["profile", "logo"]:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid file type")
        
        # Validate file extension
        ext = file.filename.split('.')[-1].lower()
        if ext not in ALLOWED_EXTENSIONS:
            return JSONResponse(
                status_code=status.HTTP_400_BAD_REQUEST, 
                content={
                     "status":status.HTTP_400_BAD_REQUEST,
                    "message": f"Invalid file extension. Allowed: {', '.join(ALLOWED_EXTENSIONS)}"
                }
            )

        # Read file content
        
        contents = await file.read()

        # Validate file size
        if len(contents) > MAX_FILE_SIZE:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST,
                                detail="File size exceeds 2MB limit.")

     

        # Ensure directories exist
        upload_dir = f"uploads/{type}"
        os.makedirs(upload_dir, exist_ok=True)

        # Read file content
        # contents = await file.read()
        # print(f"Uploaded file: {file.filename}")

        # Add timestamp to filename
        timestamp = datetime.now(timezone.utc).strftime("%Y%m%d%H%M%S")
        new_filename = f"{timestamp}_{file.filename}"
        file_path = os.path.join(upload_dir, new_filename)

        # Save file
        with open(file_path, "wb") as f:
            f.write(contents)

        return JSONResponse(
            {"filename": 'uploads/'+type+"/"+new_filename, "message": "File uploaded successfully ✅"},
            status_code=status.HTTP_200_OK
        )

    except Exception as e:
        return JSONResponse({"error": str(e)}, status_code=500)




UPLOAD_DIR = "uploads/excel"
os.makedirs(UPLOAD_DIR, exist_ok=True)

EMAIL_REGEX = r"^[\w\.-]+@[\w\.-]+\.\w+$"

@router.post("/upload-excel")
async def upload_excel(
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    """
    Upload Excel file (.xls or .xlsx), validate all rows first.
    If all rows are valid → insert all records.
    If any row has error → return all errors, no insertion happens.
    """
    try:
        # ✅ Validate file extension
        if not file.filename.lower().endswith((".xls", ".xlsx")):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid file format. Only .xls or .xlsx allowed."
            )

        # ✅ Save temporarily
        timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
        file_path = os.path.join(UPLOAD_DIR, f"{timestamp}_{file.filename}")

        with open(file_path, "wb") as f:
            f.write(await file.read())

        # ✅ Read Excel using pandas
        try:
            df = pd.read_excel(file_path)
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Unable to read Excel file: {str(e)}"
            )

        df = df.replace([np.nan, np.inf, -np.inf], None)

        # ✅ Required fields
        required_fields = [
            'name', 'email', 'password', 'role',
            'phone_number', 'activation_date', 'educational_degree',
            'department', 'subscription_package', 'subscription_start_date',
            'subscription_end_date', 'subscription_status', 'subscription_renewal_date'
        ]

        # ✅ Check if all required columns exist
        missing_cols = [col for col in required_fields if col not in df.columns]
        if missing_cols:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Missing columns in Excel: {', '.join(missing_cols)}"
            )

        errors = []
        valid_users = []

        # ✅ Validate each row
        for index, row in df.iterrows():
            row_number = index + 2  # Excel header + 1
            user_data = {col: row[col] for col in required_fields}
            row_errors = []

            # ✅ Required field validation
            for field in required_fields:
                if not user_data[field]:
                    row_errors.append(f"{field.replace('_', ' ').capitalize()} is required.")

            # ✅ Email validation
            if user_data.get("email"):
                if not re.match(EMAIL_REGEX, str(user_data["email"])):
                    row_errors.append(f"Invalid email format: {user_data['email']}")
                else:
                    email_exists = db.query(User).filter(User.email == user_data["email"]).first()
                    if email_exists:
                        row_errors.append(f"Email already exists: {user_data['email']}")

            # ✅ Role validation
            role_data = None
            if user_data.get("role"):
                role_data = db.query(Role).filter(Role.name == user_data["role"]).first()
                if not role_data:
                    row_errors.append(f"Invalid role: {user_data['role']}")
            else:
                row_errors.append("Role is required.")

            # ✅ University validation
            university_data = None
      

            # ✅ Append row errors or valid data
            if row_errors:
                errors.append({
                    "row": row_number,
                    "errors": row_errors
                })
            else:
                user_data["role_id"] = role_data.id
                user_data["university_id"] = university_data.id
                valid_users.append(user_data)

        # ❌ If any errors → return them and stop insertion
        if errors:
            return JSONResponse(
                content={
                    "status": "error",
                    "message": "Validation failed. Please fix the errors before re-uploading.",
                    "total_rows": len(df),
                    "failed_rows": len(errors),
                    "errors": errors
                },
                status_code=status.HTTP_400_BAD_REQUEST,
            )

        # ✅ Insert all valid users
        for user_data in valid_users:
            try:
                new_user = User(
                    name=user_data["name"],
                    email=user_data["email"],
                    password_hash=get_password_hash(str(user_data["password"])),
                    phone_number=user_data["phone_number"],
                    role_id=user_data["role_id"],
                    university_id=user_data["university_id"],
                    activation_date=user_data["activation_date"],
                    educational_degree=user_data["educational_degree"],
                    department=user_data["department"],
                    subscription_package=user_data["subscription_package"],
                    subscription_start_date=user_data["subscription_start_date"],
                    subscription_end_date=user_data["subscription_end_date"],
                    subscription_status=user_data["subscription_status"],
                    subscription_renewal_date=user_data["subscription_renewal_date"],
                    is_active=True,
                    created_at=datetime.now(timezone.utc),
                    updated_at=datetime.now(timezone.utc)
                )
                db.add(new_user)
            except Exception as e:
                errors.append({
                    "row": row_number,
                    "errors": [f"Database error: {str(e)}"]
                })

        # ✅ Final commit
        if errors:
            db.rollback()
            return JSONResponse(
                content={
                    "status": "error",
                    "message": "Some rows failed to insert.",
                    "errors": errors
                },
                status_code=status.HTTP_400_BAD_REQUEST,
            )

        db.commit()

        return JSONResponse(
            content={
                "status": "success",
                "message": f"{len(valid_users)} users imported successfully.",
                "inserted_users": [u["email"] for u in valid_users],
            },
            status_code=status.HTTP_200_OK,
        )

    except HTTPException as e:
        raise e
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Internal server error: {str(e)}"
        )
@router.get("/download-sample")
async def download_sample():
    file_path = "static/sample_user.csv"
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Sample file not found")
    return FileResponse(file_path, media_type='text/csv', filename="sample_user.csv")

@router.post("/bulk-upload")
async def bulk_user_upload(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """
    Bulk User Upload from CSV.
    Headers: Name, Institution, Designation, Department, Email, System, Role, Credits, Course, Package, Validity, Subscription Period
    """
    print("Bulk User Upload", file.filename)
    # Verify token
    token = credentials.credentials
    user_id = verify_token(token)
    current_user = db.query(User).filter(User.id == user_id).first()
    if not current_user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid user token")

    if not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only CSV files are allowed")

    try:
        contents = await file.read()
        print("Bulk User Upload", contents)

        df = pd.read_csv(io.BytesIO(contents))
        df = df.replace([np.nan, np.inf, -np.inf], None)

        required_headers = [
            "Name", "Institution", "Designation", "Department", "Email", 
            "System Role", "Credits", "Course Package Validity", "Subscription Period"
        ]
        print("Bulk User Upload", df)

        # Check headers
        missing_headers = [h for h in required_headers if h not in df.columns]
        if missing_headers:
            raise HTTPException(status_code=400, detail=f"Missing column(s): {', '.join(missing_headers)}")
        print("Bulk User missing_headers", missing_headers)

        results = []
        for index, row in df.iterrows():
            row_num = index + 2
            errors = []
            
            # Simple required field check for core user fields
            for field in ["Name", "Email", "Institution", "System Role"]:
                if not row[field]:
                    errors.append(f"{field} is missing")

            if errors:
                results.append({"row": row_num, "status": "error", "errors": errors})
                continue

            # Lookups
            university = db.query(University).filter(University.institution_name.ilike(row["Institution"])).first()
            if not university:
                errors.append(f"Institution '{row['Institution']}' not found")

            # platform = db.query(LMSPlatform).filter(or_(
            #     LMSPlatform.tenant_name.ilike(row["System"]),
            #     LMSPlatform.issuer.ilike(row["System"])
            # )).first()
            # if not platform:
            #     errors.append(f"System '{row['System']}' not found")

            role = db.query(Role).filter(Role.name.ilike(row["System Role"].lower())).first()
            if not role:
                errors.append(f"Role '{row['System Role']}' not found")

            if errors:
                results.append({"row": row_num, "status": "error", "errors": errors, "email": row["Email"]})
                continue

            # Role ID mapping for credits logic if needed
            # In this app, we create/update user and handle credits

            try:
                user = db.query(User).filter(User.email == row["Email"]).first()
                if user:
                    # Update existing user
                    user.name = row["Name"]
                    user.designation = row["Designation"]
                    user.department = row["Department"]
                    user.university_id = university.id
                    user.role_id = role.id
                    user.is_active = True
                    user.updated_at = datetime.now(timezone.utc)
                else:
                    # Create new user
                    user = User(
                        name=row["Name"],
                        email=row["Email"],
                        password_hash=get_password_hash("Welcome@123"), # Default password
                        designation=row["Designation"],
                        department=row["Department"],
                        university_id=university.id,
                        
                        role_id=role.id,
                        is_active=True,
                        created_at=datetime.now(timezone.utc),
                        updated_at=datetime.now(timezone.utc)
                    )
                    db.add(user)
                    db.flush() # Get user.id

                # Handle Credits & Course Log
                credits = 0
                try:
                    credits = max(0, int(row["Credits"])) if row["Credits"] else 0
                except (ValueError, TypeError):
                    pass

                if credits > 0:
                    old_credits = user.assigned_credits or 0
                    user.assigned_credits = old_credits + credits
                    msg = f"You have been assigned {credits} new credits via bulk upload. Total: {user.assigned_credits}."
                    addNotification(db, user.id, university.id, msg, "credit")
                    # Create Course Log
                    log = UserCourseLog(
                        user_id=user.id,
                        university_id=university.id,
                        number_of_course=credits,
                        type="Credit"
                    )
                    db.add(log)

               
                
                if row["Course Package Validity"]:
                    try:
                        # Expecting format like '1 year' or date. For now just set if it looks like date
                        # If it's a date string, handle it. If it's '1 year', we might need logic.
                        # Mapping to model: Column(Date)
                        university.validity = datetime.strptime(row["Course Package Validity"], "%Y-%m-%d").date()
                    except (ValueError, TypeError):
                        pass

                if row["Subscription Period"]:
                    # Expecting format '2026-06-12 to 2027-06-11' or just start date
                    try:
                        start_date_str = row["Subscription Period"].split(" to ")[0]
                        university.subscription_date = datetime.strptime(start_date_str, "%Y-%m-%d").date()
                    except (ValueError, TypeError, IndexError):
                        pass

                db.commit()
                results.append({"row": row_num, "status": "success", "email": row["Email"]})

            except Exception as e:
                db.rollback()
                results.append({"row": row_num, "status": "error", "errors": [str(e)], "email": row["Email"]})

        success_count = len([r for r in results if r["status"] == "success"])
        return {
            "status": "partial_success" if success_count < len(results) else "success",
            "message": f"Processed {len(results)} rows. {success_count} succeeded.",
            "results": results,
            "success_count": success_count,
            "total_count": len(results)
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/impersonate/{target_user_id}")
async def impersonate_user(
    target_user_id: int,
    req: Request,
    db: Session = Depends(get_db), 
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """
    Impersonate an Educator (Role 3). 
    Available to Super Admins (Role 1) and Publisher Admins (Role 4).
    """
    token = credentials.credentials
    admin_id_raw = verify_token(token)
    admin_id = int(admin_id_raw) if admin_id_raw else None

    # 1. Fetch Requesting Admin (Role 1 or 4)
    admin = db.query(User).filter(User.id == admin_id).first()
    if not admin or admin.role_id not in [1, 4]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, 
            detail="Only Super Administrators and Publisher Administrators can impersonate users"
        )
    
    # 2. Fetch Target Educator
    educator = db.query(User).filter(User.id == target_user_id).first()
    if not educator:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, 
            detail="Educator not found"
        )
    
    if educator.role_id != 3:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, 
            detail="You can only impersonate Educators"
        )
    
    if not educator.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, 
            detail="Cannot impersonate an inactive user"
        )

    # 3. Generate Impersonation Token
    # Metadata used in the frontend to show who is doing it
    impersonation_data = {
        "sub": str(educator.id),
        "impersonator_id": admin.id,
        "is_impersonated": True,
        "impersonator_name": admin.name
    }
    
    access_token = create_access_token(data=impersonation_data)
    
    # 4. Audit Log
    record_audit_log(
        db, 
        admin.id, 
        "IMPERSONATE_EDUCATOR", 
        "users", 
        educator.id, 
        changes={"educator_name": educator.name, "educator_email": educator.email},
        request=req
    )

    return JSONResponse(
        content={
            "access_token": access_token,
            "token_type": "bearer",
            "educator_name": educator.name,
            "status_code": status.HTTP_200_OK,
            "message": f"Successfully impersonating {educator.name}"
        },
        status_code=status.HTTP_200_OK
    )
