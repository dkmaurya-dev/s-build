from pydantic import BaseModel, Field
from datetime import datetime

# Base schema (common fields)
class UserCourseLogBase(BaseModel):
    user_id: int | None = None
    number_of_course: int
    university_id: int


# Schema for creating a log
class UserCourseLogCreate(UserCourseLogBase):
    pass


# Schema for updating a log
class UserCourseLogUpdate(BaseModel):
    number_of_course: int


# Schema for returning log
class UserCourseLogResponse(UserCourseLogBase):
    id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True  # For ORM compatibility

class CreditManagementRequest(BaseModel):
    amount: int = Field(..., gt=0, description="Amount of credits to add or deduct. Must be greater than 0.")
    action: str # "add" or "deduct"
    reason: str = Field(..., min_length=1, description="Reason for the credit adjustment is mandatory.")
