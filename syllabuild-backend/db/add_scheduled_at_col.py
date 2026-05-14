import sys
import os

# Add the project root to sys.path to allow importing from other modules
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from sqlalchemy import text
from db.session import engine

def migrate():
    print("Starting migration: Adding 'scheduled_at' to 'reboot_requests' table...")
    
    with engine.connect() as conn:
        try:
            # Check if column already exists
            result = conn.execute(text("SHOW COLUMNS FROM reboot_requests LIKE 'scheduled_at'"))
            if result.fetchone():
                print("Column 'scheduled_at' already exists. Skipping.")
                return

            # Add the column
            conn.execute(text("ALTER TABLE reboot_requests ADD COLUMN scheduled_at DATETIME NULL AFTER created_at"))
            conn.commit()
            print("Successfully added 'scheduled_at' column.")
            
        except Exception as e:
            print(f"Error during migration: {e}")
            conn.rollback()

if __name__ == "__main__":
    migrate()
