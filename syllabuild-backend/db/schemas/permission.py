from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime

# =========================
# Permission Schemas
# =========================

class PermissionBase(BaseModel):
    role_id: int
    section_id: int
    can_create: bool = False
    can_view: bool = True
    can_edit: bool = False
    can_delete: bool = False


class PermissionCreate(PermissionBase):
    pass


class PermissionUpdate(BaseModel):
    section_id: int
    can_create: bool = False
    can_view: bool = True
    can_edit: bool = False
    can_delete: bool = False


# =========================
# Section Schemas
# =========================

class SectionResponse(BaseModel):
    id: int
    name: str
    key: str

    class Config:
        from_attributes = True


# =========================
# Permission Response
# =========================

class PermissionResponse(BaseModel):
    id: int
    role_id: int
    section: SectionResponse
    can_create: bool
    can_view: bool
    can_edit: bool
    can_delete: bool

    class Config:
        from_attributes = True


# =========================
# User + Permissions Response
# =========================

class UserBase(BaseModel):
    id: int
    name: Optional[str]
    email: str
    role_id: Optional[int] = None
    profile_picture: Optional[str] = ""
    assigned_credits: Optional[int] = 0

    # Extended details for frontend
    role_name: Optional[str] = "N/A"
    designation: Optional[str] = ""
    department: Optional[str] = ""
    university_id: Optional[int] = None
    institution_name: Optional[str] = "N/A"
    client_category: Optional[str] = "Existing Client"
    is_school_admin: bool = False
    user_permissions: Optional[dict] = None

    class Config:
        from_attributes = True


class UserWithPermissionsResponse(BaseModel):
    user: UserBase
    permissions: List[PermissionResponse]