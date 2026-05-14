from datetime import datetime
from pydantic import BaseModel
from typing import Optional

class RebootRequestBase(BaseModel):
    university_id: int
    request_message: Optional[str] = None
    report_name: Optional[str] = None

class RebootRequestCreate(RebootRequestBase):
    pass

class RebootRequestResponse(RebootRequestBase):
    id: int
    user_id: int
    status: str
    created_at: datetime
    school_admin_approved_at: Optional[datetime] = None
    school_admin_approved_by: Optional[int] = None
    publisher_admin_approved_at: Optional[datetime] = None
    publisher_admin_approved_by: Optional[int] = None

    class Config:
        from_attributes = True

class RebootExecuteResponse(BaseModel):
    status: int
    message: str
    rows_marked: int       # audit log rows soft-marked
    courses_marked: int    # course rows soft-marked
    university_id: int
    resolved_type: str     # 'user_activity', 'license_usage', 'course_generation', or 'all'
