from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.assistant import conversation_router as assistant_conversation_router
from app.api.assistant import greenhouse_router as assistant_greenhouse_router
from app.api.auth import router as auth_router
from app.api.greenhouses import router as greenhouses_router
from app.api.health import router as health_router
from app.api.measurements import router as measurements_router
from app.api.recommendations import router as recommendations_router
from app.api.savings import router as savings_router
from app.api.tariffs import router as tariffs_router
from app.api.users import router as users_router
from app.core.config import settings

app = FastAPI(
    title=settings.APP_NAME,
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
        "http://localhost:8081",
        "http://127.0.0.1:8081",
        "http://localhost:19006",
        "http://127.0.0.1:19006",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health_router)
app.include_router(auth_router, prefix="/api/v1")
app.include_router(users_router, prefix="/api/v1")
app.include_router(greenhouses_router, prefix="/api/v1")
app.include_router(measurements_router, prefix="/api/v1")
app.include_router(savings_router, prefix="/api/v1")
app.include_router(recommendations_router, prefix="/api/v1")
app.include_router(tariffs_router, prefix="/api/v1")
app.include_router(assistant_greenhouse_router, prefix="/api/v1")
app.include_router(assistant_conversation_router, prefix="/api/v1")
