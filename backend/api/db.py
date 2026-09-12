"""Thin raw-SQL helpers over the externally managed RBP x Rfam database.

All access is read-only. Callers pass parameterized SQL (``%s`` placeholders);
never string-interpolate user input.
"""
from django.db import connection


def fetch_all(sql: str, params: tuple = ()) -> list[dict]:
    """Run a query and return every row as a dict keyed by column name."""
    with connection.cursor() as cur:
        cur.execute(sql, params)
        columns = [c[0] for c in cur.description]
        return [dict(zip(columns, row)) for row in cur.fetchall()]


def fetch_one(sql: str, params: tuple = ()) -> dict | None:
    """Run a query and return the first row as a dict, or ``None``."""
    with connection.cursor() as cur:
        cur.execute(sql, params)
        row = cur.fetchone()
        if row is None:
            return None
        columns = [c[0] for c in cur.description]
        return dict(zip(columns, row))
