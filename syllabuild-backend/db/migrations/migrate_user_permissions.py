"""
Migration Script: Separate user permissions into user_permissions table.

This script:
1. Creates the `user_permissions` table if it doesn't exist (SQLAlchemy will do this on startup).
2. Migrates existing data from the old permission columns in `users` to `user_permissions`.
3. Drops the old permission columns from the `users` table.

Run with:
    cd /var/www/html/syllabuild/syllabuild-backend
    python -m db.migrations.migrate_user_permissions
"""

import os
import sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(__file__))))

from dotenv import load_dotenv
load_dotenv()

from sqlalchemy import text
from db_config.database import Base, engine
from db_config.models import UserPermission

# =====================================================================
# Step 1: Create the user_permissions table (via SQLAlchemy)
# =====================================================================

print("✅ Creating user_permissions table (if it doesn't exist)...")
Base.metadata.create_all(bind=engine, tables=[UserPermission.__table__])


# =====================================================================
# Step 2: Check if the old permission columns still exist in 'users'
# =====================================================================

OLD_PERMISSION_COLUMNS = [
    "user_mgmt_view", "user_mgmt_create", "user_mgmt_edit", "user_mgmt_delete", "user_mgmt_archive",
    "instructor_access_view", "instructor_access_create", "instructor_access_edit", "instructor_access_delete", "instructor_access_archive",
    "reports_analytics_view", "reports_analytics_create", "reports_analytics_edit", "reports_analytics_delete", "reports_analytics_archive",
    "course_mgmt_view", "course_mgmt_create", "course_mgmt_edit", "course_mgmt_delete", "course_mgmt_archive",
]

with engine.connect() as conn:
    # Check which columns exist
    result = conn.execute(text("SHOW COLUMNS FROM users"))
    existing_columns = {row[0] for row in result}

    old_cols_present = [c for c in OLD_PERMISSION_COLUMNS if c in existing_columns]

    if not old_cols_present:
        print("✅ Old permission columns already removed from 'users'. Nothing to migrate.")
        sys.exit(0)

    print(f"📋 Found {len(old_cols_present)} old permission columns in 'users'. Starting migration...")


# =====================================================================
# Step 3: Migrate data from old users columns → user_permissions
# =====================================================================

with engine.begin() as conn:
    # Fetch users that have at least one permission set
    columns_select = ", ".join(["id"] + old_cols_present)
    result = conn.execute(text(f"SELECT {columns_select} FROM users"))
    rows = result.fetchall()
    keys = result.keys()

    migrated = 0
    skipped = 0

    for row in rows:
        user_id = row[0]
        row_dict = dict(zip(keys, row))
        row_dict.pop("id", None)

        # Check if a record already exists
        exists = conn.execute(
            text("SELECT id FROM user_permissions WHERE user_id = :uid"),
            {"uid": user_id}
        ).first()

        if exists:
            skipped += 1
            continue

        # Only insert if at least one permission is set
        if any(row_dict.values()):
            insert_cols = ", ".join(["user_id"] + list(row_dict.keys()))
            insert_vals = ", ".join([":user_id"] + [f":{col}" for col in row_dict.keys()])
            conn.execute(
                text(f"INSERT INTO user_permissions ({insert_cols}) VALUES ({insert_vals})"),
                {"user_id": user_id, **row_dict}
            )
            migrated += 1

    print(f"✅ Migrated {migrated} users. Skipped {skipped} (already had records).")


# =====================================================================
# Step 4: Drop old permission columns from `users`
# =====================================================================

with engine.begin() as conn:
    drop_stmts = ", ".join([f"DROP COLUMN `{col}`" for col in old_cols_present])
    conn.execute(text(f"ALTER TABLE users {drop_stmts}"))
    print(f"✅ Dropped {len(old_cols_present)} old permission columns from 'users' table.")

print("\n🎉 Migration complete! User permissions are now stored in the 'user_permissions' table.")
