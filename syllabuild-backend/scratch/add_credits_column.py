from db_config.database import engine
from sqlalchemy import text
import sys

def add_column():
    try:
        with engine.connect() as conn:
            conn.execute(text("ALTER TABLE courses ADD COLUMN credits_deducted BOOLEAN DEFAULT FALSE"))
            conn.commit()
        print("Column added successfully")
    except Exception as e:
        print(f"Error: {e}")
        sys.exit(1)

if __name__ == "__main__":
    add_column()
