import re
from fastapi import APIRouter, Depends, HTTPException, status, Request
from services.audit_log import record_audit_log
from fastapi.responses import JSONResponse
from fastapi.security import HTTPAuthorizationCredentials,HTTPBearer
from sqlalchemy import func, case
from sqlalchemy.orm import Session
from core.security import verify_token
from db_config.models import UserCourseLog
from db_config.models import User
from db.schemas.user_course_log import UserCourseLogCreate, UserCourseLogUpdate, UserCourseLogResponse, CreditManagementRequest
from db.session import get_db
from fastapi.encoders import jsonable_encoder
from services.notification_service import addNotification
from db_config.models import University
from datetime import datetime, timezone


router = APIRouter()
security = HTTPBearer()


@router.get("/my-credits")
async def get_my_credits(
    db: Session = Depends(get_db),
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """
    Get the current user's credit info: assigned_credits and full transaction history.
    """
    token = credentials.credentials
    user_id = verify_token(token)

    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid user token")

    # Fetch all credit/debit logs for this user ordered by newest first
    logs = (
        db.query(UserCourseLog)
        .filter(UserCourseLog.user_id == user_id)
        .order_by(UserCourseLog.created_at.asc())
        .all()
    )

    history = [
        {
            "id": log.id,
            "type": log.type,          # "Credit" or "Debit"
            "amount": log.number_of_course,
            "date": log.created_at.isoformat() if log.created_at else None,
        }
        for log in logs
    ]

    # Compute remaining balance = assigned_credits (already adjusted on every transaction)
    return JSONResponse(
        content={
            "status_code": 200,
            "assigned_credits": user.assigned_credits or 0,
            "history": history,
            "message": "Credit info retrieved successfully"
        },
        status_code=200
    )


@router.post("/user-course-logs", response_model=UserCourseLogResponse)
async def create_user_course_log(
    user_course_log: UserCourseLogCreate,
    db: Session = Depends(get_db), 
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """
    Create a new user course log.
    """
    token = credentials.credentials
    user_id = verify_token(token)

    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid user token")

    # user_course_log.user_id = user_id
    # db_user_course_log = db.query(UserCourseLog).filter(UserCourseLog.user_id == user_id).first()
    # if db_user_course_log:
    #     raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="User course log already exists")

    db_user_course_log = UserCourseLog(   
    user_id=None,
    university_id=user_course_log.university_id,
    number_of_course=user_course_log.number_of_course,
    type="Credit"
    )
    
    db_user_course_log.type = "Credit"
    db.add(db_user_course_log)
    db.commit()
    db.refresh(db_user_course_log)
    # Notification
    uni = db.query(University).filter(University.id == user_course_log.university_id).first()
    msg = f"New credits alert: {uni.institution_name} has  {user_course_log.number_of_course} credits added."
    addNotification(db, user_id, user_course_log.university_id, msg, "credit")
    return JSONResponse(
        content={
            'user_course_log': jsonable_encoder(UserCourseLogResponse.from_orm(db_user_course_log)),
            'status_code': status.HTTP_201_CREATED,
            'message': 'User course log created successfully'
        }, 
        status_code=status.HTTP_201_CREATED
    )

@router.get("/user-course-logs/{university_id}", response_model=UserCourseLogResponse)
async def get_user_course_log_by_id(
    university_id: int,
    db: Session = Depends(get_db), 
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """
    Retrieve a user course log by ID.
    """
    user_id_raw = verify_token(credentials.credentials)
    user = db.query(User).filter(User.id == int(user_id_raw)).first() if user_id_raw else None
    if not user:
        raise HTTPException(status_code=401, detail="Unauthorized")
        
    # Restricted roles check
    is_global_admin = user.role_id in [1, 4]
    if not is_global_admin and university_id != user.university_id:
        raise HTTPException(status_code=403, detail="Access denied")

    user_course_log = db.query(UserCourseLog).filter(UserCourseLog.university_id == university_id).order_by(UserCourseLog.id.desc()).all()
    if not user_course_log:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User course log not found")
    print(jsonable_encoder(user_course_log),"user_course_log")
    return JSONResponse(
        content={
            'user_course_log': jsonable_encoder(user_course_log),
            'status_code': status.HTTP_200_OK,
            'message': 'User course log retrieved successfully'
        }, 
        status_code=status.HTTP_200_OK
    )

@router.put("/user-course-logs/{user_course_log_id}", response_model=UserCourseLogResponse)    
async def update_user_course_log(
    user_course_log_id: int,
    user_course_log: UserCourseLogUpdate,
    db: Session = Depends(get_db), 
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """
    Update a user course log.
    """
    token = credentials.credentials
    user_id = verify_token(token)

    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid user token")
    
    user_course_log = db.query(UserCourseLog).filter(UserCourseLog.id == user_course_log_id).first()
    if not user_course_log:
        raise HTTPException(status_code=404, detail="User course log not found")
        
    # Restricted roles check
    is_global_admin = user.role_id in [1, 4]
    if not is_global_admin and user_course_log.university_id != user.university_id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    try:
        user_course_log.number_of_course = user_course_log.number_of_course
        db.commit()
        db.refresh(user_course_log)
        return JSONResponse(
            content={
                'user_course_log': jsonable_encoder(UserCourseLogResponse.from_orm(user_course_log)),
                'status_code': status.HTTP_200_OK,
                'message': 'User course log updated successfully'
                }, 
            status_code=status.HTTP_200_OK
        )    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Something went wrong: {str(e)}")

@router.post("/manage-credits/{user_id}")
async def manage_user_credits(
    user_id: int,
    request: CreditManagementRequest,
    req: Request,
    db: Session = Depends(get_db),
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """
    Assign or deduct credits for a user.
    Handles 'add' (Credit) and 'deduct' (Debit) scenarios.
    """
    token = credentials.credentials
    current_user_id = verify_token(token)
    
    current_user = db.query(User).filter(User.id == current_user_id).first()
    if not current_user:
        raise HTTPException(status_code=401, detail="Invalid token")

    target_user = db.query(User).filter(User.id == user_id).first()
    if not target_user:
        raise HTTPException(status_code=404, detail="User not found")

    university = db.query(University).filter(University.id == target_user.university_id).first()
    if not university:
        raise HTTPException(status_code=404, detail="User is not associated with any university")
        
    # Restricted roles check
    is_global_admin = current_user.role_id in [1, 4]
    if not is_global_admin and university.id != current_user.university_id:
        raise HTTPException(status_code=403, detail="Access denied")

    if request.action == "add":
        # Scenario 1 & 2: Check Institution available credits
        # Calculate available credits from UserCourseLog table (University Pool)
        # We look for logs where user_id is NULL to get the university's own balance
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
            UserCourseLog.university_id == university.id,
            UserCourseLog.user_id == None
        ).first()

        total_uni_credits = int(stats.total) if stats else 0
        consumed_uni_credits = int(stats.consumed) if stats else 0
        available_in_uni = total_uni_credits - consumed_uni_credits

        if request.amount > available_in_uni:
            # Scenario 2: Error
            return JSONResponse(
                status_code=400,
                content={
                    "status_code": 400,
                    "message": f"Sorry, the {university.institution_name} does not have enough credits. Please contact the client for additional subscription.",
                    "available": available_in_uni
                }
            )

        # 1. Update user credits and audit fields
        target_user.assigned_credits = (target_user.assigned_credits or 0) + request.amount
        target_user.modified_by = current_user_id
        target_user.updated_at = datetime.now(timezone.utc)
        
        # 2. Log Credit for user
        user_log = UserCourseLog(
            user_id=target_user.id,
            university_id=None,
            number_of_course=request.amount,
            type="Credit",
            reason=request.reason
        )
        db.add(user_log)

        # 3. Log Debit for University Pool
        uni_log = UserCourseLog(
            user_id=None,
            university_id=university.id,
            number_of_course=request.amount,
            type="Debit",
            reason=f"Assigned to {target_user.name}: {request.reason or ''}"
        )
        db.add(uni_log)
        
        # 4. Record System Audit Log
        record_audit_log(
            db, 
            user_id=current_user_id, 
            action="ADD_CREDITS", 
            resource="users", 
            resource_id=target_user.id,
            changes={"amount": request.amount, "reason": request.reason, "target_user": target_user.name},
            university_id=university.id,
            request=req
        )
        
        db.commit()
        
        # 5. Notifications
        addNotification(db, target_user.id, university.id, f"You have been assigned {request.amount} course credits.", "credit")
        addNotification(db, current_user_id, university.id, f"Successfully assigned {request.amount} credits to {target_user.name}.", "credit")
        
        return {
            "status_code": 200,
            "message": f"Successfully added {request.amount} credits to {target_user.name}.",
            "assigned_credits": target_user.assigned_credits
        }

    elif request.action == "deduct":
        # Scenario 3: Deduct credits
        current_assigned = target_user.assigned_credits or 0
        if request.amount > current_assigned:
            raise HTTPException(status_code=400, detail=f"User only has {current_assigned} credits assigned. Cannot deduct {request.amount}.")

        # 1. Update user credits and audit fields
        target_user.assigned_credits = current_assigned - request.amount
        target_user.modified_by = current_user_id
        target_user.updated_at = datetime.now(timezone.utc)
        
        # 2. Log Debit for user
        user_log = UserCourseLog(
            user_id=target_user.id,
            university_id=None,
            number_of_course=request.amount,
            type="Debit",
            reason=request.reason
        )
        db.add(user_log)

        # 3. Log Credit for University Pool (Returning credits)
        uni_log = UserCourseLog(
            user_id=None,
            university_id=university.id,
            number_of_course=request.amount,
            type="Credit",
            reason=f"Returned from {target_user.name}: {request.reason or ''}"
        )
        db.add(uni_log)
        
        # 4. Record System Audit Log
        record_audit_log(
            db, 
            user_id=current_user_id, 
            action="DEDUCT_CREDITS", 
            resource="users", 
            resource_id=target_user.id,
            changes={"amount": request.amount, "reason": request.reason, "target_user": target_user.name},
            university_id=university.id,
            request=req
        )
        
        db.commit()

        # 5. Notifications
        addNotification(db, target_user.id, university.id, f"{request.amount} course credits have been deducted from your account.", "credit")
        addNotification(db, current_user_id, university.id, f"Successfully deducted {request.amount} credits from {target_user.name}.", "credit")

        return {
            "status_code": 200,
            "message": f"{request.amount} credits were successfully deducted from {target_user.name} and are available for re-assignment to another instructor.",
            "assigned_credits": target_user.assigned_credits
        }

    else:
        raise HTTPException(status_code=400, detail="Invalid action. Use 'add' or 'deduct'.")