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
            # 1. Drop existing unique constraint on institution_name
            # We try common names for the constraint
            print("Dropping existing unique constraint on institution_name...")
            
            # First, find the exact index name
            cursor.execute("SHOW INDEX FROM universities WHERE Column_name = 'institution_name' AND Non_unique = 0")
            result = cursor.fetchone()
            if result:
                index_name = result['Key_name']
                print(f"Found index: {index_name}")
                try:
                    cursor.execute(f"ALTER TABLE universities DROP INDEX {index_name}")
                    print(f"Index {index_name} dropped.")
                except Exception as e:
                    print(f"Error dropping index {index_name}: {e}")
            else:
                print("No unique index found on institution_name.")

            # 2. Add composite unique constraint on (institution_name, country_id)
            print("Adding composite unique constraint on (institution_name, country_id)...")
            try:
                cursor.execute("ALTER TABLE universities ADD CONSTRAINT uq_uni_name_country UNIQUE (institution_name, country_id)")
                print("Composite unique constraint added.")
            except Exception as e:
                if "Duplicate" in str(e):
                    print("Composite unique constraint already exists.")
                else:
                    print(f"Error adding composite unique constraint: {e}")

        connection.commit()
        print("Migration completed successfully!")
    except Exception as e:
        print(f"Migration failed: {e}")
    finally:
        if 'connection' in locals() and connection.open:
            connection.close()

if __name__ == "__main__":
    migrate_db()
