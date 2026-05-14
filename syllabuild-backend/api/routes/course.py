from fastapi import APIRouter, Depends, Query, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import or_, desc, asc
from typing import Optional

from db.session import get_db
from db_config.models import Courses, User
from db.schemas.course import CourseOut
from fastapi.encoders import jsonable_encoder
from fastapi.responses import JSONResponse
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from core.security import verify_token

security = HTTPBearer()

async def get_current_user(db: Session = Depends(get_db), credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    user_id = verify_token(token)
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid token")
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user

router = APIRouter(prefix="/courses", tags=["Courses"])


@router.get("/")
def list_courses(
    search: Optional[str] = Query(None, description="Search keyword for topic, language, degree, or skills"),
    sort_by: str = Query("created_at", description="Field to sort by (e.g. created_at, topic)"),
    sort_order: str = Query("desc", description="Sorting order: asc or desc"),
    pageNo: int = Query(1, ge=1, description="Page number"),
    recordsPerPage: int = Query(10, ge=1, le=100, description="Items per page"),
    university_id: Optional[int] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # ✅ Step 1: Base query (exclude deleted/rebooted and join with User for email)
    db_query = db.query(Courses, User.email).outerjoin(User, Courses.user_id == User.id).filter(
        Courses.is_deleted == False,
        Courses.is_rebooted == False
    )

    # Restricted roles check
    is_global_admin = current_user.role_id in [1, 4]
    if not is_global_admin:
        university_id = current_user.university_id

    if university_id:
        db_query = db_query.filter(User.university_id == university_id)

    # ✅ Step 2: Apply search filter
    if search:
        search_pattern = f"%{search}%"
        db_query = db_query.filter(
            or_(
                Courses.topic.ilike(search_pattern),
                Courses.language.ilike(search_pattern),
                Courses.degree.ilike(search_pattern),
                Courses.skills.ilike(search_pattern),
            )
        )

    # ✅ Step 3: Count total records (before pagination)
    total_count = db_query.count()

    # ✅ Step 4: Apply sorting
    if hasattr(Courses, sort_by):
        sort_column = getattr(Courses, sort_by)
        db_query = db_query.order_by(asc(sort_column) if sort_order.lower() == "asc" else desc(sort_column))
    else:
        raise HTTPException(status_code=400, detail=f"Invalid sort field: {sort_by}")

    # ✅ Step 5: Pagination
    results = db_query.offset((pageNo - 1) * recordsPerPage).limit(recordsPerPage).all()
    
    # ✅ Step 6: Handle no data
    if not results:
        return JSONResponse(
            content={
                "status_code": status.HTTP_200_OK,
                "message": "No courses found",
                "total_count": 0,
                "page": pageNo,
                "limit": recordsPerPage,
                "data": [],
            },
            status_code=status.HTTP_200_OK,
        )

    # ✅ Step 7: Serialize output (results contains tuple (Course, email))
    course_list = []
    for course, email in results:
        c_dict = CourseOut.from_orm(course).dict()
        c_dict["email"] = email
        course_list.append(c_dict)
    
    course_json = jsonable_encoder(course_list)

    # ✅ Step 8: Return response
    return JSONResponse(
        content={
            "status_code": status.HTTP_200_OK,
            "message": "Courses retrieved successfully",
            "total_count": total_count,
            "page_no": pageNo,
            "records_per_page": recordsPerPage,
            "data": course_json,
        },
        status_code=status.HTTP_200_OK,
    )
