from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes.auth import router as auth_router
from app.core.config import settings

app = FastAPI(
    title="CollabCAD API",
    version="0.1.0",
    description="Backend services for collaborative 3D engineering design review.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_url],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router, prefix="/api/auth", tags=["Authentication"])


@app.get("/api/health", tags=["System"])
def health_check() -> dict[str, str]:
    return {"status": "healthy"}
