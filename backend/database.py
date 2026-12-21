from sqlmodel import SQLModel, create_engine
from sqlmodel.ext.asyncio.session import AsyncSession
from sqlalchemy.ext.asyncio import create_async_engine
from sqlalchemy.orm import sessionmaker

sqlite_file_name = "applications.db"
sqlite_url = f"sqlite:///{sqlite_file_name}"
sqlite_async_url = f"sqlite+aiosqlite:///{sqlite_file_name}"

# Sync engine for initialization
engine = create_engine(sqlite_url)

# Async engine for runtime
async_engine = create_async_engine(sqlite_async_url, echo=True, future=True)

# Columns added after the first release: (table, column, SQL type)
_ADDED_COLUMNS = [
    ("application", "cover_letter", "TEXT"),
]

def _add_missing_columns():
    """Lightweight migration: add new nullable columns to existing SQLite tables."""
    from sqlalchemy import inspect, text
    inspector = inspect(engine)
    with engine.begin() as conn:
        for table, column, sql_type in _ADDED_COLUMNS:
            if not inspector.has_table(table):
                continue
            existing = {c["name"] for c in inspector.get_columns(table)}
            if column not in existing:
                conn.execute(text(f"ALTER TABLE {table} ADD COLUMN {column} {sql_type}"))

def init_db():
    SQLModel.metadata.create_all(engine)
    _add_missing_columns()

async def get_session():
    async_session = sessionmaker(
        async_engine, class_=AsyncSession, expire_on_commit=False
    )
    async with async_session() as session:
        yield session
