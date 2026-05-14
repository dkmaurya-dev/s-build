from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session
from db.session import get_db
import db.schemas.reboot as schemas
from db_config.models import RebootRequest, User, University, AuditLog, Courses
from services.audit_log import record_audit_log
from core.security import verify_token
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from services.email_service import send_reboot_approval_email
from services.notification_service import addNotification
from datetime import datetime, timedelta

security = HTTPBearer()
router = APIRouter()

@router.post("")
def create_reboot_request(
    request: schemas.RebootRequestCreate,
    req: Request,
    db: Session = Depends(get_db),
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    user_id_raw = verify_token(credentials.credentials)
    user = db.query(User).filter(User.id == int(user_id_raw)).first() if user_id_raw else None
    if not user:
        raise HTTPException(status_code=401, detail="Unauthorized")
        
    user_id = user.id
    
    # Only School Admin (Role 2) can request a reboot now as per new requirement
    if user.role_id != 2:
        raise HTTPException(status_code=403, detail="Only School Administrators can submit reboot requests.")
    
    if request.university_id != user.university_id:
        raise HTTPException(status_code=403, detail="You can only request reboot for your own institution.")

    new_request = RebootRequest(
        university_id=request.university_id,
        user_id=user_id,
        request_message=request.request_message,
        report_name=request.report_name,
        status="pending",
        scheduled_at=datetime.utcnow() + timedelta(days=14)
    )
    
    db.add(new_request)
    db.commit()
    db.refresh(new_request)
    
    # Audit Log
    record_audit_log(db, user_id, "CREATE_REBOOT_REQUEST", "reboot_requests", new_request.id, request=req)
    
    # Get Institution Details
    uni = db.query(University).filter(University.id == request.university_id).first()
    uni_name = uni.institution_name if uni else "Institution"

    # Notify Super Admin (role 1) and Publisher Admin (role 4)
    target_admins = db.query(User).filter(
        User.role_id.in_([1, 4]),
        User.is_active == True
    ).all()
    
    admins_to_email = set([u.email for u in target_admins])

    for email_addr in admins_to_email:
        if email_addr:
            send_reboot_approval_email(email_addr, uni_name, request.report_name or "Audit Report")

    # Notifications
    msg = f"New reboot request for {uni_name} from {user.name} ({request.report_name or 'Audit Report'})"
    for admin in target_admins:
        addNotification(db, admin.id, request.university_id, msg, "system")

    return {
        "status": 200,
        "message": "Reboot request has been successfully submitted. Approval emails have been sent to Admins.",
        "data": {
            "id": new_request.id,
            "university_id": new_request.university_id,
            "status": new_request.status,
            "created_at": new_request.created_at
        }
    }

@router.post("/{reboot_id}/approve")
def approve_reboot_request(
    reboot_id: int,
    req: Request,
    db: Session = Depends(get_db),
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    user_id_raw = verify_token(credentials.credentials)
    user = db.query(User).filter(User.id == int(user_id_raw)).first()
    if not user:
        raise HTTPException(status_code=401, detail="Unauthorized")
        
    user_id = user.id
    reboot_req = db.query(RebootRequest).filter(RebootRequest.id == reboot_id).first()

    if not reboot_req:
        raise HTTPException(status_code=404, detail="Reboot Request not found")

    if reboot_req.status != "pending":
        raise HTTPException(status_code=400, detail="Reboot Request already processed")

    # Determine caller role
    if user.role_id == 4:
        # Publisher admins (role 4) check
        is_global_admin = user.role_id in [1, 4]
        if not is_global_admin and reboot_req.university_id != user.university_id:
             raise HTTPException(status_code=403, detail="Access denied")
        reboot_req.publisher_admin_approved_by = user.id
        reboot_req.publisher_admin_approved_at = datetime.utcnow()
    elif user.is_school_admin or user.role_id == 2:
        # School admins (role 2) check
        is_global_admin = user.role_id in [1, 4]
        if not is_global_admin and reboot_req.university_id != user.university_id:
             raise HTTPException(status_code=403, detail="Access denied")
        reboot_req.school_admin_approved_by = user.id
        reboot_req.school_admin_approved_at = datetime.utcnow()
    else:
        raise HTTPException(status_code=403, detail="You do not have permission to approve this request.")

    db.commit()

    # Check if BOTH have approved
    if reboot_req.status == "approved":
        record_audit_log(db, user_id, "APPROVE_REBOOT_REQUEST_FULL", "reboot_requests", reboot_req.id, request=req)
        
        # Notify Global Admins (role_id 1 or 4)
        global_admins = db.query(User).filter(User.role_id.in_([1, 4]), User.is_active == True).all()
        uni = db.query(University).filter(University.id == reboot_req.university_id).first()
        uni_name = uni.institution_name if uni else "Institution"
        msg = f"Reboot request for {uni_name} has been fully approved and is ready for execution."
        for ga in global_admins:
            addNotification(db, ga.id, reboot_req.university_id, msg, "system")
            
    else:
        record_audit_log(db, user_id, "APPROVE_REBOOT_REQUEST_PARTIAL", "reboot_requests", reboot_req.id, request=req)
        
        # Notify the other party if needed? 
        # For now, just notifying requester that it's partially approved
        if reboot_req.user_id:
             msg = f"Your reboot request for {reboot_req.report_name} has been partially approved."
             addNotification(db, reboot_req.user_id, reboot_req.university_id, msg, "system")

    db.commit()
    db.refresh(reboot_req)

    return {
        "status": 200,
        "message": "Reboot request approval logged successfully.",
        "data": {
            "status": reboot_req.status,
            "school_approved": bool(reboot_req.school_admin_approved_at),
            "publisher_approved": bool(reboot_req.publisher_admin_approved_at)
        }
    }

@router.post("/{reboot_id}/execute", response_model=schemas.RebootExecuteResponse)
def execute_reboot(
    reboot_id: int,
    req: Request,
    db: Session = Depends(get_db),
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """
    Super Admin only. Deletes audit_log rows for the university
    from the last 7 days filtered by reboot_type:
      - 'device'   → rows where reboot_for_device = True
      - 'activity' → rows where reboot_for_activity = True
    Requires both school admin and publisher admin approval.
    """
    user_id_raw = verify_token(credentials.credentials)
    user = db.query(User).filter(User.id == int(user_id_raw)).first() if user_id_raw else None
    if not user:
        raise HTTPException(status_code=401, detail="Unauthorized")

    # Global Admin only (role_id 1 or 4)
    if user.role_id not in [1, 4]:
        raise HTTPException(
            status_code=403,
            detail="Only Global Admins can execute a reboot."
        )

    reboot_req = db.query(RebootRequest).filter(RebootRequest.id == reboot_id).first()
    if not reboot_req:
        raise HTTPException(status_code=404, detail="Reboot Request not found")

    if reboot_req.status == "completed":
        raise HTTPException(status_code=400, detail="Reboot Request has already been executed.")
    
    # Status no longer needs to be "approved" as School Admin requests are direct

    # Build base query — last 7 days for this university
    cutoff = datetime.utcnow() - timedelta(days=14)
    base_filter = [
        AuditLog.university_id == reboot_req.university_id,
        AuditLog.created_at >= cutoff
    ]


    # Derive reboot target from report_name (case-insensitive)
    report_name_lower = (reboot_req.report_name or "").lower()
    rows_marked = 0
    courses_marked = 0

    # Course base filter (last 7 days, same university, not already rebooted)
    course_base_filter = [
        Courses.university_id == reboot_req.university_id,
        Courses.created_at >= cutoff,
        Courses.is_rebooted == False
    ]

    if report_name_lower == "all":
        # Soft-mark both audit log flags
        rows_marked = db.query(AuditLog).filter(*base_filter).update(
            {AuditLog.reboot_for_device: True, AuditLog.reboot_for_activity: True},
            synchronize_session=False
        )
        # Soft-mark courses
        courses_marked = db.query(Courses).filter(*course_base_filter).update(
            {Courses.is_rebooted: True},
            synchronize_session=False
        )
        resolved_type = "all"

    elif report_name_lower == "user_activity":
        rows_marked = db.query(AuditLog).filter(*base_filter).update(
            {AuditLog.reboot_for_activity: True},
            synchronize_session=False
        )
        resolved_type = "user_activity"

    elif report_name_lower == "license_usage":
        rows_marked = db.query(AuditLog).filter(*base_filter).update(
            {AuditLog.reboot_for_device: True},
            synchronize_session=False
        )
        resolved_type = "license_usage"

    elif report_name_lower == "course_generation":
        courses_marked = db.query(Courses).filter(*course_base_filter).update(
            {Courses.is_rebooted: True},
            synchronize_session=False
        )
        resolved_type = "course_generation"

    else:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot determine reboot type from report_name '{reboot_req.report_name}'. "
                   f"Expected 'user_activity', 'license_usage', 'course_generation', or 'all'."
        )

    # Mark reboot request as completed
    reboot_req.status = "completed"
    reboot_req.rebooted_by = user.id
    reboot_req.rebooted_at = datetime.utcnow()

    # Record audit trail
    record_audit_log(
        db,
        user_id=user.id,
        action="EXECUTE_REBOOT_MARK",
        resource="reboot_requests",
        resource_id=reboot_req.id,
        changes={
            "university_id": reboot_req.university_id,
            "resolved_type": resolved_type,
            "report_name": reboot_req.report_name,
            "audit_rows_marked": rows_marked,
            "courses_marked": courses_marked,
            "cutoff_date": cutoff.isoformat()
        },
        university_id=reboot_req.university_id,
        request=req
    )

    db.commit()

    return {
        "status": 200,
        "message": (
            f"Reboot executed for university {reboot_req.university_id}. "
            f"{rows_marked} audit log row(s) and {courses_marked} course(s) marked as rebooted."
        ),
        "rows_marked": rows_marked,
        "courses_marked": courses_marked,
        "university_id": reboot_req.university_id,
        "resolved_type": resolved_type
    }


@router.get("")
def get_reboot_requests(
    db: Session = Depends(get_db),
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    user_id_raw = verify_token(credentials.credentials)
    if not user_id_raw:
        raise HTTPException(status_code=401, detail="Unauthorized")

    # Fetch requesting user to check role
    user = db.query(User).filter(User.id == int(user_id_raw)).first()
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
        
    query = db.query(RebootRequest)
    
    # Restricted roles check
    is_global_admin = user.role_id in [1, 4]
    if not is_global_admin:
        query = query.filter(RebootRequest.university_id == user.university_id)
        
    requests = query.all()
    
    response_data = []
    for r in requests:
        response_data.append({
            "id": r.id,
            "university_id": r.university_id,
            "institution_name": r.university.institution_name if r.university else "N/A",
            "report_name": r.report_name,
            "status": r.status,
            "requested_by_name": r.requester.name if r.requester else "N/A",
            "rebooted_by_name": r.rebooter.name if r.rebooter else "N/A",
            "created_at": r.created_at,
            "scheduled_at": r.scheduled_at,
            "rebooted_at": r.rebooted_at
        })
        
    return response_data
