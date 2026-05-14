import os
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from starlette.middleware.sessions import SessionMiddleware

# ---- Import Routers ----
from routers.course import router as course_router
from routers.user import router as router_user_course
from routers.canvas import router as canvas_router
from routers.lti13 import router as lti13_router

from api.routes.auth import router as auth_router
from api.routes.users import router as users_list_router
from api.routes.seeder import router as seed_router
from api.routes.role import router as role_router
from api.routes.user_course_log import router as course_log_router
from api.routes.university import router as university_router
from api.routes.audit_logs import router as audit_log_router
from api.routes.notification import router as notification_router
from api.routes.reports import router as reports_router
from api.routes.course import router as courses_api_router
from api.routes.reboot import router as reboot_router
from api.routes.subscription_log import router as subscription_log_router

# ---- Import DB ----
from db_config.database import Base, engine   # ✅ Make sure this path is correct

load_dotenv()

app = FastAPI(title="Syllabuild Standalone: AI Assisted Course Generator")

# -------------------- Middleware --------------------

# Session Middleware
app.add_middleware(
    SessionMiddleware,
    secret_key=os.getenv("SESSION_SECRET_KEY", "super-secret-key"),
    same_site="none",
    https_only=True,
)

# CORS Middleware
FRONT_APP_URL = os.getenv("FRONT_APP_URL")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONT_APP_URL] if FRONT_APP_URL else ["http://localhost:9001", "http://localhost:3000","http://localhost:8002",],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# -------------------- Exception Handlers --------------------

@app.exception_handler(RequestValidationError)
async def custom_validation_exception_handler(request: Request, exc: RequestValidationError):
    error = exc.errors()[0]

    return JSONResponse(
        status_code=400,
        content={
            "status": 400,
            "message": error["msg"],
            "field": ".".join(str(loc) for loc in error["loc"]),
        },
    )


@app.exception_handler(HTTPException)
async def custom_http_exception_handler(request: Request, exc: HTTPException):
    if exc.status_code == 403 and exc.detail == "Not authenticated":
        return JSONResponse(
            status_code=401,
            content={"status": 401, "message": "Missing API Token"},
        )

    return JSONResponse(
        status_code=exc.status_code,
        content={"status": exc.status_code, "message": exc.detail},
    )

# -------------------- Custom Middleware --------------------

@app.middleware("http")
async def iframe_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Frame-Options"] = "ALLOWALL"
    response.headers["Content-Security-Policy"] = "frame-ancestors *"
    return response

# -------------------- Startup Event --------------------

# @app.on_event("startup")
# def startup_event():
#     Base.metadata.create_all(bind=engine)

# -------------------- Static Files --------------------

app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

# -------------------- Routers --------------------

app.include_router(course_router, prefix="/course", tags=["Course"])
app.include_router(router_user_course, prefix="/user", tags=["User"])
app.include_router(canvas_router, prefix="/canvas", tags=["Canvas LTI"])
app.include_router(lti13_router, prefix="/lti", tags=["Canvas LTI 1.3"])

app.include_router(auth_router, prefix="/auth", tags=["Authentication"])
app.include_router(users_list_router, prefix="/users", tags=["Users List"])
app.include_router(seed_router, prefix="/seeder", tags=["Seeder"])
app.include_router(role_router, prefix="/role", tags=["Roles List"])
app.include_router(course_log_router, prefix="/course-logs", tags=["Course Logs"])
app.include_router(university_router, prefix="/universities", tags=["Universities List"])
app.include_router(audit_log_router, prefix="/audit-logs", tags=["Audit Logs"])
app.include_router(notification_router, prefix="/notifications", tags=["Notifications"])
app.include_router(reports_router, prefix="/reports", tags=["Reports"])
app.include_router(courses_api_router, prefix="/courses", tags=["Courses List API"])
app.include_router(reboot_router, prefix="/reboot", tags=["Reboot"])
app.include_router(subscription_log_router, prefix="/subscription-logs", tags=["Subscription Logs"])

# From the syllabuild-backend directory
# python3 -c "from db_config.database import engine, Base; from db_config.models import Notification; Base.metadata.create_all(bind=engine)"
