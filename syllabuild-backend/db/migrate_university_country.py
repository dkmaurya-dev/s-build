import pymysql
import os
from dotenv import load_dotenv

load_dotenv()

def migrate_db():
    try:
        # Connect to the database
        connection = pymysql.connect(
            host=os.getenv('DB_HOST', '127.0.0.1'),
            user=os.getenv('DB_USER', 'root'),
            password=os.getenv('DB_PASSWORD', 'root'),
            database=os.getenv('DB_NAME', 'syllabuild_standalone'),
            cursorclass=pymysql.cursors.DictCursor
        )

        with connection.cursor() as cursor:
            # 1. Add country_id to universities table
            print("Adding country_id column to universities table...")
            try:
                cursor.execute("ALTER TABLE universities ADD COLUMN country_id INT NULL AFTER country")
                print("Column country_id added.")
            except Exception as e:
                if "Duplicate column name" in str(e):
                    print("Column country_id already exists.")
                else:
                    print(f"Error adding country_id: {e}")

            # 2. Add foreign key constraint
            print("Adding foreign key constraint for country_id...")
            try:
                cursor.execute("ALTER TABLE universities ADD CONSTRAINT fk_uni_country FOREIGN KEY (country_id) REFERENCES countries(id)")
                print("Foreign key constraint added.")
            except Exception as e:
                print(f"Error adding foreign key: {e}")

            # 3. Add unique constraint to institution_name
            print("Adding unique constraint to institution_name...")
            try:
                cursor.execute("ALTER TABLE universities ADD UNIQUE (institution_name)")
                print("Unique constraint added to institution_name.")
            except Exception as e:
                if "Duplicate" in str(e):
                    print("Unique constraint already exists.")
                else:
                    print(f"Error adding unique constraint: {e}")

        connection.commit()
        print("Migration completed successfully!")
    except Exception as e:
        print(f"Migration failed: {e}")
    finally:
        if 'connection' in locals() and connection.open:
            connection.close()

if __name__ == "__main__":
    migrate_db()
