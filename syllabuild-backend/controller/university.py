from datetime import datetime, date
from typing import Optional, Union
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import func, case, text, or_, asc, desc
from db_config.models import University, UserCourseLog, SubscriptionLog
import db.schemas.university as schemas
from sqlalchemy.exc import IntegrityError
from fastapi import HTTPException, Depends, status
from fastapi.responses import JSONResponse
from fastapi.encoders import jsonable_encoder
from db.session import get_db
from core.security import get_password_hash

def safe_parse_date(date_val: Optional[Union[str, date]]):
    if not date_val or date_val == "string":
        return None
    if isinstance(date_val, date):
        return date_val
    try:
        if isinstance(date_val, str):
            return datetime.strptime(date_val, "%Y-%m-%d").date()
        return None
    except (ValueError, TypeError):
        return None

def calculate_subscription_period(start_date: Optional[Union[str, date]], end_date: Optional[Union[str, date]]):
    start = safe_parse_date(start_date)
    end = safe_parse_date(end_date)
    
    if not start or not end:
        return None
    
    if end < start:
        return "Invalid range"
    
    years = end.year - start.year
    months = end.month - start.month
    days = end.day - start.day
    
    if days < 0:
        months -= 1
        # Previous month
        prev_month = (end.month - 1) if end.month > 1 else 12
        prev_year = end.year if end.month > 1 else (end.year - 1)
        
        import calendar
        _, last_day = calendar.monthrange(prev_year, prev_month)
        days += last_day
        
    if months < 0:
        years -= 1
        months += 12
        
    parts = []
    if years > 0:
        parts.append(f"{years} yr" + ("s" if years > 1 else ""))
    if months > 0:
        parts.append(f"{months} month" + ("s" if months > 1 else ""))
    if days > 0:
        parts.append(f"{days} day" + ("s" if days > 1 else ""))
        
    return ", ".join(parts) if parts else "0 days"

def get_university_code(name: str, id: int) -> str:
    """
    Generate a unique university code based on university name and ID.
    Example: UNI-DEL-20251028-001
    """
    prefix = "UNI"
    # Take first three uppercase letters of university name (if available)
    name_part = ''.join(filter(str.isalnum, name.upper()))[:3]
    date_part = datetime.now().strftime("%Y%m%d")
    return f"{prefix}-{name_part}-{date_part}-{id:03d}"

def generate_tenant_id(db: Session, institution_name: str) -> str:
    """
    Generate an auto-generated tenant ID based on institution name, current year, and global sequence for the year.
    Example: Lucknow University (2026) -> LU260001, Delhi University (2026) -> DU260002
    """
    # 1. Extract abbreviation (first letter of each word)
    words = [w for w in institution_name.split() if w]
    abbr = "".join(word[0].upper() for word in words if word[0].isalpha())
    if not abbr:
        abbr = "UNI"
        
    # 2. Get last 2 digits of current year
    year_suffix = datetime.now().strftime("%y")
    
    # 3. Find the latest sequence number globally for this year
    # We look for any tenant_id that contains the year suffix followed by 4 digits
    # and take the one with the highest sequence part.
    pattern = f"%{year_suffix}____"
    universities = db.query(University).filter(
        University.tenant_id.like(pattern)
    ).all()
    
    max_seq = 0
    for u in universities:
        if u.tenant_id:
            try:
                # Sequence is always the last 4 digits in our format
                seq_part = u.tenant_id[-4:]
                if seq_part.isdigit():
                    seq = int(seq_part)
                    if seq > max_seq:
                        max_seq = seq
            except (ValueError, IndexError):
                continue
    
    next_seq = max_seq + 1
    prefix = f"{abbr}{year_suffix}"
    return f"{prefix}{next_seq:04d}"

def create_university(db: Session, uni: schemas.UniversityBase, current_user_id: Optional[int] = None):
    print(f"Creating university: {uni.institution_name}")
    uni_data = uni.dict()
    
    # Remove string country to avoid conflict with relationship
    uni_data.pop('country', None)
    
    # Ensure country_id is int or None
    if uni_data.get('country_id') == "":
        uni_data['country_id'] = None
    elif uni_data.get('country_id') is not None:
        try:
            uni_data['country_id'] = int(uni_data['country_id'])
        except (ValueError, TypeError):
            uni_data['country_id'] = None
    
    # Convert string dates to date objects safely
    uni_data['validity'] = safe_parse_date(uni_data.get('validity'))
    uni_data['subscription_date'] = safe_parse_date(uni_data.get('subscription_date'))
    
    # Recalculate subscription_period if dates are present
    uni_data['subscription_period'] = calculate_subscription_period(uni_data['subscription_date'], uni_data['validity'])
    
    # Add created_by if available
    if current_user_id:
        uni_data['created_by'] = current_user_id
        uni_data['modified_by'] = current_user_id

    # Auto-generate tenant_id if not provided
    if not uni_data.get('tenant_id'):
        uni_data['tenant_id'] = generate_tenant_id(db, uni_data['institution_name'])

    db_uni = University(**uni_data)
    db.add(db_uni)
    try:
        db.commit()
        db.refresh(db_uni)

        # Generate institution_code after getting ID
        db_uni.institution_code = get_university_code(db_uni.institution_name, db_uni.id)
        db.commit()
        db.refresh(db_uni)

        # Log initial subscription
        log = SubscriptionLog(
            university_id=db_uni.id,
            user_id=current_user_id,
            new_subscription_date=db_uni.subscription_date,
            new_validity=db_uni.validity,
            subscription_period=db_uni.subscription_period,
            action='CREATE'
        )
        db.add(log)
        db.commit()

        return db_uni

    except IntegrityError as e:
        db.rollback()
        print(f"IntegrityError creating university: {str(e)}")
        error_msg = "Database constraint violated"
        if "institution_name" in str(e) or "uq_uni_name_country" in str(e):
            error_msg = "Institution name already exists in this country. Please use a unique name."
        elif "email" in str(e):
            error_msg = "Email already exists. Please use a different email."
        raise HTTPException(status_code=400, detail=error_msg)
    except Exception as e:
        db.rollback()
        print(f"Unexpected error creating university: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

def get_countries(db: Session):
    from db_config.models import Country
    return db.query(Country).order_by(Country.name.asc()).all()

def get_universities_dropdown(db: Session, university_id: Optional[int] = None):
    query = db.query(University).filter(University.is_deleted == False)
    if university_id:
        query = query.filter(University.id == university_id)
    return query.all()

async def get_universities(
    pageNo: int = 1,
    recordsPerPage: int = 10,
    search: Optional[str] = None,
    sort_by: str = "id",
    sort_order: str = "asc",
    archived: Optional[bool] = None,
    db: Session = Depends(get_db),
    university_id: Optional[int] = None
):
    """
    Retrieve paginated, searchable, and sortable list of universities.
    """

    # ✅ Base query
    db_query = db.query(University).options(joinedload(University.country)).filter(
        University.is_deleted == False
    )
    
    if archived is not None:
        db_query = db_query.filter(University.is_archived == archived)
    
    if university_id:
        db_query = db_query.filter(University.id == university_id)

    # ✅ Searching
    if search:
        db_query = db_query.filter(
            or_(
                University.institution_name.ilike(f"%{search}%"),
                University.institution_code.ilike(f"%{search}%")
            )
        )

    # ✅ Sorting
    if hasattr(University, sort_by):
        sort_column = getattr(University, sort_by)
        db_query = db_query.order_by(asc(sort_column) if sort_order == "asc" else desc(sort_column))
    else:
        db_query = db_query.order_by(asc(University.id))  # fallback

    # ✅ Pagination logic
    offset = (pageNo - 1) * recordsPerPage
    universities = db_query.offset(offset).limit(recordsPerPage).all()

    # ✅ Total count
    total_query = db.query(func.count(University.id)).filter(
        University.is_deleted == False
    )
    if archived is not None:
        total_query = total_query.filter(University.is_archived == archived)
    if university_id:
        total_query = total_query.filter(University.id == university_id)
    total_universities = total_query.scalar() or 0

    # ✅ Get credit stats per university
    uni_ids = [u.id for u in universities]
    credit_stats = {}
    if uni_ids:
        stats_query = db.query(
            UserCourseLog.university_id,
            func.coalesce(
                func.sum(case((UserCourseLog.type == "Credit", UserCourseLog.number_of_course), else_=0)), 0
            ).label("total"),
            func.coalesce(
                func.sum(case((UserCourseLog.type == "Debit", UserCourseLog.number_of_course), else_=0)), 0
            ).label("consumed"),
        ).filter(
            UserCourseLog.university_id.in_(uni_ids)
        ).group_by(UserCourseLog.university_id).all()

        for uid, total, consumed in stats_query:
            credit_stats[uid] = {"total": int(total), "consumed": int(consumed), "available": int(total - consumed)}

    # ✅ Build enriched response
    universities_data = []
    today = date.today()
    for uni in universities:
        uni_dict = jsonable_encoder(uni)
        uni_dict["country"] = {"id": uni.country.id, "name": uni.country.name} if uni.country else None
        stats = credit_stats.get(uni.id, {"total": 0, "consumed": 0, "available": 0})
        uni_dict["total"] = int(stats["total"])
        uni_dict["consumed"] = int(stats["consumed"])
        uni_dict["available"] = int(stats["available"])

        # ── Computed status ──────────────────────────────────────────
        if uni.is_archived:
            computed_status = "Deactivated"
        elif uni.validity is None:
            computed_status = "Active"
        elif uni.validity < today:
            computed_status = "Expired"
        else:
            days_left = (uni.validity - today).days
            if days_left <= 90:
                computed_status = f"Expiring in {days_left} Days"
            else:
                computed_status = "Active"
        uni_dict["computed_status"] = computed_status
        # ─────────────────────────────────────────────────────────────

        universities_data.append(uni_dict)

    # ✅ Response
    response_data = {
        "universities": universities_data,
        "total_count": total_universities,
        "page_no": pageNo,
        "records_per_page": recordsPerPage,
        "total_pages": (total_universities + recordsPerPage - 1) // recordsPerPage,
        "status_code": status.HTTP_200_OK,
        "message": "Universities retrieved successfully"
    }

    return JSONResponse(content=response_data, status_code=status.HTTP_200_OK)

def get_university(db: Session, university_id: int):
    return db.query(University).filter(University.id == university_id).first()

def update_university(db: Session, university_id: int, uni_update: schemas.UniversityBase, current_user_id: Optional[int] = None):
    db_uni = db.query(University).filter(University.id == university_id, University.is_deleted == False).first()
    if not db_uni:
        return None
        
    try:
        update_data = uni_update.dict(exclude_unset=True)
        
        # Remove string country to avoid conflict with relationship
        update_data.pop('country', None)
        
        # Ensure country_id is int or None
        if update_data.get('country_id') == "":
            update_data['country_id'] = None
        elif update_data.get('country_id') is not None:
            try:
                update_data['country_id'] = int(update_data['country_id'])
            except (ValueError, TypeError):
                update_data['country_id'] = None
        # Convert string dates to date objects safely
        if 'validity' in update_data:
            update_data['validity'] = safe_parse_date(update_data['validity'])
        if 'subscription_date' in update_data:
            update_data['subscription_date'] = safe_parse_date(update_data['subscription_date'])
        
        # Recalculate subscription_period if dates were changed
        if 'validity' in update_data or 'subscription_date' in update_data:
            s_date = update_data.get('subscription_date', db_uni.subscription_date)
            v_date = update_data.get('validity', db_uni.validity)
            update_data['subscription_period'] = calculate_subscription_period(s_date, v_date)
            
        # Detect subscription changes
        s_date_new = update_data.get('subscription_date')
        v_date_new = update_data.get('validity')
        
        has_changes = False
        if 'subscription_date' in update_data and s_date_new != db_uni.subscription_date:
            has_changes = True
        if 'validity' in update_data and v_date_new != db_uni.validity:
            has_changes = True
            
        if has_changes:
            log = SubscriptionLog(
                university_id=db_uni.id,
                user_id=current_user_id,
                old_subscription_date=db_uni.subscription_date,
                new_subscription_date=s_date_new if 'subscription_date' in update_data else db_uni.subscription_date,
                old_validity=db_uni.validity,
                new_validity=v_date_new if 'validity' in update_data else db_uni.validity,
                subscription_period=update_data.get('subscription_period', db_uni.subscription_period),
                action="UPDATE"
            )
            db.add(log)

        # Sync status if is_archived is updated
        if 'is_archived' in update_data:
            update_data['status'] = 'Inactive' if update_data['is_archived'] else 'Active'

        for key, value in update_data.items():
            setattr(db_uni, key, value)
        
        if current_user_id:
            db_uni.modified_by = current_user_id
            
        db.commit()
        db.refresh(db_uni)
        return db_uni
    except IntegrityError as e:
        db.rollback()
        print(f"IntegrityError updating university: {str(e)}")
        error_msg = "Database constraint violated"
        if "institution_name" in str(e) or "uq_uni_name_country" in str(e):
            error_msg = "Institution name already exists in this country. Please use a unique name."
        elif "email" in str(e):
            error_msg = "Email already exists. Please use a different email."
        raise HTTPException(status_code=400, detail=error_msg)
    except Exception as e:
        db.rollback()
        print(f"Unexpected error updating university: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

def delete_university(db: Session, university_id: int):
    db_uni = db.query(University).filter(University.id == university_id).first()
    if db_uni:
        db_uni.is_deleted = True
        db.commit()
    return db_uni

def archive_university(db: Session, university_id: int, archived: bool):
    db_uni = db.query(University).filter(University.id == university_id).first()
    if db_uni:
        db_uni.is_archived = archived
        db_uni.status = 'Inactive' if archived else 'Active'
        db.commit()
    return db_uni



def get_university_with_stats(db: Session, university_id: int):
    """
    Get university details along with computed credit stats
    (total, consumed, available) from UserCourseLog.
    """
    uni = db.query(University).filter(
        University.id == university_id,
        University.is_deleted == False
    ).first()

    if not uni:
        return None

    # Aggregate credits from UserCourseLog for this university
    stats = db.query(
        func.coalesce(
            func.sum(case((UserCourseLog.type == "Credit", UserCourseLog.number_of_course), else_=0)),
            0
        ).label("total"),
        func.coalesce(
            func.sum(case((UserCourseLog.type == "Debit", UserCourseLog.number_of_course), else_=0)),
            0
        ).label("consumed"),
    ).filter(
        UserCourseLog.university_id == university_id
    ).first()

    total = int(stats.total) if stats else 0
    consumed = int(stats.consumed) if stats else 0
    available = total - consumed

    # Total / Active / Inactive Instructors
    from db_config.models import User
    active_instructors = db.query(func.count(User.id)).filter(
        User.university_id == university_id,
        User.role_id == 3, # Instructor / Teacher role
        User.is_active == True
    ).scalar() or 0

    inactive_instructors = db.query(func.count(User.id)).filter(
        User.university_id == university_id,
        User.role_id == 3,
        User.is_active == False
    ).scalar() or 0

    total_instructors = active_instructors + inactive_instructors
    package_credits = db.query(UserCourseLog).filter(
        UserCourseLog.university_id == university_id,
        UserCourseLog.type == "Credit"
    ).all()
    return {
        "id": uni.id,
        "institution_name": uni.institution_name,
        "institution_code": uni.institution_code,
        "email": uni.email,
        "phone": uni.phone,
        "website": uni.website,
        "address": uni.address,
        "city": uni.city,
        "state": uni.state,
        "country": {"id": uni.country.id, "name": uni.country.name} if uni.country else None,
        "country_id": uni.country_id,
        "accreditation": uni.accreditation,
        "logo": uni.logo,
        "total_courses": uni.total_courses,
        "validity": uni.validity,
        "subscription_date": uni.subscription_date,
        "package_validity": uni.package_validity,
        "subscription_period": uni.subscription_period,
        "color_scheme": uni.color_scheme,
        "client_category": uni.client_category,
        "settings": uni.settings,
        "tenant_id": uni.tenant_id,
        "status": uni.status,
        "created_at": uni.created_at,
        "updated_at": uni.updated_at,
        "package_credits": jsonable_encoder(package_credits),
        "creator": {
            "id": uni.creator.id,
            "name": uni.creator.name,
            "email": uni.creator.email
        } if uni.creator else None,
        "modifier": {
            "id": uni.modifier.id,
            "name": uni.modifier.name,
            "email": uni.modifier.email
        } if uni.modifier else None,
        # Computed credit stats
        "total": total,
        "consumed": consumed,
        "available": available,
        # Instructor stats
        "active_instructors": active_instructors,
        "inactive_instructors": inactive_instructors,
        "total_instructors": total_instructors,
    }
