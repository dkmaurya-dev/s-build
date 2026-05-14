import pymysql
import os
from dotenv import load_dotenv

load_dotenv()

def rename_country_col():
    try:
        connection = pymysql.connect(
            host=os.getenv('DB_HOST', '127.0.0.1'),
            user=os.getenv('DB_USER', 'root'),
            password=os.getenv('DB_PASSWORD', 'root'),
            database=os.getenv('DB_NAME', 'syllabuild_standalone'),
            cursorclass=pymysql.cursors.DictCursor
        )

        with connection.cursor() as cursor:
            print("Renaming 'country' column to 'country_old' to avoid conflict with relationship...")
            try:
                cursor.execute("ALTER TABLE universities CHANGE COLUMN country country_old VARCHAR(100)")
                print("Column renamed.")
            except Exception as e:
                print(f"Error renaming column: {e}")

        connection.commit()
        print("Completed!")
    except Exception as e:
        print(f"Failed: {e}")
    finally:
        if 'connection' in locals() and connection.open:
            connection.close()

if __name__ == "__main__":
    rename_country_col()
