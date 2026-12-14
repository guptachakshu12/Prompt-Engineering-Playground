
import sqlite3
from flask import current_app


def get_db_connection():
    connection = sqlite3.connect(
        str(current_app.config["DATABASE_PATH"])
    )

    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")

    return connection


def init_db():
    from backend.database.schema import create_tables

    connection = get_db_connection()

    try:
        create_tables(connection)
        connection.commit()
    except Exception:
        connection.rollback()
        raise
    finally:
        connection.close()
