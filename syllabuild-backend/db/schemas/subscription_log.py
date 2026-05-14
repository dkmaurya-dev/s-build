from pydantic import BaseModel
from datetime import date, datetime
from typing import Optional

class SubscriptionLogBase(BaseModel):
    university_id: int
    user_id: Optional[int] = None
    old_subscription_date: Optional[date] = None
    new_subscription_date: Optional[date] = None
    old_validity: Optional[date] = None
    new_validity: Optional[date] = None
    subscription_period: Optional[str] = None
    action: Optional[str] = None

class SubscriptionLogCreate(SubscriptionLogBase):
    pass

class SubscriptionLogResponse(SubscriptionLogBase):
    id: int
    created_at: datetime
    user_name: Optional[str] = None

    class Config:
        from_attributes = True
