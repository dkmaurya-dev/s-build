# from fastapi import Depends, HTTPException, status
# from sqlalchemy.orm import Session
# from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
# from jose import jwt, JWTError

# from core.config import settings
# from db.session import get_db
# from db_config.models import User, Permission, Section

# security = HTTPBearer()

# class PermissionsHandler:
#     def __init__(self, section_key: str, action: str):
#         self.section_key = section_key
#         self.action = action

#     def __call__(self, db: Session = Depends(get_db), credentials: HTTPAuthorizationCredentials = Depends(security)):
#         token = credentials.credentials
#         try:
#             payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
#             user_id = payload.get("sub")
#             if not user_id:
#                 raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
#         except JWTError:
#             raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")

#         user = db.query(User).filter(User.id == int(user_id)).first()
#         if not user:
#             raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

#         # Admin bypass - Check if user has a role named 'Admin'
#         # if user.role and user.role.name == "Admin":
#         #     return user

#         if not user.role_id:
#             raise HTTPException(
#                 status_code=status.HTTP_403_FORBIDDEN,
#                 detail="User has no role assigned"
#             )

#         # Check permission for the specific section and action
#         permission = (
#             db.query(Permission)
#             .join(Section)
#             .filter(Permission.role_id == user.role_id)
#             .filter(Section.key == self.section_key)
#             .first()
#         )

#         if not permission:
#             raise HTTPException(
#                 status_code=status.HTTP_403_FORBIDDEN,
#                 detail=f"No permissions found for section: {self.section_key}"
#             )

#         if not getattr(permission, self.action, False):
#             raise HTTPException(
#                 status_code=status.HTTP_403_FORBIDDEN,
#                 detail=f"You do not have permission to {self.action.split('_')[1]} this section"
#             )

#         return user
