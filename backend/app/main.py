from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app import models  # noqa: F401 - registers SQLAlchemy models
from app.config import get_settings
from app.database import Base, engine
from app.routes.admin import router as admin_router
from app.routes.health import router as health_router
from app.routes.policies import router as policies_router
from app.routes.rankings import router as rankings_router
from app.routes.scans import router as scans_router
from app.routes.websites import router as websites_router


@asynccontextmanager
async def lifespan(_: FastAPI):
    # This bootstraps the current schema until Alembic migrations are added.
    Base.metadata.create_all(bind=engine)
    yield


settings = get_settings()
app = FastAPI(title="ConsentCheck API", lifespan=lifespan)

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

