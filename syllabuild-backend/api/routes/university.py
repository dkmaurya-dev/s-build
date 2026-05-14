from fastapi import APIRouter, Depends, HTTPException, Query, Request
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import func, case
from db.session import get_db
import controller.university as crud
import db.schemas.university as schemas
from services.audit_log import record_audit_log
from core.security import verify_token
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from db_config.models import User, University, UserCourseLog
import io
import pandas as pd
from datetime import datetime

security = HTTPBearer()

router = APIRouter()

async def get_current_user(db: Session = Depends(get_db), credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    user_id = verify_token(token)
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid token")
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user

@router.post("")
def create_uni(
    university: schemas.UniversityBase, 
    req: Request,
    db: Session = Depends(get_db),
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    user_id_raw = verify_token(credentials.credentials)
    user_id = int(user_id_raw) if user_id_raw else None
    uni = crud.create_university(db, university, current_user_id=user_id)
    
    # Audit Log
    record_audit_log(db, user_id, "CREATE_UNIVERSITY", "universities", uni.id, request=req)
    
    return uni

@router.get("", response_model=schemas.UniversityPaginatedResponse)
async def read_unis(
    pageNo: int = Query(1, ge=1, description="Page number"),
    recordsPerPage: int = Query(10, ge=1, le=100, description="Number of records per page"),
    search: str | None = Query(None, description="Search universities by name or institution code"),
    sort_by: str = Query("id", description="Column name to sort by"),
    sort_order: str = Query("asc", description="Sort order: asc or desc"),
    archived: bool | None = Query(None, description="Filter by archived status"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Retrieve a paginated, searchable, and sortable list of universities.
    """
    # Restricted roles check
    university_id = None
    is_global_admin = current_user.role_id in [1, 4]
    if not is_global_admin:
        university_id = current_user.university_id

    return await crud.get_universities(
        pageNo=pageNo,
        recordsPerPage=recordsPerPage,
        search=search,
        sort_by=sort_by,
        sort_order=sort_order,
        archived=archived,
        db=db,
        university_id=university_id
    )
@router.get("/dropdown", response_model=list[schemas.UniversityResponse])
def read_unis_dropdown(
    db: Session = Depends(get_db)
):
    return crud.get_universities_dropdown(db)

@router.get("/countries", response_model=list[schemas.CountryResponse])
def read_countries(
    db: Session = Depends(get_db)
):
    return crud.get_countries(db)

@router.get("/{university_id}/details")
def read_uni_details(
    university_id: int, 
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get university details with computed credit stats (total, consumed, available)."""
    # Restricted roles check
    is_global_admin = current_user.role_id in [1, 4]
    if not is_global_admin and university_id != current_user.university_id:
        raise HTTPException(status_code=403, detail="Access denied")
    result = crud.get_university_with_stats(db, university_id)
    if not result:
        raise HTTPException(status_code=404, detail="University not found")
    return result

@router.get("/{university_id}", response_model=schemas.UniversityResponse)
def read_uni(
    university_id: int, 
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Restricted roles check
    is_global_admin = current_user.role_id in [1, 4]
    if not is_global_admin and university_id != current_user.university_id:
        raise HTTPException(status_code=403, detail="Access denied")
    uni = crud.get_university(db, university_id)
    if not uni or uni.is_deleted:
        raise HTTPException(status_code=404, detail="University not found")
    return uni

@router.put("/{university_id}", response_model=schemas.UniversityResponse)
def update_uni(
    university_id: int, 
    university: schemas.UniversityBase, 
    req: Request,
    db: Session = Depends(get_db),
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    user_id_raw = verify_token(credentials.credentials)
    user_id = int(user_id_raw) if user_id_raw else None
    uni = crud.update_university(db, university_id, university, current_user_id=user_id)
    if not uni:
        raise HTTPException(status_code=404, detail="University not found")
    
    # Audit Log
    record_audit_log(db, user_id, "UPDATE_UNIVERSITY", "universities", university_id, request=req)
    
    return uni

@router.delete("/{university_id}")
def delete_uni(
    university_id: int, 
    req: Request,
    db: Session = Depends(get_db),
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    user_id_raw = verify_token(credentials.credentials)
    user_id = int(user_id_raw) if user_id_raw else None
    uni = crud.delete_university(db, university_id)
    if not uni:
        raise HTTPException(status_code=404, detail="University not found")
    
    # Audit Log
    record_audit_log(db, user_id, "DELETE_UNIVERSITY", "universities", university_id, request=req)
    
    return {"message": "University deleted successfully"}

@router.get("/export/excel")
def export_institutions_excel(
    archived: bool | None = Query(None, description="Filter by archived status"),
    search: str | None = Query(None, description="Filter by name or code"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Export all institutions (with credit stats) to an Excel (.xlsx) file.
    Respects the same archived/search filters as the list view.
    """
    # Build query
    query = db.query(University).options(joinedload(University.country)).filter(
        University.is_deleted == False
    )
    if archived is not None:
        query = query.filter(University.is_archived == archived)
    if search:
        from sqlalchemy import or_
        query = query.filter(
            or_(
                University.institution_name.ilike(f"%{search}%"),
                University.institution_code.ilike(f"%{search}%"),
            )
        )
    universities = query.order_by(University.id.asc()).all()

    # Credit stats bulk query
    uni_ids = [u.id for u in universities]
    credit_stats: dict = {}
    if uni_ids:
        stats = (
            db.query(
                UserCourseLog.university_id,
                func.coalesce(func.sum(case((UserCourseLog.type == "Credit", UserCourseLog.number_of_course), else_=0)), 0).label("total"),
                func.coalesce(func.sum(case((UserCourseLog.type == "Debit",   UserCourseLog.number_of_course), else_=0)), 0).label("consumed"),
            )
            .filter(UserCourseLog.university_id.in_(uni_ids))
            .group_by(UserCourseLog.university_id)
            .all()
        )
        for uid, total, consumed in stats:
            credit_stats[uid] = {"total": int(total), "consumed": int(consumed), "available": int(total - consumed)}

    # Build rows
    rows = []
    export_today = datetime.now().date()
    for uni in universities:
        stats = credit_stats.get(uni.id, {"total": 0, "consumed": 0, "available": 0})

        # Compute status same logic as list endpoint
        if uni.is_archived:
            computed_status = "Deactivated"
        elif uni.validity is None:
            computed_status = "Active"
        elif uni.validity < export_today:
            computed_status = "Expired"
        else:
            days_left = (uni.validity - export_today).days
            computed_status = f"Expiring in {days_left} Days" if days_left <= 90 else "Active"

        # Date range for validity
        validity_range = "N/A"
        if uni.subscription_date and uni.validity:
            validity_range = f"{uni.subscription_date} to {uni.validity}"
        elif uni.validity:
            validity_range = str(uni.validity)

        rows.append({
            "Institution Name":    uni.institution_name,
            "Institution Code":    uni.institution_code or "N/A",
            "Category":            uni.client_category or "Existing Client",
            "Email":               uni.email or "",
            "Phone":               uni.phone or "",
            "Website":             uni.website or "",
            "City":                uni.city or "",
            "State":               uni.state or "",
            "Country":             uni.country.name if uni.country else "N/A",
            "Total Credits":       stats["total"],
            "Consumed Credits":    stats["consumed"],
            "Available Credits":   stats["available"],
            "Validity (Start → End)": validity_range,
            "Subscription Period": uni.subscription_period or "N/A",
            "Status":              computed_status,
            "Registered On":       uni.created_at.strftime("%Y-%m-%d") if uni.created_at else "N/A",
        })

    df = pd.DataFrame(rows)

    # Write to in-memory Excel buffer
    buffer = io.BytesIO()
    with pd.ExcelWriter(buffer, engine="openpyxl") as writer:
        df.to_excel(writer, index=False, sheet_name="Institutions")
        # Auto-fit column widths
        worksheet = writer.sheets["Institutions"]
        for col_cells in worksheet.columns:
            max_len = max((len(str(cell.value)) if cell.value else 0) for cell in col_cells)
            worksheet.column_dimensions[col_cells[0].column_letter].width = min(max_len + 4, 50)

    buffer.seek(0)
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    filename = f"institutions_{'deactivated' if archived else 'active'}_{timestamp}.xlsx"

    return StreamingResponse(
        buffer,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.put("/{university_id}/archive")
def archive_uni(
    university_id: int,
    archived: bool,
    req: Request,
    db: Session = Depends(get_db),
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    user_id_raw = verify_token(credentials.credentials)
    user_id = int(user_id_raw) if user_id_raw else None
    uni = crud.archive_university(db, university_id, archived)
    if not uni:
        raise HTTPException(status_code=404, detail="University not found")
    
    # Audit Log
    action = "ARCHIVE_UNIVERSITY" if archived else "UNARCHIVE_UNIVERSITY"
    record_audit_log(db, user_id, action, "universities", university_id, request=req)
    
    return {"message": f"University {'archived' if archived else 'unarchived'} successfully"}

