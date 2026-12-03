import os
from collections.abc import Iterator
from pathlib import Path

from fastapi import Request
from sqlalchemy import create_engine, event
from sqlalchemy.engine import Engine, URL
from sqlalchemy.orm import Session

DEFAULT_DB = Path(__file__).resolve().parent / "data" / "kaanlo.sqlite3"


def make_engine(path: Path | None = None) -> Engine:
    database = path or Path(os.environ.get("KAANLO_DB_PATH", DEFAULT_DB))
    database = database.resolve()
    database.parent.mkdir(parents=True, exist_ok=True)
    engine = create_engine(URL.create("sqlite", database=str(database)))

    @event.listens_for(engine, "connect")
    def enable_foreign_keys(connection, _):
        connection.execute("PRAGMA foreign_keys=ON")

    return engine


def get_db(request: Request) -> Iterator[Session]:
    with Session(request.app.state.engine) as db:
        yield db
