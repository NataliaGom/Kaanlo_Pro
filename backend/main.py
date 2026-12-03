from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from sqlalchemy.orm import Session

from .auth import router as auth
from .database import make_engine
from .models import Base
from .routes import admin, appointments, patients
from .seed import seed_demo


def create_app(db_path: Path | None = None) -> FastAPI:
    @asynccontextmanager
    async def lifespan(app: FastAPI):
        engine = make_engine(db_path)
        app.state.engine = engine
        try:
            Base.metadata.create_all(engine)
            with Session(engine) as db, db.begin():
                seed_demo(db)
            yield
        finally:
            engine.dispose()

    app = FastAPI(title="Kaanlo API", description="Gestión veterinaria de demostración.",
                  version="1.0.0", lifespan=lifespan)
    for router in (auth, patients.router, appointments.router, admin.router):
        app.include_router(router, prefix="/api")

    @app.get("/api/health", tags=["Estado"])
    def health():
        return {"status": "ok"}

    return app


app = create_app()
