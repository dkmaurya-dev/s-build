from sqlalchemy import (
    Column, Integer, Boolean, DateTime, String, ForeignKey,
    Text, Enum, JSON, UniqueConstraint, func,Column,
    Integer,
    String,
    Boolean,
    Date,
    DateTime,
    ForeignKey,
    func
)
from sqlalchemy.dialects.mysql import LONGTEXT
from sqlalchemy.orm import relationship
from datetime import datetime
import enum
from .database import Base

# =========================================================
# ENUMS
# =========================================================

class SectionStatus(enum.Enum):
    active = "active"
    inactive = "inactive"
    deleted = "deleted"


# =========================================================
# COUNTRIES
# =========================================================

class Country(Base):
    __tablename__ = "countries"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), unique=True, nullable=False)
    code = Column(String(10), unique=True, nullable=True)

    created_at = Column(DateTime, server_default=func.now())


# =========================================================
# COURSES
# =========================================================

class Courses(Base):
    __tablename__ = "courses"

    id = Column(Integer, primary_key=True, index=True)
    course_id = Column(String(255))
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    university_id = Column(Integer, ForeignKey("universities.id", ondelete="SET NULL"), nullable=True, index=True)
    canvas_course_id = Column(Integer)

    topic = Column(String(255))
    task_id = Column(String(255))
    skills = Column(String(255))
    degree = Column(String(255))
    allocated_time = Column(String(255))
    mode_of_delivery = Column(String(255))
    tone = Column(String(255))

    weblinks = Column(Text)
    language = Column(String(100))
    content_description = Column(Text)
    content_outcomes = Column(Text)
    taxonomy = Column(Text)
    content_objectives = Column(Text)
    content_summary = Column(Text)
    outline = Column(Text)
    learning_approach = Column(Text)

    no_of_modules = Column(Integer)
    level_of_difficulty = Column(String(100))
    type_of_assessment = Column(String(100))
    no_of_questions = Column(Integer)

    markdown_content = Column(LONGTEXT)
    markdown_url = Column(String(255))

    status = Column(String(50))
    course_step = Column(Integer, default=1, nullable=False)
    course_imscc_url = Column(String(255))

    is_deleted = Column(Boolean, default=False)
    is_rebooted = Column(Boolean, default=False)  # soft-mark by reboot execution
    credits_deducted = Column(Boolean, default=False)

    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())
    deleted_at = Column(DateTime)

    university = relationship("University")
    user = relationship("User", back_populates="courses")
    modules = relationship(
        "CourseModules",
        back_populates="course",
        cascade="all, delete-orphan"
    )


class CourseModules(Base):
    __tablename__ = "course_modules"

    id = Column(Integer, primary_key=True, index=True)
    course_id = Column(Integer, ForeignKey("courses.id", ondelete="CASCADE"), nullable=False)

    module_title = Column(String(255), nullable=False)
    module_subtopic = Column(Text)
    estimated_time = Column(String(100))
    assessment = Column(String(100))
    recommended_resources = Column(Text)
    skills = Column(Text)

    course = relationship("Courses", back_populates="modules")


# =========================================================
# LOGIN STATE
# =========================================================

class LoginState(Base):
    __tablename__ = "login_states"

    id = Column(Integer, primary_key=True, index=True)
    state = Column(String(255), nullable=False, unique=True)
    tenant_domain = Column(String(255), nullable=False)
    created_at = Column(DateTime, server_default=func.now())


# =========================================================
# LMS PLATFORM & DEPLOYMENT
# =========================================================

class LMSPlatform(Base):
    __tablename__ = "lms_platforms"

    id = Column(Integer, primary_key=True)
    issuer = Column(String(255), nullable=False)
    tenant_domain = Column(String(255))
    tenant_id = Column(String(255))
    tenant_name = Column(String(255))

    client_id = Column(String(255), nullable=False)
    client_secret = Column(Text)

    rest_client_id = Column(String(255))
    rest_client_secret = Column(Text)

    jwks_url = Column(String(500), nullable=False)
    token_url = Column(String(500), nullable=False)

    accounts = Column(JSON)

    created_at = Column(DateTime, server_default=func.now())

    __table_args__ = (
        UniqueConstraint("issuer", "client_id", name="uq_platform"),
    )

    deployments = relationship("Deployment", back_populates="platform")
    users = relationship("User", back_populates="platform")
    tokens = relationship("AccessToken", back_populates="platform")


class Deployment(Base):
    __tablename__ = "deployments"

    id = Column(Integer, primary_key=True)
    platform_id = Column(Integer, ForeignKey("lms_platforms.id", ondelete="CASCADE"))
    deployment_id = Column(String(255), nullable=False)
    context_id = Column(String(255))
    name = Column(String(255))

    created_at = Column(DateTime, server_default=func.now())

    __table_args__ = (
        UniqueConstraint("platform_id", "deployment_id", name="uq_deployment"),
    )

    platform = relationship("LMSPlatform", back_populates="deployments")
    tokens = relationship("AccessToken", back_populates="deployment")


# =========================================================
# ACCESS TOKENS
# =========================================================

class AccessToken(Base):
    __tablename__ = "access_tokens"

    id = Column(Integer, primary_key=True)
    platform_id = Column(Integer, ForeignKey("lms_platforms.id", ondelete="CASCADE"))
    deployment_id = Column(Integer, ForeignKey("deployments.id", ondelete="CASCADE"))
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"))

    scope = Column(JSON)
    token = Column(Text, nullable=False)
    refresh_token = Column(Text)
    rest_api_token = Column(Text)

    expires_at = Column(DateTime, nullable=False)
    created_at = Column(DateTime, server_default=func.now())

    platform = relationship("LMSPlatform", back_populates="tokens")
    deployment = relationship("Deployment", back_populates="tokens")
    user = relationship("User", back_populates="tokens")


# =========================================================
# RBAC (ROLES, SECTIONS, PERMISSIONS)
# =========================================================

class Section(Base):
    __tablename__ = "sections"

    id = Column(Integer, primary_key=True)
    name = Column(String(255))
    key = Column(String(255), unique=True)

    status = Column(
        Enum(SectionStatus, name="section_status_enum"),
        default=SectionStatus.active,
        nullable=False
    )

    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())

    permissions = relationship("Permission", back_populates="section", cascade="all, delete-orphan")


class Role(Base):
    __tablename__ = "roles"

    id = Column(Integer, primary_key=True)
    name = Column(String(100), unique=True, nullable=False)

    users = relationship("User", back_populates="role")
    permissions = relationship("Permission", back_populates="role", cascade="all, delete-orphan")


class Permission(Base):
    __tablename__ = "permissions"

    id = Column(Integer, primary_key=True)
    role_id = Column(Integer, ForeignKey("roles.id", ondelete="CASCADE"))
    section_id = Column(Integer, ForeignKey("sections.id", ondelete="CASCADE"))

    can_create = Column(Boolean, default=False)
    can_view = Column(Boolean, default=True)
    can_edit = Column(Boolean, default=False)
    can_delete = Column(Boolean, default=False)

    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())

    role = relationship("Role", back_populates="permissions")
    section = relationship("Section", back_populates="permissions")


# =========================================================
# USERS
# =========================================================


class User(Base):
    __tablename__ = "users"

    # ========================
    # Primary & Identity
    # ========================
    id = Column(Integer, primary_key=True, index=True)

    name = Column(String(255))
    first_name = Column(String(100))
    last_name = Column(String(100))

    email = Column(String(255), unique=True, nullable=False, index=True)
    phone_number = Column(String(20))
    password_hash = Column(String(255), nullable=False)

    # ========================
    # Organization & Role
    # ========================
    university_id = Column(Integer, ForeignKey("universities.id"))
    role_id = Column(Integer, ForeignKey("roles.id"))
    platform_id = Column(Integer, ForeignKey("lms_platforms.id"))

    designation = Column(String(255))
    department = Column(String(255))

    # ========================
    # Status & Flags
    # ========================
    status = Column(String(50), default="active")  # active / inactive / suspended
    is_active = Column(Boolean, default=True)
    is_email_verified = Column(Boolean, default=False)
    is_phone_verified = Column(Boolean, default=False)
    is_school_admin = Column(Boolean, default=False)
    is_archived = Column(Boolean, default=False)

    # ========================
    # LMS / LTI
    # ========================
    sub = Column(String(255))
    lti_roles = Column(JSON)

    # ========================
    # Credits & Profile
    # ========================
    assigned_credits = Column(Integer, default=0)
    educational_degree = Column(String(255))
    profile_picture = Column(String(255))
    subscription_date = Column(Date)
    activation_date = Column(DateTime)

    # ========================
    # Permissions Matrix (Moved to UserPermission)
    # ========================


    # ========================
    # Password Reset
    # ========================
    reset_token = Column(String(255), nullable=True, default=None)
    reset_token_expires = Column(DateTime, nullable=True, default=None)

    # ========================
    # Audit Fields
    # ========================
    created_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    modified_by = Column(Integer, ForeignKey("users.id"), nullable=True)

    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())
    last_login = Column(DateTime)

    # ========================
    # Constraints
    # ========================
    __table_args__ = (
        UniqueConstraint("platform_id", "sub", name="uq_user_platform"),
    )

    # ========================
    # Relationships
    # ========================
    tokens = relationship("AccessToken", back_populates="user")
    platform = relationship("LMSPlatform", back_populates="users")
    role = relationship("Role", back_populates="users")
    university = relationship("University", back_populates="users", foreign_keys=[university_id])
    creator = relationship("User", foreign_keys=[created_by], remote_side=[id])
    modifier = relationship("User", foreign_keys=[modified_by], remote_side=[id])
    course_logs = relationship(
        "UserCourseLog",
        back_populates="user",
        cascade="all, delete"
    )
    user_permissions = relationship(
        "UserPermission",
        back_populates="user",
        uselist=False,
        cascade="all, delete-orphan"
    )
    courses = relationship("Courses", back_populates="user")

# =========================================================
# USER PERMISSIONS
# =========================================================

class UserPermission(Base):
    __tablename__ = "user_permissions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True)

    # Permissions Matrix
    user_mgmt_view = Column(Boolean, default=False)
    user_mgmt_create = Column(Boolean, default=False)
    user_mgmt_edit = Column(Boolean, default=False)
    user_mgmt_delete = Column(Boolean, default=False)
    user_mgmt_archive = Column(Boolean, default=False)

    instructor_access_view = Column(Boolean, default=False)
    instructor_access_create = Column(Boolean, default=False)
    instructor_access_edit = Column(Boolean, default=False)
    instructor_access_delete = Column(Boolean, default=False)
    instructor_access_archive = Column(Boolean, default=False)

    reports_analytics_view = Column(Boolean, default=False)
    reports_analytics_create = Column(Boolean, default=False)
    reports_analytics_edit = Column(Boolean, default=False)
    reports_analytics_delete = Column(Boolean, default=False)
    reports_analytics_archive = Column(Boolean, default=False)

    course_mgmt_view = Column(Boolean, default=False)
    course_mgmt_create = Column(Boolean, default=False)
    course_mgmt_edit = Column(Boolean, default=False)
    course_mgmt_delete = Column(Boolean, default=False)
    course_mgmt_archive = Column(Boolean, default=False)

    institution_mgmt_view = Column(Boolean, default=False)
    institution_mgmt_create = Column(Boolean, default=False)
    institution_mgmt_edit = Column(Boolean, default=False)
    institution_mgmt_delete = Column(Boolean, default=False)

    staff_mgmt_view = Column(Boolean, default=False)
    staff_mgmt_create = Column(Boolean, default=False)
    staff_mgmt_edit = Column(Boolean, default=False)
    staff_mgmt_delete = Column(Boolean, default=False)

    activity_logs_view = Column(Boolean, default=False)
    activity_logs_create = Column(Boolean, default=False)
    activity_logs_edit = Column(Boolean, default=False)
    activity_logs_delete = Column(Boolean, default=False)

    reboot_view = Column(Boolean, default=False)
    reboot_create = Column(Boolean, default=False)
    reboot_edit = Column(Boolean, default=False)
    reboot_delete = Column(Boolean, default=False)

    user = relationship("User", back_populates="user_permissions")

#=============================================================================
# Universities
#=============================================================================



class University(Base):
    __tablename__ = "universities"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    institution_name = Column(String(255), nullable=False)
    email = Column(String(255), nullable=False, unique=True)
    phone = Column(String(20))
    website = Column(String(255))
    logo = Column(String(255))
    address = Column(String(500))
    city = Column(String(100))
    state = Column(String(100))
    country_id = Column(Integer, ForeignKey("countries.id"), nullable=True)
    country = relationship("Country")
    total_courses = Column(Integer, default=0)
    validity = Column(Date)
    subscription_date = Column(Date)
    subscription_period = Column(String(255))
    package_validity = Column(String(50))
    color_scheme = Column(String(50))
    accreditation = Column(String(255))
    client_category = Column(String(100))
    settings = Column(String(100))
    tenant_id = Column(String(255))
    institution_code = Column(String(50), unique=True, index=True)
    
    __table_args__ = (
        UniqueConstraint("institution_name", "country_id", name="uq_uni_name_country"),
    )

    @property
    def name(self):
        return self.institution_name

    status = Column(String(50), default="active")   # active / inactive / suspended
    is_deleted = Column(Boolean, default=False)
    is_archived = Column(Boolean, default=False)

   
    created_at = Column(DateTime, server_default=func.now(), nullable=False)
    updated_at = Column(
        DateTime,
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False
    )
    created_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    modified_by = Column(Integer, ForeignKey("users.id"), nullable=True)


    users = relationship(
        "User",
        back_populates="university",
        cascade="all, delete",
        foreign_keys="User.university_id"
    )
    course_logs = relationship(
        "UserCourseLog",
        back_populates="university",
        cascade="all, delete"
    )

    creator = relationship("User", foreign_keys=[created_by], remote_side="User.id")
    modifier = relationship("User", foreign_keys=[modified_by], remote_side="User.id")


 
# =========================================================
# COURSE LOGS
# =========================================================

class UserCourseLog(Base):
    __tablename__ = "user_course_logs"

    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), index=True,nullable=True)
    university_id = Column(Integer, ForeignKey("universities.id", ondelete="CASCADE"), index=True)

    number_of_course = Column(Integer, nullable=False)
    type = Column(String(100), nullable=False)
    reason = Column(Text, nullable=True)

    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())

    user = relationship("User", back_populates="course_logs")
    university = relationship("University", back_populates="course_logs")


class LMSCourseLog(Base):
    __tablename__ = "lms_course_log"

    id = Column(Integer, primary_key=True)
    course_id = Column(Integer, nullable=False)
    lms_course_id = Column(Integer, nullable=False)

    course_info = Column(Text, nullable=False)
    migration_info = Column(Text, nullable=False)

    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    university_id = Column(Integer, ForeignKey("universities.id", ondelete="SET NULL"), nullable=True, index=True)
    action = Column(String(255), nullable=False)  # e.g., "LOGIN", "CREATE_USER", "UPDATE_UNIVERSITY"
    resource = Column(String(255), nullable=True)  # e.g., "users", "universities", "courses"
    resource_id = Column(Integer, nullable=True)
    changes = Column(JSON, nullable=True)  # Store old vs new values
    ip_address = Column(String(45), nullable=True)
    user_agent = Column(Text, nullable=True)
    reboot_for_device = Column(Boolean, default=False, nullable=False)
    reboot_for_activity = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime, server_default=func.now())

    user = relationship("User")
    university = relationship("University")

    @property
    def user_name(self):
        return self.user.name if self.user else "Deleted User"


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=True) 
    university_id = Column(Integer, ForeignKey("universities.id", ondelete="CASCADE"), nullable=True)
    type = Column(String(50), nullable=False) # 'subscription', 'credit', 'system'
    message = Column(Text, nullable=False)
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime, server_default=func.now())

    user = relationship("User")
    university = relationship("University")


class RebootRequest(Base):
    __tablename__ = "reboot_requests"

    id = Column(Integer, primary_key=True, index=True)
    university_id = Column(Integer, ForeignKey("universities.id", ondelete="CASCADE"))
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"))
    status = Column(String(50), default="pending")  # pending / approved / rejected
    request_message = Column(Text, nullable=True)
    report_name = Column(String(255), nullable=True)
    created_at = Column(DateTime, server_default=func.now())
    scheduled_at = Column(DateTime, nullable=True)

    # School Admin Approval
    school_admin_approved_at = Column(DateTime, nullable=True)
    school_admin_approved_by = Column(Integer, ForeignKey("users.id"), nullable=True)

    # Publisher Admin Approval
    publisher_admin_approved_at = Column(DateTime, nullable=True)
    publisher_admin_approved_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    
    # Final Execution tracking
    rebooted_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    rebooted_at = Column(DateTime, nullable=True)

    university = relationship("University")
    requester = relationship("User", foreign_keys=[user_id])
    school_approver = relationship("User", foreign_keys=[school_admin_approved_by])
    publisher_approver = relationship("User", foreign_keys=[publisher_admin_approved_by])
    rebooter = relationship("User", foreign_keys=[rebooted_by])

class SubscriptionLog(Base):
    __tablename__ = "subscription_logs"

    id = Column(Integer, primary_key=True, index=True)
    university_id = Column(Integer, ForeignKey("universities.id", ondelete="CASCADE"), index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    old_subscription_date = Column(Date, nullable=True)
    new_subscription_date = Column(Date, nullable=True)
    old_validity = Column(Date, nullable=True)
    new_validity = Column(Date, nullable=True)
    subscription_period = Column(String(255), nullable=True)
    
    action = Column(String(100), nullable=True) # e.g., "UPDATE", "UPGRADE", "CREATE"
    created_at = Column(DateTime, server_default=func.now())

    university = relationship("University")
    user = relationship("User")
