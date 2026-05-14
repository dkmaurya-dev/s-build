from db_config.models import User
from db_config.models import Role
from core.security import get_password_hash
from sqlalchemy.orm import Session
from datetime import datetime

from db_config.models import Section
from db_config.models import Permission

DEFAULT_ROLES = [
    {"id":1,
        "name": "super admin"
        },
    {"id":2,
        "name": "school admin"
    },
    {"id":3,
        "name": "educator"
    },
    {"id":4,
        "name": "publisher admin"
    },
    {"id":5,
        "name": "staff admin"},

]
DEFAULT_USERS = [
    {
        "name": "Admin User",
        "email": "admin@syllabuild.com",
        "password": "admin123",
        "roles": ["super admin"]
    },
    {
        "name": "Teacher User",
        "email": "teacher@syllabuild.com",
        "password": "teacher123",
        "roles": ["educator"]
    }
]

def seed_roles(db: Session):
    for role_data in DEFAULT_ROLES:
        role = db.query(Role).filter_by(name=role_data["name"]).first()
        if not role:
            db.add(Role(id=role_data["id"],name=role_data["name"]))
    db.commit()
    
def seed_users(db: Session):
    for user_data in DEFAULT_USERS:
        if db.query(User).filter_by(email=user_data["email"]).first():
            continue

        role = db.query(Role).filter_by(name=user_data["roles"][0]).first()

        user = User(
            name=user_data["name"],
            email=user_data["email"],
            password_hash=get_password_hash(user_data["password"]),
            role_id=role.id if role else None,
            is_active=True,
            is_email_verified=True,
            is_phone_verified=True,
            last_login=datetime.utcnow()
        )

        db.add(user)
    db.commit()


def run_seeds(db: Session):
    seed_roles(db)
    seed_users(db)