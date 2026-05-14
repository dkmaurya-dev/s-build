from sqlalchemy.orm import Session
from db_config.models import AuditLog
from fastapi import Request
import json

def record_audit_log(
    db: Session,
    user_id: int,
    action: str,
    resource: str = None,
    resource_id: int = None,
    changes: dict = None,
    request: Request = None,
    university_id: int = None,
    reboot_for_device: bool = False,
    reboot_for_activity: bool = False
):
    """
    Standard utility to record an audit log entry.
    """
    ip_address = None
    user_agent = None
    
    if request:
        ip_address = request.client.host
        user_agent = request.headers.get("user-agent")

    log_entry = AuditLog(
        user_id=user_id,
        university_id=university_id,
        action=action,
        resource=resource,
        resource_id=resource_id,
        changes=changes,
        ip_address=ip_address,
        user_agent=user_agent,
        reboot_for_device=reboot_for_device,
        reboot_for_activity=reboot_for_activity
    )
    
    db.add(log_entry)
    db.commit()
    db.refresh(log_entry)
    return log_entry
