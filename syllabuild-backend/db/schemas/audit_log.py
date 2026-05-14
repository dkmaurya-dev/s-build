from typing import Optional, List
from datetime import datetime
from pydantic import BaseModel

class AuditLogResponse(BaseModel):
    id: int
    user_id: Optional[int]
    university_id: Optional[int] = None
    action: str
    resource: Optional[str]
    resource_id: Optional[int]
    changes: Optional[dict]
    ip_address: Optional[str]
    user_agent: Optional[str]
    user_name: Optional[str] = None
    reboot_for_device: bool = False
    reboot_for_activity: bool = False
    created_at: datetime

    class Config:
        from_attributes = True

class AuditLogPaginatedResponse(BaseModel):
    total: int
    page: int
    size: int
    logs: List[AuditLogResponse]
