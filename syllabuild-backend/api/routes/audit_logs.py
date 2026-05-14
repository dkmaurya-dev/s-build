from typing import Optional
from fastapi import APIRouter, Depends, Query, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from sqlalchemy import desc
from db.session import get_db
from db_config.models import AuditLog, User
from db.schemas.audit_log import AuditLogPaginatedResponse
from core.security import verify_token
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
import io
import pandas as pd

router = APIRouter()
security = HTTPBearer()

@router.get("/", response_model=AuditLogPaginatedResponse)
async def get_audit_logs(
    page: int = Query(1, ge=1),
    size: int = Query(10, ge=1, le=100),
    user_id: Optional[int] = None,
    action: Optional[str] = None,
    resource: Optional[str] = None,
    db: Session = Depends(get_db),
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """
    Retrieve paginated audit logs with optional filters.
    """
    # Verify token
    token = credentials.credentials
    requesting_user_id = verify_token(token)
    if not requesting_user_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")

    # Fetch requesting user to check role
    user = db.query(User).filter(User.id == requesting_user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")

    query = db.query(AuditLog)

    # Exclude records soft-marked by a reboot execution
    query = query.filter(
        AuditLog.reboot_for_device == False,
        AuditLog.reboot_for_activity == False
    )

    # Apply role-based filtering
    is_global_admin = user.role_id in [1, 4]
    if user.role_id == 3:
        # Educators can only see their own logs
        query = query.filter(AuditLog.user_id == requesting_user_id)
    elif not is_global_admin:
        # Restricted admins can only see logs from their institution
        query = query.join(User, AuditLog.user_id == User.id).filter(User.university_id == user.university_id)
        if user_id:
            query = query.filter(AuditLog.user_id == user_id)
    elif user_id:
        # Global Admins can filter by specific user_id
        query = query.filter(AuditLog.user_id == user_id)

    if action:
        query = query.filter(AuditLog.action == action)
    if resource:
        query = query.filter(AuditLog.resource == resource)

    total = query.count()
    logs = query.order_by(desc(AuditLog.created_at)).offset((page - 1) * size).limit(size).all()

    return {
        "total": total,
        "page": page,
        "size": size,
        "logs": logs
    }

@router.get("/export")
async def export_audit_logs(
    user_id: Optional[int] = None,
    action: Optional[str] = None,
    resource: Optional[str] = None,
    db: Session = Depends(get_db),
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """
    Export all filtered audit logs to an Excel file.
    """
    # Verify token
    token = credentials.credentials
    requesting_user_id = verify_token(token)
    if not requesting_user_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")

    # Fetch requesting user to check role
    user = db.query(User).filter(User.id == requesting_user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")

    query = db.query(AuditLog)

    # Exclude records soft-marked by a reboot execution
    query = query.filter(
        AuditLog.reboot_for_device == False,
        AuditLog.reboot_for_activity == False
    )

    # Apply role-based filtering
    is_global_admin = user.role_id in [1, 4]
    if user.role_id == 3:
        # Educators can only see their own logs
        query = query.filter(AuditLog.user_id == requesting_user_id)
    elif not is_global_admin:
        # Restricted admins can only see logs from their institution
        query = query.join(User, AuditLog.user_id == User.id).filter(User.university_id == user.university_id)
        if user_id:
            query = query.filter(AuditLog.user_id == user_id)
    elif user_id:
        # Global Admins can filter by specific user_id
        query = query.filter(AuditLog.user_id == user_id)

    if action:
        query = query.filter(AuditLog.action == action)
    if resource:
        query = query.filter(AuditLog.resource == resource)

    logs = query.order_by(desc(AuditLog.created_at)).all()

    # Create list of dicts for pandas
    log_data = []
    for log in logs:
        log_data.append({
            "ID": log.id,
            "Action": log.action,
            "Resource": log.resource,
            "Resource ID": log.resource_id,
            "Username": log.user_name,
            "IP Address": log.ip_address,
            "Timestamp": log.created_at.strftime("%Y-%m-%d %H:%M:%S") if log.created_at else "N/A"
        })

    # Generate Excel
    df = pd.DataFrame(log_data)
    output = io.BytesIO()
    with pd.ExcelWriter(output, engine='openpyxl') as writer:
        df.to_excel(writer, index=False, sheet_name='Audit Logs')
    
    output.seek(0)
    
    headers = {
        'Content-Disposition': 'attachment; filename="audit_logs_report.xlsx"'
    }
    
    return StreamingResponse(
        output,
        media_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        headers=headers
    )
