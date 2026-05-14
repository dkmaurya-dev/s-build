from datetime import date, datetime
from pydantic import BaseModel
from typing import Optional, Any

class CountryResponse(BaseModel):
    id: int
    name: str
    code: Optional[str] = None
    class Config:
        from_attributes = True

class UniversityBase(BaseModel):
    institution_name: str
    email: str
    phone: Optional[str] = None
    website: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    country: Optional[str] = None
    country_id: Optional[Any] = None
    accreditation: Optional[str] = None
    logo: Optional[str] = None
    total_courses: Optional[int] = 0
    validity: Optional[date] = None
    subscription_date: Optional[date] = None
    subscription_period: Optional[str] = None
    package_validity: Optional[str] = None
    color_scheme: Optional[str] = None
    client_category: Optional[str] = None
    settings: Optional[str] = None
    tenant_id: Optional[str] = None
    status: Optional[str] = "active"
    is_archived: Optional[bool] = False


class UserMinimalOut(BaseModel):
    id: int
    name: Optional[str] = None
    email: Optional[str] = None
    class Config:
        from_attributes = True

class UniversityResponse(UniversityBase):
    id: int
    institution_code: Optional[str] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    creator: Optional[UserMinimalOut] = None
    modifier: Optional[UserMinimalOut] = None
    country: Optional[CountryResponse] = None

class UniversityPaginatedResponse(BaseModel):
    universities: list[UniversityResponse]
    total_count: int
    page_no: int
    records_per_page: int
    total_pages: int
    status_code: int
    message: str

class UniversityOut(BaseModel):
    id: int
    name: str
    class Config:
        from_attributes = True

