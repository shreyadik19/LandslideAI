"""Database helper used by start.bat and viewdb.bat.

Commands:
    ping          check that the configured database accepts connections
    ping-server   check the PostgreSQL server (maintenance database)
    ensure        create the SQLite file or the PostgreSQL database if missing
    view          small interactive table/SQL viewer

This script is run by the backend virtual environment, so SQLAlchemy,
psycopg and python-dotenv are available.
"""

from __future__ import annotations

import os
import sys
from datetime import date, datetime
from decimal import Decimal
from pathlib import Path

SCRIPTS_DIR = Path(__file__).resolve().parent
BACKEND_DIR = SCRIPTS_DIR.parent / "backend"
ENV_PATH = BACKEND_DIR / ".env"


def get_database_url() -> str:
    from dotenv import load_dotenv

    load_dotenv(ENV_PATH)
    url = os.getenv("DATABASE_URL", "").strip()
    if not url:
        raise RuntimeError("DATABASE_URL is missing. Run start.bat first.")

    # Standardise on the psycopg 3 driver so URLs copied from older docs work.
    if url.startswith("postgres://"):
        url = "postgresql+psycopg://" + url[len("postgres://") :]
    elif url.startswith("postgresql://"):
        url = "postgresql+psycopg://" + url[len("postgresql://") :]

    # Make relative SQLite paths resolve against backend/, regardless of cwd.
    if url.startswith("sqlite:///") and not url.startswith("sqlite:////"):
        raw_path = url[len("sqlite:///") :]
        if raw_path and not raw_path.startswith(":") and not os.path.isabs(raw_path):
            resolved = (BACKEND_DIR / raw_path).resolve()
            url = "sqlite:///" + resolved.as_posix()
    return url


def create_db_engine(url: str):
    from sqlalchemy import create_engine

    kwargs: dict = {"pool_pre_ping": True}
    if url.startswith("sqlite"):
        kwargs["connect_args"] = {"check_same_thread": False}
    return create_engine(url, **kwargs)


def open_maintenance_engine(parsed):
    """Connect to an always-present PostgreSQL database (postgres or template1).

    Some installers do not create the `postgres` maintenance database, so try
    `template1` as a fallback before giving up.
    """
    from sqlalchemy import create_engine, text

    errors: list[str] = []
    for database in ("postgres", "template1"):
        engine = None
        try:
            engine = create_engine(
                parsed.set(database=database),
                isolation_level="AUTOCOMMIT",
                pool_pre_ping=True,
            )
            with engine.connect() as connection:
                connection.execute(text("SELECT 1"))
            return engine
        except Exception as exc:  # noqa: BLE001 - try the next maintenance database
            errors.append(f"{database}: {exc}")
            if engine is not None:
                engine.dispose()
    raise RuntimeError(
        "Could not connect to the PostgreSQL server using the postgres or template1 "
        "maintenance database. " + " | ".join(errors)
    )


def redact(url: str) -> str:
    try:
        from sqlalchemy.engine import make_url

        return make_url(url).render_as_string(hide_password=True)
    except Exception:
        return "configured database"


def _quote(engine, name: str) -> str:
    return engine.dialect.identifier_preparer.quote(name)


def _format(value, max_len: int = 60) -> str:
    if value is None:
        text = "NULL"
    elif isinstance(value, bytes):
        text = f"<{len(value)} bytes>"
    elif isinstance(value, datetime):
        text = value.isoformat(sep=" ")
    elif isinstance(value, date):
        text = value.isoformat()
    elif isinstance(value, Decimal):
        text = str(value)
    else:
        text = str(value)
    text = text.replace("\r", " ").replace("\n", " ")
    if len(text) > max_len:
        text = text[: max_len - 3] + "..."
    return text


def _print_rows(columns, rows, max_len: int = 60) -> None:
    if not columns:
        print("(no columns)")
        return
    print(" | ".join(columns))
    print("-+-".join("-" * min(max(len(column), 3), 24) for column in columns))
    if not rows:
        print("(no rows)")
        return
    for row in rows:
        print(" | ".join(_format(value, max_len) for value in row))


def _count(engine, table: str):
    from sqlalchemy import text

    with engine.connect() as connection:
        return connection.execute(text(f"SELECT COUNT(*) FROM {_quote(engine, table)}")).scalar()


def show_table(engine, table: str, limit: int = 50) -> None:
    from sqlalchemy import text

    quoted = _quote(engine, table)
    with engine.connect() as connection:
        total = connection.execute(text(f"SELECT COUNT(*) FROM {quoted}")).scalar()
        result = connection.execute(text(f"SELECT * FROM {quoted} LIMIT {int(limit)}"))
        columns = list(result.keys())
        rows = result.fetchall()

    print("")
    print(f"Table: {table}  ({total} rows)")
    _print_rows(columns, rows)
    if total > len(rows):
        print(f"... showing first {len(rows)} of {total} rows")


def show_counts(engine, tables: list[str]) -> None:
    print("")
    print(f"{'table':<32} rows")
    print("-" * 40)
    for table in tables:
        try:
            count = _count(engine, table)
        except Exception:
            count = "?"
        print(f"{table:<32} {count}")


def run_sql(engine) -> None:
    from sqlalchemy import text

    print("")
    print("Type one SQL statement and press Enter. Blank line returns to the menu.")
    while True:
        try:
            statement = input("sql> ").strip()
        except (EOFError, KeyboardInterrupt):
            print("")
            return
        if not statement:
            return
        try:
            with engine.begin() as connection:
                result = connection.execute(text(statement))
                if result.returns_rows:
                    columns = list(result.keys())
                    rows = result.fetchall()
                    _print_rows(columns, rows)
                else:
                    print(f"OK ({result.rowcount} rows affected)")
        except Exception as exc:  # noqa: BLE001 - interactive tool
            print(f"Error: {exc}")


def cmd_ping(server_only: bool = False) -> int:
    from sqlalchemy import text
    from sqlalchemy.engine import make_url

    try:
        url = get_database_url()
        if server_only and not url.startswith("sqlite"):
            engine = open_maintenance_engine(make_url(url))
        else:
            engine = create_db_engine(url)
        try:
            with engine.connect() as connection:
                connection.execute(text("SELECT 1"))
        finally:
            engine.dispose()
        print("ok")
        return 0
    except Exception as exc:  # noqa: BLE001 - caller only needs a status
        print(f"fail: {exc}", file=sys.stderr)
        return 1


def cmd_ensure() -> int:
    from sqlalchemy import text
    from sqlalchemy.engine import make_url

    url = get_database_url()
    parsed = make_url(url)
    backend = parsed.get_backend_name()

    if backend == "sqlite":
        database = parsed.database
        if database and database not in (":memory:", ""):
            path = Path(database)
            if not path.is_absolute():
                path = BACKEND_DIR / path
            path.parent.mkdir(parents=True, exist_ok=True)
        print(f"SQLite database ready: {redact(url)}")
        return 0

    if backend not in ("postgresql", "postgres"):
        raise RuntimeError(f"Unsupported database backend: {backend}")
    if not parsed.database:
        raise RuntimeError("The database name is missing from DATABASE_URL.")

    engine = open_maintenance_engine(parsed)
    try:
        with engine.connect() as connection:
            exists = connection.execute(
                text("SELECT 1 FROM pg_database WHERE datname = :name"),
                {"name": parsed.database},
            ).scalar()
            if exists:
                pass
            else:
                quoted = engine.dialect.identifier_preparer.quote(parsed.database)
                connection.exec_driver_sql(f"CREATE DATABASE {quoted}")
                print(f"Created PostgreSQL database: {parsed.database}")
    finally:
        engine.dispose()

    return 0


def cmd_view() -> int:
    from sqlalchemy import inspect

    url = get_database_url()
    engine = create_db_engine(url)
    try:
        with engine.connect() as connection:
            tables = [
                table
                for table in inspect(connection).get_table_names()
                if table != "alembic_version" and not table.startswith("sqlite_")
            ]

        print(f"Database: {redact(url)}")
        if not tables:
            print("No application tables found. Run start.bat first to create and seed the database.")
            return 1

        while True:
            print("")
            print("Tables:")
            for index, table in enumerate(tables, start=1):
                print(f"  {index:2}. {table}")
            print("")
            show_counts(engine, tables)
            print("")
            try:
                choice = input("Table number, [a]ll counts, [s]QL, [q]uit: ").strip().lower()
            except (EOFError, KeyboardInterrupt):
                print("")
                return 0

            if choice in ("q", "quit", "exit"):
                return 0
            if choice in ("a", "all", ""):
                show_counts(engine, tables)
                continue
            if choice in ("s", "sql"):
                run_sql(engine)
                continue

            try:
                index = int(choice)
            except ValueError:
                print("Enter a table number, a, s, or q.")
                continue
            if index < 1 or index > len(tables):
                print("That table number is out of range.")
                continue

            try:
                show_table(engine, tables[index - 1])
            except Exception as exc:  # noqa: BLE001 - keep the viewer alive
                print(f"Could not read the table: {exc}")
    finally:
        engine.dispose()


def main(argv: list[str]) -> int:
    if not argv or argv[0] in ("-h", "--help", "help"):
        print("Usage: db_tools.py {ping|ping-server|ensure|view}")
        return 0 if argv else 2

    command = argv[0].lower()
    if command == "ping":
        return cmd_ping()
    if command == "ping-server":
        return cmd_ping(server_only=True)
    if command == "ensure":
        return cmd_ensure()
    if command == "view":
        return cmd_view()

    print(f"Unknown command: {command}", file=sys.stderr)
    return 2


if __name__ == "__main__":
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass
    try:
        raise SystemExit(main(sys.argv[1:]))
    except KeyboardInterrupt:
        print("")
        raise SystemExit(130)
    except Exception as exc:  # noqa: BLE001 - command-line tool
        print(f"error: {exc}", file=sys.stderr)
        raise SystemExit(1)
