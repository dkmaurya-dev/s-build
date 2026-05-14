from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import JSONResponse
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from core.security import verify_token
from db.session import get_db
from db_config.models import SubscriptionLog, User, University
from db.schemas.subscription_log import SubscriptionLogResponse
from fastapi.encoders import jsonable_encoder

router = APIRouter()
security = HTTPBearer()

@router.get("/{university_id}", response_model=list[SubscriptionLogResponse])
async def get_subscription_history(
    university_id: int,
    db: Session = Depends(get_db),
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """
    Retrieve the subscription history log for a specific university.
    """
    token = credentials.credentials
    user_id_raw = verify_token(token)
    if not user_id_raw:
        raise HTTPException(status_code=401, detail="Invalid token")
    
    current_user = db.query(User).filter(User.id == int(user_id_raw)).first()
    if not current_user:
        raise HTTPException(status_code=401, detail="User not found")

    # Access control: restricted roles can only see their own university history
    is_global_admin = current_user.role_id in [1, 4]
    if not is_global_admin and university_id != current_user.university_id:
        raise HTTPException(status_code=403, detail="Access denied")

    logs = (
        db.query(SubscriptionLog)
        .filter(SubscriptionLog.university_id == university_id)
        .order_by(SubscriptionLog.created_at.desc())
        .all()
    )

    history = []
    for log in logs:
        log_dict = jsonable_encoder(SubscriptionLogResponse.from_orm(log))
        log_dict["user_name"] = log.user.name if log.user else "System"
        history.append(log_dict)

    return JSONResponse(
        content={
            "history": history,
            "status_code": 200,
            "message": "Subscription history retrieved successfully"
        },
        status_code=200
    )
