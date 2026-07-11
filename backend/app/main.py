from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app import models  # noqa: F401 - registers SQLAlchemy models
from app.config import get_settings
from app.routes.admin import router as admin_router
from app.routes.cookies import router as cookies_router
from app.routes.health import router as health_router
from app.routes.policies import router as policies_router
from app.routes.rankings import router as rankings_router
from app.routes.scans import router as scans_router
from app.routes.websites import router as websites_router

settings = get_settings()
app = FastAPI(title="CookieMnstr API", response_model_by_alias=True)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health_router)
app.include_router(scans_router)
app.include_router(websites_router)
app.include_router(policies_router)
app.include_router(rankings_router)
app.include_router(admin_router)
app.include_router(cookies_router)
