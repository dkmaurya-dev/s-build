import sys
import os

# Add the parent directory to the path so we can import db_config and db
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from sqlalchemy.orm import Session
from db.session import SessionLocal
from db_config.models import Country

def seed_countries():
    db = SessionLocal()
    try:
        countries = [
            {"name": "United States", "code": "US"},
            {"name": "United Kingdom", "code": "GB"},
            {"name": "Canada", "code": "CA"},
            {"name": "Australia", "code": "AU"},
            {"name": "India", "code": "IN"},
            {"name": "Germany", "code": "DE"},
            {"name": "France", "code": "FR"},
            {"name": "Japan", "code": "JP"},
            {"name": "China", "code": "CN"},
            {"name": "Brazil", "code": "BR"},
            {"name": "South Africa", "code": "ZA"},
            {"name": "United Arab Emirates", "code": "AE"},
            {"name": "Singapore", "code": "SG"},
            {"name": "Malaysia", "code": "MY"},
            {"name": "Pakistan", "code": "PK"},
            {"name": "Bangladesh", "code": "BD"},
            {"name": "Sri Lanka", "code": "LK"},
            {"name": "Nepal", "code": "NP"},
            {"name": "Nigeria", "code": "NG"},
            {"name": "Kenya", "code": "KE"},
        ]

        for c_data in countries:
            exists = db.query(Country).filter(Country.name == c_data["name"]).first()
            if not exists:
                country = Country(name=c_data["name"], code=c_data["code"])
                db.add(country)
        
        db.commit()
        print("Countries seeded successfully!")
    except Exception as e:
        print(f"Error seeding countries: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    seed_countries()
