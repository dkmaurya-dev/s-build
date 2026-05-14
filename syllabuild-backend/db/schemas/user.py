from typing import Optional
from datetime import datetime
from pydantic import BaseModel, EmailStr, Field, field_validator, field_serializer

from db.schemas.role import RoleOut
from db.schemas.university import UniversityOut


# =========================
# MINIMAL OUT SCHEMAS
# =========================

class UserMinimalOut(BaseModel):
    id: int
    name: Optional[str]
    email: EmailStr

    class Config:
        from_attributes = True


# =========================
# AUTH SCHEMAS
# =========================

class LoginRequest(BaseModel):
    email: EmailStr
    password: str
    university_id: Optional[int] = None


class Token(BaseModel):
    access_token: str
    token_type: str


# =========================
# USER CREATE/UPDATE SCHEMAS
# =========================

class UserCreate(BaseModel):
    name: Optional[str] = None
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    email: EmailStr
    password: Optional[str] = None
    phone_number: Optional[str] = None
    profile_picture: Optional[str] = None
    educational_degree: Optional[str] = None
    university_id: Optional[int] = None
    role_id: Optional[int] = None
    designation: Optional[str] = None
    department: Optional[str] = None
    subscription_date: Optional[str] = None
    assigned_credits: Optional[int] = Field(default=0, ge=0)
    permissions: Optional[dict] = None
    is_active: bool = True
    is_school_admin: bool = False

class UserUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[EmailStr] = None
    password: Optional[str] = None
    phone_number: Optional[str] = None
    profile_picture: Optional[str] = None
    educational_degree: Optional[str] = None
    university_id: Optional[int] = None
    role_id: Optional[int] = None
    designation: Optional[str] = None
    department: Optional[str] = None
    is_active: Optional[bool] = None
    last_login: Optional[datetime] = None
    subscription_date: Optional[str] = None
    permissions: Optional[dict] = None
    is_email_verified: bool = False
    is_phone_verified: bool = False
    is_school_admin: Optional[bool] = None

    assigned_credits: Optional[int] = Field(default=0, ge=0)

    @field_validator("*", mode="before")
    @classmethod
    def empty_string_to_none(cls, v):
        return None if v == "" else v


# =========================
# USER PROFILE UPDATE SCHEMA
# =========================

class UserProfileUpdate(BaseModel):
    designation: Optional[str] = None
    department: Optional[str] = None
    password: Optional[str] = None

    @field_validator("*", mode="before")
    @classmethod
    def empty_string_to_none(cls, v):
        return None if v == "" else v


# =========================
# USER PERMISSION SCHEMA
# =========================

class UserPermissionOut(BaseModel):
    user_mgmt_view: bool = False
    user_mgmt_create: bool = False
    user_mgmt_edit: bool = False
    user_mgmt_delete: bool = False
    user_mgmt_archive: bool = False

    instructor_access_view: bool = False
    instructor_access_create: bool = False
    instructor_access_edit: bool = False
    instructor_access_delete: bool = False
    instructor_access_archive: bool = False

    reports_analytics_view: bool = False
    reports_analytics_create: bool = False
    reports_analytics_edit: bool = False
    reports_analytics_delete: bool = False
    reports_analytics_archive: bool = False

    course_mgmt_view: bool = False
    course_mgmt_create: bool = False
    course_mgmt_edit: bool = False
    course_mgmt_delete: bool = False
    course_mgmt_archive: bool = False

    institution_mgmt_view: bool = False
    institution_mgmt_create: bool = False
    institution_mgmt_edit: bool = False
    institution_mgmt_delete: bool = False

    staff_mgmt_view: bool = False
    staff_mgmt_create: bool = False
    staff_mgmt_edit: bool = False
    staff_mgmt_delete: bool = False

    activity_logs_view: bool = False
    activity_logs_create: bool = False
    activity_logs_edit: bool = False
    activity_logs_delete: bool = False

    reboot_view: bool = False
    reboot_create: bool = False
    reboot_edit: bool = False
    reboot_delete: bool = False

    class Config:
        from_attributes = True


# =========================
# USER RESPONSE SCHEMA
# =========================

class UserResponse(BaseModel):
    id: int

    name: Optional[str]
    first_name: Optional[str]
    last_name: Optional[str]

    email: EmailStr
    phone_number: Optional[str]

    designation: Optional[str]
    department: Optional[str]

    role_id: Optional[int]
    university_id: Optional[int]

    role: Optional[RoleOut] = None
    university: Optional[UniversityOut] = None

    status: str
    is_active: bool
    is_email_verified: bool
    is_phone_verified: bool
    is_school_admin: bool = False
    is_archived: bool = False

    assigned_credits: int
    educational_degree: Optional[str]
    profile_picture: Optional[str]
    subscription_date: Optional[datetime] = None

    # Permissions
    user_permissions: Optional[UserPermissionOut] = None

    created_by: Optional[int]
    modified_by: Optional[int]
    
    creator: Optional[UserMinimalOut] = None
    modifier: Optional[UserMinimalOut] = None

    created_at: datetime
    updated_at: datetime
    last_login: Optional[datetime]

    class Config:
        from_attributes = True
        str_strip_whitespace = True

    # =========================
    # DATETIME SERIALIZATION
    # =========================

    @field_serializer("created_at", "updated_at", "last_login", when_used="json")
    def serialize_datetime(self, value: Optional[datetime]):
        return value.isoformat() if value else None