from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any, Dict

from fastapi import APIRouter, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pymongo.errors import PyMongoError

from app.api import auth, donations, ngos, platform, volunteers
from app.core.config import get_settings
from app.db.mongodb import mongo_manager
from app.db.seed import seed_database


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()
    db = mongo_manager.connect()
    if db is not None and settings.seed_demo_data:
        seed_database(db)
    yield
    mongo_manager.close()


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title=settings.app_name,
        version="1.0.0",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list or ["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    api_router = APIRouter(prefix=settings.api_prefix)

    @api_router.get("/health", tags=["health"])
    def health_check() -> Dict[str, Any]:
        if mongo_manager.db is None:
            return {
                "status": "degraded",
                "database": "disconnected",
                "detail": mongo_manager.connection_error
                or "MongoDB connection not initialized.",
            }
        try:
            mongo_manager.db.command("ping")
            return {
                "status": "ok",
                "database": "connected",
                "dbName": settings.mongodb_db_name,
            }
        except PyMongoError as exc:
            return {
                "status": "degraded",
                "database": "error",
                "detail": str(exc),
            }

    api_router.include_router(auth.router)
    api_router.include_router(donations.router)
    api_router.include_router(ngos.router)
    api_router.include_router(volunteers.router)
    api_router.include_router(platform.router)
    app.include_router(api_router)

    # Serve built Vite SPA in single-container production deployments
    dist_dir = Path(__file__).resolve().parents[2] / "dist"
    assets_dir = dist_dir / "assets"
    if dist_dir.exists() and (dist_dir / "index.html").exists():
        if assets_dir.exists():
            app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")

        @app.get("/{full_path:path}", include_in_schema=False)
        def serve_spa(full_path: str):
            if full_path.startswith("api/") or full_path == "api":
                raise HTTPException(status_code=404, detail="API endpoint not found.")
            candidate = dist_dir / full_path
            if full_path and candidate.is_file():
                return FileResponse(str(candidate))
            return FileResponse(str(dist_dir / "index.html"))

    return app


app = create_app()
