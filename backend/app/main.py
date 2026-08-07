from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes.auth import router as auth_router
from app.api.routes.designs import router as designs_router
from app.api.routes.issues import router as issues_router
from app.api.routes.models import router as models_router
from app.api.routes.projects import router as projects_router
from app.api.routes.shares import router as shares_router
from app.core.config import settings

app = FastAPI(
    title="CollabCAD API",
    version="1.1.0",
    description="Backend services for browser-based 3D engineering design and review.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_url],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router, prefix="/api/auth", tags=["Authentication"])
app.include_router(projects_router, prefix="/api/projects", tags=["Projects"])
app.include_router(designs_router, prefix="/api", tags=["Design"])
app.include_router(models_router, prefix="/api", tags=["Models"])
app.include_router(issues_router, prefix="/api", tags=["Issues"])
app.include_router(shares_router, prefix="/api", tags=["Sharing"])


@app.get("/api/health", tags=["System"])
def health_check() -> dict[str, str]:
    return {"status": "healthy"}
